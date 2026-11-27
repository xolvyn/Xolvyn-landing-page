import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = ['index.html', 'blog.html', 'careers.html', '404.html', 'articles/onboard-engineers-codebase-3-days.html', 'privacy.html', 'terms.html', 'security.html'];
const forbidden = /Onboard in days|locked in for life|Launching August 2026|SOC 2 Type II in progress|OAuth-only|Zero code retention|never used to train any model|\$\s*\d|"(?:lowPrice|highPrice|priceCurrency)"/i;
for (const name of pages) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  assert.ok(!forbidden.test(html), 'Unapproved claim or price: '+name);
  assert.ok(!/Xolvyn_(?:Full_Lockup|Mark)|\/og-image\.png/.test(html), 'Old artwork reference: '+name);
  assert.ok(html.includes('/assets/brand/xolvyn-logo-dark-small-20261124.svg'), 'Missing approved logo: '+name);
  assert.ok(html.includes('/assets/brand/favicon-20261127-medium.ico'), 'Missing versioned favicon: '+name);
  assert.ok(html.includes('styles.css?v=20261127-type'), 'Unversioned stylesheet: '+name);
  assert.ok(html.includes('/site-system.css?v=20261127-type'), 'Missing shared site system: '+name);
  assert.ok(html.includes('href="/assets/brand/favicon-96-20261127-medium.png" sizes="96x96"'), 'Missing high-resolution favicon: '+name);
  for (const script of html.matchAll(/<script\b[^>]*src="([^"]+)"/g)) {
    if (new URL(script[1], 'https://getxolvyn.com/').pathname === '/script.js') {
      assert.equal(script[1], '/script.js?v=20261106-nav', 'Shared-script release reference: '+name);
    }
  }
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
  const base = new URL(name === 'index.html' ? '/' : '/'+name.replace(/\.html$/, ''), 'https://getxolvyn.com');
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = new URL(match[1], base);
    if (url.origin !== base.origin) continue;
    let target = decodeURIComponent(url.pathname).replace(/^\//, '') || 'index.html';
    if (!path.extname(target)) target += '.html';
    const resolved = path.resolve(root, target);
    assert.ok(resolved.startsWith(root + path.sep), 'Reference escaped root: '+match[1]);
    assert.ok(fs.existsSync(resolved), 'Missing reference '+name+' -> '+match[1]);
    if (url.hash) assert.ok(fs.readFileSync(resolved, 'utf8').includes(`id="${url.hash.slice(1)}"`), 'Missing anchor '+match[1]);
  }
}
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const name of ['index.html', 'blog.html', 'careers.html', 'articles/onboard-engineers-codebase-3-days.html']) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  const menu = html.match(/<div class="mobile-menu"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.ok(menu && !menu.includes('waitlist'), 'Mobile menu must not duplicate the waitlist action: '+name);
  const nav = html.match(/<nav class="navbar"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav && !nav.includes('waitlist'), 'Navbar must not contain a waitlist action: '+name);
}
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
assert.match(css, /--brand-blue:\s*#007BAA;/);
assert.match(css, /--brand-blue-rgb:\s*0, 123, 170;/);
const article = fs.readFileSync(path.join(root, 'articles/onboard-engineers-codebase-3-days.html'), 'utf8');
assert.ok(!/"@type"\s*:\s*"FAQPage"/.test(article), 'Article must not publish invisible FAQ schema');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const name of pages.filter(name => name !== '404.html')) {
  const url = 'https://getxolvyn.com/' + (name === 'index.html' ? '' : name.replace(/\.html$/, ''));
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  assert.ok(html.includes(`rel="canonical" href="${url}"`), 'Missing expected canonical: ' + name);
  assert.ok(sitemap.includes(`<loc>${url}</loc>`), 'Missing sitemap URL: ' + name);
}
assert.ok(fs.readFileSync(path.join(root, 'robots.txt'), 'utf8').includes('Sitemap: https://getxolvyn.com/sitemap.xml'), 'Missing robots sitemap');
assert.ok(home.includes('id="waitlist-privacy"') && home.includes('href="/privacy"'), 'Waitlist privacy link missing');
const luminance = hex => {
  const values = hex.match(/[a-f0-9]{2}/gi).map(pair => parseInt(pair, 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
};
for (const name of ['brand-blue-strong', 'brand-blue-hover']) {
  const hex = css.match(new RegExp(`--${name}:\\s*(#[a-fA-F0-9]{6})`))[1];
  const ratio = 1.05 / (luminance(hex) + 0.05);
  assert.ok(ratio >= 4.5, 'White label contrast '+name);
  console.log(name+': white label contrast '+ratio.toFixed(2)+':1');
}
assert.ok(/\.mobile-menu \.mobile-cta \{[^}]*background: var\(--brand-blue-strong\)/.test(css));
assert.ok(home.includes('<title>Xolvyn — AI products for complex systems</title>'));
assert.ok(home.includes('Waitlist open') && home.includes('Xolvyn is not live yet'));
for (const name of pages) assert.ok(!/Get Early Access|early-access list/.test(fs.readFileSync(path.join(root, name), 'utf8')), 'Waitlist-only wording: '+name);
assert.ok(home.includes('id="waitlist-form-main"') && home.includes('id="waitlist-step-2"'));
assert.ok(home.includes('Joining the waitlist requires no payment.'));
for (const name of pages) assert.ok(!/#pricing|>Pricing<|Pricing comes before launch/.test(fs.readFileSync(path.join(root, name), 'utf8')), 'Removed pricing section linked: '+name);
for (const id of ['outcome-start', 'outcome-area', 'outcome-security', 'example', 'company']) assert.ok(home.includes('id="'+id+'"'), 'Missing outcome or section: '+id);
assert.ok(home.indexOf('id="features"') < home.indexOf('id="example"'));
assert.ok(home.indexOf('id="features"') < home.indexOf('id="how-it-works"'));
assert.ok(home.indexOf('id="how-it-works"') < home.indexOf('id="example"'));
assert.ok(home.indexOf('id="example"') < home.indexOf('id="company"'));
assert.ok(home.indexOf('id="company"') < home.indexOf('id="faq"'));
assert.ok(home.includes('Illustrative example, not a customer result or a verified execution sequence.'));
assert.ok(home.includes('href="/security"') && home.includes('href="/privacy"'));
assert.ok(!/One workspace\.<br>A shared point of reference\./.test(home), 'Unverified collaboration implication');
const graph = JSON.parse([...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)][0][1])['@graph'];
const faq = graph.find(item => item['@type'] === 'FAQPage').mainEntity;
const visibleFaq = [...home.matchAll(/<div class="faq-q"[^>]*>([^<]+)<svg[\s\S]*?<div class="faq-a"><p>([^<]+)<\/p><\/div>/g)];
assert.equal(visibleFaq.length, faq.length, 'FAQ item count');
visibleFaq.forEach((item, index) => {
  assert.equal(item[1], faq[index].name, 'FAQ question');
  assert.equal(item[2], faq[index].acceptedAnswer.text, 'FAQ answer');
});
assert.ok(!fs.existsSync(path.join(root, 'pricing.html')), 'Do not publish pricing before approval.');
assert.equal(fs.readFileSync(path.join(root, 'favicon.ico')).compare(fs.readFileSync(path.join(root, 'assets/brand/favicon-20261127-medium.ico'))), 0);
const social = fs.readFileSync(path.join(root, 'assets/brand/og-xolvyn-company-20261124.png'));
assert.equal(social.readUInt32BE(16), 1200); assert.equal(social.readUInt32BE(20), 630);
const icon = fs.readFileSync(path.join(root, 'assets/brand/favicon-96-20261127-medium.png'));
assert.equal(icon.readUInt32BE(16), 96); assert.equal(icon.readUInt32BE(20), 96);
for (const media of home.matchAll(/<source\b[^>]*srcset="([^"]+)"/g)) {
  for (const candidate of media[1].split(',')) {
    const relative = candidate.trim().split(/\s+/)[0].replace(/^\//, '');
    const target = path.resolve(root, relative);
    assert.ok(target.startsWith(root + path.sep) && fs.existsSync(target), 'Missing responsive asset: '+relative);
    assert.ok(fs.statSync(target).size < 300_000, 'Hero image exceeds project delivery budget: '+relative);
  }
}
assert.equal((home.match(/type="image\/avif"/g) || []).length, 12, 'Every art fragment needs a modern-format source');
assert.equal((home.match(/fetchpriority="high"/g) || []).length, 1, 'Prioritize one shared hero resource');
assert.ok(article.includes('id="worked-example"') && article.includes('2c1b30d0503cfb064f1cb252e6614a06915a362a'), 'Missing pinned-source investigation');
assert.ok(article.includes('The upstream tests were not executed for this article.'), 'Keep the example verification scope explicit');
const articleGraph = [...article.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
assert.equal(articleGraph.find(item => item['@type'] === 'BlogPosting').dateModified, '2026-11-05');
assert.ok(article.includes('Updated Nov 5, 2026'), 'Visible article date must match its metadata');
for (const name of ['xolvyn-logo-dark-20261124.svg', 'xolvyn-logo-dark-small-20261124.svg', 'xolvyn-icon-20261127-medium.svg']) {
  const svg = fs.readFileSync(path.join(root, 'assets/brand', name), 'utf8');
  assert.ok(svg.includes('viewBox=') && svg.includes('#007BAA'));
  assert.ok(!/<(?:script|text|image)\b|https?:\/\/(?!www\.w3\.org)/.test(svg), 'Unexpected preview wrapper or font-based wordmark');
}
console.log('PASS brand, unpublished pricing, eight pages, canonical and sitemap links, schemas, privacy link, waitlist entry points, product outcomes, FAQ parity, logo vectors and social dimensions.');
