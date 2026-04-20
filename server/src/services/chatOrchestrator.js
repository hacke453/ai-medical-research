import { v4 as uuidv4 } from "uuid";
import { Conversation } from "../models/Conversation.js";
import { buildExpandedQuery } from "./queryExpansionService.js";
import { generateStructuredReasoning } from "./reasoningService.js";
import { retrieveRankedEvidence } from "./researchService.js";

const mergeContext = ({ conversation, payload }) => {
  const profile = conversation?.profile || {};
  const previousUserMessages = (conversation?.messages || [])
    .filter((message) => message.role === "user")
    .map((message) => message.content?.query)
    .filter(Boolean);

  const context = {
    patientName: payload.patientName || profile.patientName || "",
    disease: payload.disease || profile.disease || "",
    additionalQuery: payload.additionalQuery || profile.lastIntent || "",
    location: payload.location || profile.location || "",
    query: payload.query,
    priorQueries: previousUserMessages
  };

  return context;
};

const extractTopResearchers = (publications, limit = 5) => {
  const counter = new Map();
  for (const publication of publications) {
    for (const author of publication.authors || []) {
      const key = author.trim();
      if (!key) continue;
      counter.set(key, (counter.get(key) || 0) + 1);
    }
  }
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, mentionCount]) => ({ name, mentionCount }));
};

export const runChatPipeline = async (payload) => {
  const sessionId = payload.sessionId || uuidv4();
  const existingConversation = await Conversation.findOne({ sessionId });
  const context = mergeContext({ conversation: existingConversation, payload });

  const expanded = buildExpandedQuery({
    query: context.query,
    disease: context.disease,
    additionalQuery: context.additionalQuery,
    location: context.location,
    priorQueries: context.priorQueries
  });

  const evidence = await retrieveRankedEvidence({
    publicationQuery: expanded.publicationQuery,
    trialConditionQuery: expanded.trialConditionQuery,
    trialTermQuery: expanded.trialTermQuery,
    expandedQuery: expanded.expandedQuery,
    queryTokens: expanded.queryTokens,
    mock: Boolean(payload.mock)
  });

  const reasoning = await generateStructuredReasoning({
    context,
    expandedQuery: expanded.expandedQuery,
    publications: evidence.topPublications,
    trials: evidence.topTrials
  });

  const responsePayload = {
    conditionOverview: reasoning.response.conditionOverview,
    researchInsights: reasoning.response.researchInsights,
    clinicalTrialInsights: reasoning.response.clinicalTrialInsights,
    publications: evidence.topPublications.map((item) => ({
      title: item.title,
      abstract: item.abstract,
      authors: item.authors,
      year: item.year,
      source: item.source,
      url: item.url
    })),
    clinicalTrials: evidence.topTrials.map((item) => ({
      title: item.title,
      status: item.status,
      eligibility: item.eligibility,
      locations: item.locations,
      contacts: item.contacts,
      url: item.url
    })),
    personalizedTakeaways: reasoning.response.personalizedTakeaways,
    caution: reasoning.response.caution,
    topResearchers: extractTopResearchers(evidence.topPublications),
    sourceAttribution: evidence.sourceAttribution.sources
  };

  const conversation = existingConversation || new Conversation({ sessionId, messages: [] });
  conversation.profile = {
    patientName: context.patientName,
    disease: context.disease,
    location: context.location,
    lastIntent: context.additionalQuery || context.query
  };
  conversation.messages.push({
    role: "user",
    content: {
      query: context.query,
      patientName: context.patientName,
      disease: context.disease,
      additionalQuery: context.additionalQuery,
      location: context.location,
      expandedQuery: expanded.expandedQuery
    }
  });
  conversation.messages.push({
    role: "assistant",
    content: {
      response: responsePayload,
      retrievalStats: evidence.stats,
      llm: reasoning.llm
    }
  });
  await conversation.save();

  return {
    sessionId,
    context: {
      patientName: context.patientName,
      disease: context.disease,
      location: context.location
    },
    query: context.query,
    expandedQuery: expanded.expandedQuery,
    retrievalStats: evidence.stats,
    llm: reasoning.llm,
    response: responsePayload
  };
};
