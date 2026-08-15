# Swarm AI Research Assistant

A full-stack AI research assistant that coordinates multiple specialized agents to research a topic, summarize findings, fact-check outputs, and generate a structured report.

## Features

- React + Vite frontend for the assistant interface
- Python backend API for research workflows
- Agent modules for research, summarization, fact checking, and report generation
- Gemini API integration through environment configuration
- Markdown report output for generated research

## Project Structure

```text
src/                         React frontend source
swarm-ai-research-assistant/ Python backend and agent system
package.json                 Frontend dependencies and scripts
vite.config.ts               Vite configuration
```

## Prerequisites

- Node.js 18+
- Python 3.11+
- Gemini API key

## Setup

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd swarm-ai-research-assistant
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Create `swarm-ai-research-assistant/.env`:

```env
GEMINI_API_KEY=your_api_key_here
```

## Run

Start the backend:

```bash
cd swarm-ai-research-assistant
python api_server.py
```

Start the frontend in a second terminal:

```bash
npm run dev
```

Open the local URL printed by Vite.

## Security

Do not commit `.env`, API keys, logs, generated reports, virtual environments, or dependency folders.
