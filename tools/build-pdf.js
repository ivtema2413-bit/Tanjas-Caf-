#!/usr/bin/env node
// Erzeugt die Speisekarte als PDF aus menu/speisekarte.json.
//
// Aufruf (im Hauptordner des Repositorys, Playwright muss installiert sein):
//   node tools/build-pdf.js [ausgabe.pdf]
//
// Standard-Ausgabe: site/speisekarte.pdf (die Datei, die auf der Website verlinkt ist).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const menu = JSON.parse(fs.readFileSync(path.join(ROOT, 'menu', 'speisekarte.json'), 'utf8'));
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'site', 'speisekarte.pdf'));
const IMG = (name) => 'file://' + path.join(ROOT, 'site', 'img', 'menu', name + '.jpg');

// Kategorien, die immer auf einer neuen Seite beginnen (alle anderen laufen weiter)
const NEW_PAGE = new Set(['fruehstueck', 'getraenke', 'gluehwein']);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function price(item) {
  if (item.prices) return item.prices.map((p) => `<span class="pc">${esc(p)}</span>`).join('');
  return esc(item.price) + (item.sub ? `<span class="sub">${esc(item.sub)}</span>` : '');
}

function item(it) {
  const cls = ['item', it.img ? 'has-img' : '', it.featured ? 'featured' : ''].join(' ');
  return `<div class="${cls}">
    ${it.img ? `<img class="thumb" src="${IMG(it.img)}" alt="">` : ''}
    <div class="txt"><div class="name">${esc(it.name)}</div>${it.desc ? `<div class="desc">${esc(it.desc)}</div>` : ''}</div>
    <div class="price">${price(it)}</div>
  </div>`;
}

function extras(ex) {
  return `<div class="extras"><div class="extras-title">${esc(ex.title)}</div><div class="extras-grid">${ex.items
    .map((x) => `<div><span>${esc(x.name)}</span><span class="ep">${esc(x.price)}</span></div>`)
    .join('')}</div></div>`;
}

function group(g) {
  // Überschrift, Hinweis und erste Position bleiben auf derselben Seite
  const first = `<div class="keep">
    ${g.title && !g.banner ? `<h3>${esc(g.title)}</h3>` : ''}
    ${g.note ? `<p class="note">${esc(g.note)}</p>` : ''}
    ${g.cols ? `<div class="cols">${g.cols.map((c) => `<span class="pc">${esc(c)}</span>`).join('')}</div>` : ''}
    ${g.items.length ? item(g.items[0]) : ''}
    ${!g.items.length && g.extras ? extras(g.extras) : ''}
  </div>`;
  const body = `${first}${g.items.slice(1).map(item).join('')}${g.items.length && g.extras ? extras(g.extras) : ''}`;
  if (g.banner) {
    return `<section class="group">${g.title ? `<h3>${esc(g.title)}</h3>` : ''}
      <div class="with-banner"><div>${body}</div><img class="banner" src="${IMG(g.banner)}" alt=""></div></section>`;
  }
  return `<section class="group">${body}</section>`;
}

function category(c) {
  const head = `<header class="cat-head">
      <h2>${esc(c.title)}</h2>
      ${c.subtitle ? `<div class="subtitle">${esc(c.subtitle)}</div>` : ''}
      <div class="rule"></div>
    </header>`;
  const body = `${c.groups.map(group).join('')}
    ${c.footnote ? `<p class="footnote">${esc(c.footnote)}</p>` : ''}`;
  return `<article class="cat ${NEW_PAGE.has(c.id) ? 'newpage' : ''}">
    ${c.banner ? `<div class="with-banner cat-with-banner"><div>${head}${body}</div><img class="banner" src="${IMG(c.banner)}" alt=""></div>` : head + body}
  </article>`;
}

const coverImgs = ['fruehstueck-tanja', 'pizza-margherita', 'waffel-erdbeeren', 'cocktail-pina-colada'];

const html = `<!doctype html><html lang="de"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Great+Vibes&family=Lato:ital,wght@0,400;0,700;1,400&display=swap">
<style>
  :root{--green-dark:#1a3828;--green-mid:#2a5c3a;--gold:#c8971f;--gold-light:#e0b040;--gold-pale:#f5e4b0;--cream:#faf4e6;--cream-dark:#f0e4cc;--cream-deeper:#e8d4b0;--text-dark:#1e1a14;--text-mid:#4a3f2e;--white:#fffdf8}
  @page{size:A4;margin:14mm 14mm 16mm}
  @page:first{margin:0}
  *{box-sizing:border-box;margin:0;padding:0}
  html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  body{font-family:Lato,sans-serif;color:var(--text-dark);font-size:9.6pt;line-height:1.35;background:#fff}
  /* Titelseite */
  .cover{width:210mm;height:297mm;background:radial-gradient(60% 45% at 25% 30%,#c8971f26,#0000 70%),radial-gradient(55% 50% at 80% 70%,#2a5c3a80,#0000 70%),var(--green-dark);
    color:var(--cream);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:18mm;break-after:page;position:relative}
  .cover::before{content:"";position:absolute;inset:9mm;border:1.5px solid var(--gold);opacity:.7}
  .cover::after{content:"";position:absolute;inset:11mm;border:.5px solid var(--gold);opacity:.45}
  .cover .eyebrow{letter-spacing:.25em;text-transform:uppercase;color:var(--gold);font-size:9pt}
  .cover h1{font-family:'Great Vibes',cursive;font-weight:400;color:var(--gold-light);font-size:110pt;line-height:1;margin:6mm 0 2mm}
  .cover .tag{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:17pt;letter-spacing:.08em}
  .cover .divider{width:34mm;height:1.5px;background:var(--gold);margin:9mm auto}
  .cover .karte{font-family:'Cormorant Garamond',serif;font-size:30pt;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-pale)}
  .cover .photos{display:flex;gap:6mm;margin:12mm 0}
  .cover .photos img{width:34mm;height:34mm;object-fit:cover;border-radius:50%;border:2px solid var(--gold)}
  .cover .note{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:13pt;color:var(--gold-pale);max-width:140mm}
  .cover .addr{margin-top:12mm;font-size:9.5pt;letter-spacing:.08em;color:var(--cream-dark)}
  /* Kategorien */
  .cat{margin-top:7mm}
  .cat.newpage{break-before:page;margin-top:0}
  .cat-head{break-after:avoid;break-inside:avoid;margin-bottom:3.5mm;padding-top:3mm}
  h2{font-family:'Great Vibes',cursive;font-weight:400;color:var(--green-dark);font-size:32pt;line-height:1.15}
  .subtitle{color:var(--gold);letter-spacing:.18em;text-transform:uppercase;font-size:8pt;font-weight:700;margin-top:1mm}
  .rule{width:22mm;height:1.5px;background:var(--gold);margin-top:3mm}
  .group{margin-bottom:4.5mm}
  .keep{break-inside:avoid}
  h3{font-family:'Cormorant Garamond',serif;font-style:italic;font-weight:600;color:var(--green-mid);font-size:14pt;border-bottom:1px solid var(--cream-deeper);padding-bottom:1mm;margin-bottom:2mm;break-after:avoid}
  .note{font-style:italic;color:var(--text-mid);font-size:8.5pt;margin-bottom:2mm}
  .item{display:flex;align-items:center;gap:3.5mm;padding:1.5mm 0;border-bottom:1px dashed var(--cream-dark);break-inside:avoid}
  .item:not(.has-img){padding:1.3mm 0}
  .txt{flex:1}
  .name{font-family:'Cormorant Garamond',serif;font-weight:700;font-size:12pt;line-height:1.15}
  .desc{font-style:italic;color:var(--text-mid);font-size:8.4pt;margin-top:.4mm}
  .price{font-family:'Cormorant Garamond',serif;font-weight:700;color:var(--gold);font-size:12.5pt;white-space:nowrap;text-align:right}
  .sub{display:block;font-family:Lato,sans-serif;font-weight:400;font-style:italic;color:var(--text-mid);font-size:8pt}
  .pc{display:inline-block;min-width:17mm;text-align:right}
  .cols{text-align:right;color:var(--gold);font-weight:700;font-size:8.5pt;padding-right:0;margin-bottom:-1mm}
  .thumb{width:18mm;height:13.5mm;object-fit:cover;border-radius:2mm;border:1.2px solid var(--gold-pale);flex-shrink:0}
  .featured{background:var(--cream);border:1px solid var(--gold-pale);border-left:3px solid var(--gold);border-radius:0 2mm 2mm 0;padding:4mm;gap:5mm}
  .featured .thumb{width:52mm;height:39mm}
  .featured .name{font-size:15pt}
  .featured .price{font-size:18pt}
  .with-banner{display:grid;grid-template-columns:1fr 38mm;gap:7mm;align-items:start}
  .cat-with-banner{grid-template-columns:1fr 46mm}
  .banner{width:100%;border-radius:2mm;border:1.2px solid var(--gold-pale);break-inside:avoid}
  .cat-with-banner .banner{margin-top:6mm}
  .extras{background:var(--cream);border-left:3px solid var(--gold);border-radius:0 2mm 2mm 0;padding:3mm 4mm;margin-top:3mm;break-inside:avoid}
  .extras-title{color:var(--gold);text-transform:uppercase;letter-spacing:.1em;font-weight:700;font-size:8pt;margin-bottom:1.5mm}
  .extras-grid{display:grid;grid-template-columns:1fr 1fr;column-gap:10mm;row-gap:.8mm}
  .extras-grid div{display:flex;justify-content:space-between;font-size:9pt}
  .ep{color:var(--gold);font-weight:700}
  .footnote{font-family:'Cormorant Garamond',serif;font-style:italic;color:var(--text-mid);font-size:11pt;text-align:center;border-top:1px solid var(--cream-deeper);padding-top:3mm;margin-top:2mm;break-inside:avoid}
</style></head><body>
<div class="cover">
  <div class="eyebrow">Eiscafé · Cocktailbar · Pizzeria · Pasta · Sweets</div>
  <h1>Tanjas</h1>
  <div class="tag">im Herzen von Freiberg</div>
  <div class="divider"></div>
  <div class="karte">Speisekarte</div>
  <div class="photos">${coverImgs.map((n) => `<img src="${IMG(n)}" alt="">`).join('')}</div>
  <p class="note">Extrawünsche sind möglich, gegen einen Aufpreis von 1 Euro.<br>Vielen Dank für Ihr Verständnis.</p>
  <div class="addr">Obermarkt 14 · 09599 Freiberg · Tel. 03731 7739488</div>
</div>
${menu.map(category).join('\n')}
</body></html>`;

(async () => {
  const tmp = path.join(require('os').tmpdir(), 'tanjas-speisekarte.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + tmp, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const foot = `<div style="width:100%;font-family:Georgia,serif;font-size:7.5pt;color:#8a7a5a;text-align:center;padding:0 14mm">
    Tanjas · Obermarkt 14 · 09599 Freiberg · Tel. 03731 7739488 · tanjascafe14.com &nbsp;—&nbsp; Seite <span class="pageNumber"></span> / <span class="totalPages"></span></div>`;
  await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<div></div>', footerTemplate: foot });
  await browser.close();
  console.log('PDF geschrieben:', OUT);
})();
