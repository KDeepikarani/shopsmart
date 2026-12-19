// Add / edit address popup (used on the checkout page and the profile page). Saved in MongoDB.
const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'];

function addressText(a) { return `${esc(a.house)}, ${esc(a.street)}, ${esc(a.area)}, ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}${a.landmark ? ' (Near ' + esc(a.landmark) + ')' : ''}`; }

function openAddressModal(addr = null) {
  return new Promise((resolve) => {
    const v = (k) => esc(addr ? addr[k] || '' : (k === 'fullName' && window.CURRENT_USER ? window.CURRENT_USER.name : k === 'mobile' && window.CURRENT_USER ? window.CURRENT_USER.mobile : ''));
    const f = (name, label, ph = '', col = 6, type = 'text') => `<div class="col-md-${col}"><label class="form-label">${label}</label><input class="form-control" name="${name}" type="${type}" value="${v(name)}" placeholder="${ph}"><div class="invalid-feedback" data-for="${name}"></div></div>`;
    const body = `<form id="addrForm" novalidate><div class="row g-3">
      ${f('fullName', 'Full name *')}${f('mobile', 'Mobile number *', '10-digit number')}${f('house', 'House / Flat no. *', '12A')}${f('street', 'Street *')}${f('area', 'Area / Locality *')}${f('city', 'City *')}
      <div class="col-md-6"><label class="form-label">State *</label><select class="form-select" name="state"><option value="">Select state</option>${STATES.map((s) => `<option ${addr && addr.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select><div class="invalid-feedback" data-for="state"></div></div>
      ${f('pincode', 'Pincode *', '6 digits')}${f('landmark', 'Landmark (optional)')}
      <div class="col-md-6"><label class="form-label">Save as</label><select class="form-select" name="label">${['Home', 'Work', 'Other'].map((l) => `<option ${addr && addr.label === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="adDef" ${addr && addr.isDefault ? 'checked' : ''}><label class="form-check-label" for="adDef">Make this my default address</label></div></div></div></form>`;
    const { el, m } = modalShell(addr ? 'Edit address' : 'Add new address', body, '<button class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" data-ok>Save address</button>', 'modal-lg');
    let result = null; const form = el.querySelector('#addrForm');
    el.querySelector('[data-ok]').onclick = async (e) => {
      const d = formData(form); d.isDefault = el.querySelector('#adDef').checked; const errs = [];
      if (d.fullName.trim().length < 2) errs.push({ field: 'fullName', message: 'Enter the full name' });
      if (!/^[6-9]\d{9}$/.test(d.mobile)) errs.push({ field: 'mobile', message: 'Enter a valid 10-digit mobile number' });
      ['house', 'street', 'area'].forEach((k) => { if (!d[k].trim()) errs.push({ field: k, message: 'This field is required' }); });
      if (!/^[A-Za-z .'-]{2,}$/.test(d.city)) errs.push({ field: 'city', message: 'Enter a valid city name (letters only)' });
      if (!d.state) errs.push({ field: 'state', message: 'Select a state' });
      if (!/^[1-9]\d{5}$/.test(d.pincode)) errs.push({ field: 'pincode', message: 'Enter a valid 6-digit pincode' });
      showFieldErrors(form, errs); if (errs.length) return;
      try { setLoading(e.currentTarget, true); const r = addr ? await api.put(`/addresses/${addr._id}`, d) : await api.post('/addresses', d); result = r.address; toast(r.message, 'success'); m.hide(); }
      catch (err) { if (err.status === 401) return redirectToLogin(); if (err.data && err.data.errors) showFieldErrors(form, err.data.errors); toast(err.message, 'error'); setLoading(e.currentTarget, false); }
    };
    el.addEventListener('hidden.bs.modal', () => resolve(result)); m.show();
  });
}
