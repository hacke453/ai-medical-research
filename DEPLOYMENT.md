Deployment Guide — Curalink (MERN + Ollama)

Goal
- Produce a working public deployment (backend API + frontend UI) and ensure the reasoning LLM is reachable for demo.

Recommended architecture
- Frontend: Vercel (or Netlify)
- Backend: Render / Railway / Fly (Node web service)
- Database: MongoDB Atlas (managed cluster)
- LLM: Ollama (recommended local) OR Hugging Face hosted model (if you cannot expose Ollama)

Important: Ollama is typically run locally; for a public deployment either:
- Run Ollama on a VM reachable from the backend (secure network, not publicly exposed), or
- Use a Hugging Face-hosted model or other open-source model that you can call from the backend.

Environment variables (server)
- PORT=5000
- MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.mongodb.net/curalink?retryWrites=true&w=majority
- CLIENT_URL=https://<your-frontend-domain>
- OLLAMA_BASE_URL=http://<ollama-host>:11434
- OLLAMA_MODEL=llama3.1:8b
- MAX_PUBLICATION_CANDIDATES=180
- MAX_TRIAL_CANDIDATES=120
- TOP_PUBLICATIONS=8
- TOP_TRIALS=8
- REQUEST_TIMEOUT_MS=25000
- USE_MOCK_RETRIEVAL=false (optional for demos without external APIs)

Frontend (Vercel)
1. Sign in to Vercel and "Import Project" from GitHub.
2. Set Project Root to `client`.
3. Build Command: `npm run build` (Vite)
4. Output Directory: `dist`
5. Add Environment Variable `VITE_API_BASE_URL` set to your backend URL (e.g., `https://my-backend.onrender.com`).
6. Deploy.

Backend (Render example)
1. Sign in to Render and create a new Web Service linked to the GitHub repo.
2. Choose Environment: Docker (if you add Dockerfile) or Node.
3. If Node: Build Command: `npm --prefix server install`. Start Command: `npm --prefix server start`.
4. Add environment variables from the list above; ensure `MONGODB_URI` points to MongoDB Atlas.
5. Deploy and verify logs.

MongoDB Atlas
1. Create a free cluster on MongoDB Atlas.
2. Create a database user and password.
3. Add your backend host IP / cloud provider IPs to Network Access (or allow 0.0.0.0/0 for testing only).
4. Copy connection string and set `MONGODB_URI` in your backend.

Ollama considerations
- Ollama is usually run locally on port `11434`. If you cannot run Ollama in cloud, set `USE_MOCK_RETRIEVAL=true` for demo mode or use a hosted HF model via a custom `llmService` implementation.
- Do NOT expose Ollama's admin port publicly.

Quick local production (Docker Compose)
- You can run mongo + server locally in production mode using Docker Compose (example):

  1. Ensure you have Docker installed.
  2. Set environment variables in `.env` at repo root (copy from `server/.env.example`).
  3. Run `docker compose -f docker-compose.yml up -d` (this project ships only mongo in compose; adapt as needed).

Health check
- After deployment, check `GET https://<backend>/api/health` — should return status `ok`.

Verification steps (post-deploy)
1. Call `/api/health` to confirm backend running.
2. Run the E2E mock test (if service reachable):
   ```bash
   npm --prefix server run test:e2e
   ```
3. Open frontend URL and run sample queries.

Security & production notes
- Use HTTPS for frontend/backend; configure domains in Vercel/Render.
- Keep `OLLAMA_BASE_URL` internal to your network.
- Use MongoDB Atlas with proper IP allowlist and strong credentials.

If you want, I can:
- Create Dockerfiles and a production `docker-compose.prod.yml` to run server+client+mongo together, or
- Prepare a Render/Vercel exact setup file (render.yaml/vercel.json) and CI pipeline (GitHub Actions) to deploy on push.

