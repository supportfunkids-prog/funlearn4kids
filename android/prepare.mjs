import {readFileSync as read, writeFileSync as write,copyFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='out/assets/'
const html=read('dist/index.html','utf8')
  .replace(/<aside[\s\S]*?<\/aside>/,'')
  .replace('Practice stays in this tab.','Guest scores clear when you start a fresh session.')
  .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; form-action 'none'; base-uri 'none'">`)
  .replace('</style>','header{position:static!important;padding:8px 14px!important}button{min-height:48px}input{font-size:18px}body{overscroll-behavior:none}</style>')
let js=read('dist/app.js','utf8')
 .replace('let pathIndex=2','let pathIndex=Number(location.hash.slice(1))||0')
 .replace(/function speak\(t\).*/,'function speak(t){Offline.say(String(t),"en")}')
 .replace(/if\('speechSynthesis' in window\)speechSynthesis.cancel\(\)/g,'Offline.stop()')
 .replace(/if\('speechSynthesis' in window\)\{speechSynthesis.cancel.*$/m,'Offline.say(q,id==="dutch"?"nl":"en")')
 .replace('function show(s){','function show(s){Offline.stop();')
assert(!js.includes('speechSynthesis'))
assert(html.includes('Content-Security-Policy'))
assert(!/localStorage|fetch\(|parent_sessions/.test(js))
assert(!/manifest.webmanifest|mobile.js/.test(html.replace(/<link[^>]+>/g,'')))
write(dir+'index.html',html.replace(/<link[^>]+>/g,''))
write(dir+'app.js',js)
for(const name of readdirSync('dist'))if(/^(hills\.svg|animal-\d+\.ogg)$/.test(name))copyFileSync('dist/'+name,dir+name)
const icon=read('phase2/mobile.mjs','utf8').match(/const icon='([^']+)'/)[1]
const {Resvg}=await import('@resvg/resvg-js')
write('out/res/drawable/icon.png',new Resvg(icon).render().asPng())
