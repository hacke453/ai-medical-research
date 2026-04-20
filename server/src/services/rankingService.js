import { normalizeTitle, sanitizeText, tokenize, uniqueBy } from "../utils/textUtils.js";

const SOURCE_CREDIBILITY = {
  PubMed: 1,
  OpenAlex: 0.88,
  "ClinicalTrials.gov": 1
};

const TRIAL_STATUS_WEIGHT = {
  RECRUITING: 1,
  NOT_YET_RECRUITING: 0.95,
  ACTIVE_NOT_RECRUITING: 0.9,
  COMPLETED: 0.78,
  ENROLLING_BY_INVITATION: 0.7,
  TERMINATED: 0.35,
  WITHDRAWN: 0.3,
  SUSPENDED: 0.4,
  UNKNOWN: 0.5
};

const currentYear = () => new Date().getFullYear();

const relevanceScore = (queryTokens, documentText) => {
  if (queryTokens.length === 0) {
    return 0;
  }
  const tokenSet = new Set(tokenize(documentText));
  let matched = 0;
  for (const token of queryTokens) {
    if (tokenSet.has(token)) {
      matched += 1;
    }
  }
  return matched / queryTokens.length;
};

const recencyScore = (year) => {
  if (!year) {
    return 0.35;
  }
  const age = Math.max(0, currentYear() - year);
  return Math.max(0, 1 - age / 15);
};

const scorePublication = (item, queryTokens) => {
  const relevance = relevanceScore(queryTokens, `${item.title} ${item.abstract || ""}`);
  const recency = recencyScore(item.year);
  const credibility = SOURCE_CREDIBILITY[item.source] ?? 0.5;
  const score = 0.6 * relevance + 0.25 * recency + 0.15 * credibility;
  return { ...item, ranking: { score, relevance, recency, credibility } };
};

const scoreTrial = (item, queryTokens) => {
  const relevance = relevanceScore(
    queryTokens,
    `${item.title} ${item.conditions?.join(" ") || ""} ${item.eligibility || ""} ${
      item.locations?.join(" ") || ""
    }`
  );
  const recency = recencyScore(item.startYear);
  const credibility = SOURCE_CREDIBILITY[item.source] ?? 0.5;
  const statusWeight = TRIAL_STATUS_WEIGHT[item.status] ?? TRIAL_STATUS_WEIGHT.UNKNOWN;
  const score = 0.55 * relevance + 0.2 * recency + 0.15 * credibility + 0.1 * statusWeight;
  return { ...item, ranking: { score, relevance, recency, credibility, statusWeight } };
};

export const rankPublications = (candidates, queryTokens, topK) => {
  const deduped = uniqueBy(candidates, (item) => normalizeTitle(item.title) || item.id || "");
  return deduped
    .map((item) => scorePublication(item, queryTokens))
    .sort((a, b) => b.ranking.score - a.ranking.score)
    .slice(0, topK);
};

export const rankTrials = (candidates, queryTokens, topK) => {
  const deduped = uniqueBy(candidates, (item) => normalizeTitle(item.title) || item.id || "");
  return deduped
    .map((item) => scoreTrial(item, queryTokens))
    .sort((a, b) => b.ranking.score - a.ranking.score)
    .slice(0, topK);
};

export const buildSourceAttribution = ({ publications, trials, expandedQuery }) => {
  const publicationSources = publications.map((item, index) => ({
    id: `PUB-${index + 1}`,
    kind: "publication",
    title: sanitizeText(item.title),
    authors: item.authors || [],
    abstract: item.abstract || "",
    year: item.year || null,
    platform: item.source,
    url: item.url || "",
    snippet: item.snippet || "",
    score: Number(item.ranking?.score?.toFixed(3) || 0)
  }));

  const trialSources = trials.map((item, index) => ({
    id: `TRIAL-${index + 1}`,
    kind: "trial",
    title: sanitizeText(item.title),
    authors: [],
    year: item.startYear || null,
    platform: item.source,
    url: item.url || "",
    snippet: item.snippet || item.eligibility || "",
    score: Number(item.ranking?.score?.toFixed(3) || 0),
    status: item.status || "UNKNOWN",
    eligibility: item.eligibility || "",
    locations: item.locations || [],
    contacts: item.contacts || []
  }));

  return {
    expandedQuery,
    sources: [...publicationSources, ...trialSources]
  };
};
