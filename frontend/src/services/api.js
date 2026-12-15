const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error?.message || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  refresh: () => request('/auth/refresh', { method: 'POST' }),
  me: () => request('/users/me'),
  searchProperties: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/properties?${qs}`);
  },
  getProperty: (id) => request(`/properties/${id}`),
  createProperty: (body) => request('/properties', { method: 'POST', body: JSON.stringify(body) }),
  updateProperty: (id, body) => request(`/properties/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  archiveProperty: (id) => request(`/properties/${id}`, { method: 'DELETE' }),
  createUnit: (propertyId, body) => request(`/properties/${propertyId}/units`, { method: 'POST', body: JSON.stringify(body) }),
  updateAvailability: (unitId, body) => request(`/units/${unitId}/availability`, { method: 'PATCH', body: JSON.stringify(body) }),
  createInquiry: (body) => request('/inquiries', { method: 'POST', body: JSON.stringify(body) }),
  myInquiries: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/inquiries/mine?${qs}`);
  },
  createHousingRequest: (body) => request('/housing-requests', { method: 'POST', body: JSON.stringify(body) }),
  housingRequests: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/housing-requests?${qs}`);
  },
  getAmenities: () => request('/amenities'),
  savedProperties: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/saved-properties?${qs}`);
  },
  saveProperty: (propertyId) => request(`/saved-properties/${propertyId}`, { method: 'POST' }),
  removeSavedProperty: (propertyId) => request(`/saved-properties/${propertyId}`, { method: 'DELETE' }),
  requestOtp: (phone) => request('/verification/phone-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone, otp) => request('/verification/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  submitIdentity: (body) => request('/verification/identity', { method: 'POST', body: JSON.stringify(body) }),
  submitAuthorization: (body) => request('/verification/authorization', { method: 'POST', body: JSON.stringify(body) }),
  uploadPropertyImages: (propertyId, files) => {
    const form = new FormData();
    files.forEach((f) => form.append('images', f));
    return fetch(`${API_URL}/images/${propertyId}/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: form,
      credentials: 'include',
    }).then((res) => res.json());
  },
};

// Access tokens are kept in memory (not localStorage) per security requirements.
// AuthProvider calls setAccessToken on login/logout/refresh.
let accessToken = null;
export function setAccessToken(token) { accessToken = token; }
function getToken() { return accessToken; }
