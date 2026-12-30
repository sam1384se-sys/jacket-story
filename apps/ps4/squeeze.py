# Packs the raw inner image of a package in PFSC blocks, as the console's own tools do:
# each block of 64 KiB is a zlib stream with a 4 KiB window (48 89 ...), or raw where that saves nothing.
# Streams with the usual 32 KiB window installed, but the console refused to start the game (CE-41839-5).
# The programs named stay raw as a whole.
#   python3 -I squeeze.py INNER.dat OUT.pfsc PROGRAM...
import struct, sys, zlib
from multiprocessing import Pool

BLOCK, TABLE = 0x10000, 0x400

def pack(raw):
    z = zlib.compressobj(6, zlib.DEFLATED, 12)
    small = z.compress(raw) + z.flush()
    return small if len(small) < BLOCK else raw

def blocks(f):
    f.seek(0)
    while raw := f.read(BLOCK):
        yield raw.ljust(BLOCK, b'\0')

def find(image, count, path):
    """The blocks of the image that hold this file: every file is in one piece."""
    data = open(path, 'rb').read()
    head = data[:0x1000]
    for i in range(count):
        image.seek(i * BLOCK)
        if image.read(len(head)) == head:
            image.seek(i * BLOCK)
            if image.read(len(data)) == data:
                return range(i, i - (-len(data) // BLOCK))
    sys.exit(f'{path} is not in the image in one piece')

if __name__ == '__main__':
    with open(sys.argv[1], 'rb') as src, open(sys.argv[2], 'wb') as out, Pool() as pool:
        size = src.seek(0, 2)
        count = -(-size // BLOCK)
        raw = {i for path in sys.argv[3:] for i in find(src, count, path)}
        start = -(-(TABLE + 8 * (count + 1)) // BLOCK) * BLOCK
        out.seek(start)
        offsets = [start]
        small = pool.imap(pack, (b for i, b in enumerate(blocks(open(sys.argv[1], 'rb'))) if i not in raw), 64)
        for i in range(count):
            if i in raw:
                src.seek(i * BLOCK)
                data = src.read(BLOCK).ljust(BLOCK, b'\0')
            else:
                data = next(small)
            out.write(data)
            offsets.append(offsets[-1] + len(data))
        out.seek(0)
        out.write(struct.pack('<4sIIIQQQQ', b'PFSC', 0, 6, BLOCK, BLOCK, TABLE, start, count * BLOCK))
        out.seek(TABLE)
        out.write(struct.pack(f'<{count + 1}Q', *offsets))
        print(f'{size} -> {offsets[-1]} bytes, {len(raw)} of {count} blocks are programs')
