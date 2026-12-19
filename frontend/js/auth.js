// Login, signup, forgot/reset password pages + logout.
async function logout() {
  try { await api.post('/auth/logout'); } catch (e) { /* ignore */ }
  location.href = '/index.html';
}
const PW_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
function pwStrength(p) { let s = 0; if (p.length >= 8) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++; return s; }

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page, form = $('#authForm');
  if (!form) return;
  const btn = $('button[type=submit]', form);

  if (page === 'login') {
    NavReady.then(() => { if (window.CURRENT_USER) location.href = safeNext(qs('next')); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const d = formData(form); showFieldErrors(form, []);
      if (!/^\S+@\S+\.\S+$/.test(d.email || '')) return setErr(form, 'email', 'Enter a valid email address');
      if (!d.password) return setErr(form, 'password', 'Enter your password');
      try { setLoading(btn, true); await api.post('/auth/login', { email: d.email, password: d.password, remember: form.elements.remember.checked }); toast('Welcome back!', 'success'); location.href = safeNext(qs('next')); }
      catch (err) { toast(err.message, 'error'); setLoading(btn, false); }
    });
  }

  if (page === 'signup') {
    const pw = form.elements.password, meter = $('#pwMeter div');
    pw.addEventListener('input', () => { const s = pwStrength(pw.value); meter.style.width = (s * 25) + '%'; meter.style.background = ['#ef4444', '#ef4444', '#f59e0b', '#22c55e', '#16a34a'][s]; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const d = formData(form); const errs = [];
      if ((d.name || '').trim().length < 2) errs.push({ field: 'name', message: 'Enter your full name' });
      if (!/^\S+@\S+\.\S+$/.test(d.email || '')) errs.push({ field: 'email', message: 'Enter a valid email address' });
      if (!/^[6-9]\d{9}$/.test(d.mobile || '')) errs.push({ field: 'mobile', message: 'Enter a valid 10-digit mobile number' });
      if (!PW_RE.test(d.password || '')) errs.push({ field: 'password', message: 'Use 8+ characters with an uppercase letter, a lowercase letter and a number' });
      if (d.password !== d.confirmPassword) errs.push({ field: 'confirmPassword', message: 'Passwords do not match' });
      if (!form.elements.terms.checked) errs.push({ field: 'terms', message: 'Please accept the terms and conditions' });
      showFieldErrors(form, errs); if (errs.length) return;
      try { setLoading(btn, true); await api.post('/auth/register', { ...d, terms: true }); toast('Account created! Please log in.', 'success'); setTimeout(() => (location.href = '/user/login.html'), 900); }
      catch (err) { if (err.data && err.data.errors) showFieldErrors(form, err.data.errors); toast(err.message, 'error'); setLoading(btn, false); }
    });
  }

  if (page === 'forgot') {
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const d = formData(form);
      if (!/^\S+@\S+\.\S+$/.test(d.email || '')) return setErr(form, 'email', 'Enter a valid email address');
      await run(async () => { const r = await api.post('/auth/forgot-password', { email: d.email }); $('#forgotDone').classList.remove('d-none'); form.classList.add('d-none'); toast(r.message, 'success'); }, btn);
    });
  }

  if (page === 'reset') {
    const token = qs('token'); if (!token) { toast('This reset link is invalid.', 'error'); }
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const d = formData(form);
      if (!PW_RE.test(d.password || '')) return setErr(form, 'password', 'Use 8+ characters with an uppercase letter, a lowercase letter and a number');
      if (d.password !== d.confirmPassword) return setErr(form, 'confirmPassword', 'Passwords do not match');
      await run(async () => { await api.post('/auth/reset-password', { token, password: d.password, confirmPassword: d.confirmPassword }); toast('Password reset! Please log in.', 'success'); setTimeout(() => (location.href = '/user/login.html'), 1000); }, btn);
    });
  }
});
