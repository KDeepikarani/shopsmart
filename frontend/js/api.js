// All communication with the Express backend goes through this file (Fetch API).
const API_BASE = (() => {
  const c = (window.SHOPSMART_API_URL || '').replace(/\/$/, '');
  if (c) return c;
  const h = location.hostname;
  if ((h === 'localhost' || h === '127.0.0.1') && location.port && location.port !== '5000') return `${location.protocol}//${h}:5000`;
  return '';
})();

async function apiRequest(method, path, body) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method, credentials: 'include',
      headers: isForm || body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : (isForm ? body : JSON.stringify(body))
    });
  } catch (e) {
    const err = new Error('Cannot reach the server. Please make sure the backend is running (npm start in the backend folder).');
    err.status = 0; throw err;
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* not JSON */ }
  if (!res.ok) {
    const err = new Error((data && data.message) || `Request failed (${res.status})`);
    err.status = res.status; err.data = data; throw err;
  }
  return data;
}
const api = {
  get: (p) => apiRequest('GET', p), post: (p, b = {}) => apiRequest('POST', p, b), put: (p, b = {}) => apiRequest('PUT', p, b),
  patch: (p, b = {}) => apiRequest('PATCH', p, b), del: (p) => apiRequest('DELETE', p)
};
