import {readFileSync as read,writeFileSync as write} from 'node:fs'
const html=read('index.html','utf8')
const source=html.split('<script>')[1].split('</script>')[0]
const panel=source.split('\n').filter(l=>/^function (manageProfiles|parent)\(/.test(l))
if(panel.length!==2)throw Error('Check panel extraction')
write('phase2/panel.txt',read('phase2/panel.js','utf8'))
const demo=source.split('\n').filter(l=>!panel.includes(l)&&!/^function (save|profilePicker|switchProfile)\(/.test(l)).join('\n').split("if('serviceWorker'")[0].replaceAll('localStorage','demoStorage').replace('function home(){','function home(){view++;').replace("shuffle([...words[k]]).map","prioritize([...words[k]].map(key=>({key})), 'spelling').map(q=>q.key).map").replace("bind('home',home)", "bind('home',()=>{if($('signOut'))return $('signOut').click();home()})")
write('dist/app.js','const demoStorage={getItem:()=>null,setItem:()=>{}};\n'+read('phase2/gate.js','utf8')+'\n'+read('phase2/practice.js','utf8')+'\n'+demo)
write('dist/index.html',html.replace('Progress stays in this browser.','Cloud saving is optional for fictional profiles.').replace('</style>', 'select{max-width:100%}summary{cursor:pointer;padding:18px 0;color:#5145a6;font-weight:700}progress{max-width:100%;accent-color:#287c70}input[type=checkbox]{vertical-align:middle;width:22px}#warning{color:#972d30}aside{overflow-wrap:anywhere}</style>').replace('<script>'+source+'</script>','<script src="/app.js"></script>').replace('<body>','<body><aside style="padding:10px;text-align:center;background:#ffedaf">Phase 2 staging · Adult demo · Fictional data only · Guest results clear on reload.</aside>'))
