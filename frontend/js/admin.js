// ShopSmart admin panel. Every number and table here is loaded from MongoDB through /api/admin/*.
const ADM_NAV = [['dashboard', 'Dashboard', 'bi-speedometer2'], ['products', 'Products', 'bi-box-seam'], ['categories', 'Categories', 'bi-tags'], ['orders', 'Orders', 'bi-bag-check'], ['payments', 'Payments', 'bi-credit-card'], ['users', 'Customers', 'bi-people'], ['inventory', 'Inventory', 'bi-boxes'], ['shipments', 'Shipments', 'bi-truck'], ['reviews', 'Reviews', 'bi-star'], ['settings', 'Settings', 'bi-gear']];
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested', 'Returned', 'Refunded'];
const A = { page: document.body.dataset.page, content: null };
const admRedirect = () => { location.href = '/admin/login.html'; };
async function arun(fn, btn) {
  try { setLoading(btn, true); return await fn(); }
  catch (e) { if (e.status === 401) { toast('Session expired. Please log in again.', 'error'); setTimeout(admRedirect, 800); } else toast(e.message, 'error'); return undefined; }
  finally { setLoading(btn, false); }
}
const table = (heads, rows, empty = 'Nothing to show yet.') => `<div class="adm-table"><div class="table-responsive"><table class="table table-hover align-middle"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${heads.length}" class="text-center text-muted py-5">${empty}</td></tr>`}</tbody></table></div></div>`;
const pager = (page, pages) => (pages > 1 ? `<nav class="mt-3"><ul class="pagination justify-content-center mb-0"><li class="page-item ${page <= 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-pg="${page - 1}">Previous</a></li><li class="page-item disabled"><span class="page-link">Page ${page} of ${pages}</span></li><li class="page-item ${page >= pages ? 'disabled' : ''}"><a class="page-link" href="#" data-pg="${page + 1}">Next</a></li></ul></nav>` : '');
const spinner = '<div class="page-loader"><div class="spinner-border text-primary"></div></div>';
const thumb = (p) => `<img class="adm-thumb" src="${esc(imgOf(p))}" alt="">`;

async function admInit() {
  if (A.page === 'admin-login') return adminLogin();
  let me; try { me = await api.get('/admin/auth/me'); } catch (e) { return toast(e.message, 'error'); }
  if (!me.user) return admRedirect();
  const cur = A.page.replace('admin-', '');
  $('#adm-side').className = 'adm-side';
  $('#adm-side').innerHTML = `<div class="brand"><i class="bi bi-bag-heart-fill"></i> Shop<span>Smart</span> <small class="text-secondary fs-6">Admin</small></div>${ADM_NAV.map(([k, l, i]) => `<a href="/admin/${k}.html" class="${k === cur ? 'active' : ''}"><i class="bi ${i}"></i> ${l}</a>`).join('')}<a href="/index.html" target="_blank" rel="noopener"><i class="bi bi-shop"></i> View store</a><a href="#" id="admLogout"><i class="bi bi-box-arrow-left"></i> Logout</a>`;
  $('#admUser').innerHTML = `<span class="small text-muted d-none d-sm-inline"><i class="bi bi-person-circle"></i> ${esc(me.user.name)}</span>`;
  $('#admTitle').textContent = (ADM_NAV.find((n) => n[0] === cur) || [0, 'Admin'])[1];
  $('#menuBtn').onclick = () => { $('#adm-side').classList.toggle('open'); $('#admOverlay').classList.toggle('show'); };
  $('#admOverlay').onclick = $('#menuBtn').onclick;
  $('#admLogout').onclick = async (e) => { e.preventDefault(); await api.post('/admin/auth/logout').catch(() => {}); admRedirect(); };
  A.content = $('#admContent'); A.content.innerHTML = spinner;
  const pages = { dashboard, products, categories, orders, payments, users, inventory, shipments, reviews, settings };
  try { await pages[cur](); } catch (e) { if (e.status === 401) return admRedirect(); A.content.innerHTML = emptyState('bi-exclamation-triangle', 'Something went wrong', e.message); }
}

function adminLogin() {
  const f = $('#authForm'); api.get('/admin/auth/me').then((r) => { if (r.user) location.href = '/admin/dashboard.html'; }).catch(() => {});
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = formData(f);
    try { setLoading($('button', f), true); await api.post('/admin/auth/login', d); location.href = '/admin/dashboard.html'; }
    catch (err) { toast(err.message, 'error'); setLoading($('button', f), false); }
  });
}

// ---------------------------------------------------------------- dashboard
async function dashboard() {
  const d = await api.get('/admin/dashboard'), s = d.stats;
  const card = (ico, color, val, lbl) => `<div class="col-6 col-md-4 col-xl"><div class="stat-card"><div class="ico" style="background:${color}"><i class="bi ${ico}"></i></div><div><div class="val">${val}</div><div class="lbl">${lbl}</div></div></div></div>`;
  A.content.innerHTML = `<div class="row g-3 mb-3">${card('bi-box-seam', '#2874F0', s.totalProducts, 'Products')}${card('bi-tags', '#8b5cf6', s.totalCategories, 'Categories')}${card('bi-people', '#0ea5e9', s.totalCustomers, 'Customers')}${card('bi-bag-check', '#f97316', s.totalOrders, 'Total orders')}${card('bi-currency-rupee', '#16a34a', inr(s.totalSales), 'Total sales')}</div>
  <div class="row g-3 mb-4">${card('bi-hourglass-split', '#f59e0b', s.pendingOrders, 'Pending orders')}${card('bi-check2-circle', '#16a34a', s.deliveredOrders, 'Delivered')}${card('bi-x-circle', '#dc2626', s.cancelledOrders, 'Cancelled')}${card('bi-exclamation-triangle', '#d97706', s.lowStockCount, 'Low stock')}${card('bi-slash-circle', '#6b7280', s.outOfStockCount, 'Out of stock')}</div>
  <div class="row g-3 mb-4"><div class="col-lg-6"><div class="chart-box"><h6>Sales overview (last 6 months)</h6><canvas id="c1"></canvas></div></div><div class="col-lg-6"><div class="chart-box"><h6>Monthly orders</h6><canvas id="c2"></canvas></div></div>
  <div class="col-lg-6"><div class="chart-box"><h6>Products by category</h6><canvas id="c3"></canvas></div></div><div class="col-lg-6"><div class="chart-box"><h6>Order status distribution</h6><canvas id="c4"></canvas></div></div></div>
  <div class="row g-3"><div class="col-lg-7"><h6>Recent orders</h6>${table(['Order', 'Customer', 'Total', 'Status'], d.recentOrders.map((o) => `<tr><td><a href="/admin/orders.html?search=${o.orderId}">${esc(o.orderId)}</a></td><td>${esc(o.user ? o.user.name : '-')}</td><td>${inr(o.pricing.total)}</td><td>${statusBadge(o.status)}</td></tr>`))}</div>
  <div class="col-lg-5"><h6>Recent registrations</h6>${table(['Name', 'Email', 'Joined'], d.recentUsers.map((u) => `<tr><td>${esc(u.name)}</td><td class="small">${esc(u.email)}</td><td class="small">${fmtDate(u.createdAt)}</td></tr>`), 'No customers yet.')}
  <h6 class="mt-3">Low-stock products</h6>${table(['Product', 'Stock'], d.lowStock.map((p) => `<tr><td>${esc(p.name)}</td><td><span class="badge bg-warning text-dark">${p.stock}</span></td></tr>`), 'All products are well stocked.')}</div></div>`;
  if (!window.Chart) await new Promise((res) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  if (!window.Chart) { $$('.chart-box').forEach((b) => b.insertAdjacentHTML('beforeend', '<p class="text-muted small">Charts could not load (Chart.js CDN blocked).</p>')); return; }
  const pal = ['#2874F0', '#FF9F00', '#16a34a', '#dc2626', '#8b5cf6', '#0ea5e9', '#f97316', '#14b8a6', '#6b7280', '#ec4899', '#84cc16'];
  new Chart($('#c1'), { type: 'line', data: { labels: d.monthly.map((m) => m.label), datasets: [{ label: 'Sales (₹)', data: d.monthly.map((m) => m.sales), borderColor: '#2874F0', backgroundColor: 'rgba(40,116,240,.12)', fill: true, tension: .35 }] }, options: { plugins: { legend: { display: false } } } });
  new Chart($('#c2'), { type: 'bar', data: { labels: d.monthly.map((m) => m.label), datasets: [{ label: 'Orders', data: d.monthly.map((m) => m.orders), backgroundColor: '#FF9F00', borderRadius: 6 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
  new Chart($('#c3'), { type: 'doughnut', data: { labels: d.categoryDistribution.map((c) => c.name), datasets: [{ data: d.categoryDistribution.map((c) => c.count), backgroundColor: pal }] }, options: { plugins: { legend: { position: 'right' } } } });
  new Chart($('#c4'), { type: 'pie', data: { labels: d.statusDistribution.map((c) => c.status), datasets: [{ data: d.statusDistribution.map((c) => c.count), backgroundColor: pal }] }, options: { plugins: { legend: { position: 'right' } } } });
}

// ---------------------------------------------------------------- products
async function products() {
  const S = { page: 1, search: '', category: '', status: '', stock: '' };
  const cats = (await api.get('/admin/categories')).categories;
  A.content.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3"><input class="form-control" style="max-width:260px" id="fSearch" placeholder="Search products..."><select class="form-select" style="max-width:180px" id="fCat"><option value="">All categories</option>${cats.map((c) => `<option value="${c._id}">${esc(c.name)}</option>`).join('')}</select><select class="form-select" style="max-width:150px" id="fStatus"><option value="">All status</option><option value="active">Active</option><option value="inactive">Disabled</option></select><select class="form-select" style="max-width:150px" id="fStock"><option value="">Any stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select><button class="btn btn-primary ms-auto" id="addP"><i class="bi bi-plus-lg"></i> Add product</button></div><div id="plist">${spinner}</div>`;
  async function load() {
    const p = new URLSearchParams({ page: S.page, limit: 10, ...Object.fromEntries(Object.entries(S).filter(([k, v]) => v && k !== 'page')) });
    const r = await api.get('/admin/products?' + p);
    $('#plist').innerHTML = table(['', 'Product', 'Category', 'Price', 'Stock', 'Status', ''], r.products.map((x) => `<tr><td>${thumb(x)}</td><td><b>${esc(x.name)}</b><div class="small text-muted">${esc(x.brand)}</div></td><td>${esc(x.category ? x.category.name : '-')}</td><td>${inr(x.price)} <small class="text-muted text-decoration-line-through">${inr(x.mrp)}</small></td><td>${x.stock < 1 ? '<span class="badge bg-danger">0</span>' : x.stock <= x.lowStockThreshold ? `<span class="badge bg-warning text-dark">${x.stock}</span>` : x.stock}</td><td>${x.isActive ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-secondary">Disabled</span>'}</td><td class="text-nowrap"><button class="btn btn-sm btn-outline-primary" data-edit="${x._id}"><i class="bi bi-pencil"></i></button> <button class="btn btn-sm btn-outline-danger" data-del="${x._id}" data-name="${esc(x.name)}"><i class="bi bi-trash"></i></button></td></tr>`), 'No products match.') + pager(r.page, r.pages);
    $('#plist')._items = r.products;
  }
  const reload = () => arun(load);
  $('#fSearch').oninput = debounce((e) => { S.search = e.target.value; S.page = 1; reload(); });
  [['fCat', 'category'], ['fStatus', 'status'], ['fStock', 'stock']].forEach(([id, k]) => ($('#' + id).onchange = (e) => { S[k] = e.target.value; S.page = 1; reload(); }));
  $('#addP').onclick = async () => { if (await productModal(null, cats)) reload(); };
  $('#plist').addEventListener('click', async (e) => {
    const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); S.page = +pg.dataset.pg; return reload(); }
    const ed = e.target.closest('[data-edit]'); if (ed) { if (await productModal($('#plist')._items.find((x) => x._id === ed.dataset.edit), cats)) reload(); }
    const dl = e.target.closest('[data-del]'); if (dl && await confirmDialog(`Delete "${dl.dataset.name}"? It will also be removed from all carts and wishlists.`, { okText: 'Delete product' })) { await arun(async () => { await api.del(`/admin/products/${dl.dataset.del}`); toast('Product deleted', 'success'); await load(); }); }
  });
  reload();
}
function productModal(p, cats) {
  return new Promise((resolve) => {
    let images = p ? [...p.images] : [];
    const v = (k, d = '') => esc(p && p[k] !== undefined ? p[k] : d);
    const body = `<form id="pForm" novalidate><div class="row g-3">
      <div class="col-md-8"><label class="form-label">Product name *</label><input class="form-control" name="name" value="${v('name')}"></div>
      <div class="col-md-4"><label class="form-label">Category *</label><select class="form-select" name="category"><option value="">Select</option>${cats.map((c) => `<option value="${c._id}" ${p && p.category && (p.category._id === c._id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="col-md-4"><label class="form-label">Brand</label><input class="form-control" name="brand" value="${v('brand')}"></div>
      <div class="col-md-4"><label class="form-label">Original price (MRP) ₹ *</label><input class="form-control" type="number" min="1" name="mrp" value="${v('mrp')}"></div>
      <div class="col-md-4"><label class="form-label">Selling price ₹ * <span class="badge bg-success" id="discLbl"></span></label><input class="form-control" type="number" min="1" name="price" value="${v('price')}"></div>
      <div class="col-md-3"><label class="form-label">Stock *</label><input class="form-control" type="number" min="0" step="1" name="stock" value="${v('stock', 0)}"></div>
      <div class="col-md-3"><label class="form-label">Low-stock alert at</label><input class="form-control" type="number" min="0" name="lowStockThreshold" value="${v('lowStockThreshold', 5)}"></div>
      <div class="col-md-3"><label class="form-label">Return days (0 = none)</label><input class="form-control" type="number" min="0" name="returnDays" value="${v('returnDays', 7)}"></div>
      <div class="col-md-3"><label class="form-label">Rating (0-5)</label><input class="form-control" type="number" min="0" max="5" step="0.1" name="rating" value="${v('rating', 0)}"></div>
      <div class="col-12"><label class="form-label">Description *</label><textarea class="form-control" rows="3" name="description">${v('description')}</textarea></div>
      <div class="col-md-4"><label class="form-label">Colours (comma separated)</label><input class="form-control" name="colors" value="${esc(p ? p.colors.join(', ') : '')}"></div>
      <div class="col-md-4"><label class="form-label">Sizes (comma separated)</label><input class="form-control" name="sizes" value="${esc(p ? p.sizes.join(', ') : '')}" placeholder="S, M, L"></div>
      <div class="col-md-4"><label class="form-label">Search keywords</label><input class="form-control" name="tags" value="${esc(p ? p.tags.join(', ') : '')}"></div>
      <div class="col-md-6"><label class="form-label">Specifications (one per line: Key: Value)</label><textarea class="form-control" rows="4" name="specs">${esc(p ? p.specifications.map((s) => `${s.key}: ${s.value}`).join('\n') : '')}</textarea></div>
      <div class="col-md-6"><label class="form-label">Seller name</label><input class="form-control mb-2" name="sellerName" value="${v('sellerName', 'ShopSmart Retail')}"><label class="form-label">Return policy</label><textarea class="form-control" rows="2" name="returnPolicy">${v('returnPolicy', '7-day easy return if the product is unused and in original packaging.')}</textarea></div>
      <div class="col-12"><label class="form-label">Images * (first image is the main image)</label><div id="imgChips"></div><div class="input-group mb-2"><input class="form-control" id="imgUrl" placeholder="Paste an image URL (https://...)"><button class="btn btn-outline-secondary" type="button" id="imgAdd">Add URL</button></div><input class="form-control" type="file" id="imgFile" accept="image/*" multiple><div class="form-text">Uploads go to Cloudinary (if configured in .env) or to the backend/uploads folder. Max 5 MB each.</div></div>
      <div class="col-12 d-flex gap-4 flex-wrap"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="pActive" ${!p || p.isActive ? 'checked' : ''}><label class="form-check-label" for="pActive">Listed on store</label></div><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="pFeat" ${p && p.isFeatured ? 'checked' : ''}><label class="form-check-label" for="pFeat">Featured</label></div><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="pTrend" ${p && p.isTrending ? 'checked' : ''}><label class="form-check-label" for="pTrend">Trending</label></div></div></div></form>`;
    const { el, m } = modalShell(p ? 'Edit product' : 'Add product', body, '<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" data-ok>Save product</button>', 'modal-xl modal-dialog-scrollable');
    const f = el.querySelector('#pForm'), chips = el.querySelector('#imgChips');
    const drawChips = () => { chips.innerHTML = images.map((u, i) => `<span class="img-chip"><img src="${esc(u)}" alt=""><button type="button" data-rm="${i}">✕</button></span>`).join('') || '<div class="small text-muted mb-2">No images yet</div>'; };
    const disc = () => { const mrp = +f.elements.mrp.value, pr = +f.elements.price.value; el.querySelector('#discLbl').textContent = mrp > 0 && pr > 0 && pr <= mrp ? Math.round(((mrp - pr) / mrp) * 100) + '% off' : ''; };
    drawChips(); disc(); f.elements.mrp.oninput = f.elements.price.oninput = disc;
    chips.onclick = (e) => { const b = e.target.closest('[data-rm]'); if (b) { images.splice(+b.dataset.rm, 1); drawChips(); } };
    el.querySelector('#imgAdd').onclick = () => { const u = el.querySelector('#imgUrl').value.trim(); if (!/^https?:\/\/|^\//.test(u)) return toast('Enter a valid image URL', 'error'); images.push(u); el.querySelector('#imgUrl').value = ''; drawChips(); };
    el.querySelector('#imgFile').onchange = async (e) => {
      const files = [...e.target.files]; if (!files.length) return; const fd = new FormData(); files.forEach((x) => fd.append('images', x));
      await arun(async () => { const r = await api.post('/admin/upload', fd); images.push(...r.urls); drawChips(); toast(`${r.urls.length} image(s) uploaded (${r.storage})`, 'success'); }); e.target.value = '';
    };
    let saved = false;
    el.querySelector('[data-ok]').onclick = async (e) => {
      const d = formData(f);
      if (d.name.trim().length < 2) return toast('Enter the product name', 'error'); if (!d.category) return toast('Choose a category', 'error');
      if (!(+d.mrp > 0) || !(+d.price > 0)) return toast('Enter valid prices', 'error'); if (+d.price > +d.mrp) return toast('Selling price cannot be more than the original price', 'error');
      if (!Number.isInteger(+d.stock) || +d.stock < 0) return toast('Stock must be a whole number, 0 or more', 'error'); if (d.description.trim().length < 5) return toast('Enter a description', 'error'); if (!images.length) return toast('Add at least one image', 'error');
      const specifications = d.specs.split('\n').map((l) => { const i = l.indexOf(':'); return i > 0 ? { key: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : null; }).filter(Boolean);
      const payload = { ...d, specifications, images, isActive: el.querySelector('#pActive').checked, isFeatured: el.querySelector('#pFeat').checked, isTrending: el.querySelector('#pTrend').checked }; delete payload.specs;
      await arun(async () => { const r = p ? await api.put(`/admin/products/${p._id}`, payload) : await api.post('/admin/products', payload); toast(r.message, 'success'); saved = true; m.hide(); }, e.currentTarget);
    };
    el.addEventListener('hidden.bs.modal', () => resolve(saved)); m.show();
  });
}

// ---------------------------------------------------------------- categories
async function categories() {
  async function load() {
    const r = await api.get('/admin/categories');
    A.content.innerHTML = `<div class="d-flex mb-3"><button class="btn btn-primary ms-auto" id="addC"><i class="bi bi-plus-lg"></i> Add category</button></div>` + table(['Name', 'Icon', 'Products', 'Status', ''], r.categories.map((c) => `<tr><td><b>${esc(c.name)}</b><div class="small text-muted">${esc(c.description)}</div></td><td><i class="bi ${esc(c.icon)} fs-5"></i></td><td>${c.productCount}</td><td>${c.isActive ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-secondary">Hidden</span>'}</td><td class="text-nowrap"><button class="btn btn-sm btn-outline-primary" data-edit="${c._id}"><i class="bi bi-pencil"></i></button> <button class="btn btn-sm btn-outline-danger" data-del="${c._id}" data-name="${esc(c.name)}"><i class="bi bi-trash"></i></button></td></tr>`));
    A.content._items = r.categories;
  }
  async function modal(c) {
    const { el, m } = modalShell(c ? 'Edit category' : 'Add category', `<div class="mb-3"><label class="form-label">Name *</label><input class="form-control" id="cName" value="${esc(c ? c.name : '')}"></div><div class="mb-3"><label class="form-label">Icon (Bootstrap Icons class, e.g. bi-phone)</label><input class="form-control" id="cIcon" value="${esc(c ? c.icon : 'bi-tag')}"></div><div class="mb-3"><label class="form-label">Description</label><input class="form-control" id="cDesc" value="${esc(c ? c.description : '')}"></div><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="cAct" ${!c || c.isActive ? 'checked' : ''}><label class="form-check-label" for="cAct">Visible on store</label></div>`, '<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" data-ok>Save</button>');
    el.querySelector('[data-ok]').onclick = async (e) => {
      const body = { name: el.querySelector('#cName').value, icon: el.querySelector('#cIcon').value, description: el.querySelector('#cDesc').value, isActive: el.querySelector('#cAct').checked };
      if (body.name.trim().length < 2) return toast('Enter a category name', 'error');
      await arun(async () => { const r = c ? await api.put(`/admin/categories/${c._id}`, body) : await api.post('/admin/categories', body); toast(r.message, 'success'); m.hide(); await load(); }, e.currentTarget);
    }; m.show();
  }
  await load();
  A.content.addEventListener('click', async (e) => {
    if (e.target.closest('#addC')) modal(null);
    const ed = e.target.closest('[data-edit]'); if (ed) modal(A.content._items.find((c) => c._id === ed.dataset.edit));
    const dl = e.target.closest('[data-del]'); if (dl && await confirmDialog(`Delete category "${dl.dataset.name}"?`, { okText: 'Delete' })) await arun(async () => { await api.del(`/admin/categories/${dl.dataset.del}`); toast('Category deleted', 'success'); await load(); });
  });
}

// ---------------------------------------------------------------- orders
async function orders() {
  const S = { page: 1, search: qs('search') || '', status: '' };
  A.content.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3"><input class="form-control" style="max-width:280px" id="fSearch" placeholder="Order ID, customer name or email" value="${esc(S.search)}"><select class="form-select" style="max-width:200px" id="fStatus"><option value="">All statuses</option>${ORDER_STATUSES.map((s) => `<option>${s}</option>`).join('')}</select></div><div id="olist">${spinner}</div>`;
  async function load() {
    const r = await api.get(`/admin/orders?page=${S.page}&limit=10&search=${encodeURIComponent(S.search)}&status=${encodeURIComponent(S.status)}`);
    $('#olist').innerHTML = table(['Order', 'Date', 'Customer', 'Items', 'Total', 'Payment', 'Status', ''], r.orders.map((o) => `<tr><td><b>${esc(o.orderId)}</b></td><td class="small">${fmtDate(o.createdAt)}</td><td>${esc(o.user ? o.user.name : '-')}<div class="small text-muted">${esc(o.user ? o.user.email : '')}</div></td><td>${o.items.reduce((s, i) => s + i.quantity, 0)}</td><td>${inr(o.pricing.total)}</td><td><div class="small">${o.paymentMethod}</div>${statusBadge(o.paymentStatus)}</td><td>${statusBadge(o.status)}</td><td><button class="btn btn-sm btn-primary" data-view="${o.orderId}">Manage</button></td></tr>`), 'No orders found.') + pager(r.page, r.pages);
  }
  const reload = () => arun(load);
  $('#fSearch').oninput = debounce((e) => { S.search = e.target.value; S.page = 1; reload(); }); $('#fStatus').onchange = (e) => { S.status = e.target.value; S.page = 1; reload(); };
  $('#olist').addEventListener('click', (e) => { const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); S.page = +pg.dataset.pg; reload(); } const v = e.target.closest('[data-view]'); if (v) orderModal(v.dataset.view, reload); });
  reload(); if (S.search && S.search.startsWith('SS')) orderModal(S.search, reload);
}
async function orderModal(id, after) {
  const r = await arun(() => api.get(`/admin/orders/${id}`)); if (!r) return; const o = r.order, a = o.address;
  const { el, m } = modalShell('Order ' + o.orderId, `<div class="row g-3"><div class="col-md-6"><h6>Customer</h6><div class="small">${esc(r.user ? r.user.name : '-')}<br>${esc(r.user ? r.user.email : '')}<br>${esc(r.user ? r.user.mobile : '')}</div><h6 class="mt-3">Delivery address</h6><div class="small">${esc(a.fullName)}, ${esc(a.house)}, ${esc(a.street)}, ${esc(a.area)}, ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}<br>Mobile: ${esc(a.mobile)}</div><h6 class="mt-3">Delivery</h6><div class="small">${esc(o.delivery.label)} · ETA ${fmtDate(o.delivery.estimatedDelivery)}${o.delivery.slot ? ' · ' + esc(o.delivery.scheduledDate) + ' ' + esc(o.delivery.slot) : ''}</div></div>
    <div class="col-md-6"><h6>Payment</h6><div class="small">${o.paymentMethod} · ${statusBadge(o.paymentStatus)}<br>${r.payment && r.payment.razorpayPaymentId ? 'Txn: ' + esc(r.payment.razorpayPaymentId) : ''}</div><h6 class="mt-3">Items</h6>${o.items.map((i) => `<div class="small">${esc(i.name)} × ${i.quantity}${i.size ? ' (' + esc(i.size) + ')' : ''} - ${inr(i.price * i.quantity)}</div>`).join('')}<div class="fw-bold mt-1">Total: ${inr(o.pricing.total)}</div></div>
    <div class="col-12"><h6>History</h6><div class="small" style="max-height:120px;overflow:auto">${[...o.statusHistory].reverse().map((h) => `${fmtDateTime(h.at)} - <b>${esc(h.status)}</b> ${esc(h.note || '')} <span class="text-muted">(${esc(h.actor || '')})</span>`).join('<br>')}</div></div>
    <div class="col-12"><div class="border rounded-3 p-3 bg-light"><h6>Update status</h6><div class="row g-2"><div class="col-md-4"><select class="form-select" id="stSel">${ORDER_STATUSES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div class="col-md-5"><input class="form-control" id="stNote" placeholder="Note (optional)"></div><div class="col-md-3 d-grid"><button class="btn btn-primary" id="stBtn">Update</button></div></div><div class="form-text">Customers see this on their order and tracking pages. To add courier / tracking number use <a href="/admin/shipments.html">Shipments</a>.</div></div></div></div>`, '', 'modal-lg modal-dialog-scrollable');
  el.querySelector('#stBtn').onclick = async (e) => { const st = el.querySelector('#stSel').value; if (st === 'Cancelled' && !(await confirmDialog('Cancel this order? Stock will be restored and any online payment refunded.', { okText: 'Cancel order' }))) return; await arun(async () => { const x = await api.put(`/admin/orders/${id}/status`, { status: st, note: el.querySelector('#stNote').value }); toast(x.message, 'success'); m.hide(); after(); }, e.currentTarget); };
  m.show();
}

// ---------------------------------------------------------------- payments
async function payments() {
  const S = { page: 1, search: '', status: '', method: '' };
  A.content.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3"><input class="form-control" style="max-width:260px" id="fSearch" placeholder="Transaction / order ID"><select class="form-select" style="max-width:170px" id="fStatus"><option value="">All statuses</option>${['Pending', 'Successful', 'Failed', 'Refunded'].map((s) => `<option>${s}</option>`).join('')}</select><select class="form-select" style="max-width:170px" id="fMethod"><option value="">All methods</option><option value="RAZORPAY">Razorpay</option><option value="COD">Cash on Delivery</option></select></div><div id="plist">${spinner}</div>`;
  async function load() {
    const r = await api.get(`/admin/payments?page=${S.page}&limit=12&search=${encodeURIComponent(S.search)}&status=${S.status}&method=${S.method}`);
    $('#plist').innerHTML = table(['Date', 'Order', 'Customer', 'Method', 'Transaction ID', 'Amount', 'Status', ''], r.payments.map((p) => `<tr><td class="small">${fmtDateTime(p.createdAt)}</td><td>${p.order ? esc(p.order.orderId) : '-'}</td><td class="small">${esc(p.user ? p.user.name : '-')}</td><td>${p.method === 'COD' ? 'COD' : 'Razorpay' + (p.paymentMode ? ' · ' + esc(p.paymentMode) : '')}</td><td class="small">${esc(p.razorpayPaymentId || '-')}${p.failureReason ? `<div class="text-danger">${esc(p.failureReason)}</div>` : ''}${p.refundNote ? `<div class="text-danger">${esc(p.refundNote)}</div>` : ''}</td><td>${inr(p.amount)}${p.refund && p.refund.amount ? `<div class="small text-muted">Refunded ${inr(p.refund.amount)}</div>` : ''}</td><td>${statusBadge(p.status)}</td><td>${p.status === 'Successful' && p.method === 'RAZORPAY' && p.order && ['Cancelled', 'Returned', 'Return Requested'].includes(p.order.status) ? `<button class="btn btn-sm btn-outline-danger" data-refund="${p._id}">Refund</button>` : ''}</td></tr>`), 'No payments yet.') + pager(r.page, r.pages);
  }
  const reload = () => arun(load);
  $('#fSearch').oninput = debounce((e) => { S.search = e.target.value; S.page = 1; reload(); }); $('#fStatus').onchange = (e) => { S.status = e.target.value; S.page = 1; reload(); }; $('#fMethod').onchange = (e) => { S.method = e.target.value; S.page = 1; reload(); };
  $('#plist').addEventListener('click', async (e) => { const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); S.page = +pg.dataset.pg; reload(); } const rf = e.target.closest('[data-refund]'); if (rf && await confirmDialog('Refund the full amount to the customer through Razorpay?', { okText: 'Refund' })) await arun(async () => { const x = await api.post(`/admin/payments/${rf.dataset.refund}/refund`, { reason: 'Refund by admin' }); toast(x.message, 'success'); await load(); }); });
  reload();
}

// ---------------------------------------------------------------- customers
async function users() {
  const S = { page: 1, search: '' };
  A.content.innerHTML = `<div class="mb-3"><input class="form-control" style="max-width:320px" id="fSearch" placeholder="Search name, email or mobile"></div><div id="ulist">${spinner}</div>`;
  async function load() {
    const r = await api.get(`/admin/users?page=${S.page}&limit=12&search=${encodeURIComponent(S.search)}`);
    $('#ulist').innerHTML = table(['Name', 'Email', 'Mobile', 'Registered', 'Orders', 'Account', ''], r.users.map((u) => `<tr><td><b>${esc(u.name)}</b></td><td class="small">${esc(u.email)}</td><td>${esc(u.mobile)}</td><td class="small">${fmtDate(u.createdAt)}</td><td>${u.orders}</td><td>${u.isActive ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-danger">Deactivated</span>'}</td><td class="text-nowrap"><button class="btn btn-sm btn-outline-primary" data-view="${u.id}">View</button> <button class="btn btn-sm ${u.isActive ? 'btn-outline-danger' : 'btn-outline-success'}" data-toggle="${u.id}" data-active="${u.isActive}">${u.isActive ? 'Deactivate' : 'Activate'}</button></td></tr>`), 'No customers yet.') + pager(r.page, r.pages);
  }
  const reload = () => arun(load);
  $('#fSearch').oninput = debounce((e) => { S.search = e.target.value; S.page = 1; reload(); });
  $('#ulist').addEventListener('click', async (e) => {
    const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); S.page = +pg.dataset.pg; reload(); }
    const v = e.target.closest('[data-view]'); if (v) { const r = await arun(() => api.get(`/admin/users/${v.dataset.view}`)); if (r) { const { m } = modalShell(r.user.name, `<div class="small mb-3">${esc(r.user.email)} · ${esc(r.user.mobile)}<br>Registered: ${fmtDateTime(r.user.createdAt)}<br>Last login: ${fmtDateTime(r.user.lastLoginAt)}<br>Account: ${r.user.isActive ? 'Active' : 'Deactivated'}</div><h6>Order history (${r.orders.length})</h6>${r.orders.map((o) => `<div class="d-flex justify-content-between border-bottom py-1 small"><span>${esc(o.orderId)} · ${fmtDate(o.createdAt)}</span><span>${inr(o.pricing.total)} ${statusBadge(o.status)}</span></div>`).join('') || '<p class="text-muted small">No orders.</p>'}`, ''); m.show(); } }
    const t = e.target.closest('[data-toggle]'); if (t) { const on = t.dataset.active !== 'true'; if (await confirmDialog(on ? 'Activate this account?' : 'Deactivate this account? The customer will be logged out and cannot sign in.', { okText: on ? 'Activate' : 'Deactivate', okClass: on ? 'btn-success' : 'btn-danger' })) await arun(async () => { const r = await api.patch(`/admin/users/${t.dataset.toggle}/status`, { isActive: on }); toast(r.message, 'success'); await load(); }); }
  });
  reload();
}

// ---------------------------------------------------------------- inventory
async function inventory() {
  const S = { page: 1, filter: '', search: '' };
  A.content.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3 align-items-center"><div class="btn-group" id="invTabs"><button class="btn btn-outline-primary active" data-f="">All</button><button class="btn btn-outline-warning" data-f="low">Low stock <span class="badge bg-warning text-dark" id="lowN">0</span></button><button class="btn btn-outline-danger" data-f="out">Out of stock <span class="badge bg-danger" id="outN">0</span></button></div><input class="form-control ms-auto" style="max-width:260px" id="fSearch" placeholder="Search product"></div><div id="ilist">${spinner}</div><h6 class="mt-4">Recent inventory changes</h6><div id="logs"></div>`;
  async function load() {
    const r = await api.get(`/admin/inventory?page=${S.page}&limit=12&filter=${S.filter}&search=${encodeURIComponent(S.search)}`);
    $('#lowN').textContent = r.lowCount; $('#outN').textContent = r.outCount;
    $('#ilist').innerHTML = table(['', 'Product', 'Available', 'Alert at', 'Sold', 'Status', ''], r.products.map((p) => `<tr><td>${thumb(p)}</td><td>${esc(p.name)}</td><td><b>${p.stock}</b></td><td>${p.lowStockThreshold}</td><td>${p.sold}</td><td>${p.stock < 1 ? '<span class="badge bg-danger">Out of stock</span>' : p.stock <= p.lowStockThreshold ? '<span class="badge bg-warning text-dark">Low stock</span>' : '<span class="badge bg-success">In stock</span>'}</td><td><button class="btn btn-sm btn-primary" data-set="${p._id}" data-name="${esc(p.name)}" data-stock="${p.stock}">Update stock</button></td></tr>`), 'No products.') + pager(r.page, r.pages);
    const l = await api.get('/admin/inventory/logs');
    $('#logs').innerHTML = table(['When', 'Product', 'Change', 'Stock after', 'Reason'], l.logs.slice(0, 15).map((x) => `<tr><td class="small">${fmtDateTime(x.createdAt)}</td><td>${esc(x.productName)}</td><td class="${x.change < 0 ? 'text-danger' : 'text-success'} fw-bold">${x.change > 0 ? '+' : ''}${x.change}</td><td>${x.stockAfter}</td><td class="small">${esc(x.reason)} ${x.orderId ? '(' + esc(x.orderId) + ')' : ''}</td></tr>`), 'No changes yet.');
  }
  const reload = () => arun(load);
  $('#invTabs').onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; $$('#invTabs button').forEach((x) => x.classList.toggle('active', x === b)); S.filter = b.dataset.f; S.page = 1; reload(); };
  $('#fSearch').oninput = debounce((e) => { S.search = e.target.value; S.page = 1; reload(); });
  A.content.addEventListener('click', async (e) => {
    const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); S.page = +pg.dataset.pg; reload(); }
    const b = e.target.closest('[data-set]'); if (!b) return;
    const { el, m } = modalShell('Update stock', `<p class="mb-2"><b>${esc(b.dataset.name)}</b><br><span class="text-muted small">Current stock: ${b.dataset.stock}</span></p><label class="form-label">New stock quantity</label><input class="form-control mb-2" type="number" min="0" step="1" id="nStock" value="${b.dataset.stock}"><label class="form-label">Reason</label><input class="form-control" id="nReason" value="Restock">`, '<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" data-ok>Save</button>');
    el.querySelector('[data-ok]').onclick = async (ev) => { const n = el.querySelector('#nStock').value; if (!/^\d+$/.test(n)) return toast('Stock must be a whole number, 0 or more', 'error'); await arun(async () => { await api.patch(`/admin/inventory/${b.dataset.set}`, { stock: +n, reason: el.querySelector('#nReason').value }); toast('Stock updated', 'success'); m.hide(); await load(); }, ev.currentTarget); }; m.show();
  });
  reload();
}

// ---------------------------------------------------------------- shipments
async function shipments() {
  const S = { page: 1, search: '', status: '' };
  A.content.innerHTML = `<div class="d-flex flex-wrap gap-2 mb-3"><input class="form-control" style="max-width:240px" id="fSearch" placeholder="Order ID"><select class="form-select" style="max-width:200px" id="fStatus"><option value="">All statuses</option>${ORDER_STATUSES.map((s) => `<option>${s}</option>`).join('')}</select></div><div class="alert alert-info small"><i class="bi bi-info-circle"></i> These updates are entered by you and shown to customers. They are <b>not</b> live GPS tracking - that needs a courier API (see docs/DELIVERY_SETUP.md).</div><div id="slist">${spinner}</div>`;
  async function load() {
    const r = await api.get(`/admin/shipments?page=${S.page}&limit=10&search=${encodeURIComponent(S.search)}&status=${S.status}`);
    $('#slist').innerHTML = table(['Order', 'Destination', 'Courier', 'Tracking no.', 'ETA', 'Status', ''], r.shipments.map((s) => `<tr><td><b>${esc(s.orderId)}</b></td><td class="small">${s.order ? esc(s.order.address.city) + ', ' + esc(s.order.address.state) : '-'}</td><td>${esc(s.courier || '-')}</td><td class="small">${esc(s.trackingNumber || '-')}</td><td class="small">${fmtDate(s.estimatedDelivery)}</td><td>${statusBadge(s.status)}</td><td><button class="btn btn-sm btn-primary" data-ship="${s.orderId}">Update</button></td></tr>`), 'No shipments yet.') + pager(r.page, r.pages);
    $('#slist')._items = r.shipments;
  }
  const reload = () => arun(load);
  $('#fSearch').oninput = debounce((e) => { S.search = e.target.value; S.page = 1; reload(); }); $('#fStatus').onchange = (e) => { S.status = e.target.value; S.page = 1; reload(); };
  $('#slist').addEventListener('click', (e) => {
    const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); S.page = +pg.dataset.pg; reload(); }
    const b = e.target.closest('[data-ship]'); if (!b) return; const s = $('#slist')._items.find((x) => x.orderId === b.dataset.ship);
    const { el, m } = modalShell('Shipment · ' + s.orderId, `<div class="row g-3"><div class="col-md-6"><label class="form-label">Delivery partner</label><input class="form-control" id="shC" list="couriers" value="${esc(s.courier)}"><datalist id="couriers"><option>Delhivery</option><option>Blue Dart</option><option>DTDC</option><option>India Post</option><option>Ecom Express</option><option>XpressBees</option></datalist></div><div class="col-md-6"><label class="form-label">Tracking number (from the courier)</label><input class="form-control" id="shT" value="${esc(s.trackingNumber)}"></div>
      <div class="col-md-6"><label class="form-label">Estimated delivery date</label><input class="form-control" type="date" id="shE" value="${s.estimatedDelivery ? new Date(s.estimatedDelivery).toISOString().slice(0, 10) : ''}"></div><div class="col-md-6"><label class="form-label">Delivery status</label><select class="form-select" id="shS">${ORDER_STATUSES.map((x) => `<option ${x === s.status ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="col-md-6"><label class="form-label">Location (optional)</label><input class="form-control" id="shL" placeholder="e.g. Coimbatore hub"></div><div class="col-md-6"><label class="form-label">Shipment event note</label><input class="form-control" id="shN" placeholder="e.g. Handed to courier"></div></div>
      <h6 class="mt-3">Tracking history</h6><div class="small" style="max-height:140px;overflow:auto">${[...s.events].reverse().map((x) => `${fmtDateTime(x.at)} - <b>${esc(x.status)}</b> ${esc(x.note || '')} ${x.location ? '· ' + esc(x.location) : ''}`).join('<br>') || 'No events.'}</div>`, '<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" data-ok>Save shipment</button>', 'modal-lg');
    el.querySelector('[data-ok]').onclick = async (ev) => { await arun(async () => { await api.put(`/admin/orders/${s.orderId}/shipment`, { courier: el.querySelector('#shC').value, trackingNumber: el.querySelector('#shT').value, estimatedDelivery: el.querySelector('#shE').value || undefined, status: el.querySelector('#shS').value, location: el.querySelector('#shL').value, note: el.querySelector('#shN').value }); toast('Shipment updated - customer can see it now', 'success'); m.hide(); await load(); }, ev.currentTarget); }; m.show();
  });
  reload();
}

// ---------------------------------------------------------------- reviews
async function reviews() {
  let page = 1;
  async function load() {
    const r = await api.get(`/admin/reviews?page=${page}&limit=12`);
    A.content.innerHTML = table(['Product', 'Customer', 'Rating', 'Review', 'Date', ''], r.reviews.map((v) => `<tr><td>${esc(v.product ? v.product.name : '(deleted)')}</td><td>${esc(v.userName)}</td><td>${starsHtml(v.rating)}</td><td class="small" style="max-width:320px">${esc(v.comment)}</td><td class="small">${fmtDate(v.createdAt)}</td><td><button class="btn btn-sm btn-outline-danger" data-del="${v._id}"><i class="bi bi-trash"></i></button></td></tr>`), 'No reviews yet.') + pager(r.page, r.pages);
  }
  await load();
  A.content.addEventListener('click', async (e) => { const pg = e.target.closest('[data-pg]'); if (pg) { e.preventDefault(); page = +pg.dataset.pg; arun(load); } const d = e.target.closest('[data-del]'); if (d && await confirmDialog('Delete this review?', { okText: 'Delete' })) await arun(async () => { await api.del(`/admin/reviews/${d.dataset.del}`); toast('Review deleted', 'success'); await load(); }); });
}

// ---------------------------------------------------------------- settings
async function settings() {
  const { config: c } = await api.get('/admin/settings');
  A.content.innerHTML = `<div class="card-box mb-3"><h5>Delivery options &amp; fees</h5><p class="text-muted small">Customers see these at checkout. "Free above" = order value from which the fee becomes free (0 = never free).</p>
    ${c.options.map((o, i) => `<div class="border rounded-3 p-3 mb-3" data-opt="${i}"><div class="d-flex justify-content-between"><b>${esc(o.label)}</b><div class="form-check form-switch"><input class="form-check-input" type="checkbox" data-k="enabled" ${o.enabled ? 'checked' : ''}><label class="form-check-label small">Enabled</label></div></div>
      <div class="row g-2 mt-1"><div class="col-6 col-md-2"><label class="form-label small">Fee ₹</label><input class="form-control" type="number" min="0" data-k="baseFee" value="${o.baseFee}"></div><div class="col-6 col-md-2"><label class="form-label small">Free above ₹</label><input class="form-control" type="number" min="0" data-k="freeAbove" value="${o.freeAbove}"></div><div class="col-6 col-md-2"><label class="form-label small">Min days</label><input class="form-control" type="number" min="0" data-k="minDays" value="${o.minDays}"></div><div class="col-6 col-md-2"><label class="form-label small">Max days</label><input class="form-control" type="number" min="0" data-k="maxDays" value="${o.maxDays}"></div><div class="col-md-4"><label class="form-label small">Description</label><input class="form-control" data-k="description" value="${esc(o.description)}"></div>
      ${o.code === 'scheduled' ? `<div class="col-12"><label class="form-label small">Time slots (comma separated)</label><input class="form-control" data-k="slots" value="${esc(o.slots.join(', '))}"></div>` : ''}</div></div>`).join('')}
    <h6 class="mt-4">Tax &amp; Cash on Delivery</h6><div class="row g-2"><div class="col-md-3"><label class="form-label small">GST % included in prices</label><input class="form-control" type="number" min="0" max="50" id="sTax" value="${c.taxPercent}"></div><div class="col-md-3"><label class="form-label small">COD maximum order ₹</label><input class="form-control" type="number" min="0" id="sCod" value="${c.codMaxAmount}"></div><div class="col-md-3 d-flex align-items-end"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="sCodOn" ${c.codEnabled ? 'checked' : ''}><label class="form-check-label" for="sCodOn">Allow Cash on Delivery</label></div></div></div>
    <button class="btn btn-primary mt-3" id="saveSet"><i class="bi bi-save"></i> Save settings</button></div>`;
  $('#saveSet').onclick = async (e) => {
    const options = c.options.map((o, i) => { const row = $(`[data-opt="${i}"]`); const g = (k) => row.querySelector(`[data-k="${k}"]`); return { ...o, enabled: g('enabled').checked, baseFee: +g('baseFee').value, freeAbove: +g('freeAbove').value, minDays: +g('minDays').value, maxDays: +g('maxDays').value, description: g('description').value, slots: g('slots') ? g('slots').value : o.slots }; });
    await arun(async () => { const r = await api.put('/admin/settings', { options, taxPercent: +$('#sTax').value, codMaxAmount: +$('#sCod').value, codEnabled: $('#sCodOn').checked }); toast(r.message, 'success'); }, e.currentTarget);
  };
}
document.addEventListener('DOMContentLoaded', admInit);
