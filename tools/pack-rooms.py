"""Lay the pictures of tools/rooms.py and tools/curtains.py side by side.

    python tools/pack-rooms.py [folder]
"""
import sys
from pathlib import Path
from PIL import Image

folder, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'public/surfaces'
w, h = 768, 576
sheet = Image.new('RGB', (2 * w, 2 * h))
# The shader counts cells from the lower left.
for i, name in enumerate(('living', 'kitchen', 'study', 'guest')):
    p = Image.open(folder / f'room-{name}.png').convert('RGB').resize((w, h), Image.LANCZOS)
    sheet.paste(p, (i % 2 * w, (1 - i // 2) * h))
sheet.save(out / 'rooms.webp', quality=84, method=6)
row = Image.new('RGBA', (4 * 384, 480))
for i, name in enumerate(('tied', 'lace', 'straight', 'cat')):
    row.paste(Image.open(folder / f'curtain-{name}.png').resize((384, 480), Image.LANCZOS), (i * 384, 0))
row.save(out / 'curtains.webp', quality=84, method=6)
back = Image.new('RGBA', row.size, (60, 50, 46, 255))
back.alpha_composite(row)
back.convert('RGB').save(folder / 'curtains-look.png')
