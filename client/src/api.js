const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const sendChatRequest = async (payload) => {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body?.detail || body?.error || "Failed to send query");
  }

  return response.json();
};
