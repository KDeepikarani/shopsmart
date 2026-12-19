// Home page sections + the product listing page (search, filter, sort, pagination, load more).
document.addEventListener('DOMContentLoaded', async () => {
  const page = document.body.dataset.page;
  if (page === 'home') {
    const sections = { 'sec-featured': 'featured=true', 'sec-trending': 'trending=true', 'sec-best': 'sort=popularity', 'sec-new': 'sort=newest', 'sec-deals': 'sort=discount' };
    Object.keys(sections).forEach((id) => { $('#' + id).innerHTML = skeletonCards(4); });
    await NavReady;
    (window.CATEGORIES || []).forEach((c) => $('#homeCats').insertAdjacentHTML('beforeend', `<div class="col-4 col-md-3 col-lg"><a class="cat-tile" href="/user/products.html?category=${c.slug}"><i class="bi ${esc(c.icon)}"></i><span>${esc(c.name)}</span></a></div>`));
    for (const [id, q] of Object.entries(sections)) {
      api.get(`/products?${q}&limit=4`).then((r) => { $('#' + id).innerHTML = r.products.length ? r.products.map(productCard).join('') : '<div class="col-12 text-muted">No products yet.</div>'; })
        .catch((e) => { $('#' + id).innerHTML = `<div class="col-12 text-danger">${esc(e.message)}</div>`; });
    }
  }

  if (page === 'products') {
    const S = { search: qs('search') || '', category: qs('category') || '', sort: qs('sort') || 'newest', minPrice: qs('min') || '', maxPrice: qs('max') || '', inStock: qs('stock') === '1', page: Math.max(1, parseInt(qs('page')) || 1), pages: 1 };
    const grid = $('#grid');
    await NavReady;
    $('#catFilter').innerHTML = `<label class="choice-card py-2 mb-1 ${!S.category ? 'selected' : ''}"><input type="radio" name="cat" value="" class="me-2" ${!S.category ? 'checked' : ''}>All categories</label>` +
      (window.CATEGORIES || []).map((c) => `<label class="choice-card py-2 mb-1 ${S.category === c.slug ? 'selected' : ''}"><input type="radio" name="cat" value="${c.slug}" class="me-2" ${S.category === c.slug ? 'checked' : ''}>${esc(c.name)} <small class="text-muted">(${c.productCount})</small></label>`).join('');
    $('#sortSel').value = S.sort; $('#minP').value = S.minPrice; $('#maxP').value = S.maxPrice; $('#inStock').checked = S.inStock;

    const syncUrl = () => { const p = new URLSearchParams(); if (S.search) p.set('search', S.search); if (S.category) p.set('category', S.category); if (S.sort !== 'newest') p.set('sort', S.sort); if (S.minPrice) p.set('min', S.minPrice); if (S.maxPrice) p.set('max', S.maxPrice); if (S.inStock) p.set('stock', '1'); if (S.page > 1) p.set('page', S.page); history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '')); };
    async function load(append = false) {
      if (!append) grid.innerHTML = skeletonCards(8);
      const p = new URLSearchParams({ page: S.page, limit: 12, sort: S.sort });
      if (S.search) p.set('search', S.search); if (S.category) p.set('category', S.category); if (S.minPrice) p.set('minPrice', S.minPrice); if (S.maxPrice) p.set('maxPrice', S.maxPrice); if (S.inStock) p.set('inStock', 'true');
      try {
        const r = await api.get('/products?' + p); S.pages = r.pages; syncUrl();
        const cat = (window.CATEGORIES || []).find((c) => c.slug === S.category);
        $('#resultInfo').textContent = `${r.total} product${r.total === 1 ? '' : 's'}${S.search ? ` for "${S.search}"` : ''}${cat ? ` in ${cat.name}` : ''}`;
        const html = r.products.map(productCard).join('');
        if (append) grid.insertAdjacentHTML('beforeend', html);
        else grid.innerHTML = html || `<div class="col-12">${emptyState('bi-search', 'No products found', 'Try a different search or clear the filters.', '<button class="btn btn-primary mt-2" id="clearF2">Clear filters</button>')}</div>`;
        $('#loadMore').classList.toggle('d-none', S.page >= S.pages);
        const pg = $('#pager'); pg.innerHTML = '';
        if (S.pages > 1) { const mk = (n, label, dis, act) => `<li class="page-item ${dis ? 'disabled' : ''} ${act ? 'active' : ''}"><a class="page-link" href="#" data-p="${n}">${label}</a></li>`; let h = mk(S.page - 1, '«', S.page === 1);
          for (let i = 1; i <= S.pages; i++) if (i === 1 || i === S.pages || Math.abs(i - S.page) <= 1) h += mk(i, i, false, i === S.page); else if (Math.abs(i - S.page) === 2) h += '<li class="page-item disabled"><span class="page-link">…</span></li>';
          pg.innerHTML = h + mk(S.page + 1, '»', S.page === S.pages); }
      } catch (e) { grid.innerHTML = `<div class="col-12">${emptyState('bi-wifi-off', 'Could not load products', e.message)}</div>`; }
    }
    const reset = () => { S.page = 1; load(); };
    $('#catFilter').addEventListener('change', (e) => { S.category = e.target.value; $$('#catFilter .choice-card').forEach((l) => l.classList.toggle('selected', l.querySelector('input').checked)); reset(); });
    $('#sortSel').addEventListener('change', (e) => { S.sort = e.target.value; reset(); });
    $('#inStock').addEventListener('change', (e) => { S.inStock = e.target.checked; reset(); });
    $('#applyPrice').addEventListener('click', () => { S.minPrice = $('#minP').value; S.maxPrice = $('#maxP').value; if (S.minPrice && S.maxPrice && +S.minPrice > +S.maxPrice) return toast('Minimum price is more than maximum price', 'error'); reset(); });
    const clear = () => { Object.assign(S, { search: '', category: '', sort: 'newest', minPrice: '', maxPrice: '', inStock: false }); $('#sortSel').value = 'newest'; $('#minP').value = $('#maxP').value = ''; $('#inStock').checked = false; $$('#catFilter input').forEach((i) => (i.checked = i.value === '')); $$('#catFilter .choice-card').forEach((l) => l.classList.toggle('selected', l.querySelector('input').checked)); const ns = $('#navSearch'); if (ns) ns.elements.q.value = ''; reset(); };
    $('#clearF').addEventListener('click', clear); document.addEventListener('click', (e) => { if (e.target.id === 'clearF2') clear(); });
    $('#loadMore').addEventListener('click', () => { S.page++; load(true); });
    $('#pager').addEventListener('click', (e) => { const a = e.target.closest('[data-p]'); if (!a) return; e.preventDefault(); const n = +a.dataset.p; if (n < 1 || n > S.pages) return; S.page = n; load(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    load();
  }
});
