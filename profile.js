'use strict';
/* Профиль: уровень, запас подсказок и палочек, бейджи. Хранится в localStorage этого браузера. */
const DAY = 864e5, dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const PR = Object.assign({ name: '', ava: 'fox', xp: 0, hints: 10, wands: 1, badges: {}, done: [], streak: 0, day: '', ready: false, s: {} }, (() => { try { return JSON.parse(store.get('prof', '{}')); } catch { return {}; } })());
const S0 = { px: 0, rg: 0, pics: 0, colors: 0, own: 0, master: 0, clean: 0, night: 0, big: 0, solo: 0, daily: 0, best: 0, kinds: {}, styles: {}, cats: {} };
PR.s = Object.assign(structuredClone(S0), PR.s);
const savePR = () => store.set('prof', JSON.stringify(PR));
const pl = plural, size = o => Object.keys(o).length;
const nHints = n => pl(n, 'подсказка', 'подсказки', 'подсказок'), nWands = n => pl(n, 'палочка', 'палочки', 'палочек');

/* ---------- уровни ---------- */
const xpFor = l => 75 * l * (l - 1);                       // сколько опыта нужно, чтобы дойти до уровня l
const levelOf = xp => { let l = 1; while (xp >= xpFor(l + 1)) l++; return l; };
const RANKS = [[1, 'Новичок'], [3, 'Ученик'], [6, 'Художник'], [10, 'Мастер цвета'], [15, 'Виртуоз'], [22, 'Легенда']];
const rank = l => RANKS.filter(r => r[0] <= l).pop()[1];
const TEXS = [['flat', 'Гуашь', 1], ['pencil', 'Карандаш', 1], ['water', 'Акварель', 2], ['canvas', 'Холст', 4], ['glitter', 'Блёстки', 6]];

/* ---------- бейджи: [код, название, что сделать, сколько уже есть, цель, подсказки, палочки, значок] ---------- */
const ICO = { photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 17l5-5 4 4 2-2 5 4"/>', crown: '<path d="M3 8l4.500 4L12 5l4.500 7L21 8l-2 11H5z"/>', check: '<path d="M4 13l5 5L20 6"/>', moon: '<path d="M19 14.500A8 8 0 0110 5a8 8 0 109 9.500z"/>', shapes: '<path d="M7 3l4 7H3zM14 4h6v6h-6zM7 14l3.500 2v4L7 22l-3.500-2v-4z"/><circle cx="17" cy="18" r="3.500"/>', drop: '<path d="M12 3s7 7.500 7 12a7 7 0 01-14 0c0-4.500 7-12 7-12z"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>', tree: '<path d="M12 2l5 7h-3l5 7H5l5-7H7zM12 16v5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.500V12l4 2.500"/>', star: '<path d="M12 3l2.800 5.800 6.200.9-4.500 4.400 1.100 6.300L12 17.400l-5.600 3 1.100-6.300L3 9.700l6.200-.9z"/>', wave: '<path d="M4 20l3-8L18 3l3 3-9 11z"/>' };
const s = PR.s, G_ = (name, pal, ...list) => ({ name, pal, list: list.map(b => ({ id: b[0], name: b[1], text: b[2], val: b[3], goal: b[4], h: b[5], w: b[6] || 0, ico: b[7], pal })) });
const BADGES = [
  G_('Картинки', ['#ff6b5e', '#ffb52e', '#ff8f3f'],
    ['p1', 'Первая картина', 'Раскрась картинку до конца', () => s.pics, 1, 3], ['p5', 'Маленькая выставка', 'Раскрась 5 картинок', () => s.pics, 5, 5], ['p10', 'Своя галерея', 'Раскрась 10 картинок', () => s.pics, 10, 5, 1],
    ['p25', 'Коллекционер', 'Раскрась 25 картинок', () => s.pics, 25, 8, 1], ['p50', 'Хранитель музея', 'Раскрась 50 картинок', () => s.pics, 50, 10, 2], ['p100', 'Сто картин', 'Раскрась 100 картинок', () => s.pics, 100, 20, 5]),
  G_('Квадратики', ['#46a8f0', '#3ec9a7', '#7fd4ff'],
    ['q1', 'Первая сотня', 'Закрась 100 квадратиков', () => s.px, 100, 1], ['q2', 'Тысяча клеток', 'Закрась 1000 квадратиков', () => s.px, 1000, 3], ['q3', 'Пиксельный мастер', 'Закрась 5000 квадратиков', () => s.px, 5000, 5],
    ['q4', 'Повелитель пикселей', 'Закрась 20 000 квадратиков', () => s.px, 20000, 5, 1], ['q5', 'Сто тысяч', 'Закрась 100 000 квадратиков', () => s.px, 100000, 15, 3]),
  G_('Области', ['#a67cf2', '#f277b5', '#c9a6ff'],
    ['r1', 'Проба кисти', 'Закрась 50 областей', () => s.rg, 50, 1], ['r2', 'Твёрдая рука', 'Закрась 500 областей', () => s.rg, 500, 3], ['r3', 'Мастер контура', 'Закрась 2000 областей', () => s.rg, 2000, 5],
    ['r4', 'Неутомимая кисть', 'Закрась 10 000 областей', () => s.rg, 10000, 8, 1], ['r5', 'Полсотни тысяч', 'Закрась 50 000 областей', () => s.rg, 50000, 15, 3]),
  G_('Краски и дни', ['#8fd14f', '#ffd84f', '#3ec9a7'],
    ['c1', 'Пустые тюбики', 'Закончи 10 красок', () => s.colors, 10, 1], ['c2', 'Сто красок', 'Закончи 100 красок', () => s.colors, 100, 3], ['c3', 'Вся палитра', 'Закончи 500 красок', () => s.colors, 500, 5, 1],
    ['d3', 'Три дня подряд', 'Раскрашивай 3 дня подряд', () => s.best, 3, 3], ['d7', 'Неделя красок', 'Раскрашивай 7 дней подряд', () => s.best, 7, 5, 1], ['d30', 'Месяц красок', 'Раскрашивай 30 дней подряд', () => s.best, 30, 15, 3],
    ['t1', 'Картинка дня', 'Раскрась картинку дня', () => s.daily, 1, 2], ['t7', 'Семь картинок дня', 'Раскрась 7 картинок дня', () => s.daily, 7, 5, 1]),
  G_('Особые', ['#f277b5', '#ffb52e', '#46a8f0'],
    ['own', 'Своя картинка', 'Раскрась картинку, которую загрузил сам', () => s.own, 1, 3, 0, 'photo'], ['own10', 'Свой альбом', 'Раскрась 10 своих картинок', () => s.own, 10, 5, 1, 'star'], ['mas', 'Мастер', 'Раскрась картинку на уровне «Мастер»', () => s.master, 1, 5, 1, 'crown'],
    ['cln', 'Без единой ошибки', 'Раскрась картинку и ни разу не нажми на чужой номер', () => s.clean, 1, 3, 0, 'check'], ['solo', 'Без помощи', 'Раскрась картинку без подсказок и палочек', () => s.solo, 1, 2, 0, 'wave'], ['big', 'Терпение', 'Раскрась картинку, где не меньше 5000 квадратиков или областей', () => s.big, 1, 5, 1, 'clock'],
    ['kin', 'Все формы', 'Раскрась по картинке в каждом из 5 видов', () => size(s.kinds), 5, 5, 1, 'shapes'], ['sty', 'Стилист', 'Раскрась картинки в 5 разных стилях', () => size(s.styles), 5, 5, 0, 'drop'], ['cat', 'Путешественник', 'Раскрась картинки из 8 разделов каталога', () => size(s.cats), 8, 5, 1, 'globe'],
    ['ny', 'Новогоднее настроение', 'Раскрась 3 картинки из раздела «Новый год»', () => s.cats['Новый год'] || 0, 3, 3, 0, 'tree'], ['owl', 'Ночная сова', 'Закончи картинку между 23:00 и 5:00', () => s.night, 1, 2, 0, 'moon']),
];
const ALLB = BADGES.flatMap(g => g.list);

/* Бейдж сам себе раскраска: лепестки закрашиваются по мере прогресса */
function badgeSVG(b) {
  const f = PR.badges[b.id] ? 1 : Math.min(.99, b.val() / b.goal), N = 8, on = Math.floor(f * N), p = (a, r) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; let o = '';
  for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, c = a + Math.PI / 4, m = (a + c) / 2, k = i % b.pal.length;
    o += `<path d="M${p(a, 22)}L${p(a, 38)}Q${p(m, 57)} ${p(c, 38)}L${p(c, 22)}z" fill="${i < on ? b.pal[k] : '#fff'}" stroke="#2a2233" stroke-width="2" stroke-linejoin="round"/>`;
    if (i >= on) { const [x, y] = p(m, 34).split(' '); o += `<text x="${x}" y="${+y + 3.5}" font-size="10" fill="#8d8099" text-anchor="middle">${k + 1}</text>`; } }
  const t = String(b.goal >= 1000 ? b.goal / 1000 + 'к' : b.goal);
  return `<svg viewBox="0 0 100 100" class="bdg" aria-hidden="true">${o}<circle cx="50" cy="50" r="23" fill="${f === 1 ? '#fbf7ee' : '#fff'}" stroke="#2a2233" stroke-width="2"/>` + (b.ico ? `<g transform="translate(35 35) scale(1.25)" fill="none" stroke="#2a2233" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${ICO[b.ico]}</g>` : `<text x="50" y="${50 + (t.length > 3 ? 5 : 6)}" font-size="${t.length > 3 ? 14 : 18}" font-weight="800" fill="#2a2233" text-anchor="middle">${t}</text>`) + '</svg>';
}
const gift = (h, w) => [h && '+' + nHints(h), w && '+' + nWands(w)].filter(Boolean).join(', ');

/* ---------- награды ---------- */
const news = []; let newsOn = false;
function announce(html, title, text) { news.push([html, title, text]); if (!newsOn) nextNews(); }
function nextNews() { const n = news.shift(), e = $('#news'); if (!n) { newsOn = false; return; } newsOn = true;
  e.replaceChildren(el('span', { innerHTML: n[0] }), el('div', {}, el('b', { textContent: n[1] }), el('small', { textContent: n[2] }))); e.classList.add('on'); setTimeout(() => { e.classList.remove('on'); setTimeout(nextNews, 300); }, 3000); }
function give(h, w) { PR.hints += h; PR.wands += w; stock(); }
function addXP(n) { const a = levelOf(PR.xp); PR.xp += n; const b = levelOf(PR.xp);
  for (let l = a + 1; l <= b; l++) { const w = l % 3 ? 0 : 1; give(2, w); const t = TEXS.find(t => t[2] === l); announce(`<i class="lvl">${l}</i>`, `Уровень ${l}: ${rank(l)}`, gift(2, w) + (t ? `. Открыто: ${t[1].toLowerCase()}` : '')); } }
function checkBadges() { const got = []; for (const b of ALLB) if (!PR.badges[b.id] && b.val() >= b.goal) { PR.badges[b.id] = Date.now(); give(b.h, b.w); got.push(b); announce(badgeSVG(b), 'Бейдж: ' + b.name, gift(b.h, b.w)); } savePR(); return got; }
function onDay() { const t = dayKey(); if (PR.day === t) return; PR.streak = PR.day === dayKey(new Date(Date.now() - DAY)) ? PR.streak + 1 : 1; s.best = Math.max(s.best, PR.streak); const first = !PR.day; PR.day = t; if (!first) { give(3, 0); announce(`<i class="lvl">${PR.streak}</i>`, PR.streak > 1 ? `Дней подряд: ${PR.streak}` : 'Новый день', gift(3, 0)); } }
function onFill(px) { onDay(); if (px) { s.px++; PR.acc = (PR.acc || 0) + 1; if (PR.acc >= 5) { PR.acc = 0; addXP(1); } } else { s.rg++; addXP(2); } }
function countWork(w, n) {                // картинка закончена: считается один раз
  w.counted = true; s.pics++; const it = PICS.find(p => p[0] === w.pic), k = w.kind || w.mode, inc = (o, x) => { o[x] = (o[x] || 0) + 1; };
  if (it) { if (!PR.done.includes(it[0])) PR.done.push(it[0]); inc(s.cats, it[2]); } else s.own++;
  inc(s.kinds, k); if (w.style && w.style !== 'asis') inc(s.styles, w.style); if (w.master) s.master++; if (n >= 5000) s.big++; if (w.day) s.daily++;
}
function onFinish(w, n) {
  if (w.counted) return; countWork(w, n); const h = new Date().getHours(); if (h >= 23 || h < 5) s.night++; if (!w.miss) s.clean++; if (!w.help) s.solo++;
  addXP(100); if (w.day) { give(3, 0); announce(`<i class="lvl">${I.ok}</i>`, 'Картинка дня раскрашена', gift(3, 0)); } checkBadges(); saveWork(w).catch(() => {});
}
/* Первый запуск профиля: засчитываем то, что уже раскрашено раньше */
async function initProfile() {
  if (!PR.ready) { let l = []; try { l = await allWorks(); } catch {}
    for (const w of l) { if (!w.pic) { const it = PICS.find(p => p[1] === w.name); if (it) w.pic = it[0]; } const n = w.order.length; if (w.mode === 'px') { s.px += n; PR.xp += Math.floor(n / 5); } else { s.rg += n; PR.xp += n * 2; } if (percent(w) === 100 && !w.counted) { countWork(w, n); PR.xp += 100; } await saveWork(w).catch(() => {}); }
    PR.ready = true; checkBadges(); }
  stock(); if (tab === 'prof') drawProfile(); if (tab === 'cat') drawCat();
}

/* ---------- экран ---------- */
const avaImg = () => el('img', { src: `pics/t/${PR.ava}.webp`, alt: '' });
function drawProfile() {
  news.length = 0; $('#news').classList.remove('on');          // всё новое и так видно здесь
  const l = levelOf(PR.xp), a = xpFor(l), b = xpFor(l + 1), got = size(PR.badges), box = $('#tProf');
  const name = el('input', { value: PR.name, placeholder: 'Как тебя зовут?', maxLength: 24, ariaLabel: 'Имя', onchange: e => { PR.name = e.target.value.trim(); savePR(); } }); name.onkeydown = e => { if (e.key === 'Enter') name.blur(); };
  const bar = el('div', { className: 'xp' }, el('i')); bar.firstChild.style.width = (PR.xp - a) / (b - a) * 100 + '%';
  const st = (n, ...t) => el('div', {}, el('b', { textContent: n.toLocaleString('ru') }), el('span', { textContent: pl(n, ...t).replace(/^\d+ /, '') }));
  box.replaceChildren(
    el('div', { className: 'who' }, el('button', { className: 'ava', ariaLabel: 'Сменить картинку профиля', onclick: pickAva }, avaImg()), el('div', {}, name, el('p', { textContent: `${rank(l)}, уровень ${l}` }), bar, el('small', { textContent: `До уровня ${l + 1} ещё ${(b - PR.xp).toLocaleString('ru')} опыта` }))),
    el('div', { className: 'stockp' }, el('div', { innerHTML: I.hint }, el('b', { textContent: nHints(PR.hints) }), el('small', { textContent: 'показывают, где осталось закрасить' })), el('div', { innerHTML: I.wand }, el('b', { textContent: nWands(PR.wands) }), el('small', { textContent: 'закрашивают целую краску' }))),
    el('div', { className: 'stats' }, st(s.pics, 'картинка', 'картинки', 'картинок'), st(s.px, 'квадратик', 'квадратика', 'квадратиков'), st(s.rg, 'область', 'области', 'областей'), st(s.colors, 'краска закончена', 'краски закончены', 'красок закончено'), st(PR.streak, 'день подряд', 'дня подряд', 'дней подряд')),
    el('h2', { textContent: `Бейджи: ${got} из ${ALLB.length}` }),
    ...BADGES.flatMap(g => [el('h3', { textContent: g.name }), el('div', { className: 'bgrid' }, ...g.list.map(b => { const v = Math.min(b.goal, b.val()), ok = PR.badges[b.id];
      return el('button', { className: ok ? 'ok' : '', innerHTML: badgeSVG(b), onclick: () => showBadge(b) }, el('span', { textContent: b.name }), el('small', { textContent: ok ? 'Получен' : `${v.toLocaleString('ru')} из ${b.goal.toLocaleString('ru')}` })); }))]));
}
function showBadge(b) { const ok = PR.badges[b.id], v = Math.min(b.goal, b.val()); sheet(el('div', { className: 'bigb', innerHTML: badgeSVG(b) }), el('h2', { textContent: b.name }), el('p', { textContent: b.text }), el('p', { textContent: ok ? 'Получен ' + new Date(ok).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' }) : `Сделано ${v.toLocaleString('ru')} из ${b.goal.toLocaleString('ru')}` }), el('p', { textContent: 'Награда: ' + gift(b.h, b.w) }), btn('Понятно', closeSheet)); }
function pickAva() { sheet(el('h2', { textContent: 'Картинка профиля' }), el('div', { className: 'avas' }, ...PICS.map(p => el('button', { ariaLabel: p[1], onclick: () => { PR.ava = p[0]; savePR(); closeSheet(); drawProfile(); } }, el('img', { src: `pics/t/${p[0]}.webp`, alt: '', loading: 'lazy' })))), btn('Закрыть', closeSheet)); }

/* ---------- запуск ---------- */
history.replaceState({ id: 'home' }, ''); setTab('cat'); initProfile(); navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) { if (location.search.includes('nosw')) navigator.serviceWorker.getRegistrations().then(l => l.forEach(r => r.scope.startsWith(location.origin + '/') && r.unregister())); else {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && cur === 'home' && $('#sheet').hidden) location.reload(); });   // вышла новая версия
} }
