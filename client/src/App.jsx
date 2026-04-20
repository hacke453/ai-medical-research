import { useMemo, useState } from "react";
import { sendChatRequest } from "./api";
import { ChatMessage } from "./components/ChatMessage";
import { StructuredContextForm } from "./components/StructuredContextForm";

const INITIAL_CONTEXT = {
  patientName: "",
  disease: "",
  additionalQuery: "",
  location: ""
};

function App() {
  const [context, setContext] = useState(INITIAL_CONTEXT);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [sessionId, setSessionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canSend = useMemo(() => query.trim().length > 0 && !loading, [query, loading]);

  const submitQuery = async (event) => {
    event.preventDefault();
    if (!canSend) return;

    const userMessage = {
      role: "user",
      query: query.trim()
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setError("");

    try {
      const payload = {
        sessionId: sessionId || undefined,
        query: query.trim(),
        patientName: context.patientName || undefined,
        disease: context.disease || undefined,
        additionalQuery: context.additionalQuery || undefined,
        location: context.location || undefined
      };
      const result = await sendChatRequest(payload);

      if (!sessionId && result.sessionId) {
        setSessionId(result.sessionId);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          response: result.response,
          retrievalStats: result.retrievalStats
        }
      ]);
      setQuery("");
    } catch (requestError) {
      setError(requestError.message || "Failed to fetch response.");
    } finally {
      setLoading(false);
    }
  };

  const loadExample = (exampleText) => {
    setQuery(exampleText);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Curalink</p>
          <h1>AI Medical Research Assistant</h1>
          <p className="subhead">
            Context-aware retrieval and reasoning over OpenAlex, PubMed, and ClinicalTrials.gov
          </p>
        </div>
        <div className="session-pill">
          <span>Session</span>
          <strong>{sessionId ? sessionId.slice(0, 8) : "new"}</strong>
        </div>
      </header>

      <main className="layout-grid">
        <StructuredContextForm context={context} onChange={setContext} />

        <section className="chat-panel">
          <div className="example-row">
            <button type="button" onClick={() => loadExample("Latest treatment for lung cancer")}>
              Latest treatment for lung cancer
            </button>
            <button type="button" onClick={() => loadExample("Clinical trials for diabetes")}>
              Clinical trials for diabetes
            </button>
            <button
              type="button"
              onClick={() => loadExample("Top researchers in Alzheimer's disease")}
            >
              Top researchers in Alzheimer's disease
            </button>
            <button type="button" onClick={() => loadExample("Recent studies on heart disease")}>
              Recent studies on heart disease
            </button>
          </div>

          <div className="chat-stream">
            {messages.length === 0 && (
              <article className="welcome-card">
                <h3>Ready for evidence-backed answers</h3>
                <p>
                  Enter patient context on the left, ask a question, and the system will do deep
                  retrieval, ranking, and structured reasoning with source attribution.
                </p>
              </article>
            )}

            {messages.map((message, index) => (
              <ChatMessage key={`${message.role}-${index}`} message={message} />
            ))}

            {loading && <p className="loading-state">Running retrieval + reasoning...</p>}
            {error && <p className="error-state">{error}</p>}
          </div>

          <form className="composer" onSubmit={submitQuery}>
            <label htmlFor="queryInput">Ask your medical research question</label>
            <textarea
              id="queryInput"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Can I take Vitamin D?"
              rows={3}
            />
            <button type="submit" disabled={!canSend}>
              {loading ? "Thinking..." : "Ask Curalink"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

export default App;
