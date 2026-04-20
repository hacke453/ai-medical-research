# Curalink - AI Medical Research Assistant (MERN + Open-Source LLM)

This is a full-stack MERN prototype for the **Curalink AI Medical Research Assistant Hackathon**.

It supports:

- Structured + natural medical queries
- Context-aware query expansion
- Deep retrieval from:
  - OpenAlex
  - PubMed
  - ClinicalTrials.gov
- Ranking over large candidate pools (depth first, then precision)
- Multi-turn conversation memory in MongoDB
- Open-source LLM reasoning via **Ollama** (with robust fallback)
- Structured source-backed responses in a chatbot UI

## 1) Tech Stack

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Database**: MongoDB + Mongoose
- **LLM**: Ollama local model (default `llama3.1:8b`)
- **External Data APIs**:
  - OpenAlex API
  - PubMed E-Utilities API
  - ClinicalTrials.gov API v2

## 2) Project Structure

```txt
.
├─ client/                     # React app
│  ├─ src/
│  │  ├─ components/
│  │  ├─ App.jsx
│  │  ├─ api.js
│  │  └─ styles.css
│  └─ package.json
├─ server/                     # Express + retrieval/reasoning engine
│  ├─ src/
│  │  ├─ config/
│  │  ├─ controllers/
│  │  ├─ models/
│  │  ├─ routes/
│  │  ├─ services/
│  │  │  ├─ retrieval/
│  │  │  ├─ chatOrchestrator.js
│  │  │  ├─ queryExpansionService.js
│  │  │  ├─ rankingService.js
│  │  │  ├─ reasoningService.js
│  │  │  └─ llmService.js
│  │  ├─ utils/
│  │  ├─ app.js
│  │  └─ index.js
│  └─ package.json
├─ .gitignore
├─ package.json
└─ README.md
```

## 3) End-to-End Pipeline

```mermaid
flowchart TD
  A["User Query + Structured Context"] --> B["Context Merge (Mongo Session Memory)"]
  B --> C["Query Expansion (Disease + Intent + Location + Prior Turns)"]
  C --> D["Deep Retrieval"]
  D --> D1["OpenAlex (broad publication pool)"]
  D --> D2["PubMed (broad publication pool)"]
  D --> D3["ClinicalTrials.gov (broad trial pool)"]
  D1 --> E["Unified Candidate Pool"]
  D2 --> E
  D3 --> E
  E --> F["Ranking: relevance + recency + credibility"]
  F --> G["Top Publications + Top Trials"]
  G --> H["Ollama Reasoning with Evidence-Only Prompt"]
  H --> I["Structured Response + Source Attribution"]
  I --> J["Persist Conversation + Return to UI"]
```

## 4) Requirement Mapping

- **Structured + natural input**: supported in UI + API payload.
- **Automatic query expansion**: query is merged with disease, additional intent, location, and follow-up context.
- **Mandatory sources**: OpenAlex + PubMed + ClinicalTrials.gov integrated.
- **Depth first retrieval**:
  - Publications: broad candidates from both OpenAlex and PubMed
  - Trials: broad candidates with pagination from ClinicalTrials.gov
  - Then ranked + reduced to top set
- **Clinical trial fields**:
  - title
  - recruiting/overall status
  - eligibility
  - location
  - contact info
- **Intelligent re-ranking**:
  - relevance (token overlap)
  - recency
  - source credibility
  - trial status signal
- **Custom/open-source LLM reasoning**: Ollama local model only.
- **Context awareness**: session memory persisted in MongoDB (`sessionId`).
- **Structured output**:
  - condition overview
  - research insights
  - clinical trial insights
  - personalized takeaways
  - caution
  - source attribution metadata + snippet
- **MERN stack**: complete.

## 5) Setup

## Prerequisites

- Node.js 20+
- MongoDB running locally (or remote Mongo URI)
- Ollama running locally

Quick MongoDB option:

```bash
docker compose up -d mongo
```

Install Ollama model example:

```bash
ollama pull llama3.1:8b
```

## Install dependencies

```bash
npm --prefix server install
npm --prefix client install
```

## Configure environment

Copy and edit:

- `server/.env.example` -> `server/.env`
- `client/.env.example` -> `client/.env`

## Run development

Terminal 1:

```bash
npm run dev:server
```

Terminal 2:

```bash
npm run dev:client
```

Open: `http://localhost:5173`

## 6) API Contract

`POST /api/chat`

Example body:

```json
{
  "sessionId": "optional",
  "patientName": "John Smith",
  "disease": "Parkinson's disease",
  "additionalQuery": "Deep Brain Stimulation",
  "location": "Toronto, Canada",
  "query": "Is DBS useful for me?"
}
```

Response includes:

- `expandedQuery`
- retrieval stats (candidate pool counts)
- structured reasoning output
- source attribution records
- stable `sessionId` for follow-up turns

## 7) Ranking and Retrieval Design

- This prototype uses **hybrid lexical scoring** (no vector DB required for hackathon speed).
- Candidate pools are intentionally broad before filtering.
- Scoring blend:
  - Relevance to expanded query
  - Recency
  - Source credibility weight
  - Trial status modifier
- Final output is intentionally narrow and high-signal.

## 8) Multi-Turn Example

1. Ask: `Latest treatment for lung cancer`
2. Follow-up: `Can I take Vitamin D?`

System behavior:

- Reuses prior disease context (`lung cancer`) from session memory
- Re-expands the follow-up query with disease context
- Re-runs retrieval and ranking fresh
- Returns updated source-backed response

## 9) Demo Queries

- `Latest treatment for lung cancer`
- `Clinical trials for diabetes`
- `Top researchers in Alzheimer's disease`
- `Recent studies on heart disease`

## 10) Deployment Notes

- Deploy backend on Render/Railway/Fly with MongoDB Atlas URI.
- Deploy frontend on Vercel/Netlify with `VITE_API_BASE_URL` to backend.
- Ensure Ollama-hosted reasoning is reachable where backend runs (or run backend where Ollama is available).

## 11) Loom Video Checklist (Mandatory)

Cover these clearly:

- System architecture
- Query expansion logic
- Deep retrieval strategy (50+ candidates before ranking)
- Ranking factors and trade-offs
- Open-source LLM choice (Ollama model)
- Live multi-turn demo with cited sources

## Medical Safety Note

This application is a research assistant, not a diagnostic system. All outputs should be validated by licensed clinicians.
