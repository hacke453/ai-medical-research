import { env } from "../config/env.js";

const buildChatUrl = () => `${env.ollamaBaseUrl.replace(/\/$/, "")}/api/chat`;
const buildTagsUrl = () => `${env.ollamaBaseUrl.replace(/\/$/, "")}/api/tags`;

const safeJsonParse = (text) => {
  try {
    return JSON.parse(text);
  } catch (_error) {
    return null;
  }
};

const extractJsonObject = (rawText) => {
  if (!rawText) return null;
  const exact = safeJsonParse(rawText);
  if (exact) return exact;
  const start = rawText.indexOf("{");
  const end = rawText.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return safeJsonParse(rawText.slice(start, end + 1));
  }
  return null;
};

export const checkOllamaAvailability = async () => {
  try {
    const response = await fetch(buildTagsUrl(), {
      method: "GET"
    });
    return response.ok;
  } catch (_error) {
    return false;
  }
};

export const generateWithOllama = async ({ systemPrompt, userPrompt }) => {
  const response = await fetch(buildChatUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: env.ollamaModel,
      stream: false,
      options: {
        temperature: 0.2,
        num_ctx: 8192
      },
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userPrompt
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama error: ${response.status}`);
  }

  const payload = await response.json();
  const text = payload?.message?.content || "";
  return {
    text,
    parsedJson: extractJsonObject(text)
  };
};
