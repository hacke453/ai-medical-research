import { z } from "zod";
import { runChatPipeline } from "../services/chatOrchestrator.js";

const chatRequestSchema = z.object({
  sessionId: z.string().trim().optional(),
  patientName: z.string().trim().optional(),
  disease: z.string().trim().optional(),
  additionalQuery: z.string().trim().optional(),
  location: z.string().trim().optional(),
  mock: z.boolean().optional(),
  query: z.string().trim().min(1, "Query is required")
});

export const handleChat = async (req, res, next) => {
  try {
    const payload = chatRequestSchema.parse(req.body);
    const result = await runChatPipeline(payload);
    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Invalid request",
        detail: error.issues.map((issue) => issue.message).join("; ")
      });
    }
    next(error);
  }
};
