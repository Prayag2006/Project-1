import React, { useState, useEffect } from 'react';

const getApiUrl = (endpoint) => {
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const base = isLocalhost ? 'http://localhost:5000' : '';
  return `${base}${endpoint}`;
};

const highlightTranscriptText = (text, evidenceItems, activeHighlightId, setActiveHighlightId, setActiveTab) => {
  if (!evidenceItems || evidenceItems.length === 0) return text;
  

  const validEvidence = evidenceItems.filter(e => e.quote && e.quote.trim().length > 5);
  if (validEvidence.length === 0) return text;
  

  const sortedEvidence = [...validEvidence].sort((a, b) => b.quote.length - a.quote.length);
  
  const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  
  let tempText = text;
  const replacements = [];
  
  sortedEvidence.forEach((item, index) => {
    const quoteStr = item.quote.trim();
    const escaped = escapeRegExp(quoteStr);
    const regex = new RegExp(escaped, 'gi');
    const token = `__HIGHLIGHT_TOKEN_${index}__`;
    
    if (regex.test(tempText)) {
      tempText = tempText.replace(regex, token);
      replacements.push({ token, item });
    }
  });
  
  const parts = tempText.split(/(__HIGHLIGHT_TOKEN_\d+__)/g);
  
  return parts.map((part, index) => {
    const match = replacements.find(r => r.token === part);
    if (match) {
      const isSelected = activeHighlightId === match.item.id;
      return (
        <span 
          key={index} 
          className={`transcript-highlight ${match.item.signal} ${isSelected ? 'active-highlight' : ''}`}
          onClick={() => {
            setActiveHighlightId(match.item.id);
            setActiveTab('evidence');
            setTimeout(() => {
              const el = document.getElementById(match.item.id);
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }, 100);
          }}
          title={`Quote from Fellow Feedback. Signal: ${match.item.signal}`}
        >
          {match.item.quote}
        </span>
      );
    }
    return part;
  });
};

function App() {

  const [transcripts, setTranscripts] = useState([]);
  const [rubric, setRubric] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('llama3.2');
  const [ollamaOffline, setOllamaOffline] = useState(false);

  const [selectedTranscriptId, setSelectedTranscriptId] = useState('');
  const [transcriptText, setTranscriptText] = useState('');
  const [customModel, setCustomModel] = useState('llama3.2');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  const [reviewEvidence, setReviewEvidence] = useState([]);
  const [reviewKpis, setReviewKpis] = useState([]);
  const [reviewQuestions, setReviewQuestions] = useState([]);
  const [finalScore, setFinalScore] = useState(6);
  const [finalLabel, setFinalLabel] = useState('Reliable and Productive');
  const [finalJustification, setFinalJustification] = useState('');

  const [savedDrafts, setSavedDrafts] = useState([]);
  const [currentDraftId, setCurrentDraftId] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');
  const [survProcess, setSurvProcess] = useState(false);
  const [survIndependent, setSurvIndependent] = useState(false);
  const [survTomorrow, setSurvTomorrow] = useState(false);

  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [activeHighlightId, setActiveHighlightId] = useState(null);
  const [transcriptViewMode, setTranscriptViewMode] = useState('highlights');
  const [showPrintScript, setShowPrintScript] = useState(false);

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    fetchTranscripts();
    fetchRubric();
    fetchModels();
    fetchSavedDrafts();

    const interval = setInterval(fetchModels, 8000);
    return () => clearInterval(interval);
  }, []);

  const fetchTranscripts = async () => {
    try {
      const res = await fetch(getApiUrl('/api/transcripts'));
      if (res.ok) {
        const data = await res.json();
        setTranscripts(data.transcripts || []);
        if (data.transcripts && data.transcripts.length > 0) {
          handleSelectTranscript(data.transcripts[0].id, data.transcripts);
        }
      }
    } catch (e) {
      console.error('Failed to fetch transcripts:', e);
      setError('Could not connect to backend server. Make sure it is running on port 5000.');
    }
  };

  const fetchRubric = async () => {
    try {
      const res = await fetch(getApiUrl('/api/rubric'));
      if (res.ok) {
        const data = await res.json();
        setRubric(data);
      }
    } catch (e) {
      console.error('Failed to fetch rubric:', e);
    }
  };

  const fetchModels = async () => {
    try {
      const res = await fetch(getApiUrl('/api/models'));
      if (res.ok) {
        const data = await res.json();
        setAvailableModels(data.models || []);
        setOllamaOffline(!!data.offline);
        if (data.models && data.models.length > 0) {
          setSelectedModel(data.models[0]);
        }
      }
    } catch (e) {
      console.error('Failed to fetch Ollama models:', e);
      setOllamaOffline(true);
    }
  };

  const fetchSavedDrafts = async () => {
    try {
      const res = await fetch(getApiUrl('/api/assessments'));
      if (res.ok) {
        const data = await res.json();
        setSavedDrafts(data);
      }
    } catch (e) {
      console.error('Failed to fetch saved drafts:', e);
    }
  };

  const handleSaveDraft = async () => {
    if (!analysisResult) return;
    setSaveStatus('saving');
    
    const selectedTrans = transcripts.find(t => t.id === selectedTranscriptId);
    const fellowName = selectedTrans?.fellow.name || 'Custom Placement';
    const companyName = selectedTrans?.company.name || 'Custom Company';

    const draftData = {
      id: currentDraftId || `draft-${Date.now()}`,
      fellowName,
      companyName,
      transcriptId: selectedTranscriptId,
      transcriptText,
      finalScore,
      finalLabel,
      finalJustification,
      reviewEvidence,
      reviewKpis,
      reviewQuestions,
      analysisResult,
      survProcess,
      survIndependent,
      survTomorrow
    };

    try {
      const res = await fetch(getApiUrl('/api/assessments'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draftData)
      });
      if (res.ok) {
        const result = await res.json();
        setCurrentDraftId(result.assessment.id);
        setSaveStatus('success');
        fetchSavedDrafts();
        setTimeout(() => setSaveStatus(''), 3000);
      } else {
        setSaveStatus('error');
      }
    } catch (e) {
      console.error('Error saving draft:', e);
      setSaveStatus('error');
    }
  };

  const handleLoadDraft = (draft) => {
    setCurrentDraftId(draft.id);
    setSelectedTranscriptId(draft.transcriptId || '');
    setTranscriptText(draft.transcriptText || '');
    setFinalScore(draft.finalScore);
    setFinalLabel(draft.finalLabel);
    setFinalJustification(draft.finalJustification);
    setReviewEvidence(draft.reviewEvidence || []);
    setReviewKpis(draft.reviewKpis || []);
    setReviewQuestions(draft.reviewQuestions || []);
    setAnalysisResult(draft.analysisResult || {});
    setSurvProcess(!!draft.survProcess);
    setSurvIndependent(!!draft.survIndependent);
    setSurvTomorrow(!!draft.survTomorrow);
    setActiveTab('summary');
  };

  const handleDeleteDraft = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this draft?')) return;

    try {
      const res = await fetch(getApiUrl(`/api/assessments/${id}`), {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchSavedDrafts();
        if (currentDraftId === id) {
          setCurrentDraftId(null);
        }
      }
    } catch (e) {
      console.error('Error deleting draft:', e);
    }
  };

  const handleSelectTranscript = (id, list = transcripts) => {
    setSelectedTranscriptId(id);
    const selected = list.find(t => t.id === id);
    if (selected) {
      setTranscriptText(selected.transcript);
      setAnalysisResult(null);
      setError(null);
      setCurrentDraftId(null);
    }
  };

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);
    setAnalysisResult(null);
    setCurrentDraftId(null);
    setSurvProcess(false);
    setSurvIndependent(false);
    setSurvTomorrow(false);

    const modelName = ollamaOffline ? customModel : selectedModel;

    try {
      const res = await fetch(getApiUrl('/api/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: transcriptText,
          model: modelName
        })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.needPull) {
          throw new Error(`Model "${data.model}" is not installed on your system. Run 'ollama pull ${data.model}' in your terminal.`);
        }
        throw new Error(data.details || data.error || 'Server returned an error');
      }

      const analysis = data.analysis;
      setAnalysisResult(analysis);
      

      setFinalScore(analysis.score.value);
      setFinalLabel(analysis.score.label);
      setFinalJustification(analysis.score.justification);
      

      const mappedEvidence = (analysis.evidence || []).map((e, idx) => ({
        ...e,
        id: `ev-${idx}`,
        status: 'pending'
      }));
      setReviewEvidence(mappedEvidence);

      const mappedKpis = (analysis.kpiMapping || []).map((k, idx) => ({
        ...k,
        id: `kpi-${idx}`,
        status: 'accepted'
      }));
      setReviewKpis(mappedKpis);

      const mappedQuestions = (analysis.followUpQuestions || []).map((q, idx) => ({
        ...q,
        id: `q-${idx}`,
        status: 'pending'
      }));
      setReviewQuestions(mappedQuestions);

      setActiveTab('summary');

    } catch (e) {
      console.error(e);
      setError(e.message || 'An error occurred while communicating with backend.');
    } finally {
      setLoading(false);
    }
  };

  const getRubricLabel = (scoreVal) => {
    if (!rubric) return '';
    for (const band of rubric.rubric.bands) {
      const level = band.levels.find(l => l.score === scoreVal);
      if (level) return { label: level.label, band: band.band };
    }
    return { label: '', band: '' };
  };

  const handleScoreChange = (val) => {
    const scoreVal = parseInt(val, 10);
    setFinalScore(scoreVal);
    const meta = getRubricLabel(scoreVal);
    if (meta) {
      setFinalLabel(meta.label);
    }
  };

  const updateEvidenceStatus = (id, status) => {
    setReviewEvidence(prev => prev.map(e => e.id === id ? { ...e, status } : e));
  };

  const editEvidenceInterpretation = (id, text) => {
    setReviewEvidence(prev => prev.map(e => e.id === id ? { ...e, interpretation: text } : e));
  };

  const changeEvidenceSignal = (id, signal) => {
    setReviewEvidence(prev => prev.map(e => e.id === id ? { ...e, signal } : e));
  };

  const updateQuestionStatus = (id, status) => {
    setReviewQuestions(prev => prev.map(q => q.id === id ? { ...q, status } : q));
  };

  const editQuestionText = (id, text) => {
    setReviewQuestions(prev => prev.map(q => q.id === id ? { ...q, question: text } : q));
  };

  const handleAddKpi = () => {
    const kpiLabel = prompt('Enter KPI Name (e.g. Quality, TAT, Lead Generation):');
    if (!kpiLabel) return;
    const evidenceText = prompt('Enter evidence from transcript:');
    if (!evidenceText) return;
    const sysOrPers = confirm('Is this a systemized impact? (Click OK for System, Cancel for Personal)') ? 'system' : 'personal';

    const newKpi = {
      id: `kpi-${Date.now()}`,
      kpi: kpiLabel,
      evidence: evidenceText,
      systemOrPersonal: sysOrPers,
      status: 'accepted'
    };

    setReviewKpis(prev => [...prev, newKpi]);
  };

  const handleAddEvidence = () => {
    const quote = prompt('Enter exact quote from transcript:');
    if (!quote) return;
    const signal = prompt('Enter signal ("positive", "negative", or "neutral"):')?.toLowerCase().trim();
    if (!['positive', 'negative', 'neutral'].includes(signal)) {
      alert('Invalid signal! Please use positive, negative, or neutral.');
      return;
    }
    const dimension = prompt('Enter dimension ("execution", "systems_building", "kpi_impact", "change_management"):')?.toLowerCase().trim();
    if (!['execution', 'systems_building', 'kpi_impact', 'change_management'].includes(dimension)) {
      alert('Invalid dimension! Please use execution, systems_building, kpi_impact, or change_management.');
      return;
    }
    const interpretation = prompt('Enter systems/psychological interpretation of this evidence:');

    const newEv = {
      id: `ev-manual-${Date.now()}`,
      quote,
      signal,
      dimension,
      interpretation: interpretation || '',
      status: 'accepted'
    };

    setReviewEvidence(prev => [newEv, ...prev]);
  };

  const handleAddGap = () => {
    const dimension = prompt('Enter gap dimension ("execution", "systems_building", "kpi_impact", "change_management"):')?.toLowerCase().trim();
    if (!['execution', 'systems_building', 'kpi_impact', 'change_management'].includes(dimension)) {
      alert('Invalid dimension! Please use execution, systems_building, kpi_impact, or change_management.');
      return;
    }
    const detail = prompt('Enter gap detail (what information was lacking from the supervisor):');
    if (!detail) return;

    const newGap = {
      dimension,
      detail
    };

    setAnalysisResult(prev => ({
      ...prev,
      gaps: [...(prev.gaps || []), newGap]
    }));
  };

  const handleAddQuestion = () => {
    const question = prompt('Enter follow-up question text:');
    if (!question) return;
    const targetGap = prompt('Enter target gap dimension ("execution", "systems_building", "kpi_impact", "change_management"):')?.toLowerCase().trim();
    if (!['execution', 'systems_building', 'kpi_impact', 'change_management'].includes(targetGap)) {
      alert('Invalid dimension! Please use execution, systems_building, kpi_impact, or change_management.');
      return;
    }
    const lookingFor = prompt('Enter what the intern should listen for in the response:');

    const newQ = {
      id: `q-manual-${Date.now()}`,
      question,
      targetGap,
      lookingFor: lookingFor || '',
      status: 'accepted'
    };

    setReviewQuestions(prev => [newQ, ...prev]);
  };

  const removeKpi = (id) => {
    setReviewKpis(prev => prev.filter(k => k.id !== id));
  };

  const exportReport = (format) => {
    if (!analysisResult) return;

    const acceptedEvidence = reviewEvidence.filter(e => e.status === 'accepted');
    const acceptedQuestions = reviewQuestions.filter(q => q.status === 'accepted');

    const reportData = {
      score: {
        value: finalScore,
        label: finalLabel,
        band: getRubricLabel(finalScore).band,
        justification: finalJustification
      },
      evidence: acceptedEvidence,
      kpiMapping: reviewKpis,
      gaps: analysisResult.gaps,
      followUpQuestions: acceptedQuestions
    };

    if (format === 'json') {
      const jsonStr = JSON.stringify(reportData, null, 2);
      downloadFile(jsonStr, `Trinethra_Assessment_${Date.now()}.json`, 'application/json');
    } else {

      const markdown = `
# Trinethra Supervisor Feedback Assessment
**Fellow Name**: ${transcripts.find(t => t.id === selectedTranscriptId)?.fellow.name || 'N/A'}
**Company**: ${transcripts.find(t => t.id === selectedTranscriptId)?.company.name || 'N/A'}
**Date of Assessment**: ${new Date().toLocaleDateString()}

## Scoring Summary
*   **Suggested Score**: ${finalScore}/10 (${finalLabel})
*   **Performance Band**: ${getRubricLabel(finalScore).band}

### Justification
${finalJustification}

---

## Behavioral Evidence Extracted
${acceptedEvidence.map(e => `
- **Quote**: "${e.quote}"
  - **Signal**: ${e.signal.toUpperCase()} | **Dimension**: ${e.dimension}
  - **Intern Interpretation**: ${e.interpretation}
`).join('\n')}

---

## Business KPI Mapping
${reviewKpis.map(k => `
- **KPI**: ${k.kpi} (${k.systemOrPersonal.toUpperCase()} IMPACT)
  - **Evidence**: ${k.evidence}
`).join('\n')}

---

## Gap Analysis (Reasoning about Absence)
${(analysisResult.gaps || []).map(g => `
- **Dimension**: ${g.dimension}
  - **Details**: ${g.detail}
`).join('\n')}

---

## Suggested Follow-up Questions (Next Call)
${acceptedQuestions.map(q => `
- **Question**: ${q.question}
  - **Target Gap**: ${q.targetGap}
  - **Listen For**: ${q.lookingFor}
`).join('\n')}
      `.trim();
      
      downloadFile(markdown, `Trinethra_Assessment_${Date.now()}.md`, 'text/markdown');
    }
  };

  const downloadFile = (content, fileName, contentType) => {
    const a = document.createElement('a');
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="app-container">
      {}
      <header className="header">
        <div className="header-title-section">
          <h1 className="header-logo">Trinethra</h1>
          <span className="header-badge">Supervisor Feedback Analyzer</span>
        </div>
        <div className="header-controls">
          <button 
            className="theme-switch-btn" 
            onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            style={{ marginRight: '8px' }}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {ollamaOffline ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="status-indicator">
                <span className="status-dot offline"></span>
                <span className="status-text" style={{ color: 'var(--color-negative)' }}>Ollama Offline</span>
              </div>
              <input 
                type="text" 
                className="text-input" 
                value={customModel} 
                onChange={(e) => setCustomModel(e.target.value)} 
                placeholder="Model Name" 
                style={{ width: '120px', padding: '6px 10px', fontSize: '0.8rem' }}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="status-indicator">
                <span className={`status-dot ${availableModels.length > 0 ? 'online' : 'loading-pulse'}`}></span>
                <span className="status-text">
                  {availableModels.length > 0 ? 'Ollama Online' : 'Pulling llama3.2...'}
                </span>
              </div>
              <div className="select-wrapper" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px', marginBottom: 0 }}>
                <span className="label" style={{ whiteSpace: 'nowrap' }}>Ollama Model:</span>
                <select 
                  className="select-input" 
                  value={selectedModel} 
                  onChange={(e) => setSelectedModel(e.target.value)}
                  style={{ width: '180px', padding: '6px 12px', fontSize: '0.85rem' }}
                >
                  {availableModels.length > 0 ? (
                    availableModels.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))
                  ) : (
                    <>
                      <option value="llama3.2">llama3.2 (Pulling...)</option>
                      <option value="qwen2.5:0.5b">qwen2.5:0.5b (Fallback)</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          )}
        </div>
      </header>

      {}
      <div className="main-content">
        {}
        <div className="workspace-left">
          <div className="panel-header">
            <h2 className="panel-title">Supervisor Transcript</h2>
            {transcripts.length > 0 && (
              <select 
                className="select-input" 
                value={selectedTranscriptId} 
                onChange={(e) => handleSelectTranscript(e.target.value)}
                style={{ width: '220px', padding: '6px 10px', fontSize: '0.85rem' }}
              >
                {transcripts.map(t => (
                  <option key={t.id} value={t.id}>{t.fellow.name} ({t.company.name})</option>
                ))}
              </select>
            )}
          </div>
          <div className="panel-body">
            {selectedTranscriptId && (
              <div className="card" style={{ padding: '16px' }}>
                <h3 className="label" style={{ marginBottom: '8px' }}>Fellow Placement Metadata</h3>
                <div className="meta-grid">
                  <div className="meta-item">
                    <span className="label">Fellow Name</span>
                    <span className="meta-value">{transcripts.find(t => t.id === selectedTranscriptId)?.fellow.name}</span>
                  </div>
                  <div className="meta-item">
                    <span className="label">Tenure</span>
                    <span className="meta-value">{transcripts.find(t => t.id === selectedTranscriptId)?.fellow.tenure}</span>
                  </div>
                  <div className="meta-item">
                    <span className="label">Company</span>
                    <span className="meta-value">{transcripts.find(t => t.id === selectedTranscriptId)?.company.name}</span>
                  </div>
                  <div className="meta-item">
                    <span className="label">Supervisor</span>
                    <span className="meta-value">{transcripts.find(t => t.id === selectedTranscriptId)?.supervisor.name}</span>
                  </div>
                </div>
              </div>
            )}
            <div className="transcript-display-container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div className="switch-mode-container">
                <span className="label">Feedback Transcript</span>
                {analysisResult && (
                  <div className="toggle-switch-pill">
                    <button 
                      className={`toggle-switch-btn ${transcriptViewMode === 'highlights' ? 'active' : ''}`}
                      onClick={() => setTranscriptViewMode('highlights')}
                    >
                      Highlights
                    </button>
                    <button 
                      className={`toggle-switch-btn ${transcriptViewMode === 'edit' ? 'active' : ''}`}
                      onClick={() => setTranscriptViewMode('edit')}
                    >
                      Raw Edit
                    </button>
                  </div>
                )}
              </div>
              {analysisResult && transcriptViewMode === 'highlights' ? (
                <div className="transcript-formatted-view" style={{ flex: 1 }}>
                  {highlightTranscriptText(transcriptText, reviewEvidence, activeHighlightId, setActiveHighlightId, setActiveTab)}
                </div>
              ) : (
                <textarea 
                  className="textarea-input" 
                  value={transcriptText} 
                  onChange={(e) => setTranscriptText(e.target.value)}
                  placeholder="Paste the transcription text here..."
                  style={{ flex: 1, minHeight: '300px' }}
                ></textarea>
              )}
            </div>
            <button 
              className="btn btn-primary" 
              onClick={runAnalysis} 
              disabled={loading || !transcriptText.trim()}
              style={{ width: '100%' }}
            >
              {loading ? (
                <>
                  <div className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }}></div>
                  Analyzing Transcript...
                </>
              ) : (
                'Run AI Analysis'
              )}
            </button>
          </div>
        </div>

        {}
        <div className="workspace-right">
          {error && (
            <div style={{ padding: '24px' }}>
              <div className="alert alert-error">
                <strong>Error: </strong> {error}
              </div>
            </div>
          )}

          {loading && (
            <div className="loading-container">
              <div className="spinner"></div>
              <h3 style={{ fontFamily: 'var(--font-title)' }}>Running local LLM diagnostics...</h3>
              <p className="label">This takes 10-30 seconds depending on your machine speed</p>
            </div>
          )}

          {!loading && (
            <>
              {}
              <div className="tabs">
                <button className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
                  📈 Dashboard
                </button>
                <button className={`tab ${activeTab === 'summary' ? 'active' : ''}`} onClick={() => { if (analysisResult) setActiveTab('summary'); }} style={{ opacity: analysisResult ? 1 : 0.5, cursor: analysisResult ? 'pointer' : 'not-allowed' }}>
                  📋 Summary & Score
                </button>
                <button className={`tab ${activeTab === 'evidence' ? 'active' : ''}`} onClick={() => { if (analysisResult) setActiveTab('evidence'); }} style={{ opacity: analysisResult ? 1 : 0.5, cursor: analysisResult ? 'pointer' : 'not-allowed' }}>
                  🔍 Evidence Review {analysisResult ? `(${reviewEvidence.filter(e => e.status === 'accepted').length}/${reviewEvidence.length})` : ''}
                </button>
                <button className={`tab ${activeTab === 'kpis' ? 'active' : ''}`} onClick={() => { if (analysisResult) setActiveTab('kpis'); }} style={{ opacity: analysisResult ? 1 : 0.5, cursor: analysisResult ? 'pointer' : 'not-allowed' }}>
                  📊 KPIs & Gaps
                </button>
                <button className={`tab ${activeTab === 'questions' ? 'active' : ''}`} onClick={() => { if (analysisResult) setActiveTab('questions'); }} style={{ opacity: analysisResult ? 1 : 0.5, cursor: analysisResult ? 'pointer' : 'not-allowed' }}>
                  ❓ Questions Guide
                </button>
              </div>

              {}
              <div className="panel-body" style={{ overflowY: 'auto' }}>
                
                {}
                {activeTab === 'dashboard' && (
                  <div className="dashboard-container">
                    <h3 className="panel-title" style={{ marginBottom: '4px' }}>Executive Performance Analytics</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                      Overall metrics aggregated across all finalized supervisor assessments.
                    </p>

                    {}
                    <div className="dashboard-stats-grid">
                      <div className="stat-card">
                        <span className="stat-value">{savedDrafts.length}</span>
                        <span className="stat-label">Fellows Assessed</span>
                      </div>
                      <div className="stat-card">
                        <span className="stat-value">
                          {savedDrafts.length > 0
                            ? (savedDrafts.reduce((acc, d) => acc + d.finalScore, 0) / savedDrafts.length).toFixed(1)
                            : '0.0'}
                        </span>
                        <span className="stat-label">Average Rubric Score</span>
                      </div>
                      <div className="stat-card">
                        <span className="stat-value">
                          {savedDrafts.filter(d => d.finalScore >= 7).length}
                        </span>
                        <span className="stat-label">Proactive problem solvers (7+)</span>
                      </div>
                    </div>

                    <div className="dashboard-sections-grid">
                      {}
                      <div className="dashboard-table-card">
                        <h4 className="label" style={{ color: 'white', marginBottom: '8px' }}>Finalized & Saved Assessments</h4>
                        {savedDrafts.length === 0 ? (
                          <div className="empty-state" style={{ height: '180px' }}>
                            <p>No saved assessments found. Paste a transcript on the left and run analysis to get started.</p>
                          </div>
                        ) : (
                          <div style={{ overflowX: 'auto' }}>
                            <table className="dashboard-table">
                              <thead>
                                <tr>
                                  <th>Fellow Name</th>
                                  <th>Company</th>
                                  <th>Score</th>
                                  <th>Last Updated</th>
                                  <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {savedDrafts.map(d => (
                                  <tr key={d.id} onClick={() => handleLoadDraft(d)} style={{ cursor: 'pointer' }}>
                                    <td><strong>{d.fellowName}</strong></td>
                                    <td>{d.companyName}</td>
                                    <td>
                                      <span className={`badge badge-${d.finalScore >= 7 ? 'positive' : d.finalScore >= 4 ? 'neutral' : 'negative'}`}>
                                        {d.finalScore}/10
                                      </span>
                                    </td>
                                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                      {new Date(d.updatedAt).toLocaleDateString()}
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                      <button 
                                        className="action-btn" 
                                        style={{ marginRight: '8px' }}
                                        onClick={(e) => { e.stopPropagation(); handleLoadDraft(d); }}
                                      >
                                        Load
                                      </button>
                                      <button 
                                        className="action-btn" 
                                        style={{ color: 'var(--color-negative)', borderColor: 'var(--border-negative)' }}
                                        onClick={(e) => handleDeleteDraft(d.id, e)}
                                      >
                                        Delete
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {}
                      <div className="dashboard-table-card">
                        <h4 className="label" style={{ color: 'white', marginBottom: '8px' }}>KPI Impact Frequency</h4>
                        {savedDrafts.length === 0 ? (
                          <div className="empty-state" style={{ height: '180px' }}>
                            <p>No KPI mappings recorded yet.</p>
                          </div>
                        ) : (
                          <div className="kpi-dist-bar">
                            {Object.entries(
                              savedDrafts.reduce((acc, d) => {
                                (d.reviewKpis || []).forEach(k => {
                                  acc[k.kpi] = (acc[k.kpi] || 0) + 1;
                                });
                                return acc;
                              }, {})
                            ).map(([kpiName, count]) => {
                              const percentage = (count / savedDrafts.length) * 100;
                              return (
                                <div key={kpiName} className="kpi-progress-row">
                                  <div className="kpi-progress-header">
                                    <span>{kpiName}</span>
                                    <strong>{count} {count === 1 ? 'placement' : 'placements'}</strong>
                                  </div>
                                  <div className="kpi-progress-bar-bg">
                                    <div 
                                      className="kpi-progress-bar-fill" 
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {}
                {activeTab !== 'dashboard' && !analysisResult && (
                  <div className="empty-state">
                    <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', color: 'white' }}>No Analysis Loaded</h3>
                    <p>Paste a transcript on the left and click "Run AI Analysis" or load a past draft from the "Saved History" table in the Dashboard.</p>
                  </div>
                )}

                {}
                {analysisResult && activeTab === 'summary' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {}
                    <div className="alert alert-warning">
                      <span>⚠️</span>
                      <div>
                        <strong>Intern Notice</strong>: The AI provides a starting draft. Factor in supervisor biases (e.g. Helpfulness vs. Systems building) before finalizing the score.
                      </div>
                    </div>

                    {}
                    <div className="card">
                      <div className="score-dashboard">
                        <div className="score-display-wrapper">
                          <div className="score-number-big">
                            {finalScore} <span className="score-max">/10</span>
                          </div>
                          <div className="score-meta">
                            <div className="score-label-badge">{finalLabel}</div>
                            <div className="score-band">{getRubricLabel(finalScore).band}</div>
                          </div>
                        </div>

                        {}
                        <div style={{ position: 'relative' }}>
                          <div className="score-visualizer-bar">
                            <div 
                              className="score-visualizer-marker" 
                              style={{ left: `${(finalScore - 1) * 11.1}%` }}
                            ></div>
                            <div className="score-boundary-line"></div>
                            <div className="score-boundary-label">Boundary (6 vs 7)</div>
                          </div>
                        </div>
                        
                        <div className="select-wrapper">
                          <span className="label">Adjust Rubric Score</span>
                          <input 
                            type="range" 
                            min="1" 
                            max="10" 
                            value={finalScore} 
                            onChange={(e) => handleScoreChange(e.target.value)} 
                            className="score-slider"
                            style={{ cursor: 'pointer' }}
                          />
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            <span>1 - Disengaged</span>
                            <span>6 - Executors</span>
                            <span>7 - Identifiers</span>
                            <span>10 - Flawless Systems</span>
                          </div>
                        </div>

                        {}
                        <div className="survivability-widget" style={{ marginTop: '16px', borderTop: '1px dashed var(--border-light)', paddingTop: '16px' }}>
                          <span className="label" style={{ marginBottom: '8px', display: 'block' }}>Survivability Test Checklist</span>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer', color: 'white' }}>
                              <input 
                                type="checkbox" 
                                checked={survProcess} 
                                onChange={(e) => setSurvProcess(e.target.checked)} 
                                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                              />
                              Fellow created a Process, SOP, Tracker, or Tool.
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer', color: 'white' }}>
                              <input 
                                type="checkbox" 
                                checked={survIndependent} 
                                onChange={(e) => setSurvIndependent(e.target.checked)} 
                                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                              />
                              The floor team uses it independently of the Fellow.
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', cursor: 'pointer', color: 'white' }}>
                              <input 
                                type="checkbox" 
                                checked={survTomorrow} 
                                onChange={(e) => setSurvTomorrow(e.target.checked)} 
                                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                              />
                              System would survive if the Fellow left tomorrow.
                            </label>
                          </div>
                          
                          {}
                          {(!survProcess || !survIndependent || !survTomorrow) && finalScore >= 7 && (
                            <div className="alert alert-warning" style={{ marginTop: '12px', padding: '10px 14px', fontSize: '0.8rem', marginBottom: '0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>⚠️</span>
                              <div>
                                <strong>Score Cap Triggered</strong>: Rubric caps score at 6 (Reliable Executor) since systems building criteria are not fully met (Survivability Test failed).
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {}
                    <div className="card">
                      <h3 className="panel-title" style={{ marginBottom: '12px' }}>Intern Justification</h3>
                      <textarea
                        className="textarea-input"
                        value={finalJustification}
                        onChange={(e) => setFinalJustification(e.target.value)}
                        style={{ minHeight: '150px' }}
                        placeholder="Write the explanation for the score..."
                      ></textarea>
                    </div>

                    {}
                    {analysisResult.detectedBiases && analysisResult.detectedBiases.length > 0 && (
                      <div className="card" style={{ borderLeft: '4px solid var(--color-neutral)' }}>
                        <h3 className="panel-title" style={{ marginBottom: '12px', color: 'var(--color-neutral)' }}>Detected Supervisor Biases</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {analysisResult.detectedBiases.map((b, i) => (
                            <div key={i} style={{ fontSize: '0.9rem' }}>
                              <strong style={{ color: 'white' }}>{b.bias}</strong>: {b.description}
                              <div style={{ fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                Evidence: "{b.evidence}"
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {}
                    <div style={{ display: 'flex', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                      <button className="btn btn-primary" onClick={() => exportReport('md')}>
                        Export Markdown Summary
                      </button>
                      <button className="btn btn-secondary" onClick={() => exportReport('json')}>
                        Export JSON Data
                      </button>
                      <button 
                        className={`btn ${saveStatus === 'success' ? 'btn-success' : 'btn-secondary'}`} 
                        onClick={handleSaveDraft} 
                        disabled={saveStatus === 'saving'}
                        style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'success' ? '✓ Saved!' : 'Save Draft'}
                      </button>
                    </div>
                  </div>
                )}

                {}
                {activeTab === 'evidence' && (
                  <div className="evidence-list">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <h3 className="panel-title" style={{ margin: 0 }}>Behavioral Evidence</h3>
                      <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={handleAddEvidence}>
                        + Add Evidence Card
                      </button>
                    </div>
                    <div className="review-stats">
                      <div className="review-stat-item"><span className="stat-dot accepted"></span> Accepted ({reviewEvidence.filter(e => e.status === 'accepted').length})</div>
                      <div className="review-stat-item"><span className="stat-dot rejected"></span> Rejected ({reviewEvidence.filter(e => e.status === 'rejected').length})</div>
                      <div className="review-stat-item"><span className="stat-dot pending"></span> Unreviewed ({reviewEvidence.filter(e => e.status === 'pending').length})</div>
                    </div>
                    {reviewEvidence.map(e => (
                      <div 
                        key={e.id} 
                        id={e.id} 
                        className={`card evidence-card ${e.signal} ${e.status} ${activeHighlightId === e.id ? 'active-highlight-card' : ''}`}
                        onClick={() => setActiveHighlightId(e.id)}
                      >
                        <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <span className={`badge badge-${e.signal}`}>{e.signal}</span>
                          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>{e.dimension.replace('_', ' ')}</span>
                        </div>
                        
                        <div style={{ marginTop: '12px' }}>
                          <span className="label">Quote:</span>
                          <textarea 
                            className="editable-input quote-text" 
                            value={e.quote} 
                            onChange={(event) => setReviewEvidence(prev => prev.map(item => item.id === e.id ? { ...item, quote: event.target.value } : item))}
                            style={{ fontStyle: 'italic', color: 'var(--text-main)', marginBottom: '8px', minHeight: '60px', resize: 'vertical' }}
                          />
                        </div>

                        <div style={{ marginTop: '8px' }}>
                          <span className="label">Intern Analysis & Interpretation:</span>
                          <textarea
                            className="textarea-input"
                            value={e.interpretation}
                            onChange={(event) => editEvidenceInterpretation(e.id, event.target.value)}
                            style={{ minHeight: '60px', padding: '8px', fontSize: '0.85rem', marginTop: '4px' }}
                          ></textarea>
                        </div>

                        <div className="evidence-meta">
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <span className="label">Change Signal:</span>
                            <button className={`action-btn ${e.signal === 'positive' ? 'badge-positive' : ''}`} onClick={() => changeEvidenceSignal(e.id, 'positive')}>Pos</button>
                            <button className={`action-btn ${e.signal === 'negative' ? 'badge-negative' : ''}`} onClick={() => changeEvidenceSignal(e.id, 'negative')}>Neg</button>
                            <button className={`action-btn ${e.signal === 'neutral' ? 'badge-neutral' : ''}`} onClick={() => changeEvidenceSignal(e.id, 'neutral')}>Neu</button>
                          </div>
                          
                          <div className="evidence-actions">
                            <button 
                              className={`action-btn ${e.status === 'accepted' ? 'active-accept' : ''}`} 
                              onClick={() => updateEvidenceStatus(e.id, 'accepted')}
                            >
                              Accept
                            </button>
                            <button 
                              className={`action-btn ${e.status === 'rejected' ? 'active-reject' : ''}`} 
                              onClick={() => updateEvidenceStatus(e.id, 'rejected')}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {}
                {activeTab === 'kpis' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h3 className="panel-title">KPI Impact Mapping</h3>
                        <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={handleAddKpi}>
                          + Add KPI Map
                        </button>
                      </div>
                      <div className="kpi-grid">
                        {reviewKpis.map(k => (
                          <div key={k.id} className="card kpi-card">
                            <div className="kpi-title-row">
                              <span className="kpi-label">{k.kpi}</span>
                              <span className={`kpi-impact-type ${k.systemOrPersonal}`}>{k.systemOrPersonal}</span>
                            </div>
                            <span className="kpi-evidence">{k.evidence}</span>
                            <button 
                              className="action-btn" 
                              style={{ alignSelf: 'flex-end', color: 'var(--color-negative)', borderColor: 'var(--border-negative)', fontSize: '0.75rem', marginTop: '4px' }}
                              onClick={() => removeKpi(k.id)}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {}
                    <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <h3 className="panel-title" style={{ margin: 0 }}>Gap Analysis (Absence of Evidence)</h3>
                        <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={handleAddGap}>
                          + Add Gap Card
                        </button>
                      </div>
                      {analysisResult.gaps && analysisResult.gaps.map((g, i) => (
                        <div key={i} className="gap-item">
                          <span className="gap-dimension-label">{g.dimension.replace('_', ' ')}</span>
                          <span className="gap-detail">{g.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {}
                {activeTab === 'questions' && (
                  <div className="evidence-list">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <h3 className="panel-title">Suggested Next Interview Questions</h3>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={handleAddQuestion}>
                          + Add Question
                        </button>
                        <button 
                          className="btn btn-secondary" 
                          onClick={() => setShowPrintScript(prev => !prev)}
                          style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                        >
                          {showPrintScript ? 'Hide Call Guide' : '🖨️ Open Call Guide'}
                        </button>
                      </div>
                    </div>

                    {showPrintScript ? (
                      <div className="script-guide-box">
                        <div className="script-guide-header">
                          <span className="script-guide-title">Psychology Intern Call Guide & Script</span>
                          <button className="action-btn" onClick={() => window.print()}>Print / Save PDF</button>
                        </div>
                        <p className="script-instruction">
                          Use the script below for the next follow-up call with the supervisor. These questions are tailored to fill the information gaps identified in the previous transcript analysis.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                          <div className="script-question-item">
                            <span className="label">Introduction Script</span>
                            <div className="script-q-text">
                              "Hi Mr./Mrs. {transcripts.find(t => t.id === selectedTranscriptId)?.supervisor.name || '[Supervisor Name]'}, this is [Your Name] calling from DeepThought. Thank you for your time on our last call. I wanted to follow up on a few quick details regarding our Fellow, {transcripts.find(t => t.id === selectedTranscriptId)?.fellow.name || '[Fellow Name]'}'s work..."
                            </div>
                          </div>
                          
                          {reviewQuestions.filter(q => q.status === 'accepted').length === 0 ? (
                            <div className="alert alert-info" style={{ margin: 0 }}>
                              No questions have been added to the call script yet. Click "Add to Next Call script" on the cards below to build your script.
                            </div>
                          ) : (
                            reviewQuestions.filter(q => q.status === 'accepted').map((q, idx) => (
                              <div key={q.id} className="script-question-item">
                                <span className="label">Question {idx + 1} (Focus: {q.targetGap.replace('_', ' ')})</span>
                                <div className="script-q-text">{q.question}</div>
                                <div className="script-listen-block">
                                  <strong>Listen For (Intern Guidance):</strong> {q.lookingFor}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ) : (
                      reviewQuestions.map(q => (
                        <div key={q.id} className={`card question-card ${q.status}`}>
                          <div className="question-header">
                            <textarea 
                              className="editable-input question-text" 
                              value={q.question} 
                              onChange={(event) => editQuestionText(q.id, event.target.value)}
                              style={{ fontWeight: '600', minHeight: '40px', width: '100%', color: 'var(--text-main)' }}
                            />
                          </div>
                          <div style={{ fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            <strong>Target Gap</strong>: {q.targetGap.replace('_', ' ')}
                          </div>
                          <div className="question-meta">
                            <strong>Listen for:</strong> {q.lookingFor}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                            <button 
                              className={`action-btn ${q.status === 'accepted' ? 'active-accept' : ''}`}
                              onClick={() => updateQuestionStatus(q.id, 'accepted')}
                            >
                              Add to Next Call script
                            </button>
                            <button 
                              className={`action-btn ${q.status === 'rejected' ? 'active-reject' : ''}`}
                              onClick={() => updateQuestionStatus(q.id, 'rejected')}
                            >
                              Ignore
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
