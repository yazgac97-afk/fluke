"""Renders assets/icon.svg and assets/icon-foreground.svg into the PNG/ICO sizes used by Windows and Android.
Dev-time tool (outputs are committed): python3 scripts/make-icons.py"""
import pathlib, io, os
from playwright.sync_api import sync_playwright
from PIL import Image
R = pathlib.Path(__file__).resolve().parents[1]
def render(svg, size, pg):
    pg.set_viewport_size({'width': size, 'height': size})
    pg.set_content(f'<html><body style="margin:0;background:transparent">{svg.replace("<svg ", f"<svg width=\"{size}\" height=\"{size}\" ", 1)}</body></html>')
    return Image.open(io.BytesIO(pg.screenshot(omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size}))).convert('RGBA')
with sync_playwright() as p:
    kw = {'args': ['--no-sandbox']}
    if os.environ.get('CHROME_PATH'): kw['executable_path'] = os.environ['CHROME_PATH']
    b = p.chromium.launch(**kw); pg = b.new_page()
    full = (R / 'assets' / 'icon.svg').read_text(); fg = (R / 'assets' / 'icon-foreground.svg').read_text()
    big = render(full, 1024, pg); big.save(R / 'assets' / 'icon-1024.png'); big.resize((512, 512), Image.LANCZOS).save(R / 'assets' / 'icon-512.png')
    ico = R / 'desktop' / 'build' / 'icon.ico'; ico.parent.mkdir(parents=True, exist_ok=True)
    big.save(ico, sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
    res = R / 'mobile' / 'resources' / 'android' / 'res'
    for d, (leg, fgs) in {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}.items():
        out = res / f'mipmap-{d}'; out.mkdir(parents=True, exist_ok=True)
        leg_img = big.resize((leg, leg), Image.LANCZOS); leg_img.save(out / 'ic_launcher.png')
        m = Image.new('L', (leg, leg), 0); from PIL import ImageDraw; ImageDraw.Draw(m).ellipse((0, 0, leg - 1, leg - 1), fill=255)
        rnd = Image.new('RGBA', (leg, leg), (0, 0, 0, 0)); rnd.paste(render(fg, leg, pg).resize((leg, leg)), (0, 0)); bgc = Image.new('RGBA', (leg, leg), (16, 20, 25, 255)); bgc.alpha_composite(rnd); bgc.putalpha(m); bgc.save(out / 'ic_launcher_round.png')
        render(fg, fgs, pg).save(out / 'ic_launcher_foreground.png')
    any26 = res / 'mipmap-anydpi-v26'; any26.mkdir(parents=True, exist_ok=True)
    for n in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        (any26 / n).write_text('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n    <monochrome android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
    vals = res / 'values'; vals.mkdir(parents=True, exist_ok=True)
    (vals / 'ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#101419</color>\n</resources>\n')
    b.close()
print('icons written')
