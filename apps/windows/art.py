# Pictures for the installer: the tall one of the first page and the icon on top of the others.
import sys
from PIL import Image
Image.open('apps/windows/art/side.png').convert('RGB').save(sys.argv[1])
head = Image.new('RGB', (300, 114), 'white')
icon = Image.open('public/icons/512.png').convert('RGBA').resize((104, 104), Image.LANCZOS)
head.paste(icon, (98, 5), icon)
head.save(sys.argv[2])
