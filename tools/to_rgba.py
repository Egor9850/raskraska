import sys, struct
from pathlib import Path
from PIL import Image
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
for f in sys.argv[2:]:
    im = Image.open(f).convert("RGBA"); im.thumbnail((1400, 1400)); (out / (Path(f).stem + ".rgba")).write_bytes(struct.pack("<II", *im.size) + im.tobytes())
