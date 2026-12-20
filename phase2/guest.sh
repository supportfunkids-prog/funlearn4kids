#!/bin/sh
set -eu
test "$CF_PAGES_BRANCH" = phase-2
mkdir dist
cp manifest.webmanifest icon.svg dist/
node phase2/build.mjs --guest
node --check dist/app.js
npm install --ignore-scripts --no-save --no-audit --no-fund jsdom@24.1.3 @resvg/resvg-js@2.6.2
node phase2/mobile.mjs
node --check dist/mobile.js
node --check dist/sw.js
node phase2/mobile-test.mjs
node phase2/ui-test.mjs --guest
cat > dist/_headers <<'EOF'
/*
  Content-Security-Policy: default-src 'self'; connect-src 'self'; worker-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'; object-src 'none'; base-uri 'none'
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Content-Type-Options: nosniff
/sw.js
  Cache-Control: no-cache
/manifest.webmanifest
  Cache-Control: no-cache
EOF
