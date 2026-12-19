// Checkout: address -> delivery option -> payment method. All prices come back from the server.
document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'checkout') return;
  await NavReady; if (!window.CURRENT_USER) return redirectToLogin();
  const root = $('#checkoutBox');
  const mode = qs('mode') === 'buynow' ? 'buynow' : 'cart';
  const item = mode === 'buynow' ? Store.get('buynow') : null;
  if (mode === 'buynow' && !item) { location.replace('/user/products.html'); return; }
  const S = { source: mode, item, addresses: [], addressId: null, deliveryCode: 'standard', scheduledDate: '', slot: '', pay: 'online', preview: null, options: [], key: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), busy: false, rzOk: true };
  const base = () => ({ source: S.source, item: S.item || undefined, deliveryCode: S.deliveryCode, scheduledDate: S.scheduledDate, slot: S.slot });

  async function loadPreview() {
    let code = S.deliveryCode, incomplete = false;
    if (code === 'scheduled' && (!S.scheduledDate || !S.slot)) { code = 'standard'; incomplete = true; }
    S.preview = await api.post('/orders/preview', { ...base(), deliveryCode: code }); S.incomplete = incomplete;
  }
  async function init() {
    try {
      const [a, h] = await Promise.all([api.get('/addresses'), api.get('/health').catch(() => ({ razorpayConfigured: true }))]);
      S.addresses = a.addresses; S.rzOk = h.razorpayConfigured; S.addressId = (a.addresses.find((x) => x.isDefault) || a.addresses[0] || {})._id || null;
      await loadPreview();
      S.options = (await api.get(`/delivery/options?amount=${S.preview.pricing.itemsTotal}`)).options;
      if (!S.options.find((o) => o.code === S.deliveryCode)) { S.deliveryCode = S.options[0].code; await loadPreview(); }
      if (!S.rzOk && S.preview.cod.enabled) S.pay = 'cod';
      render();
    } catch (e) {
      if (e.status === 401) return redirectToLogin();
      root.innerHTML = emptyState('bi-exclamation-triangle', 'Cannot start checkout', e.message, `<a class="btn btn-primary" href="${mode === 'cart' ? '/user/cart.html' : '/user/products.html'}">Go back</a>`);
    }
  }
  function render() {
    const P = S.preview, pr = P.pricing, u = window.CURRENT_USER;
    const opt = S.options.find((o) => o.code === S.deliveryCode);
    root.innerHTML = `<div class="row g-4"><div class="col-lg-8">
      <div class="card-box mb-3"><div class="step-head"><span class="num">1</span> Contact details</div><div class="row small"><div class="col-sm-4"><div class="text-muted">Name</div><b>${esc(u.name)}</b></div><div class="col-sm-4"><div class="text-muted">Email</div><b>${esc(u.email)}</b></div><div class="col-sm-4"><div class="text-muted">Mobile</div><b>${esc(u.mobile)}</b></div></div></div>
      <div class="card-box mb-3"><div class="step-head"><span class="num">2</span> Delivery address <button class="btn btn-sm btn-outline-primary ms-auto" id="addAddr"><i class="bi bi-plus-lg"></i> Add new address</button></div>
        ${S.addresses.length ? S.addresses.map((a) => `<label class="choice-card ${S.addressId === a._id ? 'selected' : ''}"><div class="d-flex gap-3"><input type="radio" name="addr" value="${a._id}" ${S.addressId === a._id ? 'checked' : ''}><div class="flex-grow-1"><b>${esc(a.fullName)}</b> <span class="badge bg-light text-dark border">${esc(a.label)}</span>${a.isDefault ? ' <span class="badge bg-primary-subtle text-primary-emphasis">Default</span>' : ''}<div class="small text-muted">${addressText(a)}</div><div class="small">Mobile: ${esc(a.mobile)}</div></div>
          <div class="text-nowrap"><button class="btn btn-sm btn-link" data-edit="${a._id}">Edit</button><button class="btn btn-sm btn-link text-danger" data-del="${a._id}">Delete</button></div></div></label>`).join('') : '<div class="alert alert-warning mb-0"><i class="bi bi-geo-alt"></i> You have no saved address. Click <b>Add new address</b> to continue.</div>'}</div>
      <div class="card-box mb-3"><div class="step-head"><span class="num">3</span> Delivery option</div>
        ${S.options.map((o) => `<label class="choice-card ${S.deliveryCode === o.code ? 'selected' : ''}"><div class="d-flex gap-3 align-items-start"><input type="radio" name="dlv" value="${o.code}" ${S.deliveryCode === o.code ? 'checked' : ''}><div class="flex-grow-1"><b>${esc(o.label)}</b><div class="small text-muted">${esc(o.description || '')}</div><div class="small">${o.code === 'scheduled' ? `Choose a day between ${fmtDate(o.earliest)} and ${fmtDate(o.latest)}` : `Arrives ${fmtDate(o.earliest)} - ${fmtDate(o.latest)}`}</div></div><b>${o.fee ? inr(o.fee) : '<span class="text-success">FREE</span>'}</b></div>
          ${o.code === 'scheduled' && S.deliveryCode === 'scheduled' ? `<div class="row g-2 mt-2"><div class="col-sm-6"><input type="date" class="form-control" id="schDate" min="${new Date(o.earliest).toISOString().slice(0, 10)}" max="${new Date(o.latest).toISOString().slice(0, 10)}" value="${S.scheduledDate}"></div><div class="col-sm-6"><select class="form-select" id="schSlot"><option value="">Select time slot</option>${o.slots.map((s) => `<option ${S.slot === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div></div>` : ''}</label>`).join('')}</div>
      <div class="card-box"><div class="step-head"><span class="num">4</span> Payment method</div>
        <label class="choice-card ${S.pay === 'online' ? 'selected' : ''}"><div class="d-flex gap-3"><input type="radio" name="pay" value="online" ${S.pay === 'online' ? 'checked' : ''}><div><b><i class="bi bi-credit-card-2-front me-1"></i> Pay online (Razorpay)</b><div class="small text-muted">UPI, Credit / Debit cards, Net banking and more</div>${S.rzOk ? '' : '<div class="small text-danger mt-1"><i class="bi bi-exclamation-triangle"></i> Online payment is not configured on this server yet.</div>'}</div></div></label>
        <label class="choice-card ${S.pay === 'cod' ? 'selected' : ''}" style="${P.cod.enabled ? '' : 'opacity:.6'}"><div class="d-flex gap-3"><input type="radio" name="pay" value="cod" ${S.pay === 'cod' ? 'checked' : ''} ${P.cod.enabled ? '' : 'disabled'}><div><b><i class="bi bi-cash-coin me-1"></i> Cash on Delivery</b><div class="small text-muted">${P.cod.enabled ? 'Pay in cash when your order arrives' : `Not available for this order (limit ${inr(P.cod.maxAmount)})`}</div></div></div></label></div>
    </div><div class="col-lg-4"><div class="card-box sticky-summary"><h5 class="mb-3">Order summary</h5>
      ${P.items.map((i) => `<div class="d-flex gap-2 mb-2"><img class="order-thumb" style="width:52px;height:52px" src="${esc(i.image || FALLBACK_IMG)}" alt=""><div class="small flex-grow-1"><div class="fw-semibold">${esc(i.name)}</div><div class="text-muted">Qty ${i.quantity}${i.size ? ' · ' + esc(i.size) : ''}${i.color ? ' · ' + esc(i.color) : ''} × ${inr(i.price)}</div></div><b class="small">${inr(i.price * i.quantity)}</b></div>`).join('')}<hr>
      <div class="summary-row"><span>Price (${pr.itemCount} item${pr.itemCount > 1 ? 's' : ''})</span><span>${inr(pr.mrpTotal)}</span></div>
      <div class="summary-row text-success"><span>Discount</span><span>− ${inr(pr.discount)}</span></div>
      <div class="summary-row"><span>Delivery (${esc(P.delivery.label)})</span><span>${pr.deliveryFee ? inr(pr.deliveryFee) : '<span class="text-success">FREE</span>'}</span></div>
      <div class="summary-row total"><span>Amount payable</span><span>${inr(pr.total)}</span></div><div class="small text-muted">Includes GST of ${inr(pr.taxIncluded)} (${pr.taxPercent}%)</div>
      <button class="btn btn-buy w-100 mt-3 py-2" id="placeBtn" ${S.addressId ? '' : 'disabled'}>${S.pay === 'online' ? `<i class="bi bi-lock-fill"></i> Pay ${inr(pr.total)}` : 'Place Order'}</button>
      ${S.addressId ? '' : '<div class="small text-danger mt-2">Select or add a delivery address.</div>'}<div class="small text-muted mt-2"><i class="bi bi-shield-check"></i> Prices and stock are re-verified on our server.</div></div></div></div>`;
  }
  async function refresh() { try { await loadPreview(); S.options = (await api.get(`/delivery/options?amount=${S.preview.pricing.itemsTotal}`)).options; render(); } catch (e) { toast(e.message, 'error'); } }

  root.addEventListener('change', async (e) => {
    if (e.target.name === 'addr') { S.addressId = e.target.value; render(); }
    else if (e.target.name === 'dlv') { S.deliveryCode = e.target.value; S.scheduledDate = ''; S.slot = ''; await refresh(); }
    else if (e.target.name === 'pay') { S.pay = e.target.value; render(); }
    else if (e.target.id === 'schDate') { S.scheduledDate = e.target.value; await refresh(); }
    else if (e.target.id === 'schSlot') { S.slot = e.target.value; await refresh(); }
  });
  root.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('#addAddr')) { const a = await openAddressModal(); if (a) { S.addresses = (await api.get('/addresses')).addresses; S.addressId = a._id; render(); } }
    const ed = t.closest('[data-edit]'); if (ed) { e.preventDefault(); const a = await openAddressModal(S.addresses.find((x) => x._id === ed.dataset.edit)); if (a) { S.addresses = (await api.get('/addresses')).addresses; render(); } }
    const dl = t.closest('[data-del]'); if (dl) { e.preventDefault(); if (await confirmDialog('Delete this address?', { okText: 'Delete' })) { await run(async () => { await api.del(`/addresses/${dl.dataset.del}`); S.addresses = (await api.get('/addresses')).addresses; if (S.addressId === dl.dataset.del) S.addressId = (S.addresses[0] || {})._id || null; toast('Address deleted', 'success'); render(); }); } }
    const pb = t.closest('#placeBtn');
    if (pb && !S.busy) {
      if (!S.addressId) return toast('Please select a delivery address', 'error');
      if (S.incomplete) return toast('Please choose a delivery date and time slot', 'error');
      S.busy = true;
      const payload = { ...base(), addressId: S.addressId, idempotencyKey: S.key };
      try {
        setLoading(pb, true);
        let r;
        if (S.pay === 'cod') r = await api.post('/orders', payload);
        else r = await startRazorpayPayment(payload);
        Store.del('buynow'); setCartCount(0); location.href = `/user/order-success.html?orderId=${r.orderId}`;
      } catch (err) {
        if (err.status === 401) return redirectToLogin();
        toast(err.message, err.cancelled ? 'info' : 'error'); setLoading(pb, false); S.busy = false;
        if (err.status === 409 || err.status === 400) refresh();
      }
    }
  });
  init();
});
