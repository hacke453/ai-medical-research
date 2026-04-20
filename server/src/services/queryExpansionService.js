import { sanitizeText, tokenize } from "../utils/textUtils.js";

const FOLLOWUP_HINTS = [
  "can i",
  "what about",
  "is it safe",
  "and for me",
  "would it help",
  "dose",
  "side effect",
  "supplement",
  "vitamin"
];

const hasDiseaseMention = (query, disease) => {
  if (!disease) return false;
  return query.toLowerCase().includes(disease.toLowerCase());
};

const looksLikeFollowup = (query) => {
  const lower = query.toLowerCase();
  return FOLLOWUP_HINTS.some((hint) => lower.includes(hint));
};

export const buildExpandedQuery = ({ query, disease, additionalQuery, location, priorQueries }) => {
  const cleanedQuery = sanitizeText(query);
  const cleanedDisease = sanitizeText(disease);
  const cleanedIntent = sanitizeText(additionalQuery);
  const cleanedLocation = sanitizeText(location);

  const fragments = [cleanedQuery];

  if (cleanedDisease && !hasDiseaseMention(cleanedQuery, cleanedDisease)) {
    fragments.push(cleanedDisease);
  }

  if (cleanedIntent && !cleanedQuery.toLowerCase().includes(cleanedIntent.toLowerCase())) {
    fragments.push(cleanedIntent);
  }

  if (cleanedLocation) {
    fragments.push(`location ${cleanedLocation}`);
  }

  const priorTail = priorQueries.slice(-2).map((entry) => sanitizeText(entry)).filter(Boolean);
  if (looksLikeFollowup(cleanedQuery) && priorTail.length > 0) {
    fragments.push(`context ${priorTail.join(" ")}`);
  }

  const expandedQuery = sanitizeText(fragments.join(" + "));
  const keywordQuery = tokenize(expandedQuery).join(" ");

  return {
    expandedQuery,
    publicationQuery: keywordQuery || expandedQuery,
    trialConditionQuery: cleanedDisease || keywordQuery || cleanedQuery,
    trialTermQuery: [cleanedQuery, cleanedIntent].filter(Boolean).join(" ").trim(),
    queryTokens: tokenize(expandedQuery)
  };
};
