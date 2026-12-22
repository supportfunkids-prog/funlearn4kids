#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SDK=${ANDROID_HOME:?Android SDK required}
BT="$SDK/build-tools/36.0.0"
JAR="$SDK/platforms/android-36/android.jar"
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

# Generate the Play upload candidate separately. Never sign it with the throwaway pilot key.
curl -fsSL --retry 3 https://github.com/google/bundletool/releases/download/1.18.2/bundletool-all-1.18.2.jar -o out/bundletool.jar
# The installed app ID differs from the Java namespace of the shared activity.
mkdir -p out/play
python3 - <<'PY'
import xml.etree.ElementTree as ET
ns='http://schemas.android.com/apk/res/android'
ET.register_namespace('android',ns)
a='{'+ns+'}'
manifest=ET.parse('android/AndroidManifest.xml')
root=manifest.getroot()
app=root.find('application')
activity=app.find('activity')
assert activity.get(a+'name')=='.MainActivity'
activity.set(a+'name',root.get('package')+'.MainActivity')
root.set('package','dev.funkids.learning')
app.set(a+'label','FunKids')
manifest.write('out/play/AndroidManifest.xml',encoding='utf-8',xml_declaration=True)
PY
"$BT/aapt2" link --proto-format -I "$JAR" --manifest out/play/AndroidManifest.xml -A out/assets -o out/proto.zip out/res.zip
mkdir -p out/base/{manifest,dex}
unzip -q out/proto.zip -d out/base
mv out/base/AndroidManifest.xml out/base/manifest/
cp out/dex/classes.dex out/base/dex/
(cd out/base && zip -qr ../module.zip .)
java -jar out/bundletool.jar build-bundle --modules=out/module.zip --output=FunKids-unsigned.aab
java -jar out/bundletool.jar validate --bundle=FunKids-unsigned.aab
java -jar out/bundletool.jar dump manifest --bundle=FunKids-unsigned.aab > out/play/dump.xml
grep -Fq 'package="dev.funkids.learning"' out/play/dump.xml
grep -Fq 'android:name="dev.funkids.play.pilot.MainActivity"' out/play/dump.xml
unzip -p FunKids-unsigned.aab base/assets/app.js > out/play/bundled.js
cmp out/assets/app.js out/play/bundled.js
grep -Fq 'Fraction studio' out/play/bundled.js
grep -Fq 'autoShapes' out/play/bundled.js
echo "PASS: Play app ID, activity, bundle and offline lesson assets"
