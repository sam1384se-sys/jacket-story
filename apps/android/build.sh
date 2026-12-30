#!/usr/bin/env bash
# Builds the offline Android package without Gradle.
#   apps/android/build.sh ANDROID_JAR KEYSTORE OUT.apk
# ANDROID_JAR  android.jar of any SDK from 34 up (it must hold the framework resources)
# KEYSTORE     made on the first run when it is missing; KEYSTORE_PASS holds its password.
#              Keep both. Android only accepts updates that carry the same signature.
# SONGS=DIR puts den.ogg and lab.ogg from there into the package. Such a package is for its owner only: do not share it.
# Needs aapt, dx (dalvik-exchange) or d8, zipalign, apksigner and a JDK.
set -euo pipefail
jar=$(realpath "$1") key=$(realpath -m "$2") out=$(realpath -m "$3")
: "${KEYSTORE_PASS:?set KEYSTORE_PASS}"
export KEYSTORE_PASS
cd "$(dirname "$0")/../.."
name=$(node -p "require('./package.json').version")
code=${VERSION_CODE:-$(git rev-list --count HEAD)}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{assets,gen,classes,res}
VITE_OFFLINE=1 npx tsc
VITE_OFFLINE=1 VITE_SONGS=${SONGS:+1} npx vite build --base=./ --outDir "$work/assets/game" --emptyOutDir
[ -z "${SONGS:-}" ] || install -Dm644 -t "$work/assets/game/songs" "$SONGS"/{den,lab}.ogg
cp -r apps/android/res/. "$work/res"
python3 apps/icons.py "$work/res" "$work/icon.ico"
aapt package -f -M apps/android/AndroidManifest.xml -S "$work/res" -A "$work/assets" -I "$jar" -J "$work/gen" \
  --version-name "$name" --version-code "$code" -F "$work/raw.apk"
javac -nowarn --release 8 -classpath "$jar" -d "$work/classes" $(find apps/android/src "$work/gen" -name '*.java') 2>&1 | grep -v "^warning\|^Note\|^Picked\|^[0-9]* warning" || true
if command -v d8 > /dev/null; then
  (cd "$work" && d8 --lib "$jar" --min-api 24 --output . $(find classes -name '*.class'))
else
  dalvik-exchange --dex --min-sdk-version=24 --output="$work/classes.dex" "$work/classes"
fi
(cd "$work" && aapt add raw.apk classes.dex > /dev/null)
zipalign -f -p 4 "$work/raw.apk" "$work/even.apk"
[ -f "$key" ] || keytool -genkeypair -keystore "$key" -storetype PKCS12 -storepass:env KEYSTORE_PASS -alias jacket \
  -keyalg RSA -keysize 3072 -validity 14000 -dname "CN=Jacket or Run"
apksigner sign --ks "$key" --ks-key-alias jacket --ks-pass env:KEYSTORE_PASS --min-sdk-version 24 --out "$out" "$work/even.apk"
apksigner verify --min-sdk-version 24 "$out"
ls -l "$out"
