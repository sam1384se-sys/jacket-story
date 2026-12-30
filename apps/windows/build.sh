#!/usr/bin/env bash
# Builds the offline Windows installer on any system.
#   apps/windows/build.sh ELECTRON_WIN32_X64_ZIP OUT.exe
# The zip comes from https://github.com/electron/electron/releases. Check it against SHASUMS256.txt.
# QUICK=1 skips the compression, to look at the pages.
# SONGS=DIR puts den.ogg and lab.ogg from there into the package. Such a package is for its owner only: do not share it.
# Needs makensis and unzip. RESEDIT may name a folder whose node_modules holds "resedit" 2.
set -euo pipefail
zip=$(realpath "$1") out=$(realpath -m "$2")
cd "$(dirname "$0")/../.."
version=$(node -p "require('./package.json').version")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
files="$work/files"
mkdir -p "$files" "$work/res"
unzip -q "$zip" -d "$files"
rm -f "$files/resources/default_app.asar"
mv "$files/electron.exe" "$files/JacketOrRun.exe"
find "$files/locales" -name '*.pak' ! -name 'en-US.pak' ! -name 'fa.pak' -delete
app="$files/resources/app"
mkdir -p "$app"
VITE_OFFLINE=1 npx tsc
VITE_OFFLINE=1 VITE_SONGS=${SONGS:+1} npx vite build --base=./ --outDir "$app/game" --emptyOutDir
[ -z "${SONGS:-}" ] || install -Dm644 -t "$app/game/songs" "$SONGS"/{den,lab}.ogg
cp apps/windows/main.cjs apps/windows/package.json "$app"
python3 apps/icons.py "$work/res" "$app/icon.ico"
node apps/windows/brand.mjs "$files/JacketOrRun.exe" "$app/icon.ico" "$version"
python3 apps/windows/art.py "$work/side.bmp" "$work/head.bmp"
# What the uninstaller may remove: each file and folder that was put there.
(cd "$files" && find . -type f -printf '%P\n' | sed 's|/|\\|g; s|.*|Delete "$INSTDIR\\&"|'
  find . -mindepth 1 -depth -type d -printf '%P\n' | sed 's|/|\\|g; s|.*|RMDir "$INSTDIR\\&"|') > "$work/list.nsh"
makensis -V2 -INPUTCHARSET UTF8 "-DFILES=$files" "-DSIDE=$work/side.bmp" "-DHEAD=$work/head.bmp" ${QUICK:+-DQUICK=1} "-DLIST=$work/list.nsh" "-DOUT=$out" "-DVERSION=$version" apps/windows/setup.nsi
[ -z "${KEEP:-}" ] || cp -r "$files" "$KEEP"
ls -l "$out"
