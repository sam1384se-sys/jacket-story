# Turns the engine of OrbisWeb 1.10 (https://github.com/iHaiDeeZ/OrbisWeb, GPL-2.0-or-later)
# into the player of this one game. Every change keeps the length of the file.
#   python3 -I apps/ps4/engine.py UNPACKED_DIR
import hashlib, pathlib, sys

HOME, GAME = b'https://www.google.com', b'file:///app0/game.html'
STORE, OURS = b'/data/Wisp', b'/data/Jack'
# Where GLib looks for the list of file types. A PS4 has none, and without it a page is shown as plain text.
TYPES, OUR_TYPES = b'\0/usr/local/share/:/usr/share/\0', b'\0/app0/wisp/share/:/app0/wisp/\0'
SUMS = {
    'eboot.bin': 'd464ae6a3a3557f75e2bd8b92d90fcc49fc287ae22885524d39d6d74d6c699cf',
    'wisp-net.bin': '002f88cb233247db810bac6cd9b7c9b535a0bdb819cfaebd17f830f1ef256f95',
    'wisp-web-gpu.bin': '55aefdaf305005a1f4f9c29c712d1c5c355d1b49dd42c28f17e2d3de34cb19b5',
}
CODE = 0x34EC0  # where the program text of eboot.bin starts in the file
DATA = 0x6CCAE60 - 0x6C94000  # and its variables, less their address
root = pathlib.Path(sys.argv[1])
assert len(HOME) == len(GAME) and len(STORE) == len(OURS) and len(TYPES) == len(OUR_TYPES)
for name, digest in SUMS.items():
    path = root / name
    data = bytearray(path.read_bytes())
    if hashlib.sha256(data).hexdigest() != digest:
        sys.exit(f'{name} is not the one of OrbisWeb 1.10')

    def swap(at, old, new):
        if data[at:at + len(old)] != old or len(old) != len(new):
            sys.exit(f'{name}: unexpected bytes at {at:#x}')
        data[at:at + len(old)] = new

    # Saves, settings and logs of the game stay apart from those of the browser.
    whole = data.count(STORE)
    data = data.replace(STORE, OURS)
    assert data.count(TYPES) == 1
    data = data.replace(TYPES, OUR_TYPES)
    if name == 'eboot.bin':
        # The same path, built in code: eight letters in a register, then two more.
        pieces, at = 0, data.find(b'/data/Wi')
        while at >= 0:
            tail = data.find(b'sp', at, at + 72)
            if tail < 0 or data[at - 2] not in (0x48, 0x49):
                sys.exit(f'{name}: unknown use of the path at {at:#x}')
            swap(at, b'/data/Wi', b'/data/Ja')
            swap(tail, b'sp', b'ck')
            pieces, at = pieces + 1, data.find(b'/data/Wi')
        assert (whole, pieces) == (47, 8), (whole, pieces)
        # The first page is the game.
        assert data.count(HOME + b'\0') == 1
        swap(data.find(HOME + b'\0'), HOME, GAME)
        # State::fullscreen starts as true: no toolbar, 1920 x 1080 for the page.
        swap(CODE + 0x6CF9F, bytes.fromhex('c605761ad30600'), bytes.fromhex('c605761ad30601'))
        # No English notice about pages and controllers over the title.
        swap(CODE + 0x406C6, bytes.fromhex('e815350000'), bytes.fromhex('0f1f440000'))
        swap(CODE + 0x66006, bytes.fromhex('e8d5dbfdff'), bytes.fromhex('0f1f440000'))
        swap(CODE + 0x40442, bytes.fromhex('e899370000'), bytes.fromhex('0f1f440000'))
        # toast: a notice still goes to the log, but never over the picture.
        swap(CODE + 0x43BE6, bytes.fromhex('488d05cbaed50648'), bytes.fromhex('4889fbe982000000'))
        # browser_run: every start opens the game once, never the tabs of the last run. The game keeps its own saves.
        swap(CODE + 0x38FA3, bytes.fromhex('0fb685e0f6ffff'), bytes.fromhex('e9e00200000f0b'))
        # The controller belongs to the game, from the first picture to the last. The browser made a mouse of it
        # after a second on the touch pad or half a second on all four shoulder buttons, and at every reload.
        # input: pad_ui starts as false, so nothing moves a pointer before the game asks for the controller.
        swap(DATA + 0x6C94578, b'\1', b'\0')
        # switch_game_mode_by_hand: gives the controller to the game, but never takes it away.
        swap(CODE + 0x65BA2, bytes.fromhex('4889de31ff'), bytes.fromhex('e9b7040000'))
        # on_load_changed: a page that opens again keeps the controller.
        swap(CODE + 0x48102, bytes.fromhex('7466'), bytes.fromhex('eb66'))
        # draw_pointer: never.
        swap(CODE + 0x617C5, bytes.fromhex('8078250075'), bytes.fromhex('e96a010000'))
    if b'/data/Wi' in data:
        sys.exit(f'{name}: a path was missed')
    path.write_bytes(data)
    print(name, 'changed')
fonts = root / 'wisp/fonts.conf'
text = fonts.read_bytes()
assert STORE in text
fonts.write_bytes(text.replace(STORE, OURS))
types = root / 'wisp/share/mime/globs2'
types.parent.mkdir(parents=True)
types.write_text('''# weight:type:name
50:text/html:*.html
50:text/javascript:*.js
50:text/css:*.css
50:text/plain:*.txt
50:application/json:*.json
50:image/png:*.png
50:image/jpeg:*.jpg
50:image/svg+xml:*.svg
50:audio/mpeg:*.mp3
50:font/woff2:*.woff2
''')
