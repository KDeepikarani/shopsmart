// My Orders, Order details and Order success pages (+ cancel / return actions).
const CANCEL_REASONS = ['Ordered by mistake', 'Found a better price elsewhere', 'Delivery is taking too long', 'Want to change the product or address', 'Other'];

function orderButtons(o) {
  return `<a class="btn btn-sm btn-outline-primary" href="/user/order-details.html?orderId=${o.orderId}"><i class="bi bi-receipt"></i> View details</a>
    <a class="btn btn-sm btn-primary" href="/user/track-order.html?orderId=${o.orderId}"><i class="bi bi-geo-alt"></i> Track order</a>
    ${o.canCancel ? `<button class="btn btn-sm btn-outline-danger" data-oact="cancel" data-id="${o.orderId}"><i class="bi bi-x-circle"></i> Cancel</button>` : ''}
    ${o.canReturn ? `<button class="btn btn-sm btn-outline-secondary" data-oact="return" data-id="${o.orderId}"><i class="bi bi-arrow-return-left"></i> Return</button>` : ''}`;
}
async function orderAction(act, id, after) {
  if (act === 'cancel') {
    const reason = await promptDialog({ title: 'Cancel order ' + id, label: 'Why do you want to cancel?', options: CANCEL_REASONS, required: false, okText: 'Cancel order', okClass: 'btn-danger' });
    if (reason === null) return;
    await run(async () => { const r = await api.post(`/orders/${id}/cancel`, { reason }); toast(r.message, 'success'); await after(); });
  } else if (act === 'return') {
    const reason = await promptDialog({ title: 'Return order ' + id, label: 'Tell us why you want to return this order', placeholder: 'e.g. Product is damaged / not as described', okText: 'Request return' });
    if (reason === null) return;
    await run(async () => { const r = await api.post(`/orders/${id}/return`, { reason }); toast(r.message, 'success'); await after(); });
  }
}
const payBadge = (o) => (o.paymentMethod === 'COD' && o.status === 'Cancelled' ? '<span class="text-muted">COD - not charged</span>' : statusBadge(o.paymentStatus));

document.addEventListener('DOMContentLoaded', async () => {
  const page = document.body.dataset.page;
  if (!['orders', 'order-details', 'order-success'].includes(page)) return;
  await NavReady; if (!window.CURRENT_USER) return redirectToLogin();
  const box = $('#ordersBox');

  if (page === 'orders') {
    let pageNo = 1, pages = 1;
    const card = (o) => `<div class="order-card"><div class="head"><div><div class="text-muted">ORDER PLACED</div><b>${fmtDate(o.createdAt)}</b></div><div><div class="text-muted">TOTAL</div><b>${inr(o.pricing.total)}</b></div><div><div class="text-muted">ORDER ID</div><b>${esc(o.orderId)}</b></div><div class="ms-auto">${statusBadge(o.status)}</div></div>
      <div class="p-3"><div class="d-flex flex-wrap gap-3 mb-3">${o.items.map((i) => `<a class="d-flex gap-2 align-items-center text-dark" href="/user/product-details.html?id=${i.product}"><img class="order-thumb" src="${esc(i.image || FALLBACK_IMG)}" alt=""><div class="small"><div class="fw-semibold">${esc(i.name)}</div><div class="text-muted">Qty ${i.quantity}${i.size ? ' · ' + esc(i.size) : ''}</div></div></a>`).join('')}</div>
      <div class="small text-muted mb-2">Payment: ${o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online (Razorpay)'} · ${payBadge(o)} &nbsp; Delivery: ${esc(o.delivery.label)}</div><div class="d-flex flex-wrap gap-2">${orderButtons(o)}</div></div></div>`;
    async function load(append) {
      try {
        const r = await api.get(`/orders?page=${pageNo}&limit=5`); pages = r.pages;
        if (!r.orders.length && !append) { box.innerHTML = emptyState('bi-box-seam', 'No orders yet', 'When you place an order it will show up here.', '<a class="btn btn-primary" href="/user/products.html">Start shopping</a>'); return; }
        const html = r.orders.map(card).join('');
        if (!append) box.innerHTML = '<div id="olist"></div><div class="text-center"><button class="btn btn-outline-primary d-none" id="moreOrders">Load more orders</button></div>';
        $('#olist').insertAdjacentHTML('beforeend', html); $('#moreOrders').classList.toggle('d-none', pageNo >= pages);
      } catch (e) { box.innerHTML = emptyState('bi-wifi-off', 'Could not load orders', e.message); }
    }
    box.addEventListener('click', (e) => { if (e.target.id === 'moreOrders') { pageNo++; load(true); } const b = e.target.closest('[data-oact]'); if (b) orderAction(b.dataset.oact, b.dataset.id, () => { pageNo = 1; return load(false); }); });
    load(false);
  }

  if (page === 'order-details' || page === 'order-success') {
    const id = qs('orderId');
    if (!id) { box.innerHTML = emptyState('bi-question-circle', 'No order selected', '', '<a class="btn btn-primary" href="/user/my-orders.html">My orders</a>'); return; }
    async function load() {
      let o; try { o = (await api.get(`/orders/${id}`)).order; } catch (e) { box.innerHTML = emptyState('bi-emoji-frown', e.status === 404 ? 'Order not found' : 'Could not load order', e.message, '<a class="btn btn-primary" href="/user/my-orders.html">My orders</a>'); return; }
      const a = o.address, p = o.pricing;
      if (page === 'order-success') {
        box.innerHTML = `<div class="card-box text-center mx-auto" style="max-width:640px"><i class="bi bi-check-circle-fill text-success" style="font-size:4.5rem"></i><h2 class="fw-bold mt-2">${o.paymentMethod === 'COD' ? 'Order placed!' : 'Payment successful!'}</h2><p class="text-muted">Thank you for shopping with ShopSmart. A confirmation is saved in your account.</p>
          <div class="text-start bg-light rounded-3 p-3 my-3"><div class="summary-row"><span>Order ID</span><b>${esc(o.orderId)}</b></div><div class="summary-row"><span>Amount</span><b>${inr(p.total)}</b></div><div class="summary-row"><span>Payment</span><b>${o.paymentMethod === 'COD' ? 'Cash on Delivery (pay when delivered)' : 'Paid online via Razorpay'}</b></div><div class="summary-row"><span>Delivery</span><b>${esc(o.delivery.label)}</b></div><div class="summary-row"><span>Estimated delivery</span><b>${fmtDate(o.delivery.estimatedDelivery)}</b></div><div class="summary-row"><span>Deliver to</span><b class="text-end">${esc(a.fullName)}, ${esc(a.city)}</b></div></div>
          <div class="d-flex flex-wrap gap-2 justify-content-center"><a class="btn btn-primary" href="/user/track-order.html?orderId=${o.orderId}"><i class="bi bi-geo-alt"></i> Track order</a><a class="btn btn-outline-primary" href="/user/my-orders.html">My orders</a><a class="btn btn-outline-secondary" href="/user/products.html">Continue shopping</a></div></div>`;
        return;
      }
      box.innerHTML = `<div class="d-flex flex-wrap align-items-center gap-2 mb-3"><h1 class="page-title mb-0">Order ${esc(o.orderId)}</h1>${statusBadge(o.status)}<div class="ms-auto d-flex gap-2 flex-wrap">${orderButtons(o).replace(/<a class="btn btn-sm btn-outline-primary" href="[^"]*"><i class="bi bi-receipt"><\/i> View details<\/a>/, '')}</div></div>
      <div class="row g-4"><div class="col-lg-8"><div class="card-box mb-3"><h5>Items</h5>${o.items.map((i) => `<div class="cart-item"><a href="/user/product-details.html?id=${i.product}"><img style="width:72px;height:72px" src="${esc(i.image || FALLBACK_IMG)}" alt=""></a><div class="flex-grow-1"><a class="fw-semibold text-dark" href="/user/product-details.html?id=${i.product}">${esc(i.name)}</a><div class="small text-muted">Qty ${i.quantity} × ${inr(i.price)}${i.size ? ' · Size ' + esc(i.size) : ''}${i.color ? ' · ' + esc(i.color) : ''}</div>${o.status === 'Delivered' || o.deliveredAt ? `<a class="small" href="/user/product-details.html?id=${i.product}#reviews"><i class="bi bi-star"></i> Write a review</a>` : ''}</div><b>${inr(i.price * i.quantity)}</b></div>`).join('')}</div>
        <div class="card-box"><h5>Status history</h5><ul class="list-unstyled mb-0">${[...o.statusHistory].reverse().map((h) => `<li class="d-flex justify-content-between border-bottom py-2"><div>${statusBadge(h.status)} <span class="small text-muted ms-2">${esc(h.note || '')}</span></div><small class="text-muted">${fmtDateTime(h.at)}</small></li>`).join('')}</ul></div></div>
      <div class="col-lg-4"><div class="card-box mb-3"><h6>Delivery address</h6><div class="small"><b>${esc(a.fullName)}</b><br>${esc(a.house)}, ${esc(a.street)}, ${esc(a.area)}<br>${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}<br>Mobile: ${esc(a.mobile)}</div></div>
        <div class="card-box mb-3"><h6>Delivery</h6><div class="small">${esc(o.delivery.label)}${o.delivery.slot ? '<br>Slot: ' + esc(o.delivery.scheduledDate) + ', ' + esc(o.delivery.slot) : ''}<br>Estimated: <b>${fmtDate(o.delivery.estimatedDelivery)}</b></div></div>
        <div class="card-box"><h6>Payment</h6><div class="small mb-2">${o.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online (Razorpay)'} · ${payBadge(o)}</div>
          <div class="summary-row"><span>Price</span><span>${inr(p.mrpTotal)}</span></div><div class="summary-row text-success"><span>Discount</span><span>− ${inr(p.discount)}</span></div><div class="summary-row"><span>Delivery</span><span>${p.deliveryFee ? inr(p.deliveryFee) : 'FREE'}</span></div><div class="summary-row total"><span>Total</span><span>${inr(p.total)}</span></div></div></div></div>`;
    }
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-oact]'); if (b) orderAction(b.dataset.oact, b.dataset.id, load); });
    load();
  }
});
