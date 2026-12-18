// Bộ kiểm chung cho mọi template HTML tĩnh.
//   node tools/kiem.mjs <thư-mục>            kiểm đủ desktop + mobile
//   node tools/kiem.mjs <thư-mục> --desktop  chỉ desktop (khi mobile chưa được duyệt làm)
// Cần Node 22+ và Google Chrome. Ảnh chụp từng trang nằm trong thư mục tạm được in ra ở cuối.
import { createServer } from 'node:http';
import { readFile, readdir, mkdtemp, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, extname, sep } from 'node:path';

const [dir, flag] = process.argv.slice(2);
if (!dir) { console.error('Dùng: node tools/kiem.mjs <thư-mục> [--desktop]'); process.exit(2); }
const SITE = resolve(dir);
const WIDTHS = flag === '--desktop' ? [1100, 1280, 1440, 1800, 1920] : [320, 390, 768, 920, 1100, 1440, 1800, 1920];
const SHOTS = flag === '--desktop' ? [1440, 1800] : [320, 390, 768, 920, 1440, 1800];
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPE = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const errors = new Set(), notes = new Set();
const files = (await readdir(SITE, { recursive: true })).map(f => f.split(sep).join('/'));
const pages = files.filter(f => /^[^/]+\.html$/.test(f)).sort();
const read = f => readFile(join(SITE, f), 'utf8');
const text = Object.fromEntries(await Promise.all(files.filter(f => /\.(html|css|js)$/.test(f)).map(async f => [f, await read(f)])));
const join_ = re => Object.entries(text).filter(([f]) => re.test(f)).map(([, t]) => t).join('\n');

/* Phần đọc file: rác và thẻ bắt buộc */
const code = join_(/\.(html|css|js)$/), js = join_(/\.js$/);
for (const f of files.filter(f => /\.(webp|jpe?g|png|svg|gif)$/.test(f))) if (!code.includes(f.split('/').pop())) errors.add(`ảnh không dùng: ${f}`);
for (const f of files.filter(f => /\.(css|js)$/.test(f))) if (!join_(/\.html$/).includes(f)) errors.add(`file không trang nào nạp: ${f}`);
for (const f of files.filter(f => /(^|\/)_thu(\/|$)|\.(bak|orig|psd)$|\.DS_Store$/.test(f))) errors.add(`đồ thử/đồ thừa: ${f}`);
for (const [f, t] of Object.entries(text)) {
  if (f.endsWith('.css')) t.split('\n').forEach((l, i) => { if (l.includes('!important') && !l.includes('prefers-reduced-motion')) errors.add(`!important: ${f}:${i + 1}`); });
  if (/lorem ipsum/i.test(t)) errors.add(`còn chữ lorem ipsum: ${f}`);
  if (/(href|src)="(file:|\/Users\/|https?:\/\/(localhost|127\.))/.test(t)) errors.add(`link trỏ về máy local: ${f}`);
  if (f.endsWith('.html')) for (const [what, re] of [['<html lang>', /<html[^>]+lang=/], ['title', /<title>[^<]+/], ['description', /name="description" content="[^"]+/], ['og:image', /property="og:image" content="[^"]+/], ['viewport', /name="viewport"/]]) if (!re.test(t)) errors.add(`thiếu ${what}: ${f}`);
}

/* Máy chủ nhỏ + một Chrome, điều khiển qua DevTools */
const server = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1);
  const full = resolve(SITE, p);
  try {
    if (!full.startsWith(SITE + sep)) throw 0;
    const body = await readFile(full);
    r.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }).end(body);
  } catch { if (p !== 'favicon.ico') errors.add(`file bị thiếu (404): ${p}`); r.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const OUT = await mkdtemp(join(tmpdir(), 'kiem-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${join(OUT, 'chrome')}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const stop = code => { chrome.kill(); server.close(); process.exit(code); };
const guard = setTimeout(() => { console.error('QUÁ GIỜ: chưa kiểm xong, không được tính là đạt'); stop(1); }, 180000);
const wsUrl = await new Promise((ok, bad) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); chrome.on('error', bad); });
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; });
let id = 0; const wait = new Map(), events = new Set();
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const [ok, bad] = wait.get(d.id); wait.delete(d.id); d.error ? bad(new Error(d.error.message)) : ok(d.result); } else events.forEach(f => f(d)); };
const send = (method, params = {}, sessionId) => new Promise((ok, bad) => { wait.set(++id, [ok, bad]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

/* Chạy trong trang */
const inPage = async () => {
  document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete || new Promise(r => { i.onload = i.onerror = r; })));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const bad = [], soft = [], w = document.documentElement.clientWidth, name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '');
  const clipped = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible' && p.tagName !== 'MAIN' && p.getBoundingClientRect().right <= w + 1) return true; } return false; };
  if (document.documentElement.scrollWidth > w) bad.push(`tràn ngang ${document.documentElement.scrollWidth - w}px`);
  const out = [...document.body.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.right > w + 1 && getComputedStyle(e).visibility !== 'hidden' && !clipped(e); }).slice(0, 3);
  if (out.length) bad.push('lòi ra mép phải: ' + out.map(name));
  // Chữ vượt mép màn hình mà bị khung cha che: không tràn ngang nhưng người xem mất chữ
  const swipes = e => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p !== document.documentElement && p !== document.body) return true; return false; };
  const hid = [...document.querySelectorAll('h1,h2,h3,p,a,button,li,dt,dd,label')].filter(e => { const b = e.getBoundingClientRect(); return b.width && e.textContent.trim() && (b.right > w + 1 || b.left < -1) && getComputedStyle(e).visibility !== 'hidden' && !e.matches('.skip') && !swipes(e); }).slice(0, 3);
  if (hid.length) bad.push('chữ bị cắt ở mép màn hình: ' + hid.map(e => `${name(e)} "${e.textContent.trim().slice(0, 24)}"`));
  // Chữ dài hơn khung của nó
  const cut = [...document.querySelectorAll('h1,h2,h3,p,a,button,dt,dd,b,small,label,span')].filter(e => e.offsetWidth && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 2 && !e.querySelector('img')).slice(0, 3);
  if (cut.length) bad.push('chữ tràn khung: ' + cut.map(e => `${name(e)} "${e.textContent.trim().slice(0, 24)}"`));
  for (const i of document.images) {
    const src = i.getAttribute('src');
    if (!i.naturalWidth) bad.push('ảnh hỏng: ' + src);
    if (!i.hasAttribute('alt')) bad.push('ảnh thiếu alt: ' + src);
    if (!i.hasAttribute('width') || !i.hasAttribute('height')) bad.push('ảnh thiếu width/height: ' + src);
    else if (i.naturalWidth && Math.abs(i.getAttribute('width') / i.getAttribute('height') - i.naturalWidth / i.naturalHeight) > .02) bad.push('width/height sai tỉ lệ: ' + src);
    const b = i.getBoundingClientRect(), scale = Math.max(b.width / i.naturalWidth, b.height / i.naturalHeight);
    if (i.naturalWidth && scale > 1.02) soft.push(`${src} bị phóng ${scale.toFixed(2)} lần`);
  }
  if (soft.length) bad.push('ảnh nhỏ hơn chỗ hiển thị: ' + soft);
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id), dup = ids.filter((x, k) => ids.indexOf(x) !== k);
  if (dup.length) bad.push('id trùng: ' + dup);
  const h1 = document.querySelectorAll('h1').length; if (h1 !== 1) bad.push(`có ${h1} thẻ h1`);
  for (const q of ['h1', 'body']) { const fam = getComputedStyle(document.querySelector(q) || document.body).fontFamily.split(',')[0].replace(/["']/g, ''); if (![...document.fonts].some(f => f.family.replace(/["']/g, '') === fam && f.status === 'loaded')) bad.push(`font chưa tải: ${fam}`); }
  for (const e of document.querySelectorAll('input:not([type=hidden]),select,textarea')) if (!e.labels?.length && !e.getAttribute('aria-label')) bad.push('ô nhập thiếu nhãn: ' + (e.name || e.id));
  // Selector của từng stylesheet có khớp phần tử nào không
  const sel = {};
  const walk = (rules, href) => { for (const r of rules) { if (r.selectorText) for (const s of r.selectorText.split(/,(?![^(]*\))/)) { const c = s.trim().replace(/::?[a-z-]+(\([^()]*(\([^()]*\))?[^()]*\))?/g, m => /^:(not|nth|first|last|is|where)/.test(m) ? m : '').replace(/([>+~]|^)\s*$/, '$1*').trim() || '*'; try { sel[href + ' → ' + s.trim()] ||= !!document.querySelector(c); } catch { /* selector lạ: bỏ qua */ } } if (r.cssRules) walk(r.cssRules, href); } };
  for (const s of document.styleSheets) if (s.href?.startsWith(location.origin)) walk(s.cssRules, new URL(s.href).pathname.slice(1));
  const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !/^(https?:|tel:|mailto:)/.test(h));
  return { bad, sel, links, ids };
};

const used = {}, ids = {}, links = [];
// Chụp lần lượt, tab đang chụp phải ở trên cùng: nhiều tab chụp một lúc thì Chrome trả ảnh lặp hình
let queue = Promise.resolve();
const inTurn = f => (queue = queue.then(f));
const tab = async (p, w) => {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const on = f => { const g = d => { if (d.sessionId === s) f(d); }; events.add(g); return () => events.delete(g); };
  const off = on(d => { if (d.method === 'Runtime.exceptionThrown') errors.add(`${p}: lỗi JS: ${d.params.exceptionDetails.exception?.description?.split('\n')[0] || d.params.exceptionDetails.text}`); });
  await send('Page.enable', {}, s); await send('Runtime.enable', {}, s);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: w < 900 ? 844 : 900, deviceScaleFactor: 1, mobile: w < 900 }, s);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, s);
  const loaded = new Promise(r => { const un = on(d => { if (d.method === 'Page.loadEventFired') { un(); r(); } }); });
  await send('Page.navigate', { url: BASE + p }, s); await loaded;
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(${inPage})()`, awaitPromise: true, returnByValue: true }, s);
  if (exceptionDetails) throw new Error(`${p} ${w}: ${exceptionDetails.exception?.description}`);
  const v = result.value;
  v.bad.forEach(b => errors.add(`${p} @${w}: ${b}`));
  for (const [k, hit] of Object.entries(v.sel)) used[k] ||= hit;
  ids[p] = v.ids; links.push(...v.links.map(h => [p, h]));
  if (SHOTS.includes(w)) await inTurn(async () => {
    await send('Page.bringToFront', {}, s);
    const { cssContentSize: c } = await send('Page.getLayoutMetrics', {}, s);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(c.height, 12000), scale: 1 } }, s);
    await writeFile(join(OUT, `${p.replace('.html', '')}-${w}.jpg`), Buffer.from(data, 'base64'));
  });
  off(); await send('Target.closeTarget', { targetId });
};
const jobs = pages.flatMap(p => WIDTHS.map(w => [p, w]));
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) await tab(...j); }));
clearTimeout(guard);

for (const [from, h] of links) {
  const [file, hash] = h.split('#'), p = (file.split('?')[0]) || from;
  if (!files.includes(p)) errors.add(`link hỏng: ${from} → ${h}`);
  else if (hash && !ids[p]?.includes(hash)) errors.add(`neo không có: ${from} → ${h}`);
}
// Class hoặc thuộc tính do JS gắn thì không tính là rác
for (const [k, hit] of Object.entries(used)) if (!hit && !(k.split(' → ')[1].match(/(?<=[.[])[\w-]+/g) || []).some(c => js.includes(c))) notes.add(k);

console.log(`${pages.length} trang × ${WIDTHS.join('/')}px`);
if (notes.size) console.log(`\nCSS không khớp phần tử nào (xem lại, xoá nếu là rác):\n  ${[...notes].join('\n  ')}`);
console.log(errors.size ? `\nCHƯA ĐẠT, ${errors.size} lỗi:\n  ${[...errors].join('\n  ')}` : '\nĐẠT, không có lỗi');
console.log(`\nẢnh chụp để soi bằng mắt: ${OUT}`);
stop(errors.size ? 1 : 0);
