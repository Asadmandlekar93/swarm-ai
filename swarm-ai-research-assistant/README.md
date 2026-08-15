# Swarm AI Research Assistant

## Objective
A lightweight, web-enabled and terminal-based AI application that orchestrates multiple specialized AI agents sequentially to answer research questions and produce structured Markdown reports. 

## Architecture & Communication Flow
The system operates as a unified client-server application:
1. **React Web UI**: Serves as the user interface allowing question input, live agent execution progress, and rendering the final report. It communicates with the Python backend via secure HTTP requests.
2. **Python API Server (`api_server.py`)**: Responsible for loading credentials, initializing the Gemini client, programmatically selecting the best supported model, and orchestrating the agents.
3. **Multi-Agent Swarm**: Runs sequentially, passing outputs as inputs to the next agent:
   - **Research Agent**: Analyzes the query and generates raw research notes.
   - **Summarizer Agent**: Structures notes, removes redundancy, and refines facts.
   - **Fact Checker Agent**: Reviews summary claims using LLM-based analysis.
   - **Report Generator**: Formats verified findings into the final Markdown report.

```text
  React Web UI
      │ (POST /api/research)
      ▼
  Python API Server (api_server.py)
      │
      ├───► Research Agent (Raw Notes)
      │        │
      │        ▼
      ├───► Summarizer Agent (Summarized Findings)
      │        │
      │        ▼
      ├───► Fact Checker Agent (Verified Findings)
      │        │
      │        ▼
      └───► Report Generator Agent (Final Markdown)
               │
               ▼
         output/report.md ──► Returned to React UI
```

## Description of Agents
1. **Research Agent**: Acts as the subject matter expert, expanding on the topic to gather facts, advantages, applications, and examples.
2. **Summarizer Agent**: Condenses research notes, removes redundant information, and structures the findings logically.
3. **Fact Checker Agent**: Reviews claims for inconsistencies or hallucinations based on internal knowledge. *(See Limitations)*
4. **Report Generator Agent**: Formats the final verified data into a formal structured Markdown document.

## Technology Stack
- **Frontend**: React 19 / TypeScript / Vite / TailwindCSS
- **Backend API**: Python 3.11+ / Built-in HTTP server
- **SDK**: `google-genai` (The official Google GenAI Python SDK)
- **Model**: Automatically selected among `gemini-2.5-flash`, `gemini-2.0-flash`, or `gemini-1.5-flash` depending on API capability.

## Installation Instructions
1. Ensure Python 3.11+ and Node.js are installed.
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Install backend dependencies:
   ```bash
   cd swarm-ai-research-assistant
   pip install -r requirements.txt
   ```

## Google AI Studio API Key Setup
1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Create an API key.
3. Create a `.env` file in the `swarm-ai-research-assistant` directory and add your key:
   ```env
   GEMINI_API_KEY="AIzaSyYourKeyHere..."
   ```

## How to Run
1. Start the Python API Server:
   ```bash
   cd swarm-ai-research-assistant
   python api_server.py
   ```
2. Start the Vite React Frontend (in a separate terminal):
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

## Limitations
- **LLM-Based Fact Checking**: The Fact Checker Agent performs fact-checking through an additional LLM review stage using its internal pre-trained knowledge base. It is **not** connected to live web search engines or external databases, and does **not** constitute independent verification against external authoritative sources.
- **Sequential Pipeline**: Total processing time is the sum of all individual agent API calls due to sequential execution dependency.

