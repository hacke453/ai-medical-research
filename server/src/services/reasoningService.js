import { buildFallbackResponse } from "./fallbackResponseService.js";
import { checkOllamaAvailability, generateWithOllama } from "./llmService.js";

const normalizeResponse = (parsed, fallback) => {
  if (!parsed || typeof parsed !== "object") {
    return fallback;
  }

  const response = {
    conditionOverview:
      typeof parsed.conditionOverview === "string"
        ? parsed.conditionOverview
        : fallback.conditionOverview,
    researchInsights: Array.isArray(parsed.researchInsights)
      ? parsed.researchInsights
          .map((item) => ({
            summary: String(item?.summary || "").trim(),
            supportingSources: Array.isArray(item?.supportingSources)
              ? item.supportingSources.map((sourceId) => String(sourceId))
              : []
          }))
          .filter((item) => item.summary)
      : fallback.researchInsights,
    clinicalTrialInsights: Array.isArray(parsed.clinicalTrialInsights)
      ? parsed.clinicalTrialInsights
          .map((item) => ({
            summary: String(item?.summary || "").trim(),
            supportingSources: Array.isArray(item?.supportingSources)
              ? item.supportingSources.map((sourceId) => String(sourceId))
              : []
          }))
          .filter((item) => item.summary)
      : fallback.clinicalTrialInsights,
    personalizedTakeaways: Array.isArray(parsed.personalizedTakeaways)
      ? parsed.personalizedTakeaways.map((entry) => String(entry)).filter(Boolean)
      : fallback.personalizedTakeaways,
    caution: typeof parsed.caution === "string" ? parsed.caution : fallback.caution
  };

  if (response.researchInsights.length === 0) {
    response.researchInsights = fallback.researchInsights;
  }
  if (response.clinicalTrialInsights.length === 0) {
    response.clinicalTrialInsights = fallback.clinicalTrialInsights;
  }
  if (response.personalizedTakeaways.length === 0) {
    response.personalizedTakeaways = fallback.personalizedTakeaways;
  }

  return response;
};

const serializePublications = (publications) =>
  publications.map((item, index) => ({
    id: `PUB-${index + 1}`,
    title: item.title,
    year: item.year || null,
    authors: item.authors || [],
    source: item.source,
    abstract: item.abstract || "",
    snippet: item.snippet || "",
    url: item.url || ""
  }));

const serializeTrials = (trials) =>
  trials.map((item, index) => ({
    id: `TRIAL-${index + 1}`,
    title: item.title,
    status: item.status,
    eligibility: item.eligibility || "",
    locations: item.locations || [],
    contacts: item.contacts || [],
    startDate: item.startDate || "",
    url: item.url || ""
  }));

export const generateStructuredReasoning = async ({ context, expandedQuery, publications, trials }) => {
  const fallback = buildFallbackResponse({ context, publications, trials });
  const ollamaAvailable = await checkOllamaAvailability();

  if (!ollamaAvailable) {
    return {
      response: fallback,
      llm: {
        provider: "fallback",
        usedModel: null,
        reason: "Ollama not reachable"
      }
    };
  }

  const evidence = {
    context,
    expandedQuery,
    publications: serializePublications(publications),
    clinicalTrials: serializeTrials(trials)
  };

  const systemPrompt =
    "You are Curalink, a medical research assistant. Use only provided evidence. " +
    "Never fabricate citations. If evidence is weak, explicitly say so. " +
    "Do not provide diagnosis. Return valid JSON only.";

  const userPrompt = `
Create a structured response using this JSON schema:
{
  "conditionOverview": "string",
  "researchInsights": [{"summary":"string","supportingSources":["PUB-1"]}],
  "clinicalTrialInsights": [{"summary":"string","supportingSources":["TRIAL-1"]}],
  "personalizedTakeaways": ["string"],
  "caution": "string"
}

Rules:
1) Use disease, intent, and location context when available.
2) Mention uncertainty if evidence does not directly address user intent.
3) Keep each summary specific and tied to at least one source id.
4) No markdown, only strict JSON.

Evidence JSON:
${JSON.stringify(evidence)}
`;

  try {
    const llmResult = await generateWithOllama({ systemPrompt, userPrompt });
    // Validate cited source ids in LLM output to prevent hallucinated citations
    const parsed = llmResult.parsedJson;
    const validIds = new Set([
      ...publications.map((_, i) => `PUB-${i + 1}`),
      ...trials.map((_, i) => `TRIAL-${i + 1}`)
    ]);

    const invalidCitations = [];
    const sanitizeList = (items) =>
      (items || []).map((itm) => {
        if (!itm) return null;
        if (!validIds.has(String(itm))) {
          invalidCitations.push(String(itm));
          return null;
        }
        return String(itm);
      }).filter(Boolean);

    const sanitizedParsed = parsed && typeof parsed === "object" ? {
      ...parsed,
      researchInsights: Array.isArray(parsed.researchInsights)
        ? parsed.researchInsights.map((r) => ({
            ...r,
            supportingSources: sanitizeList(r.supportingSources)
          }))
        : parsed.researchInsights,
      clinicalTrialInsights: Array.isArray(parsed.clinicalTrialInsights)
        ? parsed.clinicalTrialInsights.map((r) => ({
            ...r,
            supportingSources: sanitizeList(r.supportingSources)
          }))
        : parsed.clinicalTrialInsights
    } : parsed;

    const response = normalizeResponse(sanitizedParsed, fallback);

    if (invalidCitations.length > 0) {
      response.caution = `${response.caution} Note: ${invalidCitations.length} unsupported citation(s) were removed from the LLM output.`;
    }

    return {
      response,
      llm: {
        provider: "ollama",
        usedModel: "configured",
        rawTextSample: (llmResult.text || "").slice(0, 500),
        invalidCitations: Array.from(new Set(invalidCitations))
      }
    };
  } catch (error) {
    console.error("Ollama reasoning error:", error.message);
    return {
      response: fallback,
      llm: {
        provider: "fallback",
        usedModel: null,
        reason: "Ollama inference failed"
      }
    };
  }
};
