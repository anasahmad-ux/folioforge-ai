async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errData = await res.json().catch(() => null);
      if (errData?.error) message = errData.error;
    } else {
      const text = await res.text().catch(() => '');
      if (text) message = text.slice(0, 140);
    }
    throw new Error(message);
  }

  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

export const api = {
  me: () => request('/api/auth/me'),
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  updateSettings: (payload) => request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  testGemini: (geminiApiKey) =>
    request('/api/settings/test-gemini', { method: 'POST', body: JSON.stringify({ geminiApiKey }) }),

  uploadPhoto: (dataUrl) => request('/api/upload-photo', { method: 'POST', body: JSON.stringify({ dataUrl }) }),

  listPortfolios: () => request('/api/portfolios'),
  getPortfolio: (id) => request(`/api/portfolios/${id}`),
  createPortfolio: (payload) => request('/api/portfolios', { method: 'POST', body: JSON.stringify(payload) }),
  updatePortfolio: (id, payload) => request(`/api/portfolios/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  duplicatePortfolio: (id) => request(`/api/portfolios/${id}/duplicate`, { method: 'POST' }),
  deletePortfolio: (id) => request(`/api/portfolios/${id}`, { method: 'DELETE' }),
  checkSlug: (slug, excludeId) =>
    request(`/api/portfolios/check-slug?slug=${encodeURIComponent(slug)}&excludeId=${encodeURIComponent(excludeId || '')}`),
  renderPreview: (portfolio) =>
    request('/api/portfolios/render-preview', { method: 'POST', body: JSON.stringify({ portfolio }) }),

  generateCopy: (payload) => request('/api/ai/generate-copy', { method: 'POST', body: JSON.stringify(payload) }),
  polishBullets: (payload) => request('/api/ai/polish-bullets', { method: 'POST', body: JSON.stringify(payload) }),
  enhanceProject: (payload) => request('/api/ai/enhance-project', { method: 'POST', body: JSON.stringify(payload) }),
  suggestSkills: (payload) => request('/api/ai/suggest-skills', { method: 'POST', body: JSON.stringify(payload) })
};
