Loom Recording Script — Curalink Demo

Total length target: 6–8 minutes.

1) Intro (0:00 - 0:30)
- Short intro: name, repo name, and one-line purpose: "Curalink — an AI medical research assistant that retrieves and reasons over research and trials." 

2) Architecture Overview (0:30 - 1:30)
- Show README mermaid diagram or open `DEPLOYMENT.md`.
- Explain each component: React client, Express backend, MongoDB session store, retrieval services (OpenAlex/PubMed/ClinicalTrials.gov), ranking, and Ollama reasoning.

3) Demonstrate Setup & Run Locally (1:30 - 2:15)
- Show terminal commands to run server and client quickly:
  ```bash
  npm --prefix server install
  npm --prefix client install
  npm run dev:server
  npm run dev:client
  ```
- Show `curl http://localhost:5000/api/health` responding `status: ok`.

4) Live Feature Demo (2:15 - 4:00)
- Use the UI: enter structured context (Patient name, Disease = "lung cancer", Additional Query = "Latest treatment") and run the example query.
- Show these things on screen while pointing them out:
  - `expandedQuery` in the API response
  - `retrievalStats` (publicationCandidates, openAlexCandidates, pubMedCandidates)
  - Top Publications and Top Trials presented in the UI
  - Source Attribution cards and the snippet expand/collapse
  - Show a source link opening (e.g., PubMed link)

5) Multi-turn Follow-up (4:00 - 4:45)
- Ask a follow-up `Can I take Vitamin D?` and show context reuse (disease persists), re-run retrieval, and updated structured response.

6) Hallucination / Safety demo (4:45 - 5:15)
- Explain the hallucination mitigation: we validate citation ids returned by the LLM and strip unsupported ones.
- Show `llm.invalidCitations` in the server response JSON (or logs) if present.

7) E2E Test & Verification (5:15 - 5:45)
- Run the included E2E mock test demonstrating the retrieval+response pipeline:
  ```bash
  npm --prefix server run test:e2e
  ```
- Show the test output `E2E TEST PASSED`.

8) Deployment & Closing (5:45 - 6:30)
- Briefly describe where you deployed (Vercel + Render + MongoDB Atlas) and show the live URL if available.
- Call out future improvements: embeddings/vector DB, stronger RAG checks, more tests.
- End with contact / repo pointer.

Recording tips
- Record terminal and browser; zoom in on small text when necessary.
- Narrate clearly and show the command typed and its output.
- Keep each section focused to fit within 6–8 minutes.

