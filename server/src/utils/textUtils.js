const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "but",
  "by",
  "for",
  "if",
  "in",
  "into",
  "is",
  "it",
  "no",
  "not",
  "of",
  "on",
  "or",
  "such",
  "that",
  "the",
  "their",
  "then",
  "there",
  "these",
  "they",
  "this",
  "to",
  "was",
  "will",
  "with"
]);

export const toArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }
  if (value === undefined || value === null) {
    return [];
  }
  return [value];
};

export const sanitizeText = (value) =>
  String(value || "")
    .replace(/\s+/g, " ")
    .trim();

export const tokenize = (text) => {
  const cleaned = sanitizeText(text).toLowerCase();
  if (!cleaned) {
    return [];
  }
  return cleaned
    .split(/[^a-z0-9]+/g)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
};

export const uniqueBy = (items, getKey) => {
  const seen = new Set();
  const output = [];
  for (const item of items) {
    const key = getKey(item);
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    output.push(item);
  }
  return output;
};

export const normalizeTitle = (title) =>
  sanitizeText(title).toLowerCase().replace(/[^a-z0-9]/g, "");

export const extractYear = (value) => {
  if (!value) return null;
  const match = String(value).match(/\b(19|20)\d{2}\b/);
  if (!match) {
    return null;
  }
  return Number(match[0]);
};

export const rebuildInvertedIndex = (invertedIndex) => {
  if (!invertedIndex || typeof invertedIndex !== "object") {
    return "";
  }
  const words = [];
  for (const [token, positions] of Object.entries(invertedIndex)) {
    for (const position of toArray(positions)) {
      if (Number.isInteger(position)) {
        words[position] = token;
      }
    }
  }
  return sanitizeText(words.join(" "));
};

export const asPlainText = (value) => {
  if (typeof value === "string") return sanitizeText(value);
  if (Array.isArray(value)) return sanitizeText(value.map(asPlainText).join(" "));
  if (value && typeof value === "object") {
    if ("#text" in value) return asPlainText(value["#text"]);
    return sanitizeText(Object.values(value).map(asPlainText).join(" "));
  }
  return "";
};

export const extractSnippet = (text, queryText) => {
  const normalized = sanitizeText(text);
  if (!normalized) {
    return "";
  }
  const sentences = normalized.split(/(?<=[.!?])\s+/g).filter(Boolean);
  if (sentences.length === 0) {
    return normalized.slice(0, 240);
  }
  const queryTokens = tokenize(queryText);
  if (queryTokens.length === 0) {
    return sentences[0].slice(0, 240);
  }
  for (const sentence of sentences) {
    const lowerSentence = sentence.toLowerCase();
    if (queryTokens.some((token) => lowerSentence.includes(token))) {
      return sentence.slice(0, 280);
    }
  }
  return sentences[0].slice(0, 240);
};
