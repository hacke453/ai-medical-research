import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { chatRouter } from "./routes/chatRoutes.js";
import { sessionRouter } from "./routes/sessionRoutes.js";

export const app = express();

app.use(
  cors({
    origin: env.clientUrl,
    credentials: false
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "curalink-server",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/chat", chatRouter);
app.use("/api/sessions", sessionRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({
    error: "Internal server error",
    detail: err instanceof Error ? err.message : String(err)
  });
});
