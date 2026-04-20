import { Router } from "express";
import { getSessionById } from "../controllers/sessionController.js";

export const sessionRouter = Router();

sessionRouter.get("/:sessionId", getSessionById);
