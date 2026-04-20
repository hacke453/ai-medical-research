import { env } from "../config/env.js";
import { buildSourceAttribution, rankPublications, rankTrials } from "./rankingService.js";
import { fetchClinicalTrials } from "./retrieval/clinicalTrialsService.js";
import { fetchOpenAlexPublications } from "./retrieval/openAlexService.js";
import { fetchPubMedPublications } from "./retrieval/pubmedService.js";

export const retrieveRankedEvidence = async ({
  publicationQuery,
  trialConditionQuery,
  trialTermQuery,
  expandedQuery,
  queryTokens,
  mock = false
}) => {
  // Support a mock retrieval mode for E2E tests and offline development
  if (mock || (typeof process !== "undefined" && process.env && process.env.USE_MOCK_RETRIEVAL === "true")) {
    const mockPubs = Array.from({ length: 6 }).map((_, i) => ({
      id: `mock-pub-${i + 1}`,
      source: i % 2 === 0 ? "PubMed" : "OpenAlex",
      sourceHost: i % 2 === 0 ? "PubMed" : "OpenAlex",
      title: `Mock Publication ${i + 1} about ${publicationQuery}`,
      abstract: `This is a mock abstract for publication ${i + 1} relevant to ${expandedQuery}`,
      snippet: `Mock snippet ${i + 1}`,
      authors: [`Author ${i + 1}`],
      year: 2022 + (i % 3),
      url: "https://example.org/mock"
    }));

    const mockTrials = Array.from({ length: 4 }).map((_, i) => ({
      id: `mock-trial-${i + 1}`,
      source: "ClinicalTrials.gov",
      title: `Mock Trial ${i + 1} for ${trialConditionQuery || publicationQuery}`,
      status: i % 2 === 0 ? "RECRUITING" : "COMPLETED",
      eligibility: `Eligibility criteria mock ${i + 1}`,
      locations: [`Location ${i + 1}`],
      contacts: [`contact${i + 1}@example.org`],
      startYear: 2021 + i,
      url: "https://clinicaltrials.gov/mock",
      snippet: `Mock trial snippet ${i + 1}`
    }));

    const topPublications = rankPublications(mockPubs, queryTokens, env.topPublications);
    const topTrials = rankTrials(mockTrials, queryTokens, env.topTrials);
    const sourceAttribution = buildSourceAttribution({
      publications: topPublications,
      trials: topTrials,
      expandedQuery
    });

    return {
      stats: {
        publicationCandidates: mockPubs.length,
        trialCandidates: mockTrials.length,
        openAlexCandidates: mockPubs.filter((p) => p.source === "OpenAlex").length,
        pubMedCandidates: mockPubs.filter((p) => p.source === "PubMed").length,
        generatedAt: new Date().toISOString()
      },
      topPublications,
      topTrials,
      sourceAttribution
    };
  }
  const publicationLimitPerSource = Math.ceil(env.maxPublicationCandidates / 2);

  const [openAlexPublications, pubMedPublications, trials] = await Promise.all([
    fetchOpenAlexPublications({
      query: publicationQuery,
      expandedQuery,
      limit: publicationLimitPerSource
    }),
    fetchPubMedPublications({
      query: publicationQuery,
      expandedQuery,
      limit: publicationLimitPerSource
    }),
    fetchClinicalTrials({
      conditionQuery: trialConditionQuery,
      termQuery: trialTermQuery,
      expandedQuery,
      limit: env.maxTrialCandidates
    })
  ]);

  const publicationCandidates = [...openAlexPublications, ...pubMedPublications];
  const topPublications = rankPublications(publicationCandidates, queryTokens, env.topPublications);
  const topTrials = rankTrials(trials, queryTokens, env.topTrials);
  const sourceAttribution = buildSourceAttribution({
    publications: topPublications,
    trials: topTrials,
    expandedQuery
  });

  return {
    stats: {
      publicationCandidates: publicationCandidates.length,
      trialCandidates: trials.length,
      openAlexCandidates: openAlexPublications.length,
      pubMedCandidates: pubMedPublications.length,
      generatedAt: new Date().toISOString()
    },
    topPublications,
    topTrials,
    sourceAttribution
  };
};
