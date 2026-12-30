#!/usr/bin/env bash
# Builds the offline package for a PlayStation 4 that runs homebrew (GoldHEN).
#   apps/ps4/build.sh ORBISWEB_PKG LIBORBISPKG_DIR OUT.pkg
# ORBISWEB_PKG     OrbisWeb-v01.10.pkg from https://github.com/iHaiDeeZ/OrbisWeb/releases
# LIBORBISPKG_DIR  a clone of https://github.com/maxton/LibOrbisPkg at 6434772
# Needs node, python3 with Pillow, git, icupkg and gendict (icu-devtools) and the .NET 8 SDK.
# KEEP=DIR keeps the files of the package there.
# VOICES=DIR puts the packed voices from there into the package.
# SONGS=DIR puts den.ogg and lab.ogg from there into the package. Such a package is for its owner only: do not share it.
set -euo pipefail
engine=$(realpath "$1") lib=$(realpath "$2") out=$(realpath -m "$3")
cd "$(dirname "$0")/../.."
here=$PWD/apps/ps4
export DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1 DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
version=$(node -p "require('./package.json').version.split('.').slice(0, 2).map((n) => n.padStart(2, '0')).join('.')")
id=JACK00001 content=IV0000-JACK00001_00-JACKETORRUN00000
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/engine" "$work/pkg"
# The package tool, with a way to put in an inner image that is already compressed
git clone -q "$lib" "$work/lib"
git -C "$work/lib" checkout -q 6434772
git -C "$work/lib" apply "$here/pkgtool.patch"
dotnet publish "$work/lib/PkgTool.Core/PkgTool.Core.csproj" -c Release -o "$work/tool" -v q --nologo -p:WarningLevel=0
tool() { dotnet "$work/tool/PkgTool.Core.dll" "$@"; }
tool pkg_extract "$engine" "$work/engine" > /dev/null
stage=$work/engine/uroot
python3 -I "$here/engine.py" "$stage"
# wisp-web.bin draws pages without the graphics card. It has no WebGL, so the game cannot use it.
rm -r "$stage/sce_sys" "$stage/wisp/adblock" "$stage/wisp-web.bin"
# Latin, Persian and signs stay, once each. The game has its own fonts, and the rest of the world's scripts is 100 MB.
find "$stage/wisp/fonts" -type f ! -name '*OFL*' ! -name 'LICENSE*' ! -name 'Roboto-*' ! -name 'LiberationSans-Regular*' \
  ! -name 'LiberationSans-Bold.*' ! -name 'NotoSansArabic*' ! -name 'NotoSansSymbols-*' -delete
# ICU's texts (names of months, currencies and so on) in English, Persian and Arabic only
icu=$(echo "$stage"/wisp/icudt*l.dat)
icupkg -l "$icu" | grep -E '^((curr|lang|region|unit|zone|coll|rbnf)/)?[a-z]{2,3}(_[A-Za-z0-9_]*)?\.res$' \
  | grep -vE '(^|/)(en|en_US|en_US_POSIX|en_GB|en_001|en_150|fa|fa_[A-Z]+|ar|res_index)\.res$' > "$work/icu.txt"
# Tables for old encodings, but for the Latin and Arabic ones, and the names of all characters
icupkg -l "$icu" | grep -E '\.cnv$|^unames\.icu$' | grep -vE '^ibm-(5348|5352|1089|912)_' >> "$work/icu.txt"
mkdir "$work/icu"
# Word lists for scripts that write without spaces, none of which the game has: one word each
mkdir -p "$work/words/brkitr"
printf '\xef\xbb\xbf\xe4\xb8\x80\n' > "$work/word.txt"
for name in cjdict thaidict laodict khmerdict burmesedict; do
  gendict --uchars "$work/word.txt" "$work/words/brkitr/$name.dict" > /dev/null
  echo "brkitr/$name.dict" >> "$work/words.txt"
done
icupkg -r "$work/icu.txt" -a "$work/words.txt" -s "$work/words" "$icu" "$work/icu/$(basename "$icu")"
mv "$work/icu/"* "$icu"
npx tsc
node apps/ps4/game.mjs "$work/game"
cp -r "$work/game/." "$stage/"
mkdir -p "$stage/licenses" "$stage/sce_sys"
cp apps/ps4/{NOTICE.txt,GPL-2.0.txt,engine.py} "$stage/licenses/"
cp public/licenses/* "$stage/licenses/"
python3 - "$stage/sce_sys" <<'PY'
import sys
from PIL import Image
Image.open('public/icons/512.png').convert('RGB').save(sys.argv[1] + '/icon0.png', optimize=True)
# Colours in steps of 4 are not visible here and take a third off the picture.
start = Image.open('apps/ps4/art/start.jpg').convert('RGB').point(lambda v: min(255, (v + 2) // 4 * 4))
start.save(sys.argv[1] + '/pic1.png', optimize=True)
PY
sfo=$stage/sce_sys/param.sfo
tool sfo_new "$sfo"
entry() { tool sfo_setentry "$sfo" "$1" --type "$2" --maxsize "$3" --value "$4" > /dev/null; }
entry APP_TYPE Integer 4 1
entry APP_VER Utf8 8 "$version"
entry ATTRIBUTE Integer 4 2
entry CATEGORY Utf8 4 gd
entry CONTENT_ID Utf8 48 "$content"
entry DOWNLOAD_DATA_SIZE Integer 4 0
entry SYSTEM_VER Integer 4 0
entry TITLE Utf8 128 'فرار از پزشکیان'
entry TITLE_ID Utf8 12 "$id"
entry VERSION Utf8 8 "$version"
find "$stage" -mindepth 1 -type d -empty -delete
(cd "$stage" && python3 -I "$here/project.py" "$content")
if [ -n "${KEEP:-}" ]; then mkdir -p "$KEEP" && cp -r "$stage/." "$KEEP/"; fi
(cd "$stage" && tool pfs_buildinner pkg.gp4 "$work/inner.dat" > /dev/null)
python3 -I "$here/squeeze.py" "$work/inner.dat" "$work/inner.pfsc" "$stage"/*.bin "$stage"/sce_module/*.prx
(cd "$stage" && INNER_PFSC=$work/inner.pfsc tool pkg_build pkg.gp4 "$work/pkg" > /dev/null)
if tool pkg_validate "$work/pkg/$content.pkg" | grep '^\[' | grep -v '^\[OK\]'; then exit 1; fi
# Every file must come out of the finished package as it went in
mkdir "$work/back"
tool pkg_extract "$work/pkg/$content.pkg" "$work/back" > /dev/null
rm "$stage/pkg.gp4"
diff -r -x sce_sys "$stage" "$work/back/uroot"
mkdir -p "$(dirname "$out")"
mv "$work/pkg/$content.pkg" "$out"
ls -l "$out"
