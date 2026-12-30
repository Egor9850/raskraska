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
 # --- 2026-12-30, второй набор (порядок не менять: от номера зависит зерно) ---
 ("astronaut", P, A, "astronaut in white spacesuit floating, helmet, earth, stars, solo"),
 ("saturn", S, A, "planet saturn with big rings, colorful moons, stars, dark blue space"),
 ("ufo", S, A, "cute flying saucer ufo over hills at night, light beam, cow, stars"),
 ("moonbase", W, A, "scenery, moon base with domes, rover, earth in black sky"),
 ("car", W, A, "red retro car, vehicle focus, side view, street, palm trees, sunset"),
 ("train", W, A, "steam locomotive train, vehicle focus, bridge, mountains, smoke"),
 ("ship", P, A, "sailing ship, vehicle focus, big white sails, ocean waves, clouds"),
 ("plane", W, A, "yellow biplane, vehicle focus, flying above clouds, blue sky"),
 ("tractor", S, A, "green tractor, vehicle focus, farm field, barn, sunflowers"),
 ("bus", W, A, "retro camper van, vehicle focus, beach, surfboard, ocean"),
 ("nightcity", W, A, "scenery, city skyline at night, neon lights, river reflection, moon"),
 ("street", P, A, "scenery, narrow european street, flower balconies, cafe tables, lanterns"),
 ("tokyo", P, A, "scenery, japanese shopping street, lanterns, evening, wet road reflection"),
 ("windmill", W, A, "scenery, dutch windmill, tulip field rows, canal, clouds"),
 ("venice", P, A, "scenery, venice canal, gondola, colorful houses, bridge"),
 ("roses", S, A, "bouquet of red and pink roses, close-up, leaves, simple background"),
 ("sunflowers", P, A, "sunflowers in blue vase on table, still life"),
 ("lotus", S, A, "pink lotus flower on pond, lily pads, dragonfly"),
 ("tulips", P, A, "colorful tulips, garden, spring, blue sky"),
 ("cactus", S, A, "cute potted cacti and succulents on shelf, colorful pots"),
 ("whale", W, A, "blue whale underwater, small fish, light rays, seaweed"),
 ("octopus", S, A, "cute orange octopus, coral, bubbles, underwater"),
 ("dolphins", W, A, "two dolphins jumping out of ocean, splash, sunset"),
 ("seahorse", P, A, "seahorse, coral reef, seaweed, bubbles"),
 ("jellyfish", P, A, "glowing jellyfish, deep dark sea, bubbles"),
 ("trex", S, A, "cute cartoon tyrannosaurus rex, full body, standing, jungle, volcano"),
 ("tricera", W, A, "cartoon triceratops, full body, side view, green meadow, ferns"),
 ("longneck", P, A, "cartoon brachiosaurus with long neck eating leaves, lake, mountains"),
 ("ptero", W, A, "cartoon pteranodon flying over sea cliffs, sunset"),
 ("lion", S, A, "lion portrait, big colorful mane, animal focus, looking at viewer"),
 ("tiger", S, A, "tiger, animal focus, jungle leaves, looking at viewer"),
 ("wolf", P, A, "grey wolf, animal focus, full body, snowy forest, moon"),
 ("panda", S, A, "cute panda eating bamboo, animal focus, sitting"),
 ("horse", W, A, "brown horse running in field, animal focus, full body, side view"),
 ("elephant", S, A, "baby elephant, animal focus, savanna, sunset, birds"),
 ("hedgehog", S, A, "cute hedgehog with apple and mushrooms, autumn leaves, animal focus"),
 ("frog", S, A, "green frog on lily pad, animal focus, pond, rain drops"),
 ("penguins", W, A, "group of penguins on ice, animal focus, iceberg, aurora"),
 ("rabbit", S, A, "white rabbit in flower meadow, animal focus, spring"),
 ("pizza", S, A, "whole pizza, food focus, tomatoes, basil, olives, wooden table"),
 ("ramen", S, A, "bowl of ramen, egg, food focus, chopsticks, table"),
 ("burger", S, A, "big burger, fries, soda, food focus, simple background"),
 ("fruits", W, A, "fruit still life, watermelon, grapes, oranges, bananas, basket, food focus"),
 ("donuts", S, A, "colorful donuts with sprinkles, box, food focus, top-down"),
 ("coffee", S, A, "coffee cup, croissant, book, window with rain, food focus, cozy"),
 ("treehouse", P, A, "scenery, treehouse in giant tree, rope ladder, lanterns, evening"),
 ("mushhouse", S, A, "scenery, mushroom house with door and windows, forest, fireflies, night"),
 ("phoenix", P, A, "phoenix bird, fire wings spread, night sky, animal focus"),
 ("skyisland", P, A, "scenery, floating islands in sky, waterfalls, small temple, clouds"),
 ("library", P, A, "scenery, magic library, tall bookshelves, ladder, floating candles"),
 ("knight", P, H, "1boy, knight in silver armor, sword, blue cape, castle, upper body, solo"),
 ("ninja", P, H, "1boy, ninja in dark blue outfit, mask, rooftops, big moon, solo"),
 ("witch", P, H, "1girl, young witch, big hat, long robe, broom, black cat, night town, solo"),
 ("chef", S, H, "1boy, young cook, white chef uniform, kitchen, frying pan, smile, solo"),
 ("umbrella", P, H, "1girl, raincoat, transparent umbrella, rain, city street, puddles, solo"),
 ("archer", P, H, "1girl, elf archer, green cloak, bow, forest, long sleeves, solo"),
 ("reindeer", S, A, "solo, one cute reindeer standing, full body, side view, red scarf, animal focus, snowy field, fir trees, stars"),
 ("gingerbread", S, A, "gingerbread house, candy canes, icing, snow, food focus"),
 ("sleigh", W, A, "santa sleigh with gifts flying over snowy village at night, reindeer, moon"),
 ("fireworks", P, A, "scenery, fireworks over snowy town square, christmas tree, night"),
 ("lamp", S, A, "scenery, cozy room, armchair, cat, bookshelf, lamp, rainy window, plants"),
 ("autumn", W, A, "scenery, autumn park, bench, golden trees, lake, fallen leaves"),
 ("waterfall", P, A, "scenery, waterfall in jungle, rocks, tropical flowers, rainbow"),
 ("desert", W, A, "scenery, desert dunes, camels caravan, oasis, palm trees, sunset"),
 ("aurora", W, A, "scenery, northern lights, snowy mountains, wooden cabin, night"),
 ("volcano", P, A, "scenery, erupting volcano, lava, night, sea"),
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
