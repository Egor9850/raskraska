"""Лист со всеми картинками для проверки глазами: python tools/sheet.py out.jpg [id,id]"""
import sys, glob
from pathlib import Path
from PIL import Image
ids = sys.argv[2].split(",") if len(sys.argv) > 2 else None
f = [p for p in sorted(glob.glob("pics/*.webp")) if not ids or Path(p).stem in ids]
s = Image.new("RGB", (330 * 5, 424 * ((len(f) + 4) // 5)))
for i, p in enumerate(f): im = Image.open(p); im.thumbnail((330, 424)); s.paste(im, (i % 5 * 330, i // 5 * 424))
s.save(sys.argv[1]); print(len(f), [Path(p).stem for p in f])
