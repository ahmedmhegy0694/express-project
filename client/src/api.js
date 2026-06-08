// Thin fetch wrapper around the Express API.

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.errors ? data.errors.join(', ') : data.error || 'Request failed';
    throw new Error(msg);
  }
  return data;
}

export const api = {
  createProfile: (body) =>
    request('/api/profile', { method: 'POST', body: JSON.stringify(body) }),

  getProfile: (id) => request(`/api/profile/${id}`),

  getLogs: (userId) => request(`/api/logs/${userId}`),

  saveDay: (userId, date, entry) =>
    request(`/api/logs/${userId}/${date}`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    }),

  resetDay: (userId, date) =>
    request(`/api/logs/${userId}/${date}`, {
      method: 'PUT',
      body: JSON.stringify({ reset: true }),
    }),
};
