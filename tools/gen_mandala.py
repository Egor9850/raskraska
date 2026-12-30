"""Узоры и мандалы рисуются кодом: ровные, с чистыми краями. python tools/gen_mandala.py"""
import math
from pathlib import Path
from PIL import Image, ImageDraw
OUT = Path(__file__).resolve().parent.parent / "pics"; N, K = 1024, 3; S = N * K; C = S / 2; INK = "#241b33"
def new(bg): im = Image.new("RGB", (S, S), bg); return im, ImageDraw.Draw(im)
def at(r, a): return (C + r * K * math.cos(a), C + r * K * math.sin(a))
def poly(d, pts, fill, w=7): d.polygon(pts, fill=fill); d.line(pts + pts[:2], fill=INK, width=w * K, joint="curve")
def petals(d, n, r0, r1, wid, fills, off=0, shape=1.0):
    for i in range(n):
        a = 2 * math.pi * (i + off) / n - math.pi / 2; pts = []
        for s in (1, -1):
            seg = [(r0 + (r1 - r0) * t / 24, s * wid * math.sin(math.pi * (t / 24) ** shape)) for t in range(25)]
            pts += [at(r, a + q / max(r, 30)) for r, q in (seg if s > 0 else seg[::-1])]
        poly(d, pts, fills[i % len(fills)])
def ring(d, r0, r1, fill):
    d.ellipse([C - r1 * K, C - r1 * K, C + r1 * K, C + r1 * K], fill=fill, outline=INK, width=7 * K)
def dots(d, n, r, q, fills, off=0):
    for i in range(n):
        x, y = at(r, 2 * math.pi * (i + off) / n - math.pi / 2); d.ellipse([x - q * K, y - q * K, x + q * K, y + q * K], fill=fills[i % len(fills)], outline=INK, width=6 * K)
def wedge(d, n, r0, r1, fills, off=0):
    for i in range(n):
        a, b = (2 * math.pi * (i + off + t) / n - math.pi / 2 for t in (0, 1)); st = [a + (b - a) * t / 12 for t in range(13)]
        poly(d, [at(r1, t) for t in st] + [at(r0, t) for t in st[::-1]], fills[i % len(fills)], 6)
def save(im, name): im.resize((N, N), Image.LANCZOS).save(OUT / f"{name}.webp", quality=92); print(name)
def mandala(name, n, bg, p):
    im, d = new(bg); ring(d, 0, 492, p[0]); petals(d, n * 2, 300, 482, 52, [p[1], p[2]], .5); petals(d, n, 220, 440, 74, [p[3]]); petals(d, n, 260, 390, 36, [p[4]])
    ring(d, 0, 262, p[5]); dots(d, n * 2, 236, 15, [p[4], p[1]]); petals(d, n, 90, 214, 46, [p[2]], .5); petals(d, n, 80, 190, 40, [p[6]]); petals(d, n, 100, 150, 16, [p[4]]); ring(d, 0, 78, p[3]); petals(d, n, 10, 70, 15, [p[4], p[1]]); ring(d, 0, 20, p[2])
    q = 62
    for x in (0, S):
        for y in (0, S):
            for r, f in ((190, p[2]), (140, p[4]), (90, p[1]), (44, p[3])): d.ellipse([x - r * K, y - r * K, x + r * K, y + r * K], fill=f, outline=INK, width=7 * K)
    save(im, name)
mandala("mandsun", 8, "#ffe9b8", ["#ffcf5c", "#f2545b", "#ff8c42", "#c8324f", "#fff1c9", "#7b2d5e", "#ffb52e"])
mandala("mandsea", 10, "#dff6f0", ["#9be3d6", "#1c7fa6", "#38b6b0", "#145374", "#f7fbe8", "#0d3b66", "#7fd4ff"])
mandala("mandrose", 12, "#fde4ee", ["#f9b4cf", "#b0367c", "#e8649a", "#7a2468", "#fff0d6", "#5a3d8a", "#a67cf2"])
mandala("mandleaf", 6, "#eef6d2", ["#c5dd7a", "#3f8f4f", "#7dbb4a", "#23604a", "#fff3b0", "#8a5a2b", "#e9a23b"])
def stars(name, pal):
    im, d = new(pal[0]); st = 256
    for gy in range(5):
        for gx in range(5):
            cx, cy = gx * st * K, gy * st * K
            star = [(cx + (112 if t % 2 == 0 else 74) * K * math.cos(t * math.pi / 8), cy + (112 if t % 2 == 0 else 74) * K * math.sin(t * math.pi / 8)) for t in range(16)]
            poly(d, star, pal[1 + (gx + gy) % 2]); poly(d, [(cx + 58 * K * math.cos(t * math.pi / 4 + .39), cy + 58 * K * math.sin(t * math.pi / 4 + .39)) for t in range(8)], pal[3])
            d.ellipse([cx - 28 * K, cy - 28 * K, cx + 28 * K, cy + 28 * K], fill=pal[4], outline=INK, width=6 * K)
            mx, my = cx + st * K / 2, cy + st * K / 2; poly(d, [(mx + (62 if t % 2 == 0 else 26) * K * math.cos(t * math.pi / 4), my + (62 if t % 2 == 0 else 26) * K * math.sin(t * math.pi / 4)) for t in range(8)], pal[5])
    save(im, name)
stars("tiles", ["#fff1d6", "#2a7f9e", "#1d4e78", "#ffb52e", "#e4572e", "#76b041"])
def scales(name, pal):
    im, d = new(pal[0]); r = 86
    for row in range(16, -2, -1):
        for x in range(-1, 8):
            cx = (x * 2 * r + (r if row % 2 else 0)) * K; cy = row * r * .8 * K
            for k, q in enumerate((r, r * .68, r * .36)): d.ellipse([cx - q * K, cy - q * K, cx + q * K, cy + q * K], fill=pal[(row + x * 2 + k * 2) % len(pal)], outline=INK, width=6 * K)
    save(im, name)
scales("scales", ["#ff6b5e", "#ffd84f", "#3ec9a7", "#46a8f0", "#a67cf2", "#fbf7ee", "#f277b5"])
