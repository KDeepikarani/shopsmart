// Shared UI helpers: formatting, toasts, dialogs, product card, loading states.
const FALLBACK_IMG = '/assets/images/placeholder.svg';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-';
const qs = (k) => new URLSearchParams(location.search).get(k);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const debounce = (fn, ms = 350) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const imgOf = (p) => (p && p.images && p.images[0]) || FALLBACK_IMG;
const statusBadge = (s) => `<span class="badge-status st-${String(s).replace(/ /g, '-')}">${esc(s)}</span>`;
const safeNext = (n) => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/index.html');

// broken images -> placeholder (once)
document.addEventListener('error', (e) => { const t = e.target; if (t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = FALLBACK_IMG; } }, true);

function toast(message, type = 'info') {
  let root = $('#toast-root'); if (!root) { root = document.createElement('div'); root.id = 'toast-root'; document.body.appendChild(root); }
  const icon = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', info: 'bi-info-circle-fill' }[type];
  const el = document.createElement('div'); el.className = `ss-toast ${type}`; el.setAttribute('role', 'status');
  el.innerHTML = `<i class="bi ${icon}"></i><div>${esc(message)}</div>`;
  root.appendChild(el); setTimeout(() => { el.style.opacity = 0; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, type === 'error' ? 5000 : 3000);
}

function modalShell(title, bodyHtml, footerHtml, size = '') {
  const el = document.createElement('div'); el.className = 'modal fade'; el.tabIndex = -1;
  el.innerHTML = `<div class="modal-dialog modal-dialog-centered ${size}"><div class="modal-content" style="border-radius:16px"><div class="modal-header"><h5 class="modal-title">${esc(title)}</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body">${bodyHtml}</div>${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}</div></div>`;
  document.body.appendChild(el);
  const m = new bootstrap.Modal(el); el.addEventListener('hidden.bs.modal', () => el.remove());
  return { el, m };
}
function confirmDialog(message, { title = 'Please confirm', okText = 'Yes, continue', okClass = 'btn-danger' } = {}) {
  return new Promise((resolve) => {
    const { el, m } = modalShell(title, `<p class="mb-0">${esc(message)}</p>`, `<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn ${okClass}" data-ok>${esc(okText)}</button>`);
    let result = false; el.querySelector('[data-ok]').onclick = () => { result = true; m.hide(); };
    el.addEventListener('hidden.bs.modal', () => resolve(result)); m.show();
  });
}
// Asks for text (or a choice) - resolves to the text, or null if cancelled
function promptDialog({ title, label, placeholder = '', options = null, required = true, okText = 'Submit', okClass = 'btn-primary' }) {
  return new Promise((resolve) => {
    const field = options ? `<select class="form-select" id="pd-input">${options.map((o) => `<option>${esc(o)}</option>`).join('')}</select>` : `<textarea class="form-control" id="pd-input" rows="3" placeholder="${esc(placeholder)}"></textarea>`;
    const { el, m } = modalShell(title, `<label class="form-label">${esc(label)}</label>${field}<div class="text-danger small mt-1" id="pd-err"></div>`, `<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn ${okClass}" data-ok>${esc(okText)}</button>`);
    let result = null;
    el.querySelector('[data-ok]').onclick = () => { const v = el.querySelector('#pd-input').value.trim(); if (required && v.length < 3) { el.querySelector('#pd-err').textContent = 'Please enter at least 3 characters.'; return; } result = v; m.hide(); };
    el.addEventListener('hidden.bs.modal', () => resolve(result)); m.show();
  });
}
function setLoading(btn, on, text) {
  if (!btn) return;
  if (on) { btn.dataset.orig = btn.innerHTML; btn.disabled = true; btn.classList.add('btn-spinner'); if (text) btn.textContent = text; }
  else { btn.disabled = false; btn.classList.remove('btn-spinner'); if (btn.dataset.orig) btn.innerHTML = btn.dataset.orig; }
}
function redirectToLogin(msg) {
  if (msg) toast(msg, 'info');
  setTimeout(() => { location.href = '/user/login.html?next=' + encodeURIComponent(location.pathname + location.search); }, msg ? 700 : 0);
}
// Runs an API action, shows loading, handles errors (401 -> login page)
async function run(fn, btn) {
  try { setLoading(btn, true); return await fn(); }
  catch (e) { if (e.status === 401) redirectToLogin('Please log in to continue.'); else toast(e.message, 'error'); return undefined; }
  finally { setLoading(btn, false); }
}
// show server validation messages under inputs: errors = [{field,message}]
function showFieldErrors(form, errors) {
  $$('.is-invalid', form).forEach((i) => i.classList.remove('is-invalid'));
  $$('.invalid-feedback', form).forEach((f) => (f.textContent = ''));
  (errors || []).forEach((e) => { const i = form.querySelector(`[name="${e.field}"]`); if (i) { i.classList.add('is-invalid'); const fb = form.querySelector(`.invalid-feedback[data-for="${e.field}"]`); if (fb) fb.textContent = e.message; } });
}
function setErr(form, field, msg) { showFieldErrors(form, [{ field, message: msg }]); }
function formData(form) { return Object.fromEntries(new FormData(form).entries()); }

const ratingPill = (r) => (r > 0 ? `<span class="rating-pill ${r < 2.5 ? 'low' : r < 3.5 ? 'mid' : ''}">${Number(r).toFixed(1)} <i class="bi bi-star-fill"></i></span>` : '<span class="text-muted small">No ratings yet</span>');
const starsHtml = (n) => `<span class="stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
const stockHtml = (p) => (p.stock < 1 ? '<span class="stock-out"><i class="bi bi-x-circle"></i> Out of stock</span>' : p.stock <= p.lowStockThreshold ? `<span class="stock-low"><i class="bi bi-exclamation-circle"></i> Only ${p.stock} left</span>` : '<span class="stock-ok"><i class="bi bi-check-circle"></i> In stock</span>');
const skeletonCards = (n = 8) => Array.from({ length: n }, () => '<div class="col-6 col-md-4 col-lg-3"><div class="skeleton sk-card"></div></div>').join('');
const emptyState = (icon, title, text, btn = '') => `<div class="empty-state"><i class="bi ${icon} icon"></i><h4>${esc(title)}</h4><p class="text-muted">${esc(text)}</p>${btn}</div>`;

function productCard(p) {
  const out = p.stock < 1, wished = window.WISH_IDS && window.WISH_IDS.has(String(p._id));
  return `<div class="col-6 col-md-4 col-lg-3"><div class="product-card">
    <a class="pc-img" href="/user/product-details.html?id=${p._id}" aria-label="View ${esc(p.name)}">
      ${out ? '<span class="pc-badge out">Sold out</span>' : p.discountPercent > 0 ? `<span class="pc-badge">${p.discountPercent}% OFF</span>` : ''}
      <img loading="lazy" src="${esc(imgOf(p))}" alt="${esc(p.name)}"></a>
    <button class="pc-wish ${wished ? 'active' : ''}" data-action="wish" data-id="${p._id}" title="${wished ? 'Remove from wishlist' : 'Add to wishlist'}" aria-label="Wishlist"><i class="bi ${wished ? 'bi-heart-fill' : 'bi-heart'}"></i></button>
    <div class="pc-body">
      <div class="pc-brand">${esc(p.brand || (p.category && p.category.name) || '')}</div>
      <a class="pc-name" href="/user/product-details.html?id=${p._id}">${esc(p.name)}</a>
      <div class="mb-1">${ratingPill(p.rating)} ${p.numReviews ? `<span class="text-muted small">(${Number(p.numReviews).toLocaleString('en-IN')})</span>` : ''}</div>
      <div><span class="price">${inr(p.price)}</span>${p.mrp > p.price ? `<span class="mrp">${inr(p.mrp)}</span><span class="off">${p.discountPercent}% off</span>` : ''}</div>
      <div class="mt-1">${stockHtml(p)}</div>
      <div class="pc-actions">
        <button class="btn btn-primary" data-action="add-cart" data-id="${p._id}" data-sizes="${p.sizes && p.sizes.length ? 1 : 0}" ${out ? 'disabled' : ''}><i class="bi bi-cart-plus"></i> ${out ? 'Unavailable' : 'Add to Cart'}</button>
        <a class="btn btn-outline-primary" href="/user/product-details.html?id=${p._id}">View Details</a>
      </div></div></div></div>`;
}

// One click handler for every wishlist heart / add-to-cart button on the site
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]'); if (!b) return;
  if (b.dataset.action === 'wish') { e.preventDefault(); toggleWishlist(b.dataset.id, b); }
  else if (b.dataset.action === 'add-cart') { e.preventDefault(); quickAddToCart(b.dataset.id, b); }
  else if (b.dataset.action === 'toggle-pw') { const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; b.innerHTML = `<i class="bi ${i.type === 'password' ? 'bi-eye' : 'bi-eye-slash'}"></i>`; }
});
