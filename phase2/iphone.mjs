// Build guest and parent shells separately. Share only the audio download step.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
process.argv.push('--guest')
await import('./build.mjs?guest')
process.argv.pop()
const dir='dist/play/'
fs.mkdirSync(dir,{recursive:true})
const write=(name,data)=>fs.writeFileSync(dir+name,data)
const read=name=>fs.readFileSync('dist/'+name,'utf8')
const js=read('app.js').replaceAll('/animal-','./animal-').replaceAll('/hills.svg','./hills.svg')
const page=read('index.html').replace('src="/app.js"','src="./app.js"')
 .replace('</head>',`<link rel="apple-touch-icon" href="./touch.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="FunKids">
<style>body{margin:0;padding-bottom:env(safe-area-inset-bottom)}button{touch-action:manipulation;min-height:44px}#offline{font-size:.85rem;color:#24534d;text-align:center;padding:6px}</style></head>`)
 .replace('No accounts or cloud saves.','No accounts or cloud saves. We count online page loads by day.')
 .replace('</footer>','</footer><div id="offline" role="status"></div>')
if(page.includes('id="parent"')||js.includes('/api/'))throw Error('Guest build contains parent features')
write('index.html',page)
write('app.js',js+`
if ('serviceWorker' in navigator) {
 const status=document.getElementById('offline')
 status.textContent='Preparing offline activities…'
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
 .then(()=>navigator.serviceWorker.ready)
 .then(()=>status.textContent='Ready to play offline')
 .catch(()=>status.textContent='Connect to the internet to play.')
}`)
write('touch.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAMAAAAKE/YAAAAAkFBMVEUWTFMlVFc2WldPalVpeVR7g1SQjlSom1S3o1Q8YVTQsVTlvFTtwVT+yVX+ylX+y1UdUldGXFxtaGOQc2q6gXLSiHboj3r+ln7/mH+pe29RamoqXGEubWw5hHxGlIg+i4FbuqNewKdoz7Jx3r1y4L5z4b9lnZPL0sa4xLqIoZuarqfAyr/++efo6Nigsqvd4NGpSwnEAAAIqElEQVR42u1aa3eqOhA1iKCAGkCtD7Q+8NXTx///dxdIApkkoCIt3rWyP/Sc2hh2Jnv2TKKdjoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoZGA0BG1+xZlm33E9i2ZfXMroHaZlXBd2Bafcf1hqPROMdoNPRcp2+Zg9djjg3TctzhKCGpwng0dB3LNHDbPDkMzL47HJcQzomPh27fHLTNlQCZtju6QbiIuGub7evE6DnenYwpPKdntEvZcu4NMhfuoWO1R9uw3EcJM7gt0Ua92pQz2r0WtN11hs9wTkXS/WPKhvVg+qloe3+rEdN5ljGBY/4ZZVQVZlq5KUhNL2ftWX+kbL9fSjit1rZldrv+wEDIMPxu17Tsivo+GvX9v+BslphGWqWT9kIROZQ0JmmdV7/P/X2J4J6njnFSn6v6oaSjKqv2Xg/f+/R6SOSs9IF+745OaNDrK5PBs36VNbJU5uzZ3TvTCXVt1aKHv5mOyB4qKUuBSpMwBULin7CS9tD+NdbIVmRfH9Y15AdBOJlOZxmm00kYBD5k1O0rlv5brJElP8vhu2NsBOF09vY2T/GWIfvPbBoGfJIiVW36HYVgWc+gDhvBIiX8psZsEfBj5Xwe/ko2yl7HO6wfTksJk5i/TUOujshu7/Wa52xKnItahv3FrJIx5T1b+Hk45brqNV5lumJkuK7hPspUJflKZct3G+5VDUeoCkUZQ+HdlDPaIVusVFzHTqOtKhaNo5BzMH2AcYZpwN4rCbvRZBQFnXNOwvwo50TaebBF1k3K2ndLOPuThylnmDBli6zdxhpVZI/V8fAflgYL9jRnDfdwbDclEGHi3FCDUmnMc5RKhAlbyMamBGLAoju0qjlndXuyWIThYjGZlhbJnLVQaBtyEME5WGuj5DxP67VvIEx2GSPDT6v7vIK12IZZ9VhCCFnoDCo4px0GFifApCspZT2AO9lILsIsZJpbKmhMw9KtNUJFzs6W5I8wZ8Z2E4EeKzbPl6pg4r6VajQUjj6jQbWaDjWYcOwQQSMpblxTUbr8hex8dDookKdVDRVNxYFD2cFw8R6MV9F6vdm8r6OIb+1xIO1PSP4CBfJ0qOHOUesPxJBNisfgaLPd7Q+HQxwnP/a77SYq1iNVUJqM2G4y1AYItEucwxDFscjjid63+/iY8c0QJ7/st+vi74JE5lNDsaHuc17dU0VAFEfRbL7vDseccI74sHtn0UbSm1U7+tQhBoE2mgbaF2wgZISi7UFmTGlvI7YwgTV1kAEfapbv9dD15ECjCcwmpg282R8PpTjuN1itkAmSQ+09c4YBM9GkDpTP7KxKw5wHe0VZC9lIchGq+olUBP5JKxUMNEukRBqVlDPaTCIwked02aDyPqEPoA7q0TDQrH+Idjc5J6x3lLXQt5A5gFc/oQ+gDrJ4DBUdMm0oOMsvHXdUISEMNZa2tb4+cH8sTQOtg4oDc5zjqpDHW6wQCDUQEKI+rkkaVBa6YaFiY/GG58VYx7GKP/UQKLJQFqNb95N/kztTUOtEU04drN9ZJ0qA/OIj/UekHR/WHWmeNzIPKArDuscufr/GKnWQQK92RxjUpAKe0mZp/X7ai8qOqawDlT5kNT4MIGm6cqAOGuiNGMxt0dshqUrGGxpqWR9gZ2uKGqQz0Rj0DvKo1T7mGcf7NXgcXu8B63i/kpZP/QOU8ppOzdcoKmljJm/qBkaSeXEB6OExDTUQ2swgURqLUXoYXX63SDkMZHWsICVWq3kAF4+POzmlaXbwRXFYr7yYstmDPSXqiHhvi/eRaqYoV0jWa0fSXFRpwKnr2Qc/Bc3DBR8dcpbeHAvSjI/MOs/GZOhxI+3afFEWpkfBbxYpLSDliQ7xjj+n0IInIS+Z6dh4l40C+UGkxpeXejcJwPHIAQiQJs9Jdv6WOHiBpIPpMCDqGclzPvVreR7IZWIefMbTHY0UnUVVqDOQtfFaI07Em2y904tiBmBTJHd4w6NmpoRiXKggLcWpAdJyDd/IEVTrQy6KwD8bIq0QWCCTPhXnwgpJ866XtNUnQloyakUaPUVajg0hveVJr8pnY8U+/Xncls3WLGm77DE8aWJlamCucJaTtp8lDQQmN6Zy51FhHql9HJlPHxTdh3x4qXn3wc1Ajy2cT7MDQCTlVwnI6mIuYTmjZrPx1aVeRSw6xXGffWQh7ieL4C1J8x3ske2IPBsqRF33vGXSbxyNHXYpWtwO5XeOrPE8VnlHNpBeQB3z5lUxm880Wf9TLtNJv1Dn2cWi009o53PuA+70mia9Jy0u68pZbw/ZHWpUNdvA9tKv9z3z1UhkWlYPfkXJCMIwAImNo82Gv4QuhWKgYrZuz7Je4NvsGhr/F+ASiKMUb2yP9OmsxOXKVZnlx7/LCXrB8uMivvSH+PgswTm34tNX+vs3RxFdpZdeg/TnNyYjoh/y+zV/z/JCh5xejvQPDfWJhZ59mHT6+RReeh3SX/T7BVe2CKLy6Jtb18uRpiQF0pszN+TycqQ/OjLpFclAhpfT9IV5Hkd6eQZDrm27x9flm8dHYcI56egEwvxzwi1xzkmXG8E1XxbciWVblB8hDa2lNWkA0vgR0ucWw8yR/rrmOEFGCtIfq5pPa5g02HtgZRLpFjOwgvTnF3/7IZL+vnn6bYf05wXnA/A3XE97Dekt0oWXrCDnljPwTtJCEXxl0kXv3FnBmvK68rjwliYmYpulUCT9k+N8BTassLy2g51XxGjFIFBSFJe2g12v92i5vtRsmNotMbVb0zaDfT/p5BDw8yLBfoD0qrjwaLnSPES6g4QTV0uxfox0Rwh2S8fxR0mzezwq63ZIM0pcMypAvBbrLP/lpD/ue0jTWH7d2mg2omiiiiubljIRX+UWSQAJ9ZkfQRvWD9wO6Q4+XcQW6Y4Rq9P559xm44RWtx6OFSNuv0tDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0Pj9fAfa+yN7H0o4kAAAAAASUVORK5CYII=','base64'))
write('manifest.webmanifest',JSON.stringify({name:'FunKids',short_name:'FunKids',start_url:'./',scope:'./',display:'standalone',background_color:'#f8f8f1',theme_color:'#164d51',icons:[{src:'touch.png',sizes:'180x180',type:'image/png'}]}))
for(const name of fs.readdirSync('dist').filter(n=>/^animal-\d+\.ogg$|^hills\.svg$/.test(n)))fs.copyFileSync('dist/'+name,dir+name)
const files=fs.readdirSync(dir).filter(n=>n!=='sw.js')
const hash=createHash('sha256')
for(const n of files)hash.update(n).update(fs.readFileSync(dir+n))
write('sw.js',`const cache='fk-guest-${hash.digest('hex').slice(0,16)}'
const paths=['./',...${JSON.stringify(files.filter(n=>n!=='index.html'))}].map(n=>new URL(n,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(paths.map(url=>new Request(url,{credentials:'omit',cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('fk-guest-')&&key!==cache)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!paths.includes(req.url))return
 e.respondWith((async()=>{
 const hit=await (await caches.open(cache)).match(req.url)
 if(!hit)return fetch(req)
 const match=/^bytes=(\\d+)-(\\d*)$/.exec(req.headers.get('range')||'')
 if(!match||!req.url.endsWith('.ogg'))return hit
 const buf=await hit.arrayBuffer(),start=Number(match[1]),end=Math.min(Number(match[2]||buf.byteLength-1),buf.byteLength-1)
 if(start>end)return new Response(null,{status:416})
 return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/ogg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength}})
 })())
})`)
// Regenerate standard staging home and parent panel with original paths.
await import('./build.mjs?staging')
