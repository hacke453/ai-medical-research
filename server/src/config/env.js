import dotenv from "dotenv";

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: toNumber(process.env.PORT, 5000),
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/curalink",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434",
  ollamaModel: process.env.OLLAMA_MODEL || "llama3.1:8b",
  maxPublicationCandidates: toNumber(process.env.MAX_PUBLICATION_CANDIDATES, 180),
  maxTrialCandidates: toNumber(process.env.MAX_TRIAL_CANDIDATES, 120),
  topPublications: toNumber(process.env.TOP_PUBLICATIONS, 8),
  topTrials: toNumber(process.env.TOP_TRIALS, 8),
  requestTimeoutMs: toNumber(process.env.REQUEST_TIMEOUT_MS, 25000)
  ,
  useMockRetrieval: (process.env.USE_MOCK_RETRIEVAL || "false").toLowerCase() === "true"
};
