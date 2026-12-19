// Profile page: details, addresses, orders, payments, notifications, password.
document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'profile') return;
  await NavReady; if (!window.CURRENT_USER) return redirectToLogin();
  const u = window.CURRENT_USER;
  $('#pName').textContent = u.name; $('#pEmail').textContent = u.email; $('#pAvatar').textContent = u.name.trim()[0].toUpperCase();
  const f = $('#profileForm'); f.elements.name.value = u.name; f.elements.email.value = u.email; f.elements.mobile.value = u.mobile; $('#pSince').textContent = fmtDate(u.createdAt);
  $('#logoutBtn2').addEventListener('click', logout);
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = formData(f); const errs = [];
    if (d.name.trim().length < 2) errs.push({ field: 'name', message: 'Enter your full name' }); if (!/^[6-9]\d{9}$/.test(d.mobile)) errs.push({ field: 'mobile', message: 'Enter a valid 10-digit mobile number' });
    showFieldErrors(f, errs); if (errs.length) return;
    await run(async () => { const r = await api.put('/auth/profile', { name: d.name, mobile: d.mobile }); toast(r.message, 'success'); $('#pName').textContent = r.user.name; window.CURRENT_USER = r.user; }, $('button[type=submit]', f));
  });
  const pf = $('#pwForm');
  pf.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = formData(pf);
    if (!PW_RE.test(d.newPassword || '')) return setErr(pf, 'newPassword', 'Use 8+ characters with an uppercase letter, a lowercase letter and a number');
    if (d.newPassword !== d.confirmPassword) return setErr(pf, 'confirmPassword', 'Passwords do not match');
    await run(async () => { const r = await api.put('/auth/password', d); toast(r.message, 'success'); pf.reset(); showFieldErrors(pf, []); }, $('button[type=submit]', pf));
  });

  async function loadAddresses() {
    const box = $('#addrList');
    try {
      const r = await api.get('/addresses');
      box.innerHTML = r.addresses.length ? r.addresses.map((a) => `<div class="border rounded-3 p-3 mb-2 d-flex gap-3 flex-wrap"><div class="flex-grow-1"><b>${esc(a.fullName)}</b> <span class="badge bg-light text-dark border">${esc(a.label)}</span>${a.isDefault ? ' <span class="badge bg-primary-subtle text-primary-emphasis">Default</span>' : ''}<div class="small text-muted">${addressText(a)}</div><div class="small">Mobile: ${esc(a.mobile)}</div></div>
        <div class="text-nowrap">${a.isDefault ? '' : `<button class="btn btn-sm btn-outline-secondary" data-def="${a._id}">Set default</button> `}<button class="btn btn-sm btn-outline-primary" data-edit="${a._id}">Edit</button> <button class="btn btn-sm btn-outline-danger" data-del="${a._id}">Delete</button></div></div>`).join('') : emptyState('bi-geo-alt', 'No saved addresses', 'Add one to speed up checkout.');
      box._data = r.addresses;
    } catch (e) { box.innerHTML = `<p class="text-danger">${esc(e.message)}</p>`; }
  }
  $('#addAddrBtn').addEventListener('click', async () => { if (await openAddressModal()) loadAddresses(); });
  $('#addrList').addEventListener('click', async (e) => {
    const box = $('#addrList'), ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]'), df = e.target.closest('[data-def]');
    if (ed) { if (await openAddressModal(box._data.find((a) => a._id === ed.dataset.edit))) loadAddresses(); }
    if (dl && await confirmDialog('Delete this address?', { okText: 'Delete' })) await run(async () => { await api.del(`/addresses/${dl.dataset.del}`); toast('Address deleted', 'success'); loadAddresses(); });
    if (df) await run(async () => { const a = box._data.find((x) => x._id === df.dataset.def); await api.put(`/addresses/${a._id}`, { ...a, isDefault: true }); toast('Default address updated', 'success'); loadAddresses(); });
  });
  const tabLoaders = {
    orders: async () => { const r = await api.get('/orders?limit=5'); $('#tabOrders').innerHTML = r.orders.length ? r.orders.map((o) => `<a class="d-flex justify-content-between align-items-center border rounded-3 p-3 mb-2 text-dark" href="/user/order-details.html?orderId=${o.orderId}"><div><b>${esc(o.orderId)}</b><div class="small text-muted">${fmtDate(o.createdAt)} · ${o.items.length} item(s) · ${inr(o.pricing.total)}</div></div>${statusBadge(o.status)}</a>`).join('') + '<a href="/user/my-orders.html">View all orders →</a>' : emptyState('bi-box-seam', 'No orders yet', ''); },
    payments: async () => { const r = await api.get('/payments/history'); $('#tabPayments').innerHTML = r.payments.length ? `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>Date</th><th>Order</th><th>Method</th><th>Transaction ID</th><th>Amount</th><th>Status</th></tr></thead><tbody>${r.payments.map((p) => `<tr><td>${fmtDate(p.createdAt)}</td><td>${p.order ? esc(p.order.orderId) : '-'}</td><td>${p.method === 'COD' ? 'Cash on Delivery' : 'Razorpay' + (p.paymentMode ? ' (' + esc(p.paymentMode) + ')' : '')}</td><td class="small">${esc(p.razorpayPaymentId || '-')}</td><td>${inr(p.amount)}</td><td>${statusBadge(p.status)}</td></tr>`).join('')}</tbody></table></div>` : emptyState('bi-credit-card', 'No payments yet', ''); },
    notifications: async () => { const r = await api.get('/notifications'); $('#tabNotifications').innerHTML = r.notifications.length ? r.notifications.map((n) => `<div class="border-bottom py-2"><b>${esc(n.title)}</b><div class="small text-muted">${esc(n.message)} · ${fmtDateTime(n.createdAt)}</div></div>`).join('') : emptyState('bi-bell', 'No notifications', ''); }
  };
  $$('[data-bs-toggle="pill"]').forEach((b) => b.addEventListener('shown.bs.tab', () => { const k = b.dataset.load; if (k && tabLoaders[k]) tabLoaders[k]().catch((e) => toast(e.message, 'error')); }));
  loadAddresses();
  if (location.hash) { const t = $(`[data-bs-target="${location.hash}"]`); if (t) new bootstrap.Tab(t).show(); }
});
