
export function generateAnalysisPrompt(transcript, rubricData) {

  const rubricStr = JSON.stringify(rubricData.rubric, null, 2);
  const dimensionsStr = JSON.stringify(rubricData.assessmentDimensions, null, 2);
  const kpisStr = JSON.stringify(rubricData.kpis, null, 2);

  return `
You are an expert Organizational Psychologist and a senior Technical Program Manager at DeepThought.
Your role is to help psychology interns analyze interview transcripts of client supervisors discussing the performance of "DeepThought operating Fellows."

Here is the context about DeepThought Fellows:
- Fellows are placed inside client factories/offices for 3-6 months.
- Layer 1 (Execution): Everyday visible work (presence, coordinates, tracks output, data entry, reports).
- Layer 2 (Systems Building): Build SOPs, trackers, structures that continue running after the Fellow leaves.
- The Survivability Test: If the Fellow left tomorrow, would the systems they built keep running? If yes → systems building. If no → task execution only.

---
Here is the official 1-10 Rubric:
${rubricStr}

---
Here are the 4 Assessment Dimensions to evaluate (and look for gaps in):
${dimensionsStr}

---
Here are the 8 Business KPIs to map outcomes to:
${kpisStr}

---
IMPORTANT SCORING GUIDANCE (To avoid typical traps):
1. THE 6 VS 7 BOUNDARY (Initiative Direction):
   - Score 6 (Reliable and Productive): High trust, executes everything given. "I give a task and forget it." Initiative is within the assigned scope.
   - Score 7 (Problem Identifier): Proactively spots patterns/challenges. "She noticed rejection goes up on Mondays and tracked why." Expands scope.
   - If there is NO evidence of independent problem identification or systems building, the Fellow CANNOT score above 6, no matter how glowing the supervisor is.

2. DETECT SUPERVISOR BIASES:
   - Helpfulness Bias: Supervisor is happy because the Fellow is absorbing their personal workload (e.g. taking their calls, doing another manager's work). This is task absorption (Score 5-6), NOT systems building.
   - Presence Bias: Supervisor rates the Fellow higher for "always being on the floor" and rates them lower for "sitting at the computer," even if they are building high-value trackers.
   - Halo/Horn Effect: Rating the entire term based on one heroic event or one bad mistake.
   - Recency Bias: Focus on the last few days rather than the whole term.

---
TASK:
Analyze the following supervisor transcript and produce a structured JSON object.

Transcript to analyze:
"""
${transcript}
"""

---
JSON Schema to output:
You MUST output ONLY a JSON object matching this schema. Do not add any conversational text before or after the JSON.
{
  "score": {
    "value": number (1-10),
    "label": "string (matching the rubric label for this score)",
    "band": "string (matching the rubric band name: 'Need Attention', 'Productivity', or 'Performance')",
    "justification": "string (one-paragraph explanation of the score, explicitly addressing the 6 vs 7 boundary, the survivability test, and why it is placed in this band)",
    "confidence": "string ('low' | 'medium' | 'high')"
  },
  "evidence": [
    {
      "quote": "string (exact quote from transcript)",
      "signal": "string ('positive' | 'negative' | 'neutral')",
      "dimension": "string ('execution' | 'systems_building' | 'kpi_impact' | 'change_management')",
      "interpretation": "string (psychological/systems analysis of what this quote actually reveals about the Fellow's work, factoring in biases)"
    }
  ],
  "kpiMapping": [
    {
      "kpi": "string (must match one of the 8 KPI labels)",
      "evidence": "string (how the transcript indicates this KPI was affected)",
      "systemOrPersonal": "string ('system' | 'personal' - is the impact due to a system they built, or the Fellow doing it personally?)"
    }
  ],
  "gaps": [
    {
      "dimension": "string ('execution' | 'systems_building' | 'kpi_impact' | 'change_management')",
      "detail": "string (what was NOT mentioned in the transcript about this dimension. Focus on reasoning about absence)"
    }
  ],
  "followUpQuestions": [
    {
      "question": "string (3-5 highly targeted questions for the next call to dig into the gaps. Do not ask generic questions; reference details from this transcript)",
      "targetGap": "string ('execution' | 'systems_building' | 'kpi_impact' | 'change_management')",
      "lookingFor": "string (what specific signal the intern should listen for in the supervisor's answer)"
    }
  ],
  "detectedBiases": [
    {
      "bias": "string (e.g. 'Helpfulness Bias', 'Presence Bias')",
      "evidence": "string (quote or description from transcript indicating this bias)",
      "description": "string (explanation of how this bias might be masking the Fellow's actual performance)"
    }
  ]
}
`;
}
