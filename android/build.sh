#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SDK=${ANDROID_HOME:?Android SDK required}
BT="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
mkdir -p out/{assets,classes,res/drawable,dex}
mkdir dist
npm install --ignore-scripts --no-save --no-audit --no-fund jsdom@24.1.3 @resvg/resvg-js@2.6.2
node phase2/build.mjs --guest
node phase2/ui-test.mjs --guest
node android/prepare.mjs
node --check out/assets/app.js
"$BT/aapt2" compile --dir out/res -o out/res.zip
"$BT/aapt2" link -I "$JAR" --manifest android/AndroidManifest.xml -A out/assets -o out/base.apk out/res.zip
javac --release 11 -classpath "$JAR" -d out/classes android/MainActivity.java
jar cf out/code.jar -C out/classes .
"$BT/d8" --min-api 30 --lib "$JAR" --output out/dex out/code.jar
(cd out/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/aligned.apk
key=$(mktemp -d)
trap 'rm -rf "$key"' EXIT
export PILOT_PASS=$(openssl rand -hex 24)
keytool -genkeypair -keystore "$key/pilot.p12" -storepass:env PILOT_PASS -alias pilot -keyalg RSA -keysize 2048 -validity 365 -dname "CN=FunKids Local Pilot"
"$BT/apksigner" sign --ks "$key/pilot.p12" --ks-pass env:PILOT_PASS --out FunKids-Pilot.apk out/aligned.apk
"$BT/apksigner" verify --verbose FunKids-Pilot.apk
"$BT/aapt" dump permissions FunKids-Pilot.apk | tee out/permissions
if grep -E 'INTERNET|CAMERA|RECORD_AUDIO|LOCATION' out/permissions; then exit 1; fi
unzip -l FunKids-Pilot.apk
sha256sum FunKids-Pilot.apk | tee FunKids-Pilot.sha256
