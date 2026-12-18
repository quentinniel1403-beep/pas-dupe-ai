"""Compose the PAS DUPE thumbnail text on a clean 3D still (brand: night #0E1A2B, yellow #FFC83D, red #FF4D5E).
argv: background.png output.jpg '{"lines":["NE SCANNE","PAS ÇA !"],"stamp":"ARNAQUE"}'"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, 'public', 'fonts', 'LuckiestGuy.ttf')
YELLOW, RED, NIGHT, WHITE = (255, 200, 61), (255, 77, 94), (14, 26, 43), (255, 255, 255)

bg_path, out, cfg = sys.argv[1], sys.argv[2], json.loads(sys.argv[3] or '{}')
lines = cfg.get('lines') or ['ATTENTION', 'ARNAQUE !']
stamp = cfg.get('stamp', 'ARNAQUE')
W, H = 1080, 1920
img = Image.open(bg_path).convert('RGB').resize((W, H))

# dark gradient top & bottom so the text pops on any scene
shade = Image.new('L', (W, H), 0); d = ImageDraw.Draw(shade)
for y in range(H):
    a = max(0, 1 - y / 760) * 200 if y < 760 else max(0, (y - 1450) / 470) * 170
    d.line([(0, y), (W, y)], fill=int(a))
img = Image.composite(Image.new('RGB', (W, H), NIGHT), img, shade)
dr = ImageDraw.Draw(img)

def fit(text, maxw, start):
    s = start
    while s > 60:
        f = ImageFont.truetype(FONT, s)
        if dr.textlength(text, font=f) <= maxw: return f
        s -= 6
    return ImageFont.truetype(FONT, 60)

# headline: 2-3 lines, first in white, last in yellow, thick dark outline + drop shadow
y = 150
for i, t in enumerate(lines):
    f = fit(t, W - 110, 210 if len(lines) <= 2 else 170)
    w = dr.textlength(t, font=f); x = (W - w) / 2
    col = YELLOW if i == len(lines) - 1 else WHITE
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x + 10, y + 14), t, font=f, fill=(0, 0, 0, 170))
    img.paste(sh.filter(ImageFilter.GaussianBlur(6)), (0, 0), sh.filter(ImageFilter.GaussianBlur(6)))
    dr = ImageDraw.Draw(img)
    dr.text((x, y), t, font=f, fill=col, stroke_width=14, stroke_fill=NIGHT)
    y += f.size * 1.02

# red tilted stamp at the bottom
if stamp:
    f = fit(stamp, W - 260, 150); tw = dr.textlength(stamp, font=f)
    box = Image.new('RGBA', (int(tw) + 120, int(f.size * 1.53)), (0, 0, 0, 0)); b = ImageDraw.Draw(box)
    b.rounded_rectangle([6, 6, box.width - 6, box.height - 6], 34, fill=RED + (255,), outline=WHITE + (255,), width=12)
    b.text((60, int(f.size * 0.23)), stamp, font=f, fill=WHITE, stroke_width=6, stroke_fill=(150, 20, 40))
    box = box.rotate(-7, expand=True, resample=Image.BICUBIC)
    img.paste(box, ((W - box.width) // 2, 1560), box)

# brand tag
f = ImageFont.truetype(FONT, 64); t = 'PAS DUPE'
dr = ImageDraw.Draw(img); tw = dr.textlength(t, font=f)
dr.rounded_rectangle([W - tw - 90, 40, W - 30, 130], 24, fill=NIGHT)
dr.text((W - tw - 60, 50), t, font=f, fill=(25, 211, 197))

img.save(out, 'JPEG', quality=88, optimize=True)
print(out, os.path.getsize(out) // 1024, 'Ko')
