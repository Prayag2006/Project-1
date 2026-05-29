import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { generateAnalysisPrompt } from './prompt.js';
import { mockAnalyses } from './mock-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const WORKSPACE_DIR = path.join(__dirname, '..');
const RUBRIC_PATH = path.join(WORKSPACE_DIR, 'rubric.json');
const TRANSCRIPTS_PATH = path.join(WORKSPACE_DIR, 'sample-transcripts.json');
const ASSESSMENTS_PATH = path.join(__dirname, 'saved-assessments.json');

const MONGODB_URI = process.env.MONGODB_URI;
let isMongoConnected = false;

if (MONGODB_URI) {
  console.log('Connecting to MongoDB Atlas...');
  mongoose.connect(MONGODB_URI)
    .then(() => {
      console.log('MongoDB Atlas Connected successfully!');
      isMongoConnected = true;
    })
    .catch(err => {
      console.error('MongoDB connection error:', err.message);
      console.warn('Falling back to local JSON file database.');
    });
} else {
  console.log('No MONGODB_URI provided. Running in offline mode using local JSON file database.');
}

const assessmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  fellowName: { type: String, required: true },
  companyName: { type: String },
  transcriptId: { type: String },
  transcriptText: { type: String },
  finalScore: { type: Number },
  finalLabel: { type: String },
  finalJustification: { type: String },
  reviewEvidence: { type: Array },
  reviewKpis: { type: Array },
  reviewQuestions: { type: Array },
  analysisResult: { type: Object },
  survProcess: { type: Boolean },
  survIndependent: { type: Boolean },
  survTomorrow: { type: Boolean },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

const Assessment = mongoose.models.Assessment || mongoose.model('Assessment', assessmentSchema);

const getSampleTranscriptId = (transcript) => {
  if (!transcript) return null;
  const normalized = transcript.toLowerCase();
  if (normalized.includes('karthik') || normalized.includes('veerabhadra') || normalized.includes('deburring')) {
    return 'transcript-001';
  }
  if (normalized.includes('meena') || normalized.includes('lakshmi') || normalized.includes('order tracker')) {
    return 'transcript-002';
  }
  if (normalized.includes('anil') || normalized.includes('prabhat') || normalized.includes('raghav')) {
    return 'transcript-003';
  }
  return null;
};

const readJsonFile = (filePath) => {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    return null;
  }
};

app.get('/api/rubric', (req, res) => {
  const rubric = readJsonFile(RUBRIC_PATH);
  if (!rubric) {
    return res.status(500).json({ error: 'Failed to read rubric.json' });
  }
  res.json(rubric);
});

app.get('/api/transcripts', (req, res) => {
  const transcripts = readJsonFile(TRANSCRIPTS_PATH);
  if (!transcripts) {
    return res.status(500).json({ error: 'Failed to read sample-transcripts.json' });
  }
  res.json(transcripts);
});

app.get('/api/models', async (req, res) => {
  try {
    const response = await fetch('http://localhost:11434/api/tags');
    if (!response.ok) {
      throw new Error(`Ollama server returned status ${response.status}`);
    }
    const data = await response.json();
    const models = data.models ? data.models.map(m => m.name) : [];
    res.json({ models });
  } catch (error) {
    console.warn('Ollama server is offline or unreachable:', error.message);
    res.json({ models: [], offline: true, error: error.message });
  }
});

const readSavedAssessments = () => {
  if (!fs.existsSync(ASSESSMENTS_PATH)) {
    return [];
  }
  return readJsonFile(ASSESSMENTS_PATH) || [];
};

const writeSavedAssessments = (data) => {
  try {
    fs.writeFileSync(ASSESSMENTS_PATH, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Failed to write saved assessments:', error);
    return false;
  }
};

app.get('/api/assessments', async (req, res) => {
  if (isMongoConnected) {
    try {
      const data = await Assessment.find().sort({ updatedAt: -1 });
      return res.json(data);
    } catch (e) {
      console.error('Failed to fetch from MongoDB, falling back to JSON:', e.message);
    }
  }
  const data = readSavedAssessments();
  res.json(data);
});

app.post('/api/assessments', async (req, res) => {
  const assessment = req.body;
  if (!assessment || !assessment.fellowName) {
    return res.status(400).json({ error: 'Assessment data with fellowName is required' });
  }

  const id = assessment.id || `draft-${Date.now()}`;
  const draftData = {
    ...assessment,
    id,
    updatedAt: new Date().toISOString()
  };

  if (isMongoConnected) {
    try {
      const updated = await Assessment.findOneAndUpdate(
        { id },
        draftData,
        { new: true, upsert: true }
      );
      return res.json({ success: true, assessment: updated });
    } catch (e) {
      console.error('Failed to save to MongoDB, falling back to JSON:', e.message);
    }
  }

  const assessments = readSavedAssessments();
  const existingIndex = assessments.findIndex(a => a.id === id);
  if (existingIndex > -1) {
    assessments[existingIndex] = draftData;
  } else {
    assessments.push(draftData);
  }

  if (writeSavedAssessments(assessments)) {
    res.json({ success: true, assessment: draftData });
  } else {
    res.status(500).json({ error: 'Failed to save assessment to database' });
  }
});

app.delete('/api/assessments/:id', async (req, res) => {
  const { id } = req.params;

  if (isMongoConnected) {
    try {
      await Assessment.findOneAndDelete({ id });
      return res.json({ success: true });
    } catch (e) {
      console.error('Failed to delete from MongoDB, falling back to JSON:', e.message);
    }
  }

  const assessments = readSavedAssessments();
  const filtered = assessments.filter(a => a.id !== id);

  if (writeSavedAssessments(filtered)) {
    res.json({ success: true });
  } else {
    res.status(500).json({ error: 'Failed to delete assessment' });
  }
});

function normalizeAnalysis(result) {
  if (!result || typeof result !== 'object') {
    result = {};
  }

  const score = result.score || {};
  const normalizedScore = {
    value: typeof score.value === 'number' ? score.value : 6,
    label: score.label || 'Reliable and Productive',
    band: score.band || 'Productivity',
    justification: score.justification || 'No justification provided by AI.',
    confidence: score.confidence || 'medium'
  };

  let evidence = [];
  if (Array.isArray(result.evidence)) {
    evidence = result.evidence;
  } else if (result.evidence && typeof result.evidence === 'object') {
    evidence = [result.evidence];
  }
  const normalizedEvidence = evidence.map(e => ({
    quote: e.quote || 'No quote extracted.',
    signal: ['positive', 'negative', 'neutral'].includes(e.signal) ? e.signal : 'neutral',
    dimension: ['execution', 'systems_building', 'kpi_impact', 'change_management'].includes(e.dimension) ? e.dimension : 'execution',
    interpretation: e.interpretation || ''
  }));

  let kpiMapping = [];
  if (Array.isArray(result.kpiMapping)) {
    kpiMapping = result.kpiMapping;
  } else if (result.kpiMapping && typeof result.kpiMapping === 'object') {
    kpiMapping = [result.kpiMapping];
  }
  const normalizedKpiMapping = kpiMapping.map(k => ({
    kpi: k.kpi || 'Unknown',
    evidence: k.evidence || '',
    systemOrPersonal: ['system', 'personal'].includes(k.systemOrPersonal) ? k.systemOrPersonal : 'personal'
  }));

  let gaps = [];
  if (Array.isArray(result.gaps)) {
    gaps = result.gaps;
  } else if (result.gaps && typeof result.gaps === 'object') {
    gaps = [result.gaps];
  }
  const normalizedGaps = gaps.map(g => ({
    dimension: ['execution', 'systems_building', 'kpi_impact', 'change_management'].includes(g.dimension) ? g.dimension : 'systems_building',
    detail: g.detail || ''
  }));

  let followUpQuestions = [];
  if (Array.isArray(result.followUpQuestions)) {
    followUpQuestions = result.followUpQuestions;
  } else if (result.followUpQuestions && typeof result.followUpQuestions === 'object') {
    followUpQuestions = [result.followUpQuestions];
  }
  const normalizedQuestions = followUpQuestions.map(q => ({
    question: q.question || 'No question provided.',
    targetGap: ['execution', 'systems_building', 'kpi_impact', 'change_management'].includes(q.targetGap) ? q.targetGap : 'systems_building',
    lookingFor: q.lookingFor || ''
  }));

  let detectedBiases = [];
  if (Array.isArray(result.detectedBiases)) {
    detectedBiases = result.detectedBiases;
  } else if (result.detectedBiases && typeof result.detectedBiases === 'object') {
    detectedBiases = [result.detectedBiases];
  }
  const normalizedBiases = detectedBiases.map(b => ({
    bias: b.bias || 'Supervisor Bias',
    evidence: b.evidence || '',
    description: b.description || ''
  }));

  return {
    score: {
      ...normalizedScore,

      band: [1, 2, 3].includes(normalizedScore.value) ? 'Need Attention' : 
            [4, 5, 6].includes(normalizedScore.value) ? 'Productivity' : 'Performance'
    },
    evidence: normalizedEvidence,
    kpiMapping: normalizedKpiMapping,
    gaps: normalizedGaps,
    followUpQuestions: normalizedQuestions,
    detectedBiases: normalizedBiases
  };
}

app.post('/api/analyze', async (req, res) => {
  const { transcript, model, useMock } = req.body;

  if (!transcript || !transcript.trim()) {
    return res.status(400).json({ error: 'Transcript is required' });
  }

  const rubricData = readJsonFile(RUBRIC_PATH);
  if (!rubricData) {
    return res.status(500).json({ error: 'Failed to load rubric for analysis' });
  }

  const sampleId = getSampleTranscriptId(transcript);

  if (useMock && sampleId && mockAnalyses[sampleId]) {
    console.log(`Returning manual mock analysis for ${sampleId}`);
    return res.json({
      modelUsed: 'mock-override',
      analysis: mockAnalyses[sampleId],
      isMock: true
    });
  }

  let selectedModel = model;
  if (!selectedModel) {
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      if (response.ok) {
        const data = await response.json();
        if (data.models && data.models.length > 0) {
          selectedModel = data.models[0].name;
        }
      }
    } catch (e) {
      console.warn('Cannot fetch models from Ollama, defaulting to llama3.2');
    }
    if (!selectedModel) {
      selectedModel = 'llama3.2';
    }
  }

  const prompt = generateAnalysisPrompt(transcript, rubricData);

  console.log(`Sending analysis request to Ollama using model: ${selectedModel}`);

  try {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: selectedModel,
        prompt: prompt,
        stream: false,
        format: 'json'
      })
    });

    if (response.status === 404) {

      if (sampleId && mockAnalyses[sampleId]) {
        console.warn(`Model "${selectedModel}" not found. Falling back to mock data for ${sampleId}`);
        return res.json({
          modelUsed: 'mock-fallback (model missing)',
          analysis: mockAnalyses[sampleId],
          isMock: true,
          needPull: true,
          model: selectedModel
        });
      }
      return res.status(404).json({
        error: `Model "${selectedModel}" not found.`,
        needPull: true,
        model: selectedModel
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Ollama API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawResponse = data.response;

    console.log('Ollama response received. Length:', rawResponse.length);

    let parsedResult;
    try {
      parsedResult = JSON.parse(rawResponse);
    } catch (parseError) {
      console.warn('Direct JSON parse failed. Attempting regex extraction...', parseError.message);
      

      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsedResult = JSON.parse(jsonMatch[0]);
        } catch (regexParseError) {
          console.error('Regex JSON parse failed as well.', regexParseError.message);
          throw new Error('LLM output could not be parsed as valid JSON');
        }
      } else {
        throw new Error('No JSON block found in LLM output');
      }
    }

    const normalizedResult = normalizeAnalysis(parsedResult);
    res.json({
      modelUsed: selectedModel,
      analysis: normalizedResult
    });

  } catch (error) {
    console.error('Error during transcript analysis:', error);

    if (sampleId && mockAnalyses[sampleId]) {
      console.warn(`Ollama error/offline. Falling back to mock data for ${sampleId}`);
      return res.json({
        modelUsed: 'mock-fallback (ollama offline)',
        analysis: mockAnalyses[sampleId],
        isMock: true,
        offlineError: error.message
      });
    }

    res.status(500).json({
      error: 'An error occurred during analysis',
      details: error.message,
      isOffline: error.code === 'ECONNREFUSED' || error.message.includes('fetch failed')
    });
  }
});

app.listen(PORT, () => {
  console.log(`Trinethra Backend Server running on http://localhost:${PORT}`);
});

export default app;
