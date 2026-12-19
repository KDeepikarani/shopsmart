// Single product page: gallery, options, quantity, Add to Cart, Buy Now, wishlist, reviews, related products.
document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'product') return;
  const id = qs('id'), box = $('#productBox');
  if (!id) { box.innerHTML = emptyState('bi-question-circle', 'No product selected', 'Please choose a product from the shop.', '<a class="btn btn-primary" href="/user/products.html">Go to shop</a>'); return; }
  await NavReady;
  let p, size = '', color = '', qty = 1;
  try { p = (await api.get(`/products/${id}`)).product; }
  catch (e) { box.innerHTML = emptyState('bi-emoji-frown', e.status === 404 ? 'Product not found' : 'Could not load product', e.status === 404 ? 'It may have been removed or is no longer available.' : e.message, '<a class="btn btn-primary" href="/user/products.html">Back to shop</a>'); return; }
  document.title = `${p.name} | ShopSmart`; color = p.colors[0] || '';
  const maxQty = Math.min(10, p.stock);
  const imgs = p.images.length ? p.images : [FALLBACK_IMG];
  const wished = WISH_IDS.has(String(p._id));
  let est = '';
  try { const d = await api.get(`/delivery/options?amount=${p.price}`); const s = d.options.find((o) => o.code === 'standard') || d.options[0]; if (s) est = `Delivery by <b>${fmtDate(s.latest)}</b> (${esc(s.label)}${s.fee ? ', ' + inr(s.fee) : ', free'})`; } catch (e) { /* optional */ }

  box.innerHTML = `
  <nav aria-label="breadcrumb"><ol class="breadcrumb small"><li class="breadcrumb-item"><a href="/index.html">Home</a></li><li class="breadcrumb-item"><a href="/user/products.html?category=${esc(p.category.slug)}">${esc(p.category.name)}</a></li><li class="breadcrumb-item active">${esc(p.name)}</li></ol></nav>
  <div class="row g-4"><div class="col-md-5"><div class="gallery-main"><img id="mainImg" src="${esc(imgs[0])}" alt="${esc(p.name)}"></div>
    <div class="thumbs">${imgs.map((u, i) => `<button class="${i ? '' : 'active'}" data-img="${esc(u)}" aria-label="Image ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join('')}</div></div>
  <div class="col-md-7"><div class="card-box">
    <div class="pc-brand">${esc(p.brand)}</div><h1 class="h3 fw-bold">${esc(p.name)}</h1>
    <div class="mb-2">${ratingPill(p.rating)} <span class="text-muted small ms-1">${p.numReviews.toLocaleString('en-IN')} rating${p.numReviews === 1 ? '' : 's'}</span></div>
    <div class="mb-2"><span class="price fs-2">${inr(p.price)}</span>${p.mrp > p.price ? `<span class="mrp fs-6">${inr(p.mrp)}</span><span class="off fs-6">${p.discountPercent}% off</span>` : ''}</div>
    <div class="mb-3">${stockHtml(p)}</div>
    ${p.colors.length ? `<div class="mb-2"><div class="form-label">Colour: <span id="colorLbl" class="fw-normal">${esc(color)}</span></div>${p.colors.map((c, i) => `<button class="opt-btn ${i ? '' : 'active'}" data-color="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    ${p.sizes.length ? `<div class="mb-2"><div class="form-label">Size</div>${p.sizes.map((s) => `<button class="opt-btn" data-size="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
    ${p.stock > 0 ? `<div class="mb-3"><div class="form-label">Quantity</div><div class="qty-box"><button id="qMinus" aria-label="Decrease">−</button><span id="qVal">1</span><button id="qPlus" aria-label="Increase">+</button></div></div>` : ''}
    <div class="d-flex flex-wrap gap-2 mb-3">
      <button class="btn btn-primary btn-lg px-4" id="addCart" ${p.stock < 1 ? 'disabled' : ''}><i class="bi bi-cart-plus"></i> Add to Cart</button>
      <button class="btn btn-buy btn-lg px-4" id="buyNow" ${p.stock < 1 ? 'disabled' : ''}><i class="bi bi-lightning-charge-fill"></i> Buy Now</button>
      <button class="btn btn-outline-secondary btn-lg pc-wish-d ${wished ? 'active' : ''}" data-action="wish" data-label="1" data-id="${p._id}" style="border-radius:9px"><i class="bi ${wished ? 'bi-heart-fill' : 'bi-heart'}"></i> ${wished ? 'Wishlisted' : 'Add to Wishlist'}</button></div>
    <hr><div class="info-row"><i class="bi bi-truck"></i><div>${est || 'Delivery options are shown at checkout.'}</div></div>
    <div class="info-row"><i class="bi bi-shop"></i><div>Sold by <b>${esc(p.sellerName)}</b></div></div>
    <div class="info-row"><i class="bi bi-arrow-return-left"></i><div>${esc(p.returnPolicy)}</div></div></div></div></div>

  <div class="card-box mt-4"><ul class="nav nav-tabs" role="tablist"><li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tDesc">Description</button></li><li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tSpec">Specifications</button></li><li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#tRev">Reviews (<span id="revCount">${p.numReviews}</span>)</button></li></ul>
    <div class="tab-content pt-3"><div class="tab-pane fade show active" id="tDesc"><p style="white-space:pre-line">${esc(p.description)}</p></div>
      <div class="tab-pane fade" id="tSpec">${p.specifications.length ? `<table class="table table-bordered spec-table"><tbody>${p.specifications.map((s) => `<tr><th>${esc(s.key)}</th><td>${esc(s.value)}</td></tr>`).join('')}<tr><th>Category</th><td>${esc(p.category.name)}</td></tr></tbody></table>` : '<p class="text-muted">No specifications added.</p>'}</div>
      <div class="tab-pane fade" id="tRev"><div id="revForm"></div><div id="revList"><div class="page-loader"><div class="spinner-border text-primary"></div></div></div></div></div></div>
  <div class="section-title"><h2>Related products</h2></div><div class="row g-3" id="related"></div>`;

  // gallery / options / quantity
  box.addEventListener('click', (e) => {
    const t = e.target.closest('[data-img]'); if (t) { $('#mainImg').src = t.dataset.img; $$('.thumbs button').forEach((b) => b.classList.toggle('active', b === t)); }
    const c = e.target.closest('[data-color]'); if (c) { color = c.dataset.color; $('#colorLbl').textContent = color; $$('[data-color]').forEach((b) => b.classList.toggle('active', b === c)); }
    const s = e.target.closest('[data-size]'); if (s) { size = s.dataset.size; $$('[data-size]').forEach((b) => b.classList.toggle('active', b === s)); }
  });
  if (p.stock > 0) {
    $('#qMinus').onclick = () => { if (qty > 1) $('#qVal').textContent = --qty; };
    $('#qPlus').onclick = () => { if (qty < maxQty) $('#qVal').textContent = ++qty; else toast(`You can order at most ${maxQty} of this item`, 'info'); };
  }
  const needSize = () => { if (p.sizes.length && !size) { toast('Please select a size', 'error'); return true; } return false; };
  $('#addCart').onclick = async (e) => {
    if (needSize()) return; if (!window.CURRENT_USER) return redirectToLogin('Please log in to add items to your cart.');
    await run(async () => { const r = await api.post('/cart', { productId: p._id, quantity: qty, size, color }); setCartCount(r.count); toast('Added to cart', 'success'); }, e.currentTarget);
  };
  $('#buyNow').onclick = () => {
    if (needSize()) return;
    Store.set('buynow', { productId: p._id, quantity: qty, size, color });
    if (!window.CURRENT_USER) { toast('Please log in to continue', 'info'); setTimeout(() => (location.href = '/user/login.html?next=' + encodeURIComponent('/user/checkout.html?mode=buynow')), 700); return; }
    location.href = '/user/checkout.html?mode=buynow';
  };

  // reviews
  async function loadReviews() {
    try {
      const r = await api.get(`/products/${p._id}/reviews`); $('#revCount').textContent = r.reviews.length;
      $('#revList').innerHTML = r.reviews.length ? r.reviews.map((v) => `<div class="review-item"><div class="d-flex justify-content-between"><div><b>${esc(v.userName)}</b> <span class="badge bg-success-subtle text-success-emphasis ms-1"><i class="bi bi-patch-check"></i> Verified purchase</span></div><small class="text-muted">${fmtDate(v.createdAt)}</small></div>${starsHtml(v.rating)}<p class="mb-0 mt-1">${esc(v.comment)}</p></div>`).join('') : '<p class="text-muted">No reviews yet. Buy this product and be the first to review it!</p>';
    } catch (e) { $('#revList').innerHTML = `<p class="text-danger">${esc(e.message)}</p>`; }
  }
  let stars = 0;
  if (window.CURRENT_USER) {
    $('#revForm').innerHTML = `<div class="border rounded-3 p-3 mb-3"><h6>Write a review</h6><div class="star-input mb-2" id="starIn">${[1, 2, 3, 4, 5].map((n) => `<i class="bi bi-star-fill" data-s="${n}"></i>`).join('')}</div><textarea class="form-control mb-2" id="revText" rows="3" placeholder="Share your experience (only customers who received this product can review)"></textarea><button class="btn btn-primary btn-sm" id="revSubmit">Submit review</button></div>`;
    $('#starIn').addEventListener('click', (e) => { const s = e.target.closest('[data-s]'); if (!s) return; stars = +s.dataset.s; $$('#starIn i').forEach((i) => i.classList.toggle('on', +i.dataset.s <= stars)); });
    $('#revSubmit').onclick = async (e) => { if (!stars) return toast('Please choose a star rating', 'error'); await run(async () => { const r = await api.post(`/products/${p._id}/reviews`, { rating: stars, comment: $('#revText').value }); toast(r.message, 'success'); $('#revText').value = ''; await loadReviews(); }, e.currentTarget); };
  } else $('#revForm').innerHTML = '<p class="small text-muted"><a href="/user/login.html?next=' + encodeURIComponent(location.pathname + location.search) + '">Log in</a> to write a review.</p>';
  loadReviews();
  api.get(`/products/${p._id}/related`).then((r) => { $('#related').innerHTML = r.products.slice(0, 4).map(productCard).join('') || '<div class="col-12 text-muted">No related products.</div>'; }).catch(() => {});
});
