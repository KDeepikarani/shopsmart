// Creates the product illustration images (SVG) in frontend/assets/products.
// Run:  node scripts/generate-images.js
// These are clean illustrations that always load (no internet needed). To use real
// photos, upload them from Admin -> Products (stored on Cloudinary or backend/uploads).
const fs = require('fs'), path = require('path');
const { CATEGORIES, PRODUCTS } = require('./data');
const out = path.join(__dirname, '..', '..', 'frontend', 'assets', 'products');
fs.mkdirSync(out, { recursive: true });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wrap = (t, n) => { const w = t.split(' '), l = []; let c = ''; w.forEach((x) => { if ((c + ' ' + x).trim().length > n) { l.push(c.trim()); c = x; } else c += ' ' + x; }); if (c.trim()) l.push(c.trim()); return l.slice(0, 3); };
const font = "font-family=\"Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif\"";
const txt = "font-family=\"Segoe UI,Roboto,Helvetica,Arial,sans-serif\"";
let n = 0;
PRODUCTS.forEach((p) => {
  const [c1, c2] = CATEGORIES.find((c) => c.name === p.category).colors;
  const labels = ['', 'Detail view', 'In the box'];
  for (let v = 0; v < 3; v++) {
    const g = v === 1 ? [c2, c1] : [c1, c2];
    let body = '';
    if (v === 0) body = `<circle cx="400" cy="400" r="260" fill="#fff" opacity=".18"/><circle cx="640" cy="150" r="90" fill="#fff" opacity=".12"/><text x="400" y="520" text-anchor="middle" font-size="340" ${font}>${p.emoji}</text>`;
    if (v === 1) body = `<g opacity=".14" fill="#fff">${Array.from({ length: 36 }, (_, i) => `<circle cx="${60 + (i % 6) * 135}" cy="${60 + Math.floor(i / 6) * 135}" r="10"/>`).join('')}</g><text x="400" y="500" text-anchor="middle" font-size="420" transform="rotate(-10 400 400)" ${font}>${p.emoji}</text>`;
    if (v === 2) body = `<rect x="110" y="110" width="580" height="580" rx="48" fill="#fff" opacity=".16"/><text x="400" y="400" text-anchor="middle" font-size="230" ${font}>${p.emoji}</text>${wrap(p.name, 22).map((l, i) => `<text x="400" y="${505 + i * 46}" text-anchor="middle" font-size="38" font-weight="700" fill="#fff" ${txt}>${esc(l)}</text>`).join('')}<text x="400" y="${505 + wrap(p.name, 22).length * 46 + 10}" text-anchor="middle" font-size="28" fill="#fff" opacity=".85" ${txt}>${esc(p.brand)}</text>`;
    const label = labels[v] ? `<rect x="280" y="700" width="240" height="46" rx="23" fill="#000" opacity=".28"/><text x="400" y="732" text-anchor="middle" font-size="24" fill="#fff" ${txt}>${labels[v]}</text>` : '';
    fs.writeFileSync(path.join(out, `${p.slug}-${v + 1}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" role="img" aria-label="${esc(p.name)}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/>${body}${label}</svg>`);
    n++;
  }
});
console.log(`Created ${n} product images in frontend/assets/products`);
