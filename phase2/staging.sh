#!/bin/sh
set -eu
test "$CF_PAGES_BRANCH" = phase-2
mkdir dist
cp manifest.webmanifest icon.svg sw.js dist/
sed 's/localStorage/demoStorage/g;s|<script>|<script>const demoStorage={getItem:()=>null,setItem:()=>{}};|;s|<body>|<body><aside style="padding:10px;text-align:center;background:#ffedaf">Phase 2 staging · Demo only · Use fictional data. Progress resets on reload.</aside>|;s/on this device/in this session/g' index.html > dist/index.html
grep -q 'const demoStorage=' dist/index.html
cat > dist/_worker.js <<'JS'
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
    if (path === '/api/health') {
      let ok = false
      try { ok = (await env.DB.prepare('SELECT 1 AS ready').first('ready')) === 1 } catch {}
      return Response.json({staging:true, database:ok}, {status:ok?200:503,headers:{'Cache-Control':'no-store'}})
    }
    if (path.startsWith('/api/')) return new Response(null,{status:404})
    const asset = await env.ASSETS.fetch(request)
    const response = new Response(asset.body,asset)
    response.headers.set('X-Robots-Tag','noindex, nofollow')
    response.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
    return response
  }
}
JS
