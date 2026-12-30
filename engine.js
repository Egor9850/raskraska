// Превращает картинку в раскраску. Работает как воркер, как обычный скрипт и в node (tools/check.js).
(function (G) {
'use strict';

/* ---------- цвет ---------- */
const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
const cbrt = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
function rgb2lab(r, g, b, out, o) {
  const R = LIN[r], Gn = LIN[g], B = LIN[b];
  const x = cbrt((R * .4124 + Gn * .3576 + B * .1805) / .95047), y = cbrt(R * .2126 + Gn * .7152 + B * .0722), z = cbrt((R * .0193 + Gn * .1192 + B * .9505) / 1.08883);
  out[o] = 116 * y - 16; out[o + 1] = 500 * (x - y); out[o + 2] = 200 * (y - z);
}
function lab2rgb(L, a, b) {
  const y = (L + 16) / 116, x = y + a / 500, z = y - b / 200, f = t => t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787;
  const X = f(x) * .95047, Y = f(y), Z = f(z) * 1.08883;
  return [X * 3.2406 - Y * 1.5372 - Z * .4986, -X * .9689 + Y * 1.8758 + Z * .0415, X * .0557 - Y * .204 + Z * 1.057]
    .map(c => Math.max(0, Math.min(255, Math.round(255 * (c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055)))));
}
const dist = (A, i, B, j) => { const l = A[i] - B[j], a = A[i + 1] - B[j + 1], b = A[i + 2] - B[j + 2]; return l * l + a * a + b * b; };

function toLab(d, n) { const L = new Float32Array(n * 3); for (let i = 0; i < n; i++) rgb2lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2], L, i * 3); return L; }

/* ---------- цветовые стили: меняют краски ещё до подбора палитры ---------- */
const ramp = (...st) => { const P = st.map(([l, c]) => { const o = [0, 0, 0]; rgb2lab(parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4), 16), o, 0); return [l, o]; });
  return (L, a, b) => { let i = 1; while (i < P.length - 1 && L > P[i][0]) i++; const [l0, A] = P[i - 1], [l1, B] = P[i], t = Math.max(0, Math.min(1, (L - l0) / (l1 - l0))), k = .22; return [A[0] + (B[0] - A[0]) * t, (A[1] + (B[1] - A[1]) * t) + a * k, (A[2] + (B[2] - A[2]) * t) + b * k]; }; };
const STYLES = {
  asis: null,
  bright: (L, a, b) => [Math.max(0, Math.min(100, 52 + (L - 50) * 1.12)), a * 1.45, b * 1.45],
  pastel: (L, a, b) => [60 + L * .38, a * .6, b * .6],
  neon: (L, a, b) => { const c = Math.hypot(a, b), k = c > 8 ? 1.9 : 1; return [L > 60 ? Math.min(96, L * 1.05) : L * L / 60, a * k + (c > 8 ? 0 : 6), b * k - (c > 8 ? 0 : 14)]; },
  retro: (L, a, b) => [10 + L * .84, a * .62 + 5, b * .62 + 17],
  night: (L, a, b) => [4 + L * .62, a * .7 + 4, b * .55 - 22],
  sunset: ramp([0, '1d0f3c'], [30, '7a1f6b'], [55, 'e8486a'], [78, 'ff9b4a'], [100, 'ffeaa0']),
  ocean: ramp([0, '04162e'], [35, '0b4f7a'], [62, '1fa3a8'], [84, '8fe0c4'], [100, 'fbf6dc']),
  forest: ramp([0, '10201a'], [35, '2f5d3a'], [62, '86a63f'], [84, 'e3c765'], [100, 'fff6d8']),
  bw: L => [L, 0, 0],
};
function restyle(L, id) { const f = STYLES[id]; if (f) for (let i = 0; i < L.length; i += 3) { const o = f(L[i], L[i + 1], L[i + 2]); L[i] = o[0]; L[i + 1] = o[1]; L[i + 2] = o[2]; } return L; }

/* Уменьшение усреднением: одна клетка = средний цвет своего куска */
function shrink(src, w, h, W, H) {
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(x * w / W), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w / W)), y0 = Math.floor(y * h / H), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / H));
    let r = 0, g = 0, b = 0, n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const p = (j * w + i) * 4; r += src[p]; g += src[p + 1]; b += src[p + 2]; n++; }
    const o = (y * W + x) * 4; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return out;
}

/* Сглаживание, которое не трогает резкие края */
function bilateral(L, w, h, R, sigma) {
  const out = new Float32Array(L.length), T = new Float32Array(1025), k = 1024 / (9 * sigma * sigma);
  for (let i = 0; i < 1024; i++) T[i] = Math.exp(-i / 1024 * 4.5);   // таблица вместо exp: в разы быстрее
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w + x) * 3; let l = 0, a = 0, b = 0, s = 0;
    for (let j = -R; j <= R; j++) { const yy = y + j; if (yy < 0 || yy >= h) continue;
      for (let i = -R; i <= R; i++) { const xx = x + i; if (xx < 0 || xx >= w) continue;
        const q = (yy * w + xx) * 3, e0 = L[p] - L[q], e1 = L[p + 1] - L[q + 1], e2 = L[p + 2] - L[q + 2], e = (e0 * e0 + e1 * e1 + e2 * e2) * k; if (e >= 1024) continue; const W = T[e | 0]; l += L[q] * W; a += L[q + 1] * W; b += L[q + 2] * W; s += W; } }
    out[p] = l / s; out[p + 1] = a / s; out[p + 2] = b / s;
  }
  return out;
}

/* ---------- палитра ---------- */
// Вес цвета = корень из площади: маленькие яркие детали не теряются
function palette(L, n, K) {
  const bins = new Map();
  for (let i = 0; i < n; i++) {
    const p = i * 3, key = (Math.round(L[p] / 4) + 2) * 65536 + (Math.round(L[p + 1] / 5) + 60) * 256 + Math.round(L[p + 2] / 5) + 60;
    let b = bins.get(key); if (!b) bins.set(key, b = [0, 0, 0, 0]);
    b[0] += L[p]; b[1] += L[p + 1]; b[2] += L[p + 2]; b[3]++;
  }
  const min = Math.max(1, n * .00004), list = [...bins.values()].filter(b => b[3] >= min), m = list.length;
  const P = new Float32Array(m * 3), wt = new Float32Array(m);
  list.forEach((b, i) => { P[i * 3] = b[0] / b[3]; P[i * 3 + 1] = b[1] / b[3]; P[i * 3 + 2] = b[2] / b[3]; wt[i] = Math.sqrt(b[3]); });
  K = Math.min(K, m);
  const C = new Float32Array(K * 3), D = new Float32Array(m).fill(1e9);
  let pick = wt.indexOf(Math.max(...wt));
  for (let k = 0; k < K; k++) {            // каждый следующий цвет дальше всех от уже взятых
    C.set(P.subarray(pick * 3, pick * 3 + 3), k * 3);
    let best = -1; for (let i = 0; i < m; i++) { D[i] = Math.min(D[i], dist(P, i * 3, C, k * 3)); const s = D[i] * wt[i]; if (s > best) { best = s; pick = i; } }
  }
  const acc = new Float64Array(K * 4);
  for (let it = 0; it < 24; it++) {
    acc.fill(0);
    for (let i = 0; i < m; i++) { const c = near(P, i * 3, C, K) * 4, W = wt[i]; acc[c] += P[i * 3] * W; acc[c + 1] += P[i * 3 + 1] * W; acc[c + 2] += P[i * 3 + 2] * W; acc[c + 3] += W; }
    for (let k = 0; k < K; k++) if (acc[k * 4 + 3]) for (let j = 0; j < 3; j++) C[k * 3 + j] = acc[k * 4 + j] / acc[k * 4 + 3];
  }
  // почти одинаковые краски сливаем: глазом их не отличить
  const out = [];
  for (let k = 0; k < K; k++) { const c = C.slice(k * 3, k * 3 + 3); if (!out.some(o => dist(o, 0, c, 0) < 20)) out.push(c); }
  const F = new Float32Array(out.length * 3); out.forEach((c, i) => F.set(c, i * 3));
  return F;
}
function near(A, p, C, K) { let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { const d = dist(A, p, C, k * 3); if (d < bd) { bd = d; b = k; } } return b; }

/* Оставить только реально использованные краски и разложить их радугой, серые в конце */
function finishPalette(C, colorOf) {
  const K = C.length / 3, used = new Uint8Array(K); for (const c of colorOf) used[c] = 1;
  const ids = []; for (let k = 0; k < K; k++) if (used[k]) ids.push(k);
  const key = k => { const L = C[k * 3], a = C[k * 3 + 1], b = C[k * 3 + 2], ch = Math.hypot(a, b); if (ch < 9) return 1000 - L; return Math.floor(((Math.atan2(b, a) * 180 / Math.PI + 360 + 10) % 360) / 40) * 100 + (100 - L) * .9; };
  ids.sort((x, y) => key(x) - key(y));
  const map = new Uint8Array(K), pal = ids.map((k, i) => { map[k] = i; return lab2rgb(C[k * 3], C[k * 3 + 1], C[k * 3 + 2]); });
  return { map, pal };
}
const isPaper = c => Math.min(...c) >= 244;   // белый фон красить не заставляем

/* ---------- режим «квадратики» ---------- */
function makePixels(src, w, h, o) {
  const s = o.cells / Math.max(w, h), W = Math.max(4, Math.round(w * s)), H = Math.max(4, Math.round(h * s));
  const n = W * H, L = restyle(toLab(shrink(src, w, h, W, H), n), o.style), C = palette(L, n, o.colors), K = C.length / 3;
  const col = new Uint8Array(n); for (let i = 0; i < n; i++) col[i] = near(L, i * 3, C, K);
  const { map, pal } = finishPalette(C, col); for (let i = 0; i < n; i++) col[i] = map[col[i]];
  const pre = new Uint8Array(n), st = [];
  const push = i => { if (!pre[i] && isPaper(pal[col[i]])) { pre[i] = 1; st.push(i); } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (st.length) { const i = st.pop(), x = i % W; if (x) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < n - W) push(i + W); }
  return { mode: 'px', w: W, h: H, colorOf: col, pal, pre };
}

/* ---------- режим «обычная» ---------- */
function modeFilter(lab, w, h, K, R) {
  const out = new Uint8Array(lab.length), cnt = new Uint16Array(K);
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(h - 1, y + R);
    cnt.fill(0);
    for (let j = y0; j <= y1; j++) for (let i = 0; i <= Math.min(R, w - 1); i++) cnt[lab[j * w + i]]++;
    for (let x = 0; x < w; x++) {
      let b = lab[y * w + x], m = cnt[b]; for (let k = 0; k < K; k++) if (cnt[k] > m) { m = cnt[k]; b = k; }
      out[y * w + x] = b;
      if (x - R >= 0) for (let j = y0; j <= y1; j++) cnt[lab[j * w + x - R]]--;
      if (x + R + 1 < w) for (let j = y0; j <= y1; j++) cnt[lab[j * w + x + R + 1]]++;
    } }
  return out;
}
function components(lab, w, h) {
  const id = new Int32Array(w * h).fill(-1), area = [], color = [], st = new Int32Array(w * h);
  for (let s = 0; s < id.length; s++) { if (id[s] >= 0) continue;
    const r = area.length, c = lab[s]; let top = 0, a = 0; st[top++] = s; id[s] = r;
    while (top) { const i = st[--top], x = i % w; a++;
      if (x && id[i - 1] < 0 && lab[i - 1] === c) { id[i - 1] = r; st[top++] = i - 1; }
      if (x < w - 1 && id[i + 1] < 0 && lab[i + 1] === c) { id[i + 1] = r; st[top++] = i + 1; }
      if (i >= w && id[i - w] < 0 && lab[i - w] === c) { id[i - w] = r; st[top++] = i - w; }
      if (i < id.length - w && id[i + w] < 0 && lab[i + w] === c) { id[i + w] = r; st[top++] = i + w; } }
    area.push(a); color.push(c); }
  return { id, area, color };
}
/* Расстояние до границы своей области (1 / 1.41), край картинки тоже граница */
function depth(id, w, h) {
  const D = new Float32Array(w * h), q = Math.SQRT2, n = w * h;
  const v = (i, x, y, dx, dy, c) => { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) return .5 * c; const j = i + dy * w + dx; return id[j] === id[i] ? D[j] + c : .5 * c; };
  for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0; D[i] = Math.min(v(i, x, y, -1, 0, 1), v(i, x, y, 0, -1, 1), v(i, x, y, -1, -1, q), v(i, x, y, 1, -1, q)); }
  for (let i = n - 1; i >= 0; i--) { const x = i % w, y = (i / w) | 0; D[i] = Math.min(D[i], v(i, x, y, 1, 0, 1), v(i, x, y, 0, 1, 1), v(i, x, y, 1, 1, q), v(i, x, y, -1, 1, q)); }
  return D;
}
/* Слишком мелкие и тонкие кусочки отдаём самому похожему соседу */
function mergeSmall(id, w, h, area, color, C, minA, minR) {
  const n = area.length, up = new Int32Array(n), nb = Array.from({ length: n }, () => new Map());
  for (let i = 0; i < n; i++) up[i] = i;
  const find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  const add = (a, b) => { nb[a].set(b, (nb[a].get(b) || 0) + 1); nb[b].set(a, (nb[b].get(a) || 0) + 1); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x < w - 1 && id[i] !== id[i + 1]) add(id[i], id[i + 1]); if (y < h - 1 && id[i] !== id[i + w]) add(id[i], id[i + w]); }
  const D = depth(id, w, h), rad = new Float32Array(n); for (let i = 0; i < id.length; i++) if (D[i] > rad[id[i]]) rad[id[i]] = D[i];
  const join = (a, b) => {                 // a вливается в b
    if (nb[a].size > nb[b].size) { const m = nb[a]; nb[a] = nb[b]; nb[b] = m; for (const k of nb[b].keys()) { nb[k].set(b, (nb[k].get(b) || 0) + (nb[k].get(a) || 0)); nb[k].delete(a); } }
    for (const [k, v] of nb[a]) { nb[k].delete(a); if (k === b) continue; nb[b].set(k, (nb[b].get(k) || 0) + v); nb[k].set(b, (nb[k].get(b) || 0) + v); }
    nb[b].delete(a); nb[b].delete(b); nb[a] = new Map(); up[a] = b; area[b] += area[a]; rad[b] = Math.max(rad[a], rad[b]);
  };
  const best = a => { let r = -1, s = 1e18; const ca = color[a] * 3; for (const [k, len] of nb[a]) { const v = (Math.sqrt(dist(C, ca, C, color[k] * 3)) + 6) / Math.sqrt(len); if (v < s) { s = v; r = k; } } return r; };
  const small = a => {
    if (rad[a] < 1.3 || (rad[a] < minR && area[a] < minA * 4)) return true;   // ниточку пальцем не закрасить
    if (area[a] >= minA) return false;
    if (area[a] < minA * .3) return true;
    let c = 1e9; for (const k of nb[a].keys()) c = Math.min(c, dist(C, color[a] * 3, C, color[k] * 3));
    return c < 900;                        // контрастная мелочь (блик, зрачок) остаётся
  };
  let list = Array.from({ length: n }, (_, i) => i).sort((a, b) => area[a] - area[b]);
  for (let pass = 0; pass < 6 && list.length; pass++) { const next = [];
    for (const a of list) { if (find(a) !== a || !nb[a].size || !small(a)) continue;
      const b = best(a); if (b < 0) continue; join(a, b);
      for (const k of [...nb[b].keys()]) if (up[k] === k && color[k] === color[b]) join(k, b);
      next.push(b); }
    list = next.filter(a => up[a] === a).sort((a, b) => area[a] - area[b]); }
  const re = new Int32Array(n).fill(-1), col = []; let m = 0;
  for (let i = 0; i < id.length; i++) { const r = find(id[i]); if (re[r] < 0) { re[r] = m++; col.push(color[r]); } id[i] = re[r]; }
  return col;
}
function makeRegions(src, w, h, o) {
  const s = Math.min(1, o.size / Math.max(w, h)), W = Math.max(16, Math.round(w * s)), H = Math.max(16, Math.round(h * s)), n = W * H;
  let L = restyle(toLab(shrink(src, w, h, W, H), n), o.style);
  L = bilateral(L, W, H, 2, o.smooth); L = bilateral(L, W, H, 2, o.smooth);
  const C = palette(L, n, o.colors), K = C.length / 3;
  let lab = new Uint8Array(n); for (let i = 0; i < n; i++) lab[i] = near(L, i * 3, C, K);
  for (let k = 0; k < o.clean; k++) lab = modeFilter(lab, W, H, K, 2);
  const c = components(lab, W, H), colr = mergeSmall(c.id, W, H, c.area, c.color, C, o.minArea * n, o.minR);
  const { map, pal } = finishPalette(C, colr), colorOf = Uint8Array.from(colr, k => map[k]), pre = new Uint8Array(colorOf.length);
  const edge = i => { const r = c.id[i]; if (isPaper(pal[colorOf[r]])) pre[r] = 1; };
  for (let x = 0; x < W; x++) { edge(x); edge((H - 1) * W + x); } for (let y = 0; y < H; y++) { edge(y * W); edge(y * W + W - 1); }
  return { mode: 'rg', w: W, h: H, labels: Uint16Array.from(c.id), colorOf, pal, pre };
}

/* ---------- соты, треугольники, витраж: область задаёт узор, а не картинка ---------- */
function gridLabels(kind, W, H, s) {
  const key = new Float64Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a, b; const X = x + .5, Y = y + .5;
    if (kind === 'hex') { const q = (Math.sqrt(3) / 3 * X - Y / 3) / s, r = 2 / 3 * Y / s, t = -q - r; a = Math.round(q); b = Math.round(r); const c = Math.round(t), da = Math.abs(a - q), dbb = Math.abs(b - r), dc = Math.abs(c - t); if (da > dbb && da > dc) a = -b - c; else if (dbb > dc) b = -a - c; }
    else { const hh = s * Math.sqrt(3) / 2; b = Math.floor(Y / hh); const fy = Y / hh - b, u = X / (s / 2), i = Math.floor(u), fx = u - i; a = i + ((i + b) & 1 ? fx > fy : fx > 1 - fy); }
    key[y * W + x] = (a + 4096) * 8192 + b + 4096; }
  return key;
}
function glassLabels(L, W, H, count) {          // витраж: где больше деталей, там стёклышки мельче
  const n = W * H, dens = new Float32Array(n); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let mean = 0; for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x, e = Math.sqrt(dist(L, (i - 2) * 3, L, (i + 2) * 3) + dist(L, (i - 2 * W) * 3, L, (i + 2 * W) * 3)); dens[i] = Math.min(40, e); mean += dens[i]; }
  mean = mean / n + .5; for (let i = 0; i < n; i++) dens[i] = .35 + Math.min(4, dens[i] / mean);
  const K = count, sx = new Float32Array(K), sy = new Float32Array(K);
  for (let k = 0; k < K; k++) { let x, y, t = 0; do { x = rnd() * W; y = rnd() * H; } while (dens[(y | 0) * W + (x | 0)] < rnd() * 4.35 && ++t < 40); sx[k] = x; sy[k] = y; }
  const id = new Int32Array(n);
  const flood = () => { id.fill(-1); for (let k = 0; k < K; k++) id[Math.min(H - 1, sy[k] | 0) * W + Math.min(W - 1, sx[k] | 0)] = k;
    let st = 1; while (st * 2 < Math.max(W, H)) st *= 2;
    for (const step of [...Array(Math.log2(st) + 1).keys()].map(i => st >> i).concat(1)) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let b = id[i], bd = b < 0 ? 1e18 : (x + .5 - sx[b]) ** 2 + (y + .5 - sy[b]) ** 2;
      for (let j = -1; j <= 1; j++) { const Y = y + j * step; if (Y < 0 || Y >= H) continue; for (let t = -1; t <= 1; t++) { const X = x + t * step; if (X < 0 || X >= W) continue; const c = id[Y * W + X]; if (c < 0 || c === b) continue; const d = (x + .5 - sx[c]) ** 2 + (y + .5 - sy[c]) ** 2; if (d < bd) { bd = d; b = c; } } } id[i] = b; } };
  for (let it = 0; it < 4; it++) { flood(); if (it === 3) break; const m = new Float64Array(K * 3); for (let i = 0; i < n; i++) { const k = id[i] * 3, d = dens[i]; m[k] += (i % W + .5) * d; m[k + 1] += ((i / W | 0) + .5) * d; m[k + 2] += d; } for (let k = 0; k < K; k++) if (m[k * 3 + 2]) { sx[k] = m[k * 3] / m[k * 3 + 2]; sy[k] = m[k * 3 + 1] / m[k * 3 + 2]; } }
  return id;
}
function makeShapes(src, w, h, o) {
  const s = o.size / Math.max(w, h), W = Math.max(16, Math.round(w * s)), H = Math.max(16, Math.round(h * s)), n = W * H, L = restyle(toLab(shrink(src, w, h, W, H), n), o.style);
  const raw = o.kind === 'glass' ? glassLabels(L, W, H, Math.max(12, Math.round(o.cells * o.cells * Math.min(W, H) / Math.max(W, H) * 1.2))) : gridLabels(o.kind, W, H, o.kind === 'hex' ? o.size / o.cells / Math.sqrt(3) : o.size / o.cells * 1.5);
  const ids = new Map(), id = new Int32Array(n), area = []; for (let i = 0; i < n; i++) { let k = ids.get(raw[i]); if (k === undefined) { ids.set(raw[i], k = area.length); area.push(0); } id[i] = k; area[k]++; }
  // обрезки по краям отдаём соседям: крошечный уголок красить неинтересно
  const mid = [...area].sort((a, b) => a - b)[area.length >> 1], tiny = area.map(a => a < mid * .3), into = new Map();
  if (o.kind !== 'glass') { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; for (const j of [x < W - 1 ? i + 1 : i, y < H - 1 ? i + W : i]) for (const [a, b] of [[id[i], id[j]], [id[j], id[i]]]) if (a !== b && tiny[a] && !tiny[b]) { if (!into.has(a)) into.set(a, new Map()); const m = into.get(a); m.set(b, (m.get(b) || 0) + 1); } }
    for (const [a, m] of into) into.set(a, [...m].sort((p, q) => q[1] - p[1])[0][0]); }
  const re = new Int32Array(area.length).fill(-1); let m = 0; for (let i = 0; i < n; i++) { const k = into.get(id[i]) ?? id[i]; if (re[k] < 0) re[k] = m++; id[i] = re[k]; }
  // цвет клетки = главный цвет внутри неё (не средний: среднее даёт грязь)
  const C = palette(L, n, o.colors), K = C.length / 3, votes = new Uint32Array(m * K), col = new Uint8Array(m);
  for (let i = 0; i < n; i++) if ((i + (i / W | 0)) & 1) votes[id[i] * K + near(L, i * 3, C, K)]++;
  for (let k = 0; k < m; k++) { let b = 0; for (let c = 1; c < K; c++) if (votes[k * K + c] > votes[k * K + b]) b = c; col[k] = b; }
  const { map, pal } = finishPalette(C, col); for (let k = 0; k < m; k++) col[k] = map[col[k]];
  const pre = new Uint8Array(m), nb = Array.from({ length: m }, () => new Set()), st = [], push = k => { if (!pre[k] && isPaper(pal[col[k]])) { pre[k] = 1; st.push(k); } };
  for (let i = 0; i < n; i++) { const x = i % W; if (x < W - 1 && id[i] !== id[i + 1]) { nb[id[i]].add(id[i + 1]); nb[id[i + 1]].add(id[i]); } if (i < n - W && id[i] !== id[i + W]) { nb[id[i]].add(id[i + W]); nb[id[i + W]].add(id[i]); } if (!x || x === W - 1 || i < W || i >= n - W) push(id[i]); }
  while (st.length) for (const k of nb[st.pop()]) push(k);
  return { mode: 'rg', kind: o.kind, w: W, h: H, labels: Uint16Array.from(id), colorOf: col, pal, pre };
}

/* ---------- контуры ----------
   Граница двух областей хранится один раз, поэтому после сглаживания между ними нет щелей. */
function outlines(lab, w, h, nReg, tol = .12) {
  const V = w + 1, at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : lab[y * w + x];
  // ребро вправо из узла (x,y): между клетками (x,y-1) и (x,y); ребро вниз: между (x-1,y) и (x,y)
  const hE = (x, y) => x >= 0 && x < w && at(x, y - 1) !== at(x, y), vE = (x, y) => y >= 0 && y < h && at(x - 1, y) !== at(x, y);
  const usedH = new Uint8Array(V * (h + 1)), usedV = new Uint8Array(V * (h + 1));
  const deg = (x, y) => hE(x, y) + hE(x - 1, y) + vE(x, y) + vE(x, y - 1);
  const chains = Array.from({ length: nReg }, () => []);
  function walk(x, y, d) {
    const pts = [x, y], sx = x, sy = y; let a = -1, b = -1;
    for (;;) {
      let nx = x, ny = y;
      if (d === 0) { usedH[y * V + x] = 1; if (pts.length === 2) { a = at(x, y - 1); b = at(x, y); } nx++; }
      else if (d === 2) { usedH[y * V + x - 1] = 1; if (pts.length === 2) { a = at(x - 1, y - 1); b = at(x - 1, y); } nx--; }
      else if (d === 1) { usedV[y * V + x] = 1; if (pts.length === 2) { a = at(x - 1, y); b = at(x, y); } ny++; }
      else { usedV[(y - 1) * V + x] = 1; if (pts.length === 2) { a = at(x - 1, y - 1); b = at(x, y - 1); } ny--; }
      x = nx; y = ny; pts.push(x, y);
      if (deg(x, y) !== 2 || (x === sx && y === sy)) break;
      if (hE(x, y) && !usedH[y * V + x]) d = 0; else if (vE(x, y) && !usedV[y * V + x]) d = 1;
      else if (hE(x - 1, y) && !usedH[y * V + x - 1]) d = 2; else if (vE(x, y - 1) && !usedV[(y - 1) * V + x]) d = 3; else break;
    }
    const ch = { p: smooth(pts, w, h, tol), a: sy * V + sx, b: y * V + x };
    if (a >= 0) chains[a].push(ch); if (b >= 0) chains[b].push(ch);
  }
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const g = deg(x, y); if (g === 0 || g === 2) continue;
    if (hE(x, y) && !usedH[y * V + x]) walk(x, y, 0); if (vE(x, y) && !usedV[y * V + x]) walk(x, y, 1);
    if (hE(x - 1, y) && !usedH[y * V + x - 1]) walk(x, y, 2); if (vE(x, y - 1) && !usedV[(y - 1) * V + x]) walk(x, y, 3); }
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) if (hE(x, y) && !usedH[y * V + x]) walk(x, y, 0);
  return chains.map(link);
}
function smooth(p, w, h, tol) {
  const n = p.length / 2, closed = p[0] === p[n * 2 - 2] && p[1] === p[n * 2 - 1];
  if (n < 3) return Float32Array.from(p);
  let a = Float32Array.from(p), b = new Float32Array(p.length);
  const m = closed ? n - 1 : n;
  for (let it = 0; it < 4; it++) {
    for (let i = 0; i < n; i++) {
      const X = a[i * 2], Y = a[i * 2 + 1];
      if ((!closed && (i === 0 || i === n - 1)) || p[i * 2] === 0 || p[i * 2 + 1] === 0 || p[i * 2] === w || p[i * 2 + 1] === h) { b[i * 2] = X; b[i * 2 + 1] = Y; continue; }
      const u = closed ? (i - 1 + m) % m : i - 1, v = closed ? (i + 1) % m : i + 1;
      b[i * 2] = (a[u * 2] + 2 * X + a[v * 2]) / 4; b[i * 2 + 1] = (a[u * 2 + 1] + 2 * Y + a[v * 2 + 1]) / 4;
    }
    const t = a; a = b; b = t;
  }
  // лишние точки на прямых выбрасываем
  const keep = [0], stack = [[0, n - 1]], ok = new Uint8Array(n); ok[0] = ok[n - 1] = 1;
  if (closed) { const mid = n >> 1; ok[mid] = 1; stack.length = 0; stack.push([0, mid], [mid, n - 1]); }
  while (stack.length) { const [s, e] = stack.pop(); if (e - s < 2) continue;
    const x0 = a[s * 2], y0 = a[s * 2 + 1], dx = a[e * 2] - x0, dy = a[e * 2 + 1] - y0, l = Math.hypot(dx, dy) || 1; let bd = tol, bi = -1;
    for (let i = s + 1; i < e; i++) { const d = Math.abs((a[i * 2] - x0) * dy - (a[i * 2 + 1] - y0) * dx) / l; if (d > bd) { bd = d; bi = i; } }
    if (bi > 0) { ok[bi] = 1; stack.push([s, bi], [bi, e]); } }
  let out = []; for (let i = 0; i < n; i++) if (ok[i]) out.push(a[i * 2], a[i * 2 + 1]);
  // скругление; концы куска и край картинки остаются на месте, поэтому стыки областей без дырок
  for (let it = 0; it < 2; it++) { const q = [out[0], out[1]], m = out.length;
    const rim = i => out[i] === 0 || out[i + 1] === 0 || out[i] === w || out[i + 1] === h;
    for (let i = 2; i < m - 2; i += 2) { if (rim(i)) { q.push(out[i], out[i + 1]); continue; }
      q.push(out[i] * .75 + out[i - 2] * .25, out[i + 1] * .75 + out[i - 1] * .25, out[i] * .75 + out[i + 2] * .25, out[i + 1] * .75 + out[i + 3] * .25); }
    q.push(out[m - 2], out[m - 1]); out = q; }
  return Float32Array.from(out);
}
/* Собрать куски границы в замкнутые кольца (заливка evenodd) */
function link(list) {
  const ends = new Map(), used = new Set(), rings = [];
  list.forEach((c, i) => { for (const k of [c.a, c.b]) { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(i); } });
  for (let i = 0; i < list.length; i++) { if (used.has(i)) continue;
    const ring = []; let cur = i, from = list[i].a; const start = from;
    while (cur >= 0) { used.add(cur); const c = list[cur], fwd = c.a === from, n = c.p.length / 2;
      for (let k = ring.length ? 1 : 0; k < n; k++) { const j = fwd ? k : n - 1 - k; ring.push(c.p[j * 2], c.p[j * 2 + 1]); }
      from = fwd ? c.b : c.a; if (from === start) break;
      cur = ends.get(from).find(j => !used.has(j)); if (cur === undefined) cur = -1; }
    rings.push(ring); }
  return rings;
}
/* Место для номера: самая широкая точка области */
function spots(lab, w, h, nReg) {
  const D = depth(lab, w, h), r = new Float32Array(nReg), x = new Float32Array(nReg), y = new Float32Array(nReg);
  const box = new Int32Array(nReg * 4); for (let i = 0; i < nReg; i++) { box[i * 4] = box[i * 4 + 1] = 1e6; }
  for (let i = 0; i < D.length; i++) { const k = lab[i], X = i % w, Y = (i / w) | 0; if (D[i] > r[k]) { r[k] = D[i]; x[k] = X + .5; y[k] = Y + .5; }
    const b = k * 4; if (X < box[b]) box[b] = X; if (Y < box[b + 1]) box[b + 1] = Y; if (X >= box[b + 2]) box[b + 2] = X + 1; if (Y >= box[b + 3]) box[b + 3] = Y + 1; }
  return { r, x, y, box };
}

/* ---------- настройки сложности: v от 0 до 100 ---------- */
const mix = (a, b, t) => a + (b - a) * t, geo = (a, b, t) => a * Math.pow(b / a, t);
function options(mode, colors, detail) {
  const t = detail / 100;
  if (mode === 'px') return { colors, cells: Math.round(geo(20, 150, t)) };
  if (mode !== 'rg') return { colors, kind: mode, cells: Math.round(geo(9, 46, t)), size: Math.round(mix(800, 1100, t)) };
  return { colors, size: Math.round(mix(700, 1100, t)), smooth: mix(13, 5, t), clean: t < .75 ? 2 : 1, minArea: geo(.005, .000045, t), minR: mix(5, 2.1, t) };
}
const LEVELS = [
  { name: 'Очень легко', colors: 7, detail: 0 }, { name: 'Легко', colors: 12, detail: 25 }, { name: 'Средне', colors: 20, detail: 50 },
  { name: 'Сложно', colors: 34, detail: 75 }, { name: 'Мастер', colors: 55, detail: 100 }];
const make = (src, w, h, mode, colors, detail, style = 'asis') => { const o = options(mode, colors, detail); o.style = style; const r = (mode === 'px' ? makePixels : mode === 'rg' ? makeRegions : makeShapes)(src, w, h, o); r.kind ||= mode; r.style = style; return r; };

G.Engine = { make, outlines, spots, options, LEVELS, STYLES, restyle, toLab, lab2rgb };
if (typeof module !== 'undefined') module.exports = G.Engine;
if (typeof WorkerGlobalScope !== 'undefined' && G instanceof WorkerGlobalScope) G.onmessage = e => {
  const m = e.data;
  try { G.postMessage({ job: m.job, res: make(m.data, m.w, m.h, m.mode, m.colors, m.detail, m.style) }); } catch (x) { G.postMessage({ job: m.job, err: String(x) }); }
};
})(typeof self !== 'undefined' ? self : globalThis);
