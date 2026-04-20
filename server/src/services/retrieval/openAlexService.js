import { fetchJson } from "../../utils/http.js";
import { extractSnippet, rebuildInvertedIndex, sanitizeText, toArray } from "../../utils/textUtils.js";

const OPENALEX_BASE = "https://api.openalex.org/works";

const mapWork = (work, expandedQuery) => {
  const title = sanitizeText(work?.display_name);
  const abstract = rebuildInvertedIndex(work?.abstract_inverted_index);
  const year = work?.publication_year || null;
  const sourceHost = work?.primary_location?.source?.display_name || "OpenAlex";
  const doi = work?.doi || work?.ids?.doi || "";
  const url = doi ? doi : work?.id || "";
  const authors = toArray(work?.authorships)
    .map((authorShip) => sanitizeText(authorShip?.author?.display_name))
    .filter(Boolean)
    .slice(0, 12);

  return {
    id: work?.id || `${title}-${year || ""}`,
    source: "OpenAlex",
    sourceHost,
    title,
    abstract,
    snippet: extractSnippet(abstract || title, expandedQuery),
    authors,
    year,
    url
  };
};

export const fetchOpenAlexPublications = async ({ query, expandedQuery, limit = 120 }) => {
  const results = [];
  const plans = [
    { sort: "relevance_score:desc", pages: 2 },
    { sort: "publication_date:desc", pages: 2 }
  ];

  for (const plan of plans) {
    for (let page = 1; page <= plan.pages; page += 1) {
      if (results.length >= limit) {
        break;
      }
      const params = new URLSearchParams();
      params.set("search", query);
      params.set("per-page", "100");
      params.set("page", String(page));
      params.set("sort", plan.sort);
      params.set("filter", "type:article|preprint|book-chapter");

      const url = `${OPENALEX_BASE}?${params.toString()}`;
      try {
        const payload = await fetchJson(url);
        const works = toArray(payload?.results);
        if (works.length === 0) {
          continue;
        }
        results.push(...works.map((work) => mapWork(work, expandedQuery)).filter((item) => item.title));
      } catch (error) {
        console.error("OpenAlex fetch error:", error.message);
      }
    }
  }

  return results.slice(0, limit);
};
