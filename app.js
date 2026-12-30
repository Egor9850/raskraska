'use strict';
const $ = s => document.querySelector(s), E = window.Engine, el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { wand: ic('<path d="M4 20L15 9M17 3v4M15 5h4M20 11v3M18.5 12.5h3M10 3v3M8.5 4.5h3"/>'), tex: ic('<path d="M4 20c3 0 5-1 5-4 0-1.500-1-2.500-2.500-2.500S4 15 4 17zM9 13L19 3l2 2L11 15"/>'), cat: ic('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>'), mine: ic('<path d="M4 7V5a1 1 0 011-1h11a1 1 0 011 1v2H4zM17 6h3v6h-8v3M10 15h4v6h-4z"/>'), prof: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7"/>'), back: ic('<path d="M15 5l-7 7 7 7"/>'), eye: ic('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), hint: ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'),
  brush: ic('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'), fit: ic('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), ok: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  more: ic('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>'), theme: ic('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>'), up: ic('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M4 18l5.5-5 3.5 3 3-2.500 4.500 4"/>') };
const store = { get: (k, d) => { try { return localStorage.getItem('raskraska.' + k) || d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('raskraska.' + k, v); } catch {} } };
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1900); }
const plural = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
const css = c => `rgb(${c[0]},${c[1]},${c[2]})`, lum = c => (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255;

/* ---------- хранилище ---------- */
const db = new Promise((ok, no) => { const r = indexedDB.open('raskraska', 1); r.onupgradeneeded = () => r.result.createObjectStore('works', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
db.catch(() => {});
const tx = async (m, f) => { const d = await db; return new Promise((ok, no) => { const t = d.transaction('works', m), r = f(t.objectStore('works')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
const saveWork = w => tx('readwrite', s => s.put(w)), allWorks = () => tx('readonly', s => s.getAll()), delWork = id => tx('readwrite', s => s.delete(id));

/* ---------- экраны ---------- */
let cur = 'home';
function show(id) { cur = id; for (const s of ['home', 'setup', 'paint']) $('#' + s).hidden = s !== id; $('#nav').hidden = id !== 'home'; if (id !== 'paint') window.scrollTo(0, id === 'home' ? homeY : 0); }
let homeY = 0; function go(id) { if (cur === 'home') { homeY = scrollY; history.pushState({ id }, ''); } show(id); }
addEventListener('popstate', async () => { closeSheet(); setup.job++; if (cur === 'paint') await flush(); P = null; setTab(tab); show('home'); });
document.querySelectorAll('[data-back]').forEach(b => { b.innerHTML = I.back; b.onclick = () => history.back(); });
let sheetClose = null;
function sheet(...k) { const c = $('#sheet .card'); c.replaceChildren(...k); $('#sheet').hidden = false; c.querySelector('button')?.focus({ preventScroll: true }); }
function closeSheet() { $('#sheet').hidden = true; if (sheetClose) sheetClose(); sheetClose = null; }
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };
const btn = (t, f, c = 'btn') => el('button', { className: c, textContent: t, onclick: f });

/* ---------- главная ---------- */
const DYE = ['#ff6b5e', '#ffb52e', '#8fd14f', '#3ec9a7', '#46a8f0', '#a67cf2', '#f277b5'];
[...'Разукрашка'].forEach((c, i) => { const s = el('span', { textContent: c, ariaHidden: 'true' }); s.style.cssText = `--i:${i};--c:${DYE[i % 7]}`; $('#logo').append(s); });
$('#bTheme').innerHTML = I.theme; $('.upi').innerHTML = I.up; if (matchMedia('(pointer:coarse)').matches) $('#bUp small').textContent = 'Выбери фото из галереи или сними новое';
const setTheme = t => { document.documentElement.dataset.theme = t; store.set('theme', t); $('meta[name=theme-color]').content = t === 'dark' ? '#2a2233' : '#f4eff6'; };
setTheme(store.get('theme', 'dark')); $('#bTheme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
let cat = 'Все', find = '', hideDone = false, tab = 'cat';
const CATS = [...new Set(PICS.map(p => p[2]))], daily = () => PICS[Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DAY) * 37 % PICS.length];
function setTab(t) { tab = t; for (const [k, id] of [['cat', '#tCat'], ['mine', '#tMine'], ['prof', '#tProf']]) $(id).hidden = k !== t; [...$('#nav').children].forEach(b => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.ariaCurrent = on ? 'page' : null; }); ({ cat: drawCat, mine: drawMine, prof: drawProfile })[t](); }
$('#nav').append(...[['cat', 'Каталог'], ['mine', 'Мои'], ['prof', 'Профиль']].map(([t, n]) => { const b = el('button', { innerHTML: I[t] + `<span>${n}</span>`, onclick: () => { setTab(t); window.scrollTo(0, 0); } }); b.dataset.t = t; return b; }));
const card = ([f, n]) => { const d = PR.done.includes(f); return el('div', { className: 'pic' }, el('button', { ariaLabel: n + (d ? ', раскрашена' : ''), title: n, onclick: () => openSrc(`pics/${f}.webp`, n, f) }, el('img', { src: `pics/t/${f}.webp`, alt: '', loading: 'lazy' })), ...(d ? [el('span', { className: 'tick', innerHTML: I.ok })] : [])); };
function drawCat() {
  const q = find.toLowerCase().replace(/ё/g, 'е').trim(), ok = p => (!hideDone || !PR.done.includes(p[0])) && (!q || (' ' + p[1] + ' ' + p[2]).toLowerCase().replace(/ё/g, 'е').replace(/[«-]/g, ' ').includes(' ' + q)), list = PICS.filter(ok);
  const d = daily(); $('#day').replaceChildren(el('img', { src: `pics/t/${d[0]}.webp`, alt: '' }), el('span', {}, el('b', { textContent: 'Картинка дня' }), el('small', { textContent: `${d[1]}. За неё +3 подсказки` }))); $('#day').onclick = () => openSrc(`pics/${d[0]}.webp`, d[1], d[0], true);
  $('#cats').replaceChildren(...['Все', ...CATS].map(c => btn(c === 'Все' ? c : `${c} ${PICS.filter(p => p[2] === c).length}`, () => { cat = c; drawCat(); }, c === cat ? 'on' : '')));
  const shown = cat === 'Все' ? list : list.filter(p => p[2] === cat);
  $('#picsG').replaceChildren(...(!shown.length ? [el('p', { className: 'empty', textContent: q ? 'Ничего не нашлось. Попробуй другое слово' : 'Здесь всё раскрашено!' })]
    : cat === 'Все' && !q ? CATS.map(c => [c, list.filter(p => p[2] === c)]).filter(x => x[1].length).map(([c, l]) => el('section', {}, el('button', { className: 'rowh', innerHTML: `<b>${c}</b><span>Все</span>`, onclick: () => { cat = c; drawCat(); $('#cats .on').scrollIntoView({ block: 'center', inline: 'center' }); } }), el('div', { className: 'row' }, ...l.map(card))))
    : [el('div', { className: 'grid' }, ...shown.map(card))]));
}
$('#find').oninput = e => { find = e.target.value; drawCat(); }; $('#bHide').onclick = e => { hideDone = !hideDone; e.currentTarget.classList.toggle('on', hideDone); e.currentTarget.ariaPressed = hideDone; drawCat(); };
const percent = w => { const t = w.colorOf.length - w.pre.reduce((a, b) => a + b, 0); return w.order.length >= t ? 100 : Math.min(99, Math.floor(w.order.length / t * 100)); };
async function drawMine() {
  let l = []; try { l = await allWorks(); } catch { return; }
  l.sort((a, b) => b.t - a.t); $('#mineE').hidden = !!l.length;
  $('#mineG').replaceChildren(...l.map(w => { const p = percent(w);
    return el('div', { className: 'pic' }, el('button', { ariaLabel: `${w.name}, ${p}%`, title: w.name, onclick: () => openWork(w) }, el('img', { src: w.thumb, alt: '' })),
      el('button', { className: 'ib more', innerHTML: I.more, ariaLabel: 'Действия', onclick: () => workMenu(w) }), el('span', { className: 'pc' + (p === 100 ? ' full' : ''), textContent: p === 100 ? 'Готово' : p + '%' })); }));
}
function workMenu(w) {
  sheet(el('h2', { textContent: w.name }), btn('Открыть', () => { closeSheet(); openWork(w); }), btn('Сохранить картинку', () => savePNG(prep(w))),
    btn('Начать заново', () => ask('Стереть всё раскрашенное?', 'Начать заново', async () => { w.order = []; w.miss = 0; w.help = false; const q = prep(w); w.thumb = thumb(q); await saveWork(w); drawMine(); })),
    btn('Удалить', () => ask('Удалить эту раскраску? Вернуть её будет нельзя.', 'Удалить', async () => { await delWork(w.id); drawMine(); }), 'btn bad'));
}
function ask(t, yes, f) { sheet(el('h2', { textContent: t }), btn(yes, () => { closeSheet(); f(); }, 'btn bad'), btn('Отмена', closeSheet)); }

/* ---------- загрузка картинки ---------- */
async function decode(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch {}
  const u = URL.createObjectURL(blob); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
}
async function openSrc(src, name, pic, day) {
  let img; const n = ++setup.load;
  try { img = await decode(typeof src === 'string' ? await fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); }) : src); } catch { toast(typeof src === 'string' ? 'Не получилось загрузить. Проверь интернет' : 'Этот файл не открывается. Нужна картинка JPG, PNG или WebP'); return; }
  if (n !== setup.load) return;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || Math.min(iw, ih) < 8) return toast('Картинка слишком маленькая');
  const s = Math.min(1, 1400 / Math.max(iw, ih)), c = el('canvas', { width: Math.max(8, Math.round(iw * s)), height: Math.max(8, Math.round(ih * s)) }), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
  setup.src = c; setup.name = name || 'Моя картинка'; setup.pic = pic; setup.day = !!pic && (day || daily()[0] === pic); drawStyles(); setup.res = null; $('#pv').width = c.width; $('#pv').height = c.height; $('#pv').getContext('2d').drawImage(c, 0, 0);
  go('setup'); convert(0);
}
$('#bUp').onclick = () => $('#file').click();
$('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openSrc(f, f.name.replace(/\.\w+$/, '')); };
addEventListener('paste', e => { const f = [...e.clipboardData.files].find(f => f.type.startsWith('image/')); if (f && cur !== 'paint') openSrc(f); });
addEventListener('dragover', e => { e.preventDefault(); if (cur === 'home') document.body.classList.add('drop'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f && cur !== 'paint') openSrc(f, f.name.replace(/\.\w+$/, '')); });

/* ---------- настройка ---------- */
const setup = { load: 0, job: 0, mode: store.get('mode', 'rg'), colors: +store.get('colors', 20), detail: +store.get('detail', 50), style: 'asis', split: .5 };
let worker, convT;
E.LEVELS.forEach(l => $('#levels').append(btn(l.name, () => { setup.colors = l.colors; setup.detail = l.detail; convert(0); }, '')));
const KINDS = [['rg', 'Обычная', '<path d="M3 9c4-1 6 2 9 0s5-4 9-3M12 9c-1 4 2 7 0 12M3 3h18v18H3z"/>'], ['px', 'Квадратики', '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>'], ['hex', 'Соты', '<path d="M12 3l4 2.300v4.600L12 12.200 8 9.900V5.300zM8 9.900l-4 2.300v4.600l4 2.300 4-2.300v-4.600M16 9.900l4 2.300v4.600l-4 2.300-4-2.300"/>'], ['tri', 'Треугольники', '<path d="M12 3l10 18H2zM7 12h10l-5 9z"/>'], ['glass', 'Витраж', '<path d="M3 3h18v18H3zM3 8l7 3 4-8M10 11l-2 10M10 11l7 3 4-5M17 14l-2 7"/>']];
$('#modes').append(...KINDS.map(([m, n, d]) => { const b = el('button', { innerHTML: ic(d) + `<span>${n}</span>`, onclick: () => { setup.mode = m; convert(0); } }); b.dataset.m = m; return b; }));
const STYLE_N = { asis: 'Как есть', bright: 'Ярко', pastel: 'Пастель', neon: 'Неон', retro: 'Ретро', night: 'Ночь', sunset: 'Закат', ocean: 'Океан', forest: 'Лес', bw: 'Чёрно-белый' };
function drawStyles() {                    // у каждого стиля маленький образец прямо из этой картинки
  const s = setup.src, n = 72, c = el('canvas', { width: n, height: n }), g = c.getContext('2d', { willReadFrequently: true }), m = Math.min(s.width, s.height); g.imageSmoothingQuality = 'high'; g.drawImage(s, (s.width - m) / 2, (s.height - m) / 2, m, m, 0, 0, n, n); const src = g.getImageData(0, 0, n, n);
  $('#styles').replaceChildren(...Object.entries(STYLE_N).map(([id, name]) => { const t = el('canvas', { width: n, height: n }), d = new ImageData(n, n), L = E.restyle(E.toLab(src.data, n * n), id); for (let i = 0; i < n * n; i++) { d.data.set(E.lab2rgb(L[i * 3], L[i * 3 + 1], L[i * 3 + 2]), i * 4); d.data[i * 4 + 3] = 255; } t.getContext('2d').putImageData(d, 0, 0);
    const b = el('button', { onclick: () => { setup.style = id; convert(0); } }, t, el('span', { textContent: name })); b.dataset.s = id; return b; }));
}
$('#rC').oninput = e => { setup.colors = +e.target.value; convert(350); }; $('#rD').oninput = e => { setup.detail = +e.target.value; convert(350); };
function convert(wait) {
  document.querySelectorAll('#modes button').forEach(b => { b.classList.toggle('on', b.dataset.m === setup.mode); b.ariaPressed = b.dataset.m === setup.mode; }); [...$('#styles').children].forEach(b => { const on = b.dataset.s === setup.style; b.classList.toggle('on', on); b.ariaPressed = on; });
  [...$('#levels').children].forEach((b, i) => { const on = E.LEVELS[i].colors === setup.colors && E.LEVELS[i].detail === setup.detail; b.classList.toggle('on', on); b.ariaPressed = on; });
  $('#rC').value = $('#vC').textContent = setup.colors; $('#rD').value = setup.detail; $('#vD').textContent = setup.detail + '%';
  for (const k of ['mode', 'colors', 'detail']) store.set(k, setup[k]);
  setup.res = null; $('#bGo').disabled = true; $('#pvLoad').classList.add('on'); $('#stat').textContent = 'Готовлю раскраску…';
  const job = ++setup.job; clearTimeout(convT);
  convT = setTimeout(() => {
    if (worker?.busy) { worker.terminate(); worker = null; }     // старый расчёт уже не нужен
    if (!worker) worker = new Worker('engine.js');
    const c = setup.src, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; worker.busy = true;
    const fail = () => { if (job !== setup.job) return; $('#pvLoad').classList.remove('on'); $('#stat').textContent = 'Не получилось. Попробуй другой уровень или картинку'; };
    worker.onerror = () => { worker = null; fail(); };
    worker.onmessage = e => { if (worker) worker.busy = false; if (e.data.job !== setup.job) return; if (e.data.err) return fail();
      const r = e.data.res, left = r.colorOf.length - r.pre.reduce((a, b) => a + b, 0); $('#pvLoad').classList.remove('on');
      if (!left) { $('#stat').textContent = 'Картинка почти белая, раскрашивать нечего'; return; }
      setup.res = prep({ ...r, order: [] }); setup.empty = render(setup.res, 1100, 'none'); setup.full = render(setup.res, 1100, 'all'); drawPv();
      const used = new Set(r.colorOf.filter((c, i) => !r.pre[i])).size;
      $('#stat').textContent = plural(used, 'цвет', 'цвета', 'цветов') + ', ' + plural(left, ...{ px: ['квадратик', 'квадратика', 'квадратиков'], hex: ['сота', 'соты', 'сот'], tri: ['треугольник', 'треугольника', 'треугольников'], glass: ['стёклышко', 'стёклышка', 'стёклышек'], rg: ['область', 'области', 'областей'] }[r.kind]); $('#bGo').disabled = false; };
    worker.postMessage({ job, data: d, w: c.width, h: c.height, mode: setup.mode, colors: setup.colors, detail: setup.detail, style: setup.style }, [d.buffer]);
  }, wait);
}
function drawPv() { const a = setup.empty, c = $('#pv'), g = c.getContext('2d'), x = Math.round(a.width * setup.split); c.width = a.width; c.height = a.height; g.drawImage(a, 0, 0);
  if (x < a.width) g.drawImage(setup.full, x, 0, a.width - x, a.height, x, 0, a.width - x, a.height); g.fillStyle = '#ffb52e'; g.fillRect(x - 2, 0, 4, a.height); g.beginPath(); g.arc(x, a.height / 2, 20, 0, 7); g.fill(); g.strokeStyle = '#2a1b05'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x + d * 5, a.height / 2 - 6); g.lineTo(x + d * 11, a.height / 2); g.lineTo(x + d * 5, a.height / 2 + 6); } g.stroke(); }
{ const c = $('#pv'), mv = e => { if (!setup.res) return; const b = c.getBoundingClientRect(); setup.split = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); drawPv(); };
  c.onpointerdown = e => { try { c.setPointerCapture(e.pointerId); } catch {} mv(e); }; c.onpointermove = e => { if (e.buttons) mv(e); }; }
$('#bGo').onclick = async () => {
  const r = setup.res; if (!r) return;
  const s = Math.min(1, 1000 / Math.max(setup.src.width, setup.src.height)), c = el('canvas', { width: setup.src.width * s, height: setup.src.height * s }); c.getContext('2d').drawImage(setup.src, 0, 0, c.width, c.height);
  const w = r.w0; w.id = Date.now() + '-' + Math.random().toString(36).slice(2, 7); w.name = setup.name; w.pic = setup.pic; w.day = setup.day; w.master = setup.colors >= 55 && setup.detail >= 100; w.tex = texOK(store.get('tex', 'flat')) ? store.get('tex', 'flat') : 'flat'; w.t = Date.now(); w.src = c.toDataURL('image/jpeg', .8);
  openWork(w); flush(true);
};

/* ---------- отрисовка раскраски ---------- */
// prep: сохранённая раскраска -> то, что нужно для рисования
function prep(w0) {
  const n = w0.colorOf.length, q = { w0, mode: w0.mode, w: w0.w, h: w0.h, n, col: w0.colorOf, pal: w0.pal, css: w0.pal.map(css), done: Uint8Array.from(w0.pre) };
  for (const k of w0.order) q.done[k] = 1;
  if (q.mode === 'rg') { q.lab = w0.labels; q.sp = E.spots(q.lab, q.w, q.h, n);
    q.path = E.outlines(q.lab, q.w, q.h, n, !w0.kind || w0.kind === 'rg' ? .12 : .8).map(rs => { const p = new Path2D(); for (const r of rs) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); p.closePath(); } return p; }); }
  q.total = new Uint32Array(q.pal.length); q.left = new Uint32Array(q.pal.length);
  for (let k = 0; k < n; k++) if (!w0.pre[k]) { q.total[q.col[k]]++; if (!q.done[k]) q.left[q.col[k]]++; }
  return q;
}
const hatch = (() => { const c = el('canvas', { width: 8, height: 8 }), g = c.getContext('2d'); g.fillStyle = '#e4deea'; g.fillRect(0, 0, 8, 8); g.strokeStyle = '#a596b5'; g.lineWidth = 2; g.beginPath(); for (const d of [-8, 0, 8]) { g.moveTo(d - 1, 9); g.lineTo(d + 9, -1); } g.stroke(); return c; })();
/* Чем красим: узор ложится поверх закрашенного */
const texOK = id => levelOf(PR.xp) >= (TEXS.find(t => t[0] === id) || [0, 0, 99])[2], tiles = {};
function texTile(id) {
  if (tiles[id]) return tiles[id]; const N = 512, c = el('canvas', { width: N, height: N }), g = c.getContext('2d'); let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const wrap = f => { for (const x of [0, -N, N]) for (const y of [0, -N, N]) { g.save(); g.translate(x, y); f(); g.restore(); } };
  if (id === 'pencil') { g.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const x = R() * N, y = R() * N, l = 25 + R() * 60, w = .8 + R() * 1.8, a = .1 + R() * .22, dk = R() < .3; wrap(() => { g.strokeStyle = dk ? `rgba(20,10,40,${a * .5})` : `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .8); g.stroke(); }); } }
  if (id === 'water') for (let i = 0; i < 90; i++) { const x = R() * N, y = R() * N, r = 25 + R() * 85, dk = R() < .4, a = dk ? .09 : .11; wrap(() => { const q = g.createRadialGradient(x, y, r * .2, x, y, r), k = dk ? '30,20,60' : '255,255,255'; q.addColorStop(0, `rgba(${k},${a})`); q.addColorStop(.85, `rgba(${k},${a * .8})`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }); }
  if (id === 'canvas') for (let y = 0; y < N; y += 8) for (let x = 0; x < N; x += 8) { const o = ((x + y) / 8) & 1; g.fillStyle = `rgba(255,255,255,${.1 + R() * .12})`; g.fillRect(x + 1, y + 1, o ? 6 : 3, o ? 3 : 6); g.fillStyle = 'rgba(20,10,40,.13)'; g.fillRect(x, y + (o ? 5 : 0), o ? 8 : 2, o ? 2 : 8); }
  if (id === 'glitter') for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, r = R() < .05 ? 3 + R() * 3 : .6 + R() * 1.3, a = .25 + R() * .65; g.fillStyle = R() < .25 ? `rgba(255,${200 + R() * 55 | 0},${120 + R() * 135 | 0},${a})` : R() < .15 ? `rgba(20,10,40,${a * .4})` : `rgba(255,255,255,${a})`; g.beginPath(); if (r > 3) { for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4, q = k & 1 ? r * .25 : r; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } } else g.arc(x, y, r, 0, 7); g.fill(); }
  return tiles[id] = c;
}
const texOf = (g, q) => { const id = q.w0.tex; if (!id || id === 'flat') return null; const p = g.createPattern(texTile(id), 'repeat'); p.setTransform(new DOMMatrix().scale(Math.max(q.w, q.h) / 2 / 512)); return p; };
const grey = c => { const v = Math.round(205 + 45 * lum(c)); return `rgb(${v},${v},${v})`; };
const pxColor = (q, k, sel, d) => d ? q.css[q.col[k]] : q.col[k] === sel ? '#a596b5' : grey(q.pal[q.col[k]]);
const digits = (q, k) => q.col[k] > 8 ? 1.25 : 1.6;
// what: 'all' | 'none' | массив done
function render(q, long, what, sel = -1) {
  const s = long / Math.max(q.w, q.h), c = el('canvas', { width: Math.round(q.w * s), height: Math.round(q.h * s) }), g = c.getContext('2d'), D = k => what === 'all' || (what === 'none' ? q.w0.pre[k] : what[k]);
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  if (q.mode === 'px') { g.imageSmoothingEnabled = false; g.drawImage(tiny(q, D, sel), 0, 0, c.width, c.height); if (what !== 'none') { const p = texOf(g, q); if (p) { g.setTransform(s, 0, 0, s, 0, 0); g.fillStyle = p; g.fillRect(0, 0, q.w, q.h); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tiny(q, D, sel, true), 0, 0, c.width, c.height); } } if (what === 'none') { g.strokeStyle = s < 12 ? '#0000000d' : '#0002'; g.beginPath(); for (let x = 1; x < q.w; x++) { g.moveTo(x * s, 0); g.lineTo(x * s, c.height); } for (let y = 1; y < q.h; y++) { g.moveTo(0, y * s); g.lineTo(c.width, y * s); } g.stroke(); if (s >= 24) { numFont(g, s * .5); for (let k = 0; k < q.n; k++) if (!D(k)) g.fillText(q.col[k] + 1, (k % q.w + .5) * s, ((k / q.w | 0) + .53) * s); } } return c; }
  g.setTransform(s, 0, 0, s, 0, 0); drawRegions(g, q, s, D, sel, null); g.setTransform(1, 0, 0, 1, 0, 0);
  if (what === 'none') for (let k = 0; k < q.n; k++) { const f = Math.min(q.sp.r[k] * digits(q, k) * s, 26); if (!D(k) && f >= 9) { numFont(g, f); g.fillText(q.col[k] + 1, q.sp.x[k] * s, q.sp.y[k] * s); } }
  return c;
}
const numFont = (g, f, b) => { g.font = `${b ? 800 : 500} ${f}px "Segoe UI",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b ? '#2a2233' : '#574a63'; };
function tiny(q, D, sel, off) { const c = el('canvas', { width: q.w, height: q.h }), g = c.getContext('2d'); for (let k = 0; k < q.n; k++) { if (off && D(k)) continue; g.fillStyle = pxColor(q, k, sel, D(k)); g.fillRect(k % q.w, k / q.w | 0, 1, 1); } return c; }
function drawRegions(g, q, s, D, sel, vis) {
  const N = vis ? vis.length : q.n, at = i => vis ? vis[i] : i; g.lineJoin = 'round';
  g.lineWidth = 1 / s; for (let i = 0; i < N; i++) { const k = at(i); if (D(k)) { g.fillStyle = g.strokeStyle = q.css[q.col[k]]; g.fill(q.path[k], 'evenodd'); g.stroke(q.path[k]); } }
  const T = texOf(g, q); if (T) { g.fillStyle = T; g.fillRect(0, 0, q.w, q.h); g.fillStyle = '#fff'; for (let i = 0; i < N; i++) { const k = at(i); if (!D(k) && q.col[k] !== sel) g.fill(q.path[k], 'evenodd'); } }
  if (sel >= 0) { const p = g.createPattern(hatch, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / s * (devicePixelRatio > 1.5 ? 1.8 : 1))); g.fillStyle = p; for (let i = 0; i < N; i++) { const k = at(i); if (q.col[k] === sel && !D(k)) g.fill(q.path[k], 'evenodd'); } }
  g.lineWidth = Math.max(1, Math.min(2.4, s * .5)) / s; g.strokeStyle = '#8d8099'; for (let i = 0; i < N; i++) { const k = at(i); if (!D(k)) g.stroke(q.path[k]); }
  if (q.w0.kind === 'glass') { lead(g, q); for (let i = 0; i < N; i++) { const k = at(i); if (D(k)) g.stroke(q.path[k]); } }
}
const lead = (g, q) => { g.lineWidth = Math.max(q.w, q.h) / 260; g.lineJoin = 'round'; g.strokeStyle = '#1d1726'; };   // оправа витража
const thumb = q => render(q, 420, q.done).toDataURL('image/jpeg', .82);

/* ---------- раскрашивание ---------- */
let P = null; const cv = $('#cv'), cx = cv.getContext('2d'), V = { s: 1, x: 0, y: 0, W: 0, H: 0, d: 1, fit: 1 };
$('#bEye').innerHTML = I.eye; $('#bHint').innerHTML = I.hint; $('#bBrush').innerHTML = I.brush; $('#bFit').innerHTML = I.fit; $('#bWand').innerHTML = I.wand; $('#bTex').innerHTML = I.tex;
const stock = () => { $('#bHint').dataset.n = PR.hints; $('#bWand').dataset.n = PR.wands; };
function openWork(w) {
  go('paint'); P = prep(w); P.anim = []; P.busy = new Set(); P.sel = -1; P.wide = false; P.cost = 0; P.finished = !P.left.some(x => x); stock(); P.photo = new Image(); P.photo.src = w.src;
  $('#bBrush').hidden = P.mode !== 'px'; $('#bBrush').classList.remove('on');
  buildPal(); select(P.left.findIndex(x => x > 0)); progress(); resize(true); if (P.finished) finish();
}
function buildPal() {
  $('#pal').replaceChildren(...P.pal.map((c, i) => { const b = el('button', { className: 'col', innerHTML: `<b>${i + 1}</b>`, ariaLabel: 'Краска ' + (i + 1), onclick: () => select(i) }); b.setAttribute('role', 'option');
    b.style.cssText = `--c:${css(c)};--ink:${lum(c) > .55 ? '#2a2233' : '#fff'}`; b.hidden = !P.total[i]; return b; }));
  P.pal.forEach((_, i) => chip(i)); $('#pal').scrollLeft = 0;
}
function chip(i) { const b = $('#pal').children[i], full = !P.left[i]; b.style.setProperty('--p', P.total[i] ? 100 - P.left[i] / P.total[i] * 100 : 100); if (full && !b.classList.contains('full')) { b.classList.add('full'); b.firstChild.innerHTML = I.ok; } }
function select(i, scroll = true) {
  if (!P) return; const old = P.sel; P.sel = i; [...$('#pal').children].forEach((b, j) => { b.classList.toggle('on', j === i); b.ariaSelected = j === i; });
  if (i >= 0 && scroll) $('#pal').children[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  if (P.mode === 'px') { if (!P.base) { P.base = tiny(P, k => P.done[k], i); P.off = tiny(P, k => P.done[k], i, true); } else { for (let k = 0; k < P.n; k++) if (!P.done[k] && (P.col[k] === old || P.col[k] === i)) pxPut(k); } } else P.stale = true;
  paintSoon();
}
const pxPut = k => { const x = k % P.w, y = k / P.w | 0, g = P.base.getContext('2d'), o = P.off.getContext('2d'); g.fillStyle = o.fillStyle = pxColor(P, k, P.sel, P.done[k]); g.fillRect(x, y, 1, 1); if (P.done[k]) o.clearRect(x, y, 1, 1); else o.fillRect(x, y, 1, 1); };
function progress() { const n = P.w0.order.length, t = P.total.reduce((a, b) => a + b, 0), p = percent(P.w0); $('#prog i').style.transform = `scaleX(${n / t})`; $('#prog span').textContent = p + '%'; }
function resize(fit) {
  if (!P) return; const b = $('#stage').getBoundingClientRect(); if (!b.width) return;
  const cw = (V.W / 2 - V.x) / V.s, ch = (V.H / 2 - V.y) / V.s; V.d = Math.min(3, devicePixelRatio || 1); V.W = b.width; V.H = b.height; cv.width = Math.round(b.width * V.d); cv.height = Math.round(b.height * V.d);
  const was = V.fit; V.fit = Math.min((V.W - 24) / P.w, (V.H - 24) / P.h); V.max = P.mode === 'px' ? Math.max(48, V.fit) : Math.max(14, V.fit * 6);
  if (fit === true || V.s <= was * 1.01) fitView(); else { V.x = V.W / 2 - cw * V.s; V.y = V.H / 2 - ch * V.s; clampV(); } paintSoon();
}
function fitView() { V.s = V.fit; V.x = (V.W - P.w * V.s) / 2; V.y = (V.H - P.h * V.s) / 2; paintSoon(); }
function clampV() { V.s = Math.max(V.fit * .8, Math.min(V.max, V.s)); const m = Math.min(V.W, V.H) * .4; V.x = Math.min(V.W - m, Math.max(m - P.w * V.s, V.x)); V.y = Math.min(V.H - m, Math.max(m - P.h * V.s, V.y)); }
function zoomAt(x, y, f) { const s = V.s; V.s = Math.max(V.fit * .8, Math.min(V.max, s * f)); V.x = x - (x - V.x) * V.s / s; V.y = y - (y - V.y) * V.s / s; clampV(); moved(); }
let fly = 0; function flyTo(wx, wy, s) { const a = { ...V }, t0 = performance.now(), id = ++fly; s = Math.min(V.max, s); const bx = V.W / 2 - wx * s, by = V.H / 2 - wy * s;
  (function f(t) { if (id !== fly || !P) return; const k = Math.min(1, Math.max(0, (t - t0) / 350)), e = 1 - (1 - k) ** 3; V.s = a.s + (s - a.s) * e; const cxw = ((a.W / 2 - a.x) / a.s) * (1 - e) + wx * e, cyw = ((a.H / 2 - a.y) / a.s) * (1 - e) + wy * e; V.x = V.W / 2 - cxw * V.s; V.y = V.H / 2 - cyw * V.s; if (k === 1) { V.x = bx; V.y = by; } moved(); if (k < 1) requestAnimationFrame(f); })(t0); }
let raf = 0, moveT = 0, moving = false;
function paintSoon() { if (!raf) raf = requestAnimationFrame(frame); }
function moved() { moving = true; clearTimeout(moveT); moveT = setTimeout(() => { moving = false; paintSoon(); }, 110); paintSoon(); }

function frame(now) {
  raf = 0; if (!P) return; const g = cx, d = V.d, s = V.s * d, ox = V.x * d, oy = V.y * d, q = P;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#fff'; g.shadowColor = '#0007'; g.shadowBlur = 18 * d; g.fillRect(ox, oy, q.w * s, q.h * s); g.shadowBlur = 0; g.shadowColor = 'transparent';
  if (q.eye) { g.drawImage(q.photo, ox, oy, q.w * s, q.h * s); return; }
  q.anim = q.anim.filter(a => { a.k = (performance.now() - a.t) / a.ms; if (a.k < 1) return true; if (a.id >= 0) { q.busy.delete(a.id); if (q.mode === 'rg') baseFill(a.id); } return false; });
  const x0 = Math.max(0, Math.floor(-V.x / V.s)), y0 = Math.max(0, Math.floor(-V.y / V.s)), x1 = Math.min(q.w, Math.ceil((V.W - V.x) / V.s)), y1 = Math.min(q.h, Math.ceil((V.H - V.y) / V.s));
  if (q.mode === 'px') {
    g.imageSmoothingEnabled = false; g.drawImage(q.base, ox, oy, q.w * s, q.h * s);
    const T = texOf(g, q); if (T) { g.setTransform(s, 0, 0, s, ox, oy); g.fillStyle = T; g.fillRect(0, 0, q.w, q.h); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(q.off, ox, oy, q.w * s, q.h * s); }
    if (V.s >= 6) { g.strokeStyle = '#2a22332e'; g.lineWidth = d; g.beginPath(); for (let x = x0; x <= x1; x++) { const X = Math.round(ox + x * s) + .5; g.moveTo(X, oy + y0 * s); g.lineTo(X, oy + y1 * s); } for (let y = y0; y <= y1; y++) { const Y = Math.round(oy + y * s) + .5; g.moveTo(ox + x0 * s, Y); g.lineTo(ox + x1 * s, Y); } g.stroke(); }
    if (V.s >= 11) for (const pass of [0, 1]) { numFont(g, Math.min(s * .56, 22 * d), pass); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = y * q.w + x; if (!q.done[k] && (q.col[k] === q.sel) == pass) g.fillText(q.col[k] + 1, ox + (x + .5) * s, oy + (y + .54) * s); } }
    for (const a of q.anim) if (a.id >= 0) { const x = a.id % q.w, y = a.id / q.w | 0, z = s * (1 + .5 * Math.sin(a.k * Math.PI)); g.fillStyle = q.css[q.col[a.id]]; g.fillRect(ox + (x + .5) * s - z / 2, oy + (y + .5) * s - z / 2, z, z); }
  } else {
    if (q.stale) { q.stale = false; q.bs = 1800 / Math.max(q.w, q.h); q.base = render(q, 1800, q.done.map((v, k) => v && !q.busy.has(k)), q.sel); }
    const B = q.sp.box;
    if (moving && q.cost > 9) { g.imageSmoothingEnabled = true; g.drawImage(q.base, ox, oy, q.w * s, q.h * s); }
    else { const t = performance.now(), vis = []; for (let k = 0; k < q.n; k++) { const b = k * 4; if (B[b] < x1 && B[b + 2] > x0 && B[b + 1] < y1 && B[b + 3] > y0) vis.push(k); }
      g.setTransform(s, 0, 0, s, ox, oy); drawRegions(g, q, s, k => q.done[k] && !q.busy.has(k), q.sel, vis); q.cost = performance.now() - t; }
    g.setTransform(s, 0, 0, s, ox, oy);
    for (const a of q.anim) if (a.id >= 0) { g.save(); g.clip(q.path[a.id], 'evenodd'); g.fillStyle = q.css[q.col[a.id]]; g.beginPath(); g.arc(a.x, a.y, a.r * (1 - (1 - a.k) ** 2), 0, 7); g.fill(); g.restore(); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const pass of [0, 1]) for (let k = 0; k < q.n; k++) { if (q.done[k] || (q.col[k] === q.sel) != pass) continue; const f = Math.min(q.sp.r[k] * digits(q, k) * s, 20 * d); if (f < 6.500 * d) continue;
      const X = ox + q.sp.x[k] * s, Y = oy + q.sp.y[k] * s; if (X < -20 || Y < -20 || X > cv.width + 20 || Y > cv.height + 20) continue; numFont(g, f, pass); g.fillText(q.col[k] + 1, X, Y + f * .05); }
  }
  for (const a of q.anim) if (a.id < 0) { g.strokeStyle = '#ff5a36'; g.lineWidth = 4 * d; g.globalAlpha = 1 - a.k; g.beginPath(); g.arc(ox + a.x * s, oy + a.y * s, (18 + 26 * (a.k * 2 % 1)) * d, 0, 7); g.stroke(); g.globalAlpha = 1; }
  if (q.anim.length) paintSoon();
}
function baseFill(k) { if (!P.base || P.stale) return; const g = P.base.getContext('2d'); g.setTransform(P.bs, 0, 0, P.bs, 0, 0); g.fillStyle = g.strokeStyle = P.css[P.col[k]]; g.lineWidth = 1 / P.bs; g.fill(P.path[k], 'evenodd'); g.stroke(P.path[k]); const T = texOf(g, P); if (T) { g.fillStyle = T; g.fill(P.path[k], 'evenodd'); } if (P.w0.kind === 'glass') { lead(g, P); g.stroke(P.path[k]); } }

function fill(k, x, y) {
  if (P.done[k] || P.col[k] !== P.sel) return false;
  P.done[k] = 1; P.w0.order.push(k); P.left[P.sel]--; P.busy.add(k);
  if (P.mode === 'px') { pxPut(k); if (P.anim.length < 60) P.anim.push({ id: k, t: performance.now(), ms: 220 }); }
  else { const b = k * 4, B = P.sp.box, r = Math.hypot(Math.max(x - B[b], B[b + 2] - x), Math.max(y - B[b + 1], B[b + 3] - y)) + 2; P.anim.push({ id: k, x, y, r, t: performance.now(), ms: 280 }); }
  P.dirty = true; chip(P.sel); progress(); later(); if (!P.magic) onFill(P.mode === 'px');
  if (!P.left[P.sel]) { if (!P.magic) PR.s.colors++; const n = P.left.length; let j = -1; for (let i = 1; i <= n; i++) if (P.left[(P.sel + i) % n]) { j = (P.sel + i) % n; break; }
    if (j < 0) { P.finished = true; const q = P; P.sel = -1; flush(); setTimeout(() => { if (P === q) finish(); }, 650); } else { select(j); P.stroke = false; } }
  paintSoon(); return true;
}
let saveT; function later() { clearTimeout(saveT); saveT = setTimeout(flush, 900); }
async function flush(force) { clearTimeout(saveT); const q = P; if (!q || (!q.dirty && force !== true)) return; q.dirty = false; checkBadges(); q.w0.t = Date.now(); q.w0.thumb = thumb(q);
  try { await saveWork(q.w0); } catch { q.dirty = true; toast('Не удалось сохранить: в браузере нет места'); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); addEventListener('pagehide', () => flush());

/* касания: по своей клетке ведёшь пальцем — красишь, по остальному — двигаешь; двумя пальцами — масштаб */
const pt = new Map(); let G0 = null;
const pos = e => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }, world = p => ({ x: (p.x - V.x) / V.s, y: (p.y - V.y) / V.s });
const cell = w => w.x < 0 || w.y < 0 || w.x >= P.w || w.y >= P.h ? -1 : P.mode === 'px' ? (w.y | 0) * P.w + (w.x | 0) : P.lab[(w.y | 0) * P.w + (w.x | 0)];
const mine = k => k >= 0 && !P.done[k] && P.col[k] === P.sel;
function target(p) {           // промах на несколько точек прощаем
  const w = world(p), k = cell(w); if (mine(k)) return { k, ...w };
  const R = Math.min(16 / V.s, P.mode === 'px' ? .45 : 1e9); let best = null, bd = 1e9;
  for (let a = 0; a < 16; a++) for (const f of [.3, .6, 1]) { const u = { x: w.x + Math.cos(a * .3927) * R * f, y: w.y + Math.sin(a * .3927) * R * f }, c = cell(u); if (mine(c) && f < bd) { bd = f; best = { k: c, ...u }; } }
  return best;
}
function dab(w) { const r = P.wide ? 1 : 0, X = Math.floor(w.x), Y = Math.floor(w.y); for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) if (x >= 0 && y >= 0 && x < P.w && y < P.h) fill(y * P.w + x); }
cv.onpointerdown = e => {
  if (!P || P.finished) { if (!P) return; } e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} fly++; const p = pos(e); pt.set(e.pointerId, p); clearTimeout(G0?.hold);
  if (pt.size === 1) { const w = world(p); G0 = { p, last: p, tap: true, paint: false };
    if (P.mode === 'px' && V.s >= 5 && e.button === 0 && mine(cell(w))) { G0.paint = true; P.stroke = true; dab(w); }
    else if (e.button === 0) G0.hold = setTimeout(() => { if (!P || !G0?.tap) return; const k = cell(world(p)); if (k >= 0 && !P.done[k]) { G0.tap = false; select(P.col[k]); toast('Взята краска ' + (P.col[k] + 1)); } }, 480);
    if (e.button) G0.tap = false; }
  else G0 = { pinch: true };
};
cv.onpointermove = e => {
  if (!P || !pt.has(e.pointerId)) return; const p = pos(e), old = pt.get(e.pointerId);
  if (pt.size === 1 && G0 && !G0.pinch) {
    if (G0.paint) { if (P.stroke) { const a = world(old), b = world(p), n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2)); for (let i = 1; i <= n && P.stroke; i++) dab({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); } }
    else if (!G0.tap || Math.hypot(p.x - G0.p.x, p.y - G0.p.y) > 7) { G0.tap = false; clearTimeout(G0.hold); V.x += p.x - G0.last.x; V.y += p.y - G0.last.y; G0.last = p; clampV(); moved(); }
    pt.set(e.pointerId, p);
  } else if (pt.size === 2) { const o = [...pt].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(old.x - o.x, old.y - o.y) || 1, d1 = Math.hypot(p.x - o.x, p.y - o.y) || 1;
    V.x += (p.x - old.x) / 2; V.y += (p.y - old.y) / 2; pt.set(e.pointerId, p); zoomAt((p.x + o.x) / 2, (p.y + o.y) / 2, d1 / d0); }
  else pt.set(e.pointerId, p);
};
const up = e => {
  if (!pt.has(e.pointerId)) return; pt.delete(e.pointerId); clearTimeout(G0?.hold); if (!P) return;
  if (e.type === 'pointerup' && G0?.tap && !G0.paint && !P.finished) { const t = target(G0.p);
    if (t) { if (P.mode === 'px') dab(t); else fill(t.k, t.x, t.y); }
    else { const k = cell(world(G0.p)); if (k >= 0 && !P.done[k]) { P.w0.miss = (P.w0.miss || 0) + 1; const c = P.col[k], b = $('#pal').children[c]; toast(`Здесь номер ${c + 1}, а у тебя краска ${P.sel + 1}`); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } } }
  G0 = pt.size ? { pinch: true } : null;
};
cv.onpointerup = cv.onpointercancel = up; cv.oncontextmenu = e => e.preventDefault();
cv.addEventListener('wheel', e => { e.preventDefault(); if (!P) return; fly++; const p = pos(e); zoomAt(p.x, p.y, Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .01 : .002))); }, { passive: false });

const eye = on => { if (!P || P.eye === on) return; P.eye = on; $('#bEye').classList.toggle('on', on); paintSoon(); };
$('#bEye').onpointerdown = () => eye(true); for (const t of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) $('#bEye').addEventListener(t, () => eye(false));
$('#bEye').oncontextmenu = e => e.preventDefault(); $('#bEye').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') eye(true); }; $('#bEye').onkeyup = () => eye(false);
$('#bFit').onclick = () => { fly++; fitView(); };
$('#bBrush').onclick = e => { P.wide = !P.wide; e.currentTarget.classList.toggle('on', P.wide); toast(P.wide ? 'Широкая кисть: 3 на 3' : 'Обычная кисть'); };
$('#bHint').onclick = () => {
  if (!P || P.sel < 0) return; const c = world({ x: V.W / 2, y: V.H / 2 }); let b = -1, bd = 1e18;
  const at = k => P.mode === 'px' ? [k % P.w + .5, (k / P.w | 0) + .5] : [P.sp.x[k], P.sp.y[k]];
  for (let k = 0; k < P.n; k++) if (mine(k)) { const [x, y] = at(k), d = (x - c.x) ** 2 + (y - c.y) ** 2; if (d < bd) { bd = d; b = k; } } if (b < 0) return;
  if (b !== P.hinted && P.left[P.sel] > 3) { if (PR.hints < 1) return toast('Подсказки кончились. Новые дают за бейджи, уровни и каждый новый день'); PR.hints--; P.w0.help = true; stock(); savePR(); } P.hinted = b;   // последние три места ищем бесплатно
  const [x, y] = at(b), need = P.mode === 'px' ? 24 : 13 / Math.max(.5, P.sp.r[b] * digits(P, b)); flyTo(x, y, Math.max(V.s, need)); P.anim.push({ id: -1, x, y, t: performance.now() + 200, ms: 1500 }); paintSoon();
};
$('#bWand').onclick = () => {
  if (!P || P.sel < 0) return; if (PR.wands < 1) return toast('Палочек нет. Их дают за бейджи и каждый третий уровень');
  const c = P.sel; sheet(el('h2', { textContent: `Закрасить всю краску ${c + 1}?` }), el('p', { textContent: `Палочка закончит её сама. У тебя ${nWands(PR.wands)}.` }), btn('Закрасить', () => { closeSheet(); if (!P || P.sel !== c) return; PR.wands--; P.w0.help = true; stock(); savePR(); P.magic = true;
    const l = []; for (let k = 0; k < P.n; k++) if (mine(k)) l.push(k); for (const k of l) fill(k, P.mode === 'px' ? 0 : P.sp.x[k], P.mode === 'px' ? 0 : P.sp.y[k]); P.magic = false; }, 'go'), btn('Отмена', closeSheet)); };
$('#bTex').onclick = () => { if (!P) return; const l = levelOf(PR.xp); sheet(el('h2', { textContent: 'Чем красить' }), el('div', { className: 'texs' }, ...TEXS.map(([id, n, lv]) => { const c = el('canvas', { width: 120, height: 80 }), g = c.getContext('2d'); ['#ff6b5e', '#ffb52e', '#46a8f0'].forEach((f, i) => { g.fillStyle = f; g.fillRect(i * 40, 0, 40, 80); }); if (id !== 'flat') { g.fillStyle = g.createPattern(texTile(id), 'repeat'); g.fillRect(0, 0, 120, 80); }
  const b = el('button', { className: (P.w0.tex || 'flat') === id ? 'on' : '', disabled: l < lv, onclick: () => { P.w0.tex = id; store.set('tex', id); P.stale = true; P.dirty = true; later(); closeSheet(); paintSoon(); } }, c, el('b', { textContent: n }), el('small', { textContent: l < lv ? `С уровня ${lv}` : '' })); return b; })), btn('Закрыть', closeSheet)); };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#sheet').hidden) return closeSheet(); if (cur !== 'paint' || !P || !$('#sheet').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && P.sel >= 0) { const n = P.pal.length; let i = P.sel; do i = (i + d + n) % n; while (!P.left[i]); e.preventDefault(); select(i); }
  else if (e.code === 'KeyH') $('#bHint').click(); else if (e.key === '0') $('#bFit').click(); else if (e.key === '+' || e.key === '=') zoomAt(V.W / 2, V.H / 2, 1.3); else if (e.key === '-') zoomAt(V.W / 2, V.H / 2, 1 / 1.3);
});
new ResizeObserver(() => resize()).observe($('#stage'));

/* ---------- готово ---------- */
function finish() {
  const q = P, w = q.w0, c = render(q, 900, 'none'), g = c.getContext('2d'), s = 900 / Math.max(q.w, q.h), full = render(q, 900, 'all'); let i = 0, t0 = 0, live = true; const D = 5000;
  if (q.mode === 'px') { g.imageSmoothingEnabled = false; g.drawImage(tiny(q, k => w.pre[k], -1), 0, 0, c.width, c.height); }
  (function step(t) { if (!live) return; t0 ||= t; const n = Math.ceil(Math.min(1, (t - t0) / D) * w.order.length);
    for (; i < n; i++) { const k = w.order[i]; g.fillStyle = g.strokeStyle = q.css[q.col[k]]; if (q.mode === 'px') { const x = k % q.w, y = k / q.w | 0, X = Math.round(x * s), Y = Math.round(y * s); g.fillRect(X, Y, Math.round((x + 1) * s) - X, Math.round((y + 1) * s) - Y); } else { g.setTransform(s, 0, 0, s, 0, 0); g.lineWidth = 1 / s; g.fill(q.path[k], 'evenodd'); g.stroke(q.path[k]); g.setTransform(1, 0, 0, 1, 0, 0); } }
    if (i < w.order.length || !t) requestAnimationFrame(step); else g.drawImage(full, 0, 0); })(0);
  onFinish(w, w.order.length);
  sheet(el('h2', { textContent: 'Готово!' }), c, btn('Сохранить картинку', () => savePNG(q), 'go'), btn('Рассмотреть', closeSheet), btn('На главную', () => history.back())); sheetClose = () => { live = false; };
}
function savePNG(q) {
  const c = render(q, 2000, q.done); c.toBlob(async b => { if (!b) return toast('Не получилось сохранить'); const name = (q.w0.name.replace(/[\\/:*?"<>|]/g, '') || 'Раскраска') + '.png', f = new File([b], name, { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(b), a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); });
}
