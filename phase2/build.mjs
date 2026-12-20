import {readFileSync as read,writeFileSync as write} from 'node:fs'
const html=read('index.html','utf8')
const source=html.split('<script>')[1].split('</script>')[0]
const panel=source.split('\n').filter(l=>/^function (manageProfiles|parent)\(/.test(l))
if(panel.length!==2)throw Error('Check panel extraction')
write('phase2/panel.txt','window.renderParent=function(){\n'+panel.join('\n').replace('function parent()', 'function draw()').replaceAll('on this device','in this tab')+'\ndraw()}')
const demo=source.split('\n').filter(l=>!panel.includes(l)).join('\n').split("if('serviceWorker'")[0].replaceAll('localStorage','demoStorage').replace('function home(){','function home(){view++;')
write('dist/app.js','const demoStorage={getItem:()=>null,setItem:()=>{}};\n'+read('phase2/gate.js','utf8')+'\n'+demo)
write('dist/index.html',html.replace('<script>'+source+'</script>','<script src="/app.js"></script>').replace('<body>','<body><aside style="padding:10px;text-align:center;background:#ffedaf">Phase 2 staging · Demo only · Use fictional data. Progress resets on reload.</aside>'))
