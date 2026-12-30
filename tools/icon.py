from PIL import Image, ImageDraw, ImageFont
S = 1024; im = Image.new("RGB", (S, S), "#fbf7ee"); d = ImageDraw.Draw(im); f = ImageFont.truetype("C:/Windows/Fonts/seguibl.ttf", 250)
# четыре лепестка, один ещё не раскрашен
d.polygon([(0,0),(560,0),(470,540),(0,430)], fill="#ff6b5e"); d.polygon([(560,0),(S,0),(S,600),(470,540)], fill="#ffb52e"); d.polygon([(0,430),(470,540),(400,S),(0,S)], fill="#3ec9a7")
for a in ([(560,0),(470,540),(400,S)], [(0,430),(470,540),(S,600)]): d.line(a, fill="#2a2233", width=34, joint="curve")
for t, p in (("1",(245,235)),("2",(765,275)),("3",(205,745)),("4",(720,800))): d.text(p, t, font=f, fill="#2a2233", anchor="mm")
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).save(f"icons/{n}.png")
