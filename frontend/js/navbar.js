// Builds the navigation bar + footer on every page and keeps the cart / wishlist counts in sync with MongoDB.
window.CURRENT_USER = null; window.WISH_IDS = new Set();
function setCartCount(n) { const el = $('#cartCount'); if (!el) return; el.textContent = n > 99 ? '99+' : n; el.classList.toggle('show', n > 0); window.CART_COUNT = n; }
function setWishCount(n) { const el = $('#wishCount'); if (!el) return; el.textContent = n > 99 ? '99+' : n; el.classList.toggle('show', n > 0); }

async function initNavbar() {
  const nav = $('#site-navbar'), foot = $('#site-footer');
  const active = (new URLSearchParams(location.search)).get('category') || '';
  if (nav) nav.innerHTML = `
  <div class="ss-topbar"><i class="bi bi-truck"></i> Free standard delivery on orders above ₹499 &nbsp;|&nbsp; <i class="bi bi-shield-check"></i> Secure Razorpay payments</div>
  <header class="ss-header sticky-top"><div class="container"><div class="ss-nav">
    <a class="ss-brand" href="/index.html" title="ShopSmart home"><i class="bi bi-bag-heart-fill"></i> Shop<span>Smart</span></a>
    <form class="ss-search" id="navSearch" role="search"><input type="search" name="q" placeholder="Search for products, brands and more" aria-label="Search products" value="${esc(qs('search') || '')}"><button type="submit" aria-label="Search"><i class="bi bi-search"></i></button></form>
    <div class="nav-icons">
      <a class="nav-icon" href="/index.html" title="Home"><i class="bi bi-house"></i></a>
      <a class="nav-icon" href="/user/wishlist.html" title="Wishlist"><i class="bi bi-heart"></i><span class="count-badge" id="wishCount">0</span></a>
      <a class="nav-icon" href="/user/cart.html" title="Cart"><i class="bi bi-cart3"></i><span class="count-badge" id="cartCount">0</span></a>
      <span id="navAccount"><a class="nav-btn" href="/user/login.html?next=${encodeURIComponent(location.pathname + location.search)}">Login</a></span>
    </div></div></div>
    <div class="cat-strip"><div class="container" id="catStrip"><a href="/user/products.html" class="${location.pathname.endsWith('products.html') && !active ? 'active' : ''}"><i class="bi bi-grid"></i> All Products</a></div></div>
  </header>`;
  if (foot) foot.innerHTML = `
  <footer class="ss-footer"><div class="container"><div class="row g-4">
    <div class="col-md-4"><h6 class="fs-5"><i class="bi bi-bag-heart-fill text-warning"></i> ShopSmart</h6><p class="small">A full-stack e-commerce project with secure payments, live order tracking and an admin panel.</p></div>
    <div class="col-6 col-md-2"><h6>Shop</h6><a href="/user/products.html">All products</a><a href="/user/wishlist.html">Wishlist</a><a href="/user/cart.html">Cart</a></div>
    <div class="col-6 col-md-2"><h6>Account</h6><a href="/user/profile.html">My profile</a><a href="/user/my-orders.html">My orders</a><a href="/user/track-order.html">Track order</a></div>
    <div class="col-md-4"><h6>Stay updated</h6><form class="news-form d-flex gap-2"><input class="form-control" type="email" name="email" placeholder="Your email" required aria-label="Email"><button class="btn btn-accent" type="submit">Subscribe</button></form></div>
  </div><div class="copy">© ${new Date().getFullYear()} ShopSmart. Payments are processed by Razorpay.</div></div></footer>`;

  const search = $('#navSearch');
  if (search) search.addEventListener('submit', (e) => { e.preventDefault(); const q = search.elements.q.value.trim(); location.href = '/user/products.html' + (q ? '?search=' + encodeURIComponent(q) : ''); });
  $$('.news-form').forEach((news) => news.addEventListener('submit', async (e) => { e.preventDefault(); await run(async () => { const r = await api.post('/newsletter', { email: news.elements.email.value }); toast(r.message, 'success'); news.reset(); }, $('button', news)); }));

  // who is logged in + categories (in parallel)
  const [me, cats] = await Promise.all([api.get('/auth/me').catch(() => ({ user: null })), api.get('/categories').catch(() => ({ categories: [] }))]);
  window.CATEGORIES = cats.categories;
  const strip = $('#catStrip');
  if (strip) cats.categories.forEach((c) => strip.insertAdjacentHTML('beforeend', `<a href="/user/products.html?category=${c.slug}" class="${active === c.slug ? 'active' : ''}"><i class="bi ${esc(c.icon)}"></i> ${esc(c.name)}</a>`));
  window.CURRENT_USER = me.user;
  const acc = $('#navAccount');
  if (me.user && acc) {
    acc.innerHTML = `<div class="dropdown"><button class="nav-icon" data-bs-toggle="dropdown" aria-expanded="false" title="${esc(me.user.name)}"><i class="bi bi-person-circle"></i></button>
      <ul class="dropdown-menu dropdown-menu-end shadow border-0" style="border-radius:12px"><li class="px-3 py-2"><div class="fw-bold">${esc(me.user.name)}</div><div class="small text-muted">${esc(me.user.email)}</div></li><li><hr class="dropdown-divider"></li>
      <li><a class="dropdown-item" href="/user/profile.html"><i class="bi bi-person me-2"></i>My Profile</a></li><li><a class="dropdown-item" href="/user/my-orders.html"><i class="bi bi-box-seam me-2"></i>My Orders</a></li>
      <li><a class="dropdown-item" href="/user/wishlist.html"><i class="bi bi-heart me-2"></i>Wishlist</a></li><li><hr class="dropdown-divider"></li>
      <li><button class="dropdown-item text-danger" id="logoutBtn"><i class="bi bi-box-arrow-right me-2"></i>Logout</button></li></ul></div>`;
    $('#logoutBtn').addEventListener('click', logout);
    const [c, w] = await Promise.all([api.get('/cart/count').catch(() => ({ count: 0 })), api.get('/wishlist/ids').catch(() => ({ ids: [], count: 0 }))]);
    setCartCount(c.count); window.WISH_IDS = new Set(w.ids.map(String)); setWishCount(w.count);
  }
}
const NavReady = initNavbar();
