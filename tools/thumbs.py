"""Маленькие обложки каталога: python tools/thumbs.py -> pics/t/<id>.webp; сверяет pics.js с папкой"""
import re
from pathlib import Path
from PIL import Image, ImageOps
R = Path(__file__).resolve().parent.parent; T = R / "pics" / "t"; T.mkdir(exist_ok=True)
ids = re.findall(r"\['([a-z0-9]+)',", (R / "pics.js").read_text(encoding="utf8"))
have = {p.stem for p in (R / "pics").glob("*.webp")}
for i in ids:
    if i in have: ImageOps.fit(Image.open(R / "pics" / f"{i}.webp").convert("RGB"), (360, 360), Image.LANCZOS, centering=(.5, .35)).save(T / f"{i}.webp", quality=80)
for p in T.glob("*.webp"):
    if p.stem not in ids: p.unlink()
print(len(ids), "в каталоге; нет файла:", [i for i in ids if i not in have], "лишние:", sorted(have - set(ids)), "дубли:", len(ids) - len(set(ids)))
