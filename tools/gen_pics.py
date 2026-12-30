"""Рисует готовые картинки через локальный ComfyUI (:8188) -> pics/<id>.webp. Запуск: python tools/gen_pics.py [--redo id,id] [--salt N]"""
import io, json, sys, time, urllib.request, urllib.parse
from pathlib import Path
from PIL import Image
OUT = Path(__file__).resolve().parent.parent / "pics"
API = "http://127.0.0.1:8188"
A = "no humans, flat color, bold outlines, vector illustration, clean shapes, vibrant colors, cel shading, simple shading, safe, masterpiece, high score, absurdres"
H = "flat color, bold outlines, clean shapes, vibrant colors, cel shading, fully clothed, safe, masterpiece, high score, absurdres"
S, P, W = (1024, 1024), (896, 1152), (1152, 896)
PICS = [
 ("cat", S, A, "orange tabby cat, animal focus, full body, sitting, looking at viewer, cute face, windowsill, potted flowers, window, blue sky"),
 ("fox", S, A, "red fox in autumn forest, falling leaves, mushrooms"),
 ("owl", P, A, "cute owl on a branch, full moon, night sky, stars"),
 ("parrot", P, A, "colorful macaw parrot, tropical leaves, flowers"),
 ("turtle", W, A, "sea turtle swimming underwater, coral reef, colorful fish"),
 ("puppy", S, A, "cute corgi puppy on green grass, blue sky, butterfly, daisies"),
 ("butterfly", S, A, "big blue butterfly on pink flowers, close-up"),
 ("mountains", W, A, "scenery, mountain lake, sunset, pine trees, reflection, clouds"),
 ("lighthouse", P, A, "scenery, lighthouse on rocks, sea waves, seagulls, blue sky, clouds"),
 ("house", W, A, "scenery, cozy cottage, flower garden, path, trees, summer day"),
 ("balloons", P, A, "scenery, hot air balloons over green hills, clouds, sunrise"),
 ("sakura", W, A, "scenery, japanese temple, cherry blossoms, bridge, river"),
 ("island", W, A, "scenery, tropical island, palm trees, beach, sailboat, turquoise sea"),
 ("cake", S, A, "strawberry cake slice on plate, cup of tea, food focus, table"),
 ("icecream", P, A, "ice cream sundae, cherry, fruit, chocolate, food focus, pastel background"),
 ("dragon", S, A, "cute small green dragon, castle in background, blue sky, chibi"),
 ("castle", P, A, "scenery, fairytale castle on green hill, straight-on, centered, rainbow, white clouds, blue sky, trees"),
 ("unicorn", S, A, "white unicorn with rainbow mane, meadow, flowers, stars"),
 ("rocket", P, A, "one cartoon space rocket ship with round window, flames, vehicle focus, centered, flying up, planets, stars, dark blue space"),
 ("tree", P, A, "christmas tree with ornaments, gifts, cozy room, fireplace, garland lights"),
 ("snowman", S, A, "snowman standing, centered, smiling, carrot nose, coal buttons, red scarf, black top hat, stick arms, snowy field, fir trees, blue sky"),
 ("bear", S, A, "cute bear cub in santa hat holding gift box, snow, chibi"),
 ("mage", P, H, "1boy, young wizard with blue cloak, magic staff, glowing crystals, upper body, starry sky"),
 ("samurai", P, H, "1boy, samurai with red armor, katana, autumn maple leaves, upper body"),
 ("guitar", P, H, "1girl, playing guitar, headphones, hoodie, city at sunset, upper body"),
 ("robot", S, A, "cute robot watering flowers, garden, sunny day"),
]
NEG = "lowres, bad anatomy, bad hands, text, signature, watermark, username, frame, border, logo, nsfw, revealing clothes, blurry, monochrome, photo, jpeg artifacts, worst quality, low score"
def post(p, d): return json.load(urllib.request.urlopen(urllib.request.Request(API + p, json.dumps(d).encode(), {"Content-Type": "application/json"})))
def gen(prompt, size, seed):
    g = {"1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": "animagine-xl-4.0.safetensors"}},
     "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["1", 1]}},
     "3": {"class_type": "CLIPTextEncode", "inputs": {"text": NEG, "clip": ["1", 1]}},
     "4": {"class_type": "EmptyLatentImage", "inputs": {"width": size[0], "height": size[1], "batch_size": 1}},
     "5": {"class_type": "KSampler", "inputs": {"seed": seed, "steps": 24, "cfg": 5, "sampler_name": "euler_ancestral", "scheduler": "normal", "denoise": 1, "model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0]}},
     "6": {"class_type": "VAEDecodeTiled", "inputs": {"samples": ["5", 0], "vae": ["1", 2], "tile_size": 512, "overlap": 64, "temporal_size": 64, "temporal_overlap": 8}},
     "7": {"class_type": "SaveImage", "inputs": {"images": ["6", 0], "filename_prefix": "raskraska"}}}
    pid = post("/prompt", {"prompt": g})["prompt_id"]
    while True:
        h = json.load(urllib.request.urlopen(f"{API}/history/{pid}"))
        if pid in h:
            o = h[pid]["outputs"]
            if "7" not in o: raise RuntimeError(json.dumps(h[pid]["status"])[:600])
            return Image.open(io.BytesIO(urllib.request.urlopen(f"{API}/view?" + urllib.parse.urlencode(o["7"]["images"][0])).read())).convert("RGB")
        time.sleep(1)
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
redo, salt = arg("--redo", "").split(","), int(arg("--salt", "0"))
for i, (id, size, style, subj) in enumerate(PICS):
    f = OUT / f"{id}.webp"
    if f.exists() and id not in redo: continue
    t = time.time(); gen(subj + ", " + style, size, 7000 + i * 31 + salt * 977).save(f, quality=88); print(id, round(time.time() - t), "s", flush=True)
print("ГОТОВО")
