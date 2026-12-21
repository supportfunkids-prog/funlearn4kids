import audio from './sounds.mjs'
import {readFileSync as read,writeFileSync as write,copyFileSync} from 'node:fs'
const html=read('index.html','utf8')
const source=html.split('<script>')[1].split('</script>')[0]
const guest=process.argv.includes('--guest')
const file=name=>read('phase2/'+name,'utf8')
if(!guest)write('phase2/panel.txt',file('panel.js'))
const shared=source.split('\n').filter(l=>!/^function (save|profilePicker|switchProfile|manageProfiles|slate|home|parent)\(/.test(l)).join('\n').split("bind('home',home)")[0].replaceAll('localStorage','demoStorage').replace("shuffle([...words[k]]).map","prioritize([...words[k]].map(key=>({key})), 'spelling').map(q=>q.key).map")
const auth=guest?"let view=0,activeDemo=null;function save(){}\nfunction suggest"+file('practice.js').split('function suggest')[1].split('function startPractice')[0]:file('gate.js')+'\n'+file('practice.js')
const start=guest?"bind('home',home);home()":"bind('home',()=>{if($('signOut'))return $('signOut').click();home()});bind('parent',parent);home()"
write('dist/app.js',["const demoStorage={getItem:()=>null,setItem:()=>{}};",auth,shared,'const recordings='+JSON.stringify(audio),file('early.js'),file('slate.js'),file('journey.js'),'function home(){journey()}',start].join('\n'))
copyFileSync('phase2/hills.svg','dist/hills.svg')
const notice=guest?'Guest practice · Results clear on reload. No accounts or cloud saves.':'Adult staging · Fictional data only · Guest results clear on reload. Daily page loads are counted.'
write('dist/index.html',html.replace('Progress stays in this browser.',guest?'Practice stays in this tab.':'Cloud practice is for fictional profiles only.').replace('</style>',file('theme.css')+'</style>').replace('<script>'+source+'</script>','<script src="/app.js"></script>').replace('<body>','<body><aside style="padding:8px;text-align:center;background:#e8f4ee">'+notice+'</aside>').replace('<button id="parent">Parent corner</button>',guest?'':'<button id="parent">Parent corner</button>'))
