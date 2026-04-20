How to publish this repo to GitHub and deploy

1) Create GitHub repo (if not already):
   - Repo: https://github.com/hacke453/ai-medical-research (you indicated this link)

2) From your local project root, push to the remote:

```bash
git init
git add .
git commit -m "chore: prepare deployment configs"
git remote add origin https://github.com/hacke453/ai-medical-research.git
git branch -M main
git push -u origin main
```

3) After pushing, set these repository secrets (Settings -> Secrets & variables -> Actions):
   - `GITHUB_TOKEN` (automatically provided by Actions) — OK by default
   - (Optional) `USE_MOCK_RETRIEVAL=true` for demos without external APIs

4) After push, the GitHub Actions workflow `.github/workflows/ci-deploy.yml` will run on `main` and:
   - build the client
   - run the E2E mock test
   - push a server Docker image to GitHub Container Registry (GHCR)
   - publish the client static site to the `gh-pages` branch (GitHub Pages)

5) To deploy the backend on Render:
   - Sign in to Render and choose "New -> Web Service -> Connect a repo" and pick this GitHub repo.
   - Use the `server` folder as the project root or set the build/start commands as shown in `render.yaml`.
   - Add environment variables: `MONGODB_URI`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, etc.

6) To deploy frontend on Vercel (alternative to GitHub Pages):
   - Import the repository to Vercel, set Project Root to `client`.
   - Set `VITE_API_BASE_URL` env var to your backend URL.

7) Notes:
   - If you want Render to pull the server Docker image built to GHCR, configure Render to use the public image `ghcr.io/<owner>/ai-medical-research-server:latest` (or point Render to the repo for automatic builds).
   - Keep `OLLAMA_BASE_URL` internal (do not expose to public networks) or use a hosted HF model.

If you want, I can try to create a PR to that repo or prepare a single PR bundle; you will need to give me push access, or run the `git` commands above to push the prepared files.
