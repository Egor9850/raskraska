// node tools/check.js <папка с .rgba из to_rgba.py> [имя,имя] — проверка движка на всех уровнях
const fs = require('fs'), path = require('path'), E = require('../engine.js'), dir = process.argv[2];
let bad = 0, k = 0; const no = (c, t) => { if (!c) { bad++; console.log('  ОШИБКА', t); } };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.rgba') && (!process.argv[3] || process.argv[3].split(',').includes(f.slice(0, -5))))) {
  const b = fs.readFileSync(path.join(dir, f)), w = b.readUInt32LE(0), h = b.readUInt32LE(4), d = new Uint8ClampedArray(b.buffer, b.byteOffset + 8, w * h * 4);
  for (const mode of (process.argv[4] || 'px,rg,hex,tri,glass').split(',')) { const row = [];
    for (const l of E.LEVELS) { const t = Date.now(), st = Object.keys(E.STYLES), r = E.make(d, w, h, mode, l.colors, l.detail, st[k++ % st.length]), ms = Date.now() - t, n = r.colorOf.length;
      no(r.pal.every(c => c.every(v => v >= 0 && v <= 255)), 'плохой цвет'); no(r.colorOf.every(c => c < r.pal.length), 'нет такой краски'); let extra = '';
      if (mode !== 'px') { no(n < 65535, 'слишком много областей');
        const o = E.outlines(r.labels, r.w, r.h, n, r.kind === 'rg' ? .12 : .8), s = E.spots(r.labels, r.w, r.h, n), area = new Float64Array(n), cnt = new Float64Array(n); r.labels.forEach(k => cnt[k]++);
        let tot = 0, open = 0; o.forEach((rs, k) => { for (const p of rs) { const m = p.length; if (Math.hypot(p[0] - p[m - 2], p[1] - p[m - 1]) > .01) open++; let a = 0; for (let i = 0; i < m; i += 2) { const j = (i + 2) % m; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } area[k] += Math.abs(a) / 2; } tot += cnt[k]; });
        no(!open, 'незамкнутые контуры ' + open); no(tot === r.w * r.h, 'площадь'); no(s.r.every((v, k) => r.labels[(s.y[k] | 0) * r.w + (s.x[k] | 0)] === k), 'номер вне области');
        extra = ' rmin' + Math.min(...s.r).toFixed(1); }
      row.push(`${r.pal.length}ц/${n - r.pre.reduce((a, b) => a + b, 0)}${extra} ${ms}мс`); }
    console.log(f.replace('.rgba', ''), mode, row.join(' | ')); } }
console.log(bad ? 'Ошибок: ' + bad : 'ВСЁ ХОРОШО'); process.exit(bad ? 1 : 0);
