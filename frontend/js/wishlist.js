// Wishlist: heart icons everywhere + the wishlist page. Saved per customer in MongoDB.
function updateHearts(id) {
  const on = WISH_IDS.has(String(id));
  $$(`[data-action="wish"][data-id="${id}"]`).forEach((b) => {
    b.classList.toggle('active', on); b.title = on ? 'Remove from wishlist' : 'Add to wishlist';
    if (b.dataset.label) b.innerHTML = `<i class="bi ${on ? 'bi-heart-fill' : 'bi-heart'}"></i> ${on ? 'Wishlisted' : 'Add to Wishlist'}`;
    else b.innerHTML = `<i class="bi ${on ? 'bi-heart-fill' : 'bi-heart'}"></i>`;
  });
}
async function toggleWishlist(id, btn) {
  if (!window.CURRENT_USER) return redirectToLogin('Please log in to use your wishlist.');
  id = String(id); const has = WISH_IDS.has(id); let done = false;
  btn.disabled = true;
  try {
    const r = has ? await api.del(`/wishlist/${id}`) : await api.post('/wishlist', { productId: id });
    has ? WISH_IDS.delete(id) : WISH_IDS.add(id); setWishCount(r.count); toast(has ? 'Removed from wishlist' : 'Added to wishlist', 'success'); done = true;
  } catch (e) { if (e.status === 401) redirectToLogin('Please log in again.'); else toast(e.message, 'error'); }
  finally { btn.disabled = false; }
  if (done) { updateHearts(id); if (document.body.dataset.page === 'wishlist' && has) loadWishlist(); }
}

async function loadWishlist() {
  const box = $('#wishBox');
  try {
    const r = await api.get('/wishlist'); setWishCount(r.count);
    if (!r.products.length) { box.innerHTML = emptyState('bi-heart', 'Your wishlist is empty', 'Tap the heart on any product to save it here.', '<a class="btn btn-primary mt-2" href="/user/products.html">Browse products</a>'); return; }
    box.innerHTML = `<div class="row g-3">${r.products.map((p) => `<div class="col-6 col-md-4 col-lg-3"><div class="product-card">
      <a class="pc-img" href="/user/product-details.html?id=${p._id}">${p.discountPercent > 0 ? `<span class="pc-badge">${p.discountPercent}% OFF</span>` : ''}<img src="${esc(imgOf(p))}" alt="${esc(p.name)}"></a>
      <div class="pc-body"><a class="pc-name" href="/user/product-details.html?id=${p._id}">${esc(p.name)}</a>
        <div><span class="price">${inr(p.price)}</span><span class="mrp">${inr(p.mrp)}</span><span class="off">${p.discountPercent}% off</span></div><div class="mt-1">${stockHtml(p)}</div>
        <div class="pc-actions"><button class="btn btn-primary" data-w="move" data-id="${p._id}" ${p.stock < 1 ? 'disabled' : ''}><i class="bi bi-cart-plus"></i> Move to Cart</button><button class="btn btn-outline-danger" data-w="remove" data-id="${p._id}"><i class="bi bi-trash"></i> Remove</button></div></div></div></div>`).join('')}</div>`;
  } catch (e) { box.innerHTML = emptyState('bi-wifi-off', 'Could not load your wishlist', e.message); }
}
document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'wishlist') return;
  await NavReady; if (!window.CURRENT_USER) return redirectToLogin();
  await loadWishlist();
  $('#wishBox').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-w]'); if (!b) return; const id = b.dataset.id;
    if (b.dataset.w === 'remove') { await run(async () => { const r = await api.del(`/wishlist/${id}`); WISH_IDS.delete(id); setWishCount(r.count); toast('Removed from wishlist', 'success'); }, b); loadWishlist(); }
    else await run(async () => {
      try { const r = await api.post(`/wishlist/${id}/move-to-cart`); WISH_IDS.delete(id); setWishCount(r.count); setCartCount(r.cartCount); toast('Moved to cart', 'success'); await loadWishlist(); }
      catch (err) { if (/size/i.test(err.message)) { toast('Please choose a size first.', 'info'); setTimeout(() => (location.href = `/user/product-details.html?id=${id}`), 800); } else throw err; }
    }, b);
  });
});
