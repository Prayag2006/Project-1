# Supervisor Feedback Analyzer (Trinethra Module)
### DeepThought — Software Developer Internship Assignment

Trinethra ("Three Eyes" in Sanskrit) is the management and supervisory layer of PDGMS. This tool is an AI-assisted web application that helps DeepThought's internal team (TPMs, HR, and psychology interns) process supervisor feedback transcripts. It takes a transcript, runs it through a local LLM via Ollama, and produces a structured analysis that the intern can review, edit, and export—reducing manual analysis time from **45-60 minutes** to **under 10 minutes**.

---

## Architecture Overview

```mermaid
graph TD
    A[Browser / React Frontend] <-->|HTTP JSON API| B[Express Backend Server]
    B <-->|HTTP POST JSON| C[Local Ollama API :11434]
    C <-->|Local Inference| D[Llama 3.2 3B Model]
    B -->|Read| E[rubric.json]
    B -->|Read| F[sample-transcripts.json]
```

- **Frontend**: Built with **React + Vite** and **Vanilla CSS**. Designed for high usability, readability, and interaction, ensuring interns can easily review and edit the draft recommendations.
- **Backend**: Built with **Node.js + Express**. It manages file reading, formats system prompts dynamically, queries Ollama, and guarantees structured output using Ollama's JSON mode and regex fallback parsing.
- **LLM Layer**: Run locally using **Ollama** on port `11434`.

---

## Setup & Running Instructions

### Prerequisites
Ensure you have the following installed:
1. **Node.js** (v18 or higher recommended)
2. **Ollama** running locally (if you don't have it, download from [ollama.com](https://ollama.com))

### 1. Model Setup
Pull the `llama3.2` model (or `mistral`):
```bash
ollama pull llama3.2
```

### 2. Application Setup
You can install all dependencies and start the app with our unified startup script, or run it manually.

#### Option A: Unified Startup (Recommended)
Double-click the `start.bat` file in the root folder, or run:
```bash
# This will install backend and frontend packages and launch both servers
./start.bat
```

#### Option B: Manual Startup
If you want to run the servers manually in separate terminals:

**Start the Backend**:
```bash
cd backend
npm install
npm start
# Server starts on http://localhost:5000
```

**Start the Frontend**:
```bash
cd frontend
npm install
npm run dev
# Vite dev server starts on http://localhost:5173
```

---

## Model Selection

We selected the **Llama 3.2 (3B)** model. 
*   **Why?**: It is small enough to run fast on standard development laptops (under 10–30 seconds per transcript), has strong multilingual understanding (allowing it to interpret floor transcripts that contain mixed English/Hindi/Marathi words), and supports native JSON output mode (`format: 'json'`), ensuring highly reliable structured data.

---

## Selected Design Challenges

We selected and implemented solutions for the following **three** design challenges:

### Challenge 2: Structured Output Reliability
*   **Problem**: Local LLMs sometimes truncate JSON, append conversational prefixes/suffixes, or output broken syntax.
*   **Solution**:
    1.  **Strict JSON Mode**: We enable Ollama's native JSON mode by sending `"format": "json"` in the API request, which forces the model to constrain its output tokens to valid JSON matching our schema.
    2.  **Regex Extractor Fallback**: If the output contains any surrounding text (e.g. "Here is the JSON..."), our backend uses a regex matcher (`/\{[\s\S]*\}/`) to pull only the raw JSON block before parsing.
    3.  **Partial/Error Graceful States**: If parsing fails completely, the backend returns a descriptive error rather than crashing, and the frontend provides a clear warning and allows the intern to load another model or try again.

### Challenge 4: Showing Uncertainty (Mitigating Automation Bias)
*   **Problem**: Interns might blindly accept AI output without reviewing evidence, especially when supervisors present strong cognitive biases.
*   **Solution**:
    1.  **Interactive Cards (Accept/Reject)**: Every piece of evidence (quotes, signal, dimension, interpretation) is rendered as a card with active `[Accept]` and `[Reject]` buttons. The final exported report only includes evidence cards explicitly reviewed and accepted by the intern.
    2.  **Visual Score Sliders**: The rubric score is presented as a visual slider. Interns can slide it to adjust the score based on their human assessment.
    3.  **Boundary Visualizer (6 vs. 7)**: We added a visual mark on the score bar showing the **Critical Boundary (6 vs. 7)**. This alerts interns to check if the Fellow is a passive executor (Score 6) or a proactive problem identifier (Score 7).

### Challenge 5: Gap Detection (Reasoning about Absence)
*   **Problem**: Detecting what a transcript *does not* say is a reasoning task that LLMs often struggle with.
*   **Solution**:
    - We feed the 4 official assessment dimensions (Execution, Systems Building, KPI Impact, Change Management) from `rubric.json` into the system prompt.
    - We instruct the model to perform a "reasoning about absence" task: compare the transcript against these 4 dimensions and explicitly output which dimensions are missing (the "gaps") and write concrete details explaining what information is lacking.
    - The model then targets these specific gaps to write 3–5 tailored, contextual follow-up questions.

---

## What We'd Improve with More Time

1.  **Interactive Text Highlighting**: Build a connection where clicking an evidence quote card highlights that exact quote in the full transcript text box on the left, making verification instantaneous.
2.  **Follow-up Call Builder**: Add a feature to save accepted follow-up questions directly into a PDF template that the psychology intern can print or open during their next call with the supervisor.
3.  **Local Database Logging**: Save all finalized (exported) assessments to a local database (SQLite/PostgreSQL) to enable search, historical performance tracking, and comparative dashboards showing Fellow growth trajectories over time.
