import {readdirSync} from 'node:fs'
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {Resvg} from '@resvg/resvg-js'
const get=f=>read('dist/'+f,'utf8')
const put=(f,s)=>write('dist/'+f,s)
const icon='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#174d54"/><g fill="none" stroke-width="36" stroke-linecap="round"><path stroke="#ffca55" d="M92 288a164 164 0 0 1 328 0"/><path stroke="#ff977f" d="M145 288a111 111 0 0 1 222 0"/><path stroke="#72dfbe" d="M198 288a58 58 0 0 1 116 0"/><path stroke="#fff9e7" stroke-width="24" d="M181 406v-72h52m-52 35h40m57-35v72m54-72-51 36 53 36"/></g></svg>'
put('icon.svg',icon)
for(const size of [180,192,512]){
 const png=new Resvg(icon,{fitTo:{mode:'width',value:size}}).render().asPng()
 if(png.readUInt32BE(16)!==size||png.readUInt32BE(20)!==size)throw Error('Incorrect icon size')
 put('icon-'+size+'.png',png)
}
const icons=[192,512].map(n=>({src:'/icon-'+n+'.png',type:'image/png',sizes:n+'x'+n,purpose:'any'}))
put('manifest.webmanifest',JSON.stringify({id:'/',name:'FunKids – Learn and Play',short_name:'FunKids',description:'Practise maths, language and drawing with four learning paths.',lang:'en',scope:'/',start_url:'/',display:'standalone',theme_color:'#174d54',background_color:'#f8f8f1',icons:[...icons,{...icons[1],purpose:'maskable'}]}))
const markup=`<nav id="dock" aria-label="Quick activities">
<button id="goLearn"><span>⌂</span>Learn</button><button id="goSlate"><span>✎</span>Slate</button><button id="goMemory"><span>✿</span>Memory</button><button id="goStars"><span>☆</span>Rewards</button></nav>
<dialog id="installHelp" aria-labelledby="installTitle"><img src="/icon-180.png" width="64" height="64" alt=""><h2 id="installTitle">FunKids on your phone</h2>
<p><b>Android</b> · Open in Chrome. Tap ⋮, then Add to Home screen and Install.</p>
<p><b>iPhone or iPad</b> · Open in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.</p>
<p>Open the installed app online once. Wait for “Ready offline” before disconnecting. Audio needs a voice available on your device. Results clear on reload.</p>
<button id="dismissInstall">Got it</button></dialog>
<dialog id="trophies" aria-labelledby="badgeTitle"><h2 id="badgeTitle">My rewards</h2><div id="badgeList"></div><button id="dismissStars">Keep playing</button></dialog>`
const css=`#dock{display:none}dialog{border:none;border-radius:26px;color:#182f39;padding:24px;width:min(410px,92vw);max-height:88dvh;overflow:auto}dialog::backdrop{background:#102e36aa}dialog img{border-radius:16px}dialog h2{margin:12px 0}#network{display:block;color:#175950;font-weight:bold}#install{background:#ffdf8a;color:#173c42}#install[hidden]{display:none}
@media(max-width:740px),(display-mode:standalone){
body{padding:env(safe-area-inset-top) env(safe-area-inset-right) calc(84px + env(safe-area-inset-bottom)) env(safe-area-inset-left)}
header .actions{margin:0;gap:6px}header{padding:10px 14px}header b{font-size:21px}header button{font-size:15px;min-height:44px;padding:8px 12px}
#dock{display:flex;position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #d5e6df;box-shadow:0 -4px 16px #163f460d;padding:4px env(safe-area-inset-right) calc(4px + env(safe-area-inset-bottom)) env(safe-area-inset-left);z-index:5}
#dock button{flex:1;background:transparent;color:#174d54;font-size:13px;padding:5px 0;min-height:58px}#dock span{display:block;font: bold 25px/1.1 system-ui}#dock button:active{background:#e8f4ee}
button{touch-action:manipulation}button:disabled{opacity:.52}input,select{font-size:18px}form input{min-width:0}html{scroll-padding-bottom:100px}body:has(input:focus) #dock{display:none}
#app .slate{width:min(100%,520px,78dvh)}.panel:has(.slate){padding:12px}.panel:has(.slate) .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.panel:has(.slate) button{font-size:15px;padding:8px}#done{background:#5145a6}
@media(max-width:480px){.hero{padding:18px}.hero h1{font-size:28px}.hero small{font-size:12px}.hero p{font-size:15px}.hero img{top:12px}.routes{margin:14px 0}.routes button{font-size:16px;padding:9px 5px}.lesson small{font-size:14px}.lesson span{width:46px;height:46px;font-size:27px}.challenge .choice{min-height:62px}#answerForm{display:grid;gap:8px}#answer{width:100%}#app .deck button{padding:6px}}
@media(max-height:500px){#dock{display:none}body{padding-bottom:10px}}
}
@media(display-mode:standalone){#install{display:none}}`
put('index.html',get('index.html').replace('initial-scale=1','initial-scale=1,viewport-fit=cover').replace('content="#5145a6"','content="#174d54"').replace('</head>','<link rel="apple-touch-icon" href="/icon-180.png"><link rel="icon" href="/icon-192.png"><meta name="apple-mobile-web-app-title" content="FunKids"><meta name="apple-mobile-web-app-capable" content="yes"><style>'+css+'</style><script src="/mobile.js" defer></script></head>').replace('</aside>','<span role="status" id="network"></span></aside>').replace('</button></div></header>','</button><button id="install">Install app</button></div></header>').replace('</body>',markup+'</body>'))
put('mobile.js',read('phase2/mobile.js','utf8'))
const files=[...readdirSync('dist').filter(n=>n.endsWith('.ogg')).map(n=>'/'+n),'/','/app.js','/mobile.js','/hills.svg','/manifest.webmanifest','/icon.svg','/icon-180.png','/icon-192.png','/icon-512.png']
const worker=read('phase2/offline.js','utf8')
const version=createHash('sha256').update(worker)
for(const path of files)version.update(read('dist'+(path==='/'?'/index.html':path)))
put('sw.js','const files='+JSON.stringify(files)+',version="funkids-play-'+version.digest('hex').slice(0,16)+'"\n'+worker)
