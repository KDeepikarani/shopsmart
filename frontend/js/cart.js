// Shopping cart: "Add to Cart" buttons everywhere + the cart page. Everything is saved in MongoDB.
async function quickAddToCart(id, btn) {
  if (btn && btn.dataset.sizes === '1') { toast('Please choose a size on the product page first.', 'info'); setTimeout(() => (location.href = `/user/product-details.html?id=${id}`), 800); return; }
  if (!window.CURRENT_USER) return redirectToLogin('Please log in to add items to your cart.');
  await run(async () => { const r = await api.post('/cart', { productId: id, quantity: 1 }); setCartCount(r.count); toast('Added to cart', 'success'); }, btn);
}

function renderCart(r) {
  const box = $('#cartBox'); setCartCount(r.count);
  if (!r.items.length) { box.innerHTML = emptyState('bi-cart-x', 'Your cart is empty', 'Looks like you have not added anything yet.', '<a class="btn btn-primary mt-2" href="/user/products.html">Start shopping</a>'); return; }
  const s = r.summary, blocked = r.items.some((i) => !i.available);
  const toFree = s.freeAbove > 0 && s.itemsTotal < s.freeAbove ? s.freeAbove - s.itemsTotal : 0;
  box.innerHTML = `<div class="row g-4"><div class="col-lg-8"><div class="card-box">
    <div class="d-flex justify-content-between align-items-center mb-2"><h5 class="mb-0">${r.items.length} product${r.items.length > 1 ? 's' : ''} (${r.count} item${r.count > 1 ? 's' : ''})</h5><button class="btn btn-sm btn-outline-danger" data-act="clear"><i class="bi bi-trash"></i> Clear cart</button></div>
    ${r.items.map((i) => `<div class="cart-item"><a href="/user/product-details.html?id=${i.product._id}"><img src="${esc(imgOf(i.product))}" alt="${esc(i.product.name)}"></a>
      <div class="flex-grow-1"><a class="fw-semibold text-dark" href="/user/product-details.html?id=${i.product._id}">${esc(i.product.name)}</a>
        <div class="small text-muted">${i.size ? 'Size: ' + esc(i.size) + ' &nbsp;' : ''}${i.color ? 'Colour: ' + esc(i.color) : ''}</div>
        <div class="my-1"><span class="price">${inr(i.product.price)}</span> <span class="mrp">${inr(i.product.mrp)}</span> <span class="off">${i.product.discountPercent}% off</span></div>
        ${i.available ? '' : `<div class="text-danger small fw-semibold"><i class="bi bi-exclamation-triangle"></i> ${i.stock < 1 ? 'Out of stock' : 'Only ' + i.stock + ' available'} - please update</div>`}
        <div class="d-flex flex-wrap align-items-center gap-3 mt-2"><div class="qty-box"><button data-act="dec" data-item="${i._id}" data-qty="${i.quantity}" aria-label="Decrease">−</button><span>${i.quantity}</span><button data-act="inc" data-item="${i._id}" data-qty="${i.quantity}" aria-label="Increase">+</button></div>
        <button class="btn btn-sm btn-link text-danger p-0" data-act="remove" data-item="${i._id}"><i class="bi bi-trash"></i> Remove</button></div></div>
      <div class="text-end fw-bold">${inr(i.lineTotal)}</div></div>`).join('')}
    <a href="/user/products.html" class="btn btn-outline-primary mt-3"><i class="bi bi-arrow-left"></i> Continue Shopping</a></div></div>
    <div class="col-lg-4"><div class="card-box sticky-summary"><h5 class="mb-3">Price details</h5>
      <div class="summary-row"><span>Price (${r.count} item${r.count > 1 ? 's' : ''})</span><span>${inr(s.mrpTotal)}</span></div>
      <div class="summary-row text-success"><span>Discount</span><span>− ${inr(s.discount)}</span></div>
      <div class="summary-row"><span>Delivery charges</span><span>${s.deliveryFee ? inr(s.deliveryFee) : '<span class="text-success">FREE</span>'}</span></div>
      <div class="summary-row total"><span>Total</span><span>${inr(s.total)}</span></div>
      ${s.discount > 0 ? `<div class="text-success small fw-semibold mt-2">You will save ${inr(s.discount)} on this order</div>` : ''}
      ${toFree > 0 ? `<div class="small text-muted mt-1"><i class="bi bi-truck"></i> Add ${inr(toFree)} more for free delivery</div>` : ''}
      <a class="btn btn-buy w-100 mt-3 py-2 ${blocked ? 'disabled' : ''}" href="/user/checkout.html?mode=cart">Proceed to Checkout <i class="bi bi-arrow-right"></i></a>
      ${blocked ? '<div class="small text-danger mt-2">Fix the unavailable items to continue.</div>' : ''}</div></div></div>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'cart') return;
  await NavReady;
  if (!window.CURRENT_USER) return redirectToLogin();
  const box = $('#cartBox');
  try { renderCart(await api.get('/cart')); } catch (e) { box.innerHTML = emptyState('bi-wifi-off', 'Could not load your cart', e.message); return; }
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, item = b.dataset.item, q = Number(b.dataset.qty);
    if (act === 'inc') await run(async () => renderCart(await api.put(`/cart/items/${item}`, { quantity: q + 1 })), b);
    else if (act === 'dec') { if (q <= 1) { if (await confirmDialog('Remove this item from your cart?', { okText: 'Remove' })) await run(async () => { renderCart(await api.del(`/cart/items/${item}`)); toast('Item removed', 'success'); }, b); } else await run(async () => renderCart(await api.put(`/cart/items/${item}`, { quantity: q - 1 })), b); }
    else if (act === 'remove') { if (await confirmDialog('Remove this item from your cart?', { okText: 'Remove' })) await run(async () => { renderCart(await api.del(`/cart/items/${item}`)); toast('Item removed', 'success'); }, b); }
    else if (act === 'clear') { if (await confirmDialog('Remove ALL items from your cart?', { okText: 'Clear cart' })) await run(async () => { renderCart(await api.del('/cart')); toast('Cart cleared', 'success'); }, b); }
  });
});
