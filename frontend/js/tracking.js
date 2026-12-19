// Track My Order: timeline built from the status history + shipment details saved in MongoDB.
const STAGES = [['Order Placed', 'Pending', 'bi-bag-check'], ['Order Confirmed', 'Confirmed', 'bi-check2-circle'], ['Processing', 'Processing', 'bi-gear'], ['Packed', 'Packed', 'bi-box-seam'], ['Shipped', 'Shipped', 'bi-truck'], ['Out for Delivery', 'Out for Delivery', 'bi-bicycle'], ['Delivered', 'Delivered', 'bi-house-check']];
const FLOW_ORDER = STAGES.map((s) => s[1]);

document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'tracking') return;
  await NavReady; if (!window.CURRENT_USER) return redirectToLogin();
  const box = $('#trackBox'), id = (qs('orderId') || '').toUpperCase();
  if (!id) {
    let recent = []; try { recent = (await api.get('/orders?limit=6')).orders; } catch (e) { /* ignore */ }
    box.innerHTML = `<div class="card-box mx-auto" style="max-width:560px"><h5>Enter your order ID</h5><form id="tf" class="d-flex gap-2"><input class="form-control" name="id" placeholder="e.g. SS261215-AB12CD" required><button class="btn btn-primary">Track</button></form>
      ${recent.length ? `<hr><div class="small text-muted mb-2">Or pick a recent order</div>${recent.map((o) => `<a class="d-flex justify-content-between border rounded-3 p-2 mb-2 text-dark" href="?orderId=${o.orderId}"><span><b>${esc(o.orderId)}</b> <span class="text-muted small">${fmtDate(o.createdAt)}</span></span>${statusBadge(o.status)}</a>`).join('')}` : ''}</div>`;
    $('#tf').addEventListener('submit', (e) => { e.preventDefault(); location.search = '?orderId=' + encodeURIComponent(e.target.elements.id.value.trim()); });
    return;
  }
  let r;
  try { r = await api.get(`/orders/${id}/tracking`); } catch (e) { box.innerHTML = emptyState('bi-emoji-frown', e.status === 404 ? 'Order not found' : 'Could not load tracking', e.status === 404 ? 'Please check the order ID.' : e.message, '<a class="btn btn-primary" href="/user/my-orders.html">My orders</a>'); return; }
  const o = r.order, sh = r.shipment, hist = o.statusHistory;
  let idx = FLOW_ORDER.indexOf(o.status);
  const closed = ['Cancelled'].includes(o.status);
  if (idx < 0) { idx = o.status === 'Cancelled' ? Math.max(0, ...hist.map((h) => FLOW_ORDER.indexOf(h.status))) : 6; }
  const timeFor = (i) => { if (i === 0) return o.createdAt; const h = hist.find((x) => x.status === STAGES[i][1]); return h ? h.at : null; };
  const last = sh && sh.events.length ? sh.events[sh.events.length - 1] : { status: o.status, at: o.updatedAt, note: '' };
  box.innerHTML = `<div class="d-flex flex-wrap align-items-center gap-2 mb-3"><h1 class="page-title mb-0">Track order ${esc(o.orderId)}</h1>${statusBadge(o.status)}<a class="btn btn-sm btn-outline-primary ms-auto" href="/user/order-details.html?orderId=${o.orderId}">Order details</a></div>
  ${closed ? `<div class="alert alert-danger"><i class="bi bi-x-circle"></i> This order was <b>cancelled</b>${o.cancelReason ? ' (' + esc(o.cancelReason) + ')' : ''}.${o.paymentStatus === 'Refunded' ? ' Your payment has been refunded.' : ''}</div>` : ''}
  ${['Return Requested', 'Returned', 'Refunded'].includes(o.status) ? `<div class="alert alert-info"><i class="bi bi-arrow-return-left"></i> Return status: <b>${esc(o.status)}</b></div>` : ''}
  <div class="row g-4"><div class="col-lg-7"><div class="card-box"><h5 class="mb-3">Delivery progress</h5><ul class="timeline">${STAGES.map((s, i) => {
    const state = i < idx || (idx === 6 && i === 6 && !closed) ? 'done' : i === idx && !closed ? 'current' : closed && i <= idx ? 'done' : 'pending'; const t = timeFor(i);
    return `<li class="${state}"><span class="dot"><i class="bi ${state === 'done' ? 'bi-check-lg' : s[2]}"></i></span><div class="t-title">${s[0]}</div><div class="small text-muted">${t && state !== 'pending' ? fmtDateTime(t) : state === 'pending' ? 'Pending' : '-'}</div></li>`; }).join('')}</ul></div></div>
  <div class="col-lg-5"><div class="card-box mb-3"><h6>Shipment</h6>
    <div class="info-row"><i class="bi bi-calendar-event"></i><div>Order date<br><b>${fmtDateTime(o.createdAt)}</b></div></div>
    <div class="info-row"><i class="bi bi-clock-history"></i><div>Estimated delivery<br><b>${fmtDate((sh && sh.estimatedDelivery) || o.delivery.estimatedDelivery)}</b>${o.delivery.slot ? ' · ' + esc(o.delivery.slot) : ''}</div></div>
    <div class="info-row"><i class="bi bi-upc-scan"></i><div>Tracking number<br><b>${sh && sh.trackingNumber ? esc(sh.trackingNumber) : '<span class="text-muted">Not assigned yet</span>'}</b></div></div>
    <div class="info-row"><i class="bi bi-truck"></i><div>Delivery partner<br><b>${sh && sh.courier ? esc(sh.courier) : '<span class="text-muted">Not assigned yet</span>'}</b></div></div>
    <div class="info-row"><i class="bi bi-bell"></i><div>Latest update<br><b>${esc(last.status)}</b>${last.note ? ' - ' + esc(last.note) : ''}<br><small class="text-muted">${fmtDateTime(last.at)}</small></div></div></div>
  <div class="card-box mb-3"><h6>Delivering to</h6><div class="small"><b>${esc(o.address.fullName)}</b><br>${esc(o.address.house)}, ${esc(o.address.street)}, ${esc(o.address.area)}<br>${esc(o.address.city)}, ${esc(o.address.state)} - ${esc(o.address.pincode)}</div></div>
  <div class="card-box"><h6>Products</h6>${o.items.map((i) => `<div class="d-flex gap-2 align-items-center mb-2"><img class="order-thumb" style="width:48px;height:48px" src="${esc(i.image || FALLBACK_IMG)}" alt=""><div class="small">${esc(i.name)}<div class="text-muted">Qty ${i.quantity}</div></div></div>`).join('')}</div></div></div>
  <div class="card-box mt-4"><h5>Tracking history</h5>${sh && sh.events.length ? `<ul class="list-unstyled mb-0">${[...sh.events].reverse().map((ev) => `<li class="d-flex justify-content-between flex-wrap border-bottom py-2"><div>${statusBadge(ev.status)} <span class="small ms-2">${esc(ev.note || '')}</span>${ev.location ? ` <span class="small text-muted"><i class="bi bi-geo-alt"></i> ${esc(ev.location)}</span>` : ''}</div><small class="text-muted">${fmtDateTime(ev.at)}</small></li>`).join('')}</ul>` : '<p class="text-muted mb-0">No updates yet.</p>'}
    <div class="alert alert-light border small mt-3 mb-0"><i class="bi bi-info-circle"></i> ${esc(r.note)} ${r.liveTracking ? '' : 'Live courier tracking is not connected for this store.'}</div></div>`;
});
