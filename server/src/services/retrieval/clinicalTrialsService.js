import { fetchJson } from "../../utils/http.js";
import { extractSnippet, extractYear, sanitizeText, toArray } from "../../utils/textUtils.js";

const BASE_ENDPOINT = "https://clinicaltrials.gov/api/v2/studies";

const pickContacts = (moduleNode) => {
  const centralContacts = toArray(moduleNode?.centralContacts);
  if (centralContacts.length > 0) {
    return centralContacts
      .map((entry) => sanitizeText(`${entry?.name || ""} ${entry?.phone || ""} ${entry?.email || ""}`))
      .filter(Boolean)
      .slice(0, 2);
  }

  const locations = toArray(moduleNode?.locations);
  const locationContacts = locations
    .flatMap((location) => toArray(location?.contacts))
    .map((entry) => sanitizeText(`${entry?.name || ""} ${entry?.phone || ""} ${entry?.email || ""}`))
    .filter(Boolean);
  return locationContacts.slice(0, 3);
};

const mapStudy = (study, expandedQuery) => {
  const protocol = study?.protocolSection || {};
  const ident = protocol?.identificationModule || {};
  const status = protocol?.statusModule || {};
  const eligibilityModule = protocol?.eligibilityModule || {};
  const contactsLocationsModule = protocol?.contactsLocationsModule || {};
  const conditionsModule = protocol?.conditionsModule || {};

  const locations = toArray(contactsLocationsModule?.locations)
    .map((location) =>
      sanitizeText(
        [location?.facility, location?.city, location?.state, location?.country]
          .filter(Boolean)
          .join(", ")
      )
    )
    .filter(Boolean)
    .slice(0, 5);

  const eligibility = sanitizeText(eligibilityModule?.eligibilityCriteria);
  const title = sanitizeText(ident?.briefTitle || ident?.officialTitle);
  const nctId = sanitizeText(ident?.nctId);
  const startDate = sanitizeText(status?.startDateStruct?.date);
  const statusValue = sanitizeText(status?.overallStatus || "UNKNOWN").toUpperCase();
  const conditions = toArray(conditionsModule?.conditions).map((value) => sanitizeText(value)).filter(Boolean);

  return {
    id: nctId || title,
    source: "ClinicalTrials.gov",
    title,
    status: statusValue || "UNKNOWN",
    eligibility,
    locations,
    contacts: pickContacts(contactsLocationsModule),
    conditions,
    startDate,
    startYear: extractYear(startDate),
    url: nctId ? `https://clinicaltrials.gov/study/${nctId}` : "",
    snippet: extractSnippet(`${title}. ${eligibility}`, expandedQuery)
  };
};

export const fetchClinicalTrials = async ({ conditionQuery, termQuery, expandedQuery, limit = 120 }) => {
  const results = [];
  let pageToken = null;
  let pageCount = 0;

  while (results.length < limit && pageCount < 6) {
    const params = new URLSearchParams();
    params.set("format", "json");
    params.set("pageSize", "100");

    if (conditionQuery) params.set("query.cond", conditionQuery);
    if (termQuery) params.set("query.term", termQuery);
    if (pageToken) params.set("pageToken", pageToken);

    const url = `${BASE_ENDPOINT}?${params.toString()}`;
    try {
      const payload = await fetchJson(url);
      const studies = toArray(payload?.studies);
      if (studies.length === 0) {
        break;
      }

      results.push(...studies.map((study) => mapStudy(study, expandedQuery)).filter((item) => item.title));

      pageToken = payload?.nextPageToken || null;
      pageCount += 1;
      if (!pageToken) {
        break;
      }
    } catch (error) {
      console.error("ClinicalTrials.gov fetch error:", error.message);
      break;
    }
  }

  return results.slice(0, limit);
};
