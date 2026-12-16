const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export const api = {
  getHealth: () => request('/health'),

  getServices: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.environment) qs.set('environment', params.environment);
    if (params.status) qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/services${suffix}`);
  },

  createService: (payload) =>
    request('/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteService: (id) =>
    request(`/services/${id}`, {
      method: 'DELETE',
    }),

  getBlastRadius: (id) => request(`/services/${id}/blast-radius`),

  getIncidents: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.severity) qs.set('severity', params.severity);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/incidents${suffix}`);
  },

  createIncident: (payload) =>
    request('/incidents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateIncident: (id, payload) =>
    request(`/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteIncident: (id) =>
    request(`/incidents/${id}`, {
      method: 'DELETE',
    }),

  seedSampleData: () =>
    request('/seed', {
      method: 'POST',
    }),
};
