"""Join the pictures of tools/town_surfaces.py into the WebP files of the game.

Needs NumPy and Pillow. Run from the project root:
    python tools/pack-surfaces.py [folder with the .npy files]
town-brick.webp holds the paint, town-relief.webp its normals with roughness in
alpha. town-kit.webp stacks the five carved squares from top to bottom.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

source = Path(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/tmp')
out = Path('public/surfaces')


def relief(name):
    n = np.load(source / f'{name}-normal.npy')
    r = np.load(source / f'{name}-rough.npy')
    # Deep pits are rougher and collect the dirt that the shader reads from alpha.
    a = np.clip(r[..., :1], .04, 1)
    return (np.concatenate((n, a), -1).clip(0, 1)[::-1] * 255 + .5).astype('uint8')


def srgb(c):
    c = c.clip(0, 1)
    return np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


stack = np.concatenate([relief(k) for k in ('stone', 'plaster', 'snow', 'paint', 'metal')])
Image.fromarray(stack, 'RGBA').save(out / 'town-kit.webp', quality=80, alpha_quality=60, method=6, exact=True)
paint = srgb(np.load(source / 'brick-paint.npy'))[::-1]
Image.fromarray((paint * 255 + .5).astype('uint8')).save(out / 'town-brick.webp', quality=84, method=6)
Image.fromarray(relief('brick'), 'RGBA').save(out / 'town-relief.webp', quality=76, alpha_quality=60, method=6, exact=True)
for f in sorted(out.glob('town-*.webp')):
    print(f.name, f.stat().st_size)
