# Writes pkg.gp4, the list PkgTool packs, for every file below the current folder.
#   python3 -I project.py CONTENT_ID
import pathlib, sys, time
from xml.sax.saxutils import quoteattr as q

root = pathlib.Path('.')
files = sorted(p for p in root.rglob('*') if p.is_file() and p.name != 'pkg.gp4')

def tree(folder, pad):
    out = ''
    for d in sorted(p for p in folder.iterdir() if p.is_dir()):
        out += f'{pad}<dir targ_name={q(d.name)}>\n{tree(d, pad + "  ")}{pad}</dir>\n'
    return out

listed = ''.join(f'    <file targ_path={q(str(p))} orig_path={q(str(p))} />\n' for p in files)
(root / 'pkg.gp4').write_text(f'''<?xml version="1.0"?>
<psproject xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" fmt="gp4" version="1000">
  <volume>
    <volume_type>pkg_ps4_app</volume_type>
    <volume_id>PS4VOLUME</volume_id>
    <volume_ts>{time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime())}</volume_ts>
    <package content_id="{sys.argv[1]}" passcode="{'0' * 32}" storage_type="digital50" app_type="full" />
    <chunk_info chunk_count="1" scenario_count="1">
      <chunks>
        <chunk id="0" layer_no="0" label="Chunk #0" />
      </chunks>
      <scenarios default_id="0">
        <scenario id="0" type="sp" initial_chunk_count="1" label="Scenario #0">0</scenario>
      </scenarios>
    </chunk_info>
  </volume>
  <files img_no="0">
{listed}  </files>
  <rootdir>
{tree(root, '    ')}  </rootdir>
</psproject>
''')
