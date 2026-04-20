const API = process.env.API_BASE_URL || 'http://localhost:5000';

const payload = {
  query: 'Latest treatment for lung cancer',
  disease: 'lung cancer',
  additionalQuery: 'treatment',
  mock: true
};

(async () => {
  try {
    const res = await fetch(`${API}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const body = await res.text();
      console.error('E2E TEST FAILED: non-OK response', res.status, body);
      process.exit(2);
    }

    const json = await res.json();

    // Basic shape checks
    if (!json.sessionId) {
      console.error('E2E TEST FAILED: missing sessionId');
      process.exit(2);
    }

    if (!json.response) {
      console.error('E2E TEST FAILED: missing response');
      process.exit(2);
    }

    if (!Array.isArray(json.response.publications)) {
      console.error('E2E TEST FAILED: publications not an array');
      process.exit(2);
    }

    if (!Array.isArray(json.response.clinicalTrials)) {
      console.error('E2E TEST FAILED: clinicalTrials not an array');
      process.exit(2);
    }

    console.log('E2E TEST PASSED');
    process.exit(0);
  } catch (error) {
    console.error('E2E TEST ERROR', error.message);
    process.exit(3);
  }
})();
