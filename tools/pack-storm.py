"""Joins the pictures of tools/storm_maps.py into the WebP files of the game.

Run python tools/pack-storm.py [folder holding storm-*.npy] with NumPy and Pillow.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
source = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'artifacts' / 'tmp'
for name in ('field', 'ruts', 'boot', 'puff'):
    a = np.load(source / f'storm-{name}.npy')
    if name == 'puff':
        # Light in RGB, thickness in alpha. The renderer hands over light times alpha.
        a[..., :3] = np.where(a[..., 3:] > .004, a[..., :3] / np.maximum(a[..., 3:], .004), .8)
        # A gust is out of focus, and so is the noise of its rendering.
        for axis in (0, 1, 0, 1):
            a = (np.roll(a, 1, axis) + 2 * a + np.roll(a, -1, axis)) / 4
        a[..., :3] = np.clip(a[..., :3] / np.percentile(a[..., :3][a[..., 3] > .1], 97), 0, 1)
    p = root / 'public' / 'surfaces' / f'storm-{name}.webp'
    # Alpha carries data, so what lies under a clear pixel must survive.
    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype('uint8'), 'RGBA').save(p, quality=88, alpha_quality=90, method=6, exact=True)
    print(p.name, a.shape[:2], p.stat().st_size)
