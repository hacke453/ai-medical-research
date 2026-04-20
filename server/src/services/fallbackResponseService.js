import { sanitizeText } from "../utils/textUtils.js";

const joinAuthors = (authors) => {
  if (!authors || authors.length === 0) {
    return "Unknown authors";
  }
  if (authors.length === 1) return authors[0];
  if (authors.length === 2) return `${authors[0]} and ${authors[1]}`;
  return `${authors[0]} et al.`;
};

export const buildFallbackResponse = ({ context, publications, trials }) => {
  const primaryPublication = publications[0];
  const primaryTrial = trials[0];

  const conditionOverview = context.disease
    ? `${context.disease} was used as the core condition context for this analysis${
        context.location ? ` in/around ${context.location}` : ""
      }.`
    : "No explicit disease context was provided, so ranking prioritized query relevance and recency.";

  const researchInsights = publications.slice(0, 4).map((item, index) => ({
    summary: sanitizeText(
      `${item.title} (${item.year || "n.d."}, ${item.source}) highlights ${item.snippet || "key clinical relevance"}.`
    ),
    supportingSources: [`PUB-${index + 1}`]
  }));

  const clinicalTrialInsights = trials.slice(0, 4).map((item, index) => ({
    summary: sanitizeText(
      `${item.title} is ${item.status || "UNKNOWN"} with locations in ${
        item.locations?.slice(0, 2).join("; ") || "multiple centers"
      }.`
    ),
    supportingSources: [`TRIAL-${index + 1}`]
  }));

  const personalizedTakeaways = [
    context.patientName
      ? `For ${context.patientName}, discuss applicability with a specialist before making treatment changes.`
      : "Discuss these findings with a specialist to evaluate relevance to your personal history.",
    primaryPublication
      ? `Highest-ranked publication: ${primaryPublication.title} by ${joinAuthors(primaryPublication.authors)}.`
      : "No publication evidence was available in this run.",
    primaryTrial
      ? `Most relevant trial candidate: ${primaryTrial.title} (${primaryTrial.status}).`
      : "No clinical trial evidence was available in this run."
  ];

  return {
    conditionOverview,
    researchInsights,
    clinicalTrialInsights,
    personalizedTakeaways,
    caution:
      "This is research support, not medical diagnosis. Validate every decision with a licensed clinician."
  };
};
