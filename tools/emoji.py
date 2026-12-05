"""Fetch Microsoft Fluent 3D emoji by folder name (github.com/microsoft/fluentui-emoji/tree/main/assets) and cache them."""
import os, urllib.request, urllib.parse
from PIL import Image
BASE = "https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/"
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.emoji')

def emoji(name):
    os.makedirs(CACHE, exist_ok=True)
    fn = name.lower().replace(' ', '_')
    out = os.path.join(CACHE, fn + '.png')
    if os.path.exists(out): return Image.open(out).convert('RGBA')
    for path in (f"{name}/3D/{fn}_3d.png", f"{name}/Default/3D/{fn}_3d_default.png"):
        try:
            data = urllib.request.urlopen(BASE + urllib.parse.quote(path), timeout=30).read()
            open(out, 'wb').write(data)
            return Image.open(out).convert('RGBA')
        except Exception:
            pass
    raise SystemExit(f'Fluent emoji not found: {name!r}')

PALETTE = ['#DDF4FF', '#D7FFB8', '#FFF1C2', '#F3E8FF', '#FFE1EC', '#E0F7F1', '#FFE7CC']
def card(names, out, w=400, h=300, seed=0):
    bg = Image.new('RGBA', (w, h), PALETTE[seed % len(PALETTE)])
    n = len(names); size = min(170, int((w - 40) / n))
    x = (w - size * n) // 2
    for nm in names:
        im = emoji(nm).resize((size, size), Image.LANCZOS)
        bg.alpha_composite(im, (x, (h - size) // 2)); x += size
    bg.convert('RGB').save(out, quality=88)
