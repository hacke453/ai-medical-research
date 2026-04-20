import PropTypes from "prop-types";
import { useState } from "react";

const formatAuthors = (authors) => {
  if (!authors || authors.length === 0) return "Unknown authors";
  if (authors.length <= 3) return authors.join(", ");
  return `${authors.slice(0, 3).join(", ")} et al.`;
};

function SourceCard({ source }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <article className="source-card">
      <div className="source-head">
        <span className="source-kind">{source.kind.toUpperCase()}</span>
        <span className="source-id">{source.id}</span>
      </div>
      <h4>{source.title}</h4>
      <p className="source-meta">
        {source.platform} - {source.year || "n.d."}
      </p>
      {source.authors?.length > 0 && <p className="source-meta">{formatAuthors(source.authors)}</p>}
      <p>
        {expanded ? source.snippet || "No snippet available." : (source.snippet || "No snippet available.").slice(0, 180)}
        {source.snippet && source.snippet.length > 180 && (
          <button type="button" className="snippet-toggle" onClick={() => setExpanded((s) => !s)}>
            {expanded ? "Show less" : "Show more"}
          </button>
        )}
      </p>
      <a href={source.url} target="_blank" rel="noreferrer">
        Open Source
      </a>
    </article>
  );
}

SourceCard.propTypes = {
  source: PropTypes.shape({
    id: PropTypes.string.isRequired,
    kind: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    platform: PropTypes.string.isRequired,
    year: PropTypes.number,
    authors: PropTypes.arrayOf(PropTypes.string),
    snippet: PropTypes.string,
    url: PropTypes.string
  }).isRequired
};

export function ChatMessage({ message }) {
  if (message.role === "user") {
    return (
      <div className="message user-message">
        <p>{message.query}</p>
      </div>
    );
  }

  const response = message.response;
  const publications = response.publications || [];
  const clinicalTrials = response.clinicalTrials || [];
  const researchInsights = response.researchInsights || [];
  const clinicalTrialInsights = response.clinicalTrialInsights || [];
  const personalizedTakeaways = response.personalizedTakeaways || [];
  const topResearchers = response.topResearchers || [];
  const sourceAttribution = response.sourceAttribution || [];
  return (
    <div className="message assistant-message">
      <section>
        <h3>Condition Overview</h3>
        <p>{response.conditionOverview}</p>
      </section>

      <section>
        <h3>Top Publications</h3>
        <ul>
          {publications.map((publication, index) => (
            <li key={`${publication.title}-${index}`}>
              <p>
                <strong>{publication.title}</strong> ({publication.year || "n.d."}, {publication.source})
              </p>
              <p>{publication.abstract || "Abstract unavailable."}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Research Insights</h3>
        <ul>
          {researchInsights.map((insight, index) => (
            <li key={`${insight.summary}-${index}`}>
              <p>{insight.summary}</p>
              {insight.supportingSources?.length > 0 && (
                <small>Sources: {insight.supportingSources.join(", ")}</small>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Clinical Trial Details</h3>
        <ul>
          {clinicalTrials.map((trial, index) => (
            <li key={`${trial.title}-${index}`}>
              <p>
                <strong>{trial.title}</strong> - {trial.status}
              </p>
              <p>Eligibility: {trial.eligibility || "Not provided"}</p>
              <p>Location: {trial.locations?.join("; ") || "Not provided"}</p>
              <p>Contacts: {trial.contacts?.join("; ") || "Not provided"}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Clinical Trials Insights</h3>
        <ul>
          {clinicalTrialInsights.map((insight, index) => (
            <li key={`${insight.summary}-${index}`}>
              <p>{insight.summary}</p>
              {insight.supportingSources?.length > 0 && (
                <small>Sources: {insight.supportingSources.join(", ")}</small>
              )}
            </li>
          ))}
        </ul>
      </section>

      {topResearchers.length > 0 && (
        <section>
          <h3>Top Researchers</h3>
          <ul>
            {topResearchers.map((researcher, index) => (
              <li key={`${researcher.name}-${index}`}>
                {researcher.name} (appears in {researcher.mentionCount} ranked publication
                {researcher.mentionCount > 1 ? "s" : ""})
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3>Personalized Takeaways</h3>
        <ul>
          {personalizedTakeaways.map((entry, index) => (
            <li key={`${entry}-${index}`}>{entry}</li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Source Attribution</h3>
        <div className="source-grid">
          {sourceAttribution.map((source) => (
            <SourceCard key={source.id} source={source} />
          ))}
        </div>
      </section>

      <p className="caution-note">{response.caution}</p>

      {message.retrievalStats && (
        <div className="retrieval-stats">
          <span>Publication candidates: {message.retrievalStats.publicationCandidates}</span>
          <span>Trial candidates: {message.retrievalStats.trialCandidates}</span>
          <span>OpenAlex: {message.retrievalStats.openAlexCandidates}</span>
          <span>PubMed: {message.retrievalStats.pubMedCandidates}</span>
        </div>
      )}
    </div>
  );
}

ChatMessage.propTypes = {
  message: PropTypes.shape({
    role: PropTypes.oneOf(["user", "assistant"]).isRequired,
    query: PropTypes.string,
    response: PropTypes.shape({
      conditionOverview: PropTypes.string,
      publications: PropTypes.arrayOf(
        PropTypes.shape({
          title: PropTypes.string,
          abstract: PropTypes.string,
          authors: PropTypes.arrayOf(PropTypes.string),
          year: PropTypes.number,
          source: PropTypes.string,
          url: PropTypes.string
        })
      ),
      researchInsights: PropTypes.arrayOf(
        PropTypes.shape({
          summary: PropTypes.string,
          supportingSources: PropTypes.arrayOf(PropTypes.string)
        })
      ),
      clinicalTrials: PropTypes.arrayOf(
        PropTypes.shape({
          title: PropTypes.string,
          status: PropTypes.string,
          eligibility: PropTypes.string,
          locations: PropTypes.arrayOf(PropTypes.string),
          contacts: PropTypes.arrayOf(PropTypes.string),
          url: PropTypes.string
        })
      ),
      clinicalTrialInsights: PropTypes.arrayOf(
        PropTypes.shape({
          summary: PropTypes.string,
          supportingSources: PropTypes.arrayOf(PropTypes.string)
        })
      ),
      personalizedTakeaways: PropTypes.arrayOf(PropTypes.string),
      topResearchers: PropTypes.arrayOf(
        PropTypes.shape({
          name: PropTypes.string,
          mentionCount: PropTypes.number
        })
      ),
      caution: PropTypes.string,
      sourceAttribution: PropTypes.arrayOf(PropTypes.object)
    }),
    retrievalStats: PropTypes.object
  }).isRequired
};

