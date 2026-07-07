const API_BASE = import.meta.env.VITE_API_BASE || '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${response.status}`);
  }
  return response.json();
}

export const api = {
  authStatus: () => request('/api/auth/status'),
  dashboard: () => request('/api/dashboard'),
  sync: () => request('/api/gmail/sync', { method: 'POST' }),
  message: (messageId) => request(`/api/gmail/messages/${messageId}`),
  deleteMessage: (messageId) => request(`/api/gmail/messages/${messageId}`, { method: 'DELETE' }),
  moveMessage: (messageId, category) =>
    request(`/api/gmail/messages/${messageId}/category`, {
      method: 'PATCH',
      body: JSON.stringify({ category })
    }),
  feedback: (messageId, vote) =>
    request('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({ messageId, vote })
    }),
  googleAuthUrl: `${API_BASE}/api/auth/google`
};
