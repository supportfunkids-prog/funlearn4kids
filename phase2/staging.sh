#!/bin/sh
set -eu
test "$CF_PAGES_BRANCH" = phase-2
mkdir dist
cp manifest.webmanifest icon.svg android-privacy.html dist/
# Retire the earlier offline demo. Never cache parent responses.
echo 'self.oninstall=()=>self.skipWaiting();self.onactivate=e=>e.waitUntil((async()=>{await caches.delete("funkids-v1");await self.clients.claim();await self.registration.unregister()})())' > dist/sw.js
node phase2/iphone.mjs
node --check dist/play/app.js
node --check dist/play/sw.js
node --check dist/app.js
node --check < phase2/panel.txt
npm install --ignore-scripts --no-save --no-audit --no-fund @simplewebauthn/server@13.3.2 esbuild@0.25.12 jsdom@24.1.3
node phase2/ui-test.mjs
node_modules/.bin/esbuild phase2/worker.mjs --bundle --format=esm --platform=browser --external:node:crypto --outfile=dist/_worker.js
