import { Conversation } from "../models/Conversation.js";

export const getSessionById = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const conversation = await Conversation.findOne({ sessionId });
    if (!conversation) {
      return res.status(404).json({ error: "Session not found" });
    }

    const sessionObj = typeof conversation.toObject === "function" ? conversation.toObject() : conversation;
    res.json({ session: sessionObj });
  } catch (error) {
    next(error);
  }
};
