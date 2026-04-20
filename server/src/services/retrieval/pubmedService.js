import { XMLParser } from "fast-xml-parser";
import { fetchJson, fetchText } from "../../utils/http.js";
import {
  asPlainText,
  extractSnippet,
  extractYear,
  sanitizeText,
  toArray
} from "../../utils/textUtils.js";

const ESEARCH_ENDPOINT = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi";
const EFETCH_ENDPOINT = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi";

const parser = new XMLParser({
  ignoreAttributes: false,
  trimValues: true
});

const chunk = (items, size) => {
  const output = [];
  for (let index = 0; index < items.length; index += size) {
    output.push(items.slice(index, index + size));
  }
  return output;
};

const parseArticle = (article, expandedQuery) => {
  const citation = article?.MedlineCitation || {};
  const articleNode = citation?.Article || {};
  const pmid = asPlainText(citation?.PMID);
  const title = sanitizeText(asPlainText(articleNode?.ArticleTitle));
  const abstract = sanitizeText(asPlainText(articleNode?.Abstract?.AbstractText));
  const authorList = toArray(articleNode?.AuthorList?.Author || []);
  const authors = authorList
    .map((author) => sanitizeText(`${asPlainText(author?.ForeName)} ${asPlainText(author?.LastName)}`))
    .filter(Boolean)
    .slice(0, 12);

  const year =
    extractYear(asPlainText(articleNode?.ArticleDate?.Year)) ||
    extractYear(asPlainText(articleNode?.Journal?.JournalIssue?.PubDate?.Year)) ||
    extractYear(asPlainText(articleNode?.Journal?.JournalIssue?.PubDate?.MedlineDate));

  return {
    id: pmid || `${title}-${year || ""}`,
    source: "PubMed",
    sourceHost: sanitizeText(asPlainText(articleNode?.Journal?.Title || "PubMed")),
    title,
    abstract,
    snippet: extractSnippet(abstract || title, expandedQuery),
    authors,
    year,
    url: pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : ""
  };
};

const searchPubMedIds = async (query, retmax) => {
  const params = new URLSearchParams();
  params.set("db", "pubmed");
  params.set("term", query);
  params.set("retmax", String(retmax));
  params.set("sort", "pub+date");
  params.set("retmode", "json");

  const url = `${ESEARCH_ENDPOINT}?${params.toString()}`;
  const payload = await fetchJson(url);
  return toArray(payload?.esearchresult?.idlist).filter(Boolean);
};

const fetchPubMedDetails = async (ids) => {
  if (ids.length === 0) {
    return [];
  }
  const params = new URLSearchParams();
  params.set("db", "pubmed");
  params.set("id", ids.join(","));
  params.set("retmode", "xml");
  const url = `${EFETCH_ENDPOINT}?${params.toString()}`;
  const xml = await fetchText(url);
  const payload = parser.parse(xml);
  const articles = toArray(payload?.PubmedArticleSet?.PubmedArticle);
  return articles;
};

export const fetchPubMedPublications = async ({ query, expandedQuery, limit = 120 }) => {
  try {
    const ids = await searchPubMedIds(query, limit);
    const idChunks = chunk(ids, 40);
    const allArticles = [];

    for (const idChunk of idChunks) {
      const chunkArticles = await fetchPubMedDetails(idChunk);
      allArticles.push(...chunkArticles);
    }

    return allArticles
      .map((article) => parseArticle(article, expandedQuery))
      .filter((item) => item.title)
      .slice(0, limit);
  } catch (error) {
    console.error("PubMed fetch error:", error.message);
    return [];
  }
};
