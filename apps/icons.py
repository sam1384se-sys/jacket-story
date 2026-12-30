# Makes the icons of the two apps from the ones of the site.
# Run from the project folder: python3 apps/icons.py ANDROID_RES_DIR ICO_FILE
import sys, pathlib
from PIL import Image, ImageOps
res, ico = pathlib.Path(sys.argv[1]), sys.argv[2]
big = Image.open('public/icons/512.png').convert('RGBA')
for name, size in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items():
    d = res / f'mipmap-{name}-v4'
    d.mkdir(parents=True, exist_ok=True)
    big.resize((size, size), Image.LANCZOS).save(d / 'icon.png')
# The wide picture Android TV shows.
d = res / 'drawable-xhdpi-v4'
d.mkdir(parents=True, exist_ok=True)
wide = ImageOps.fit(Image.open('docs/screenshots/social.png' if pathlib.Path('docs/screenshots/social.png').exists() else 'docs/screenshots/desktop-ignition.jpg').convert('RGB'), (320, 180), Image.LANCZOS)
icon = big.resize((116, 116), Image.LANCZOS)
wide.paste(icon, (102, 32), icon)
wide.save(d / 'banner.png')
big.resize((256, 256), Image.LANCZOS).save(ico, sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
