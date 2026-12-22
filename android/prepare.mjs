import {readFileSync as read, writeFileSync as write,copyFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='out/assets/'
const html=read('dist/index.html','utf8')
  .replace(/<aside[\s\S]*?<\/aside>/,'')
  .replace('Practice stays in this tab.','Guest scores clear when you start a fresh session.')
  .replace('</footer>','<details><summary>Privacy</summary>FunKids Pilot works offline. No ads, tracking, accounts or child profiles. Scores and drawings stay in memory. Starting group and narration preferences stay on this device until app storage is cleared. Android handles screen lock and offline speech. Adults can choose to share a preset feedback summary using another app. That app’s privacy terms apply.</details></footer>')
  .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; media-src 'self'; form-action 'none'; base-uri 'none'">`)
  .replace('</style>','header{position:static!important;padding:8px 14px!important}button{min-height:48px}input{font-size:18px}body{overscroll-behavior:none}</style>')
let js=read('dist/app.js','utf8')
 .replace('let pathIndex=2','let pathIndex=Number(location.hash.slice(1))||0')
 .replace(/function speak\(t\).*/,'function speak(t){Offline.say(String(t),"en")}')
 .replace(/if\('speechSynthesis' in window\)speechSynthesis.cancel\(\)/g,'Offline.stop()')
 .replace(/if\('speechSynthesis' in window\)\{speechSynthesis.cancel.*$/m,'Offline.say(q,id==="dutch"?"nl":"en")')
 .replace('function show(s){','function show(s){Offline.stop();')
function extendLessons(js,source){
  const change=(from,to)=>{
    assert(js.includes(from),from)
    js=js.replace(from,()=>to)
  }
  change("['add','sub','math','divide'", "['studio','add','sub','math','divide'")
  change("const catalog={","const catalog={studio:['🍰','Fraction studio','Learn, practise and earn certificates'],")
  change("const open=id=>({trace:", "const open=id=>({studio:fractionLab,trace:")
  change("if(id==='sound')animalCall(index)", "if(id==='look')shapeAudio(q)\n   if(id==='sound')animalCall(index)")
  change("bind('home',home);home()",source+"\nbind('home',home);home()")
  return js
}

// Ship the lesson code as part of the existing offline asset, before the first home render.
function offlineLessons(){
// Local practice. No identity, network calls or persistent learner records.
let autoShapes = true
function shapeAudio(q) {
  const b=document.createElement('button')
  b.className='secondary'
  b.id='autoShapes'
  $('listen').after(b)
  function sync(){
    b.textContent='Auto-read '+(autoShapes?'on':'off')
    b.setAttribute('aria-pressed',String(autoShapes))
    if(autoShapes)speak(q)
    else Offline.stop()
  }
  b.onclick=()=>{autoShapes=!autoShapes;sync()}
  sync()
}
const fractionLab=(()=>{
  const skills=['Unit fractions','Top and bottom','Equal shares','Read the line','Mark the line','Compare and order']
  const tips=[
    'A unit fraction is one equal piece. Look for 1 on top. One of five pieces is one fifth.',
    'The bottom number is the denominator. It counts all equal pieces. The top number is the numerator. It counts the pieces we take.',
    'Imagine sharing a chocolate bar equally. Break it into four equal pieces. Take one. You have one quarter.',
    'Start at zero. Count the gaps to one for the bottom number. Count jumps to the dot for the top number.',
    'For two thirds, split the line into three equal gaps. Start at zero and jump twice. Tap the mark where you land.',
    'Bigger fractions are farther right. Two quarters reach halfway. Four quarters reach one whole.'
  ]
  function strip(n,d){
    return '<div style="display:flex;gap:3px;margin:18px auto;max-width:380px" role="img" aria-label="'+n+' of '+d+' equal pieces shaded">'+Array.from({length:d},(_,i)=>'<span style="flex:1;height:52px;border-radius:6px;border:2px solid #18565b;background:'+(i<n?'#168978':'#fff')+'"></span>').join('')+'</div>'
  }
  function line(n,d,tap=false){
    let out='<div style="margin:22px auto;max-width:480px;overflow-x:auto"><div style="display:flex;position:relative;min-width:'+((d+1)*44)+'px">'
    const edge=50/(d+1)+'%'
    out+='<span style="position:absolute;top:24px;left:'+edge+';right:'+edge+';border-top:4px solid #20474c"></span>'
    for(let i=0;i<=d;i++){
      const tag=tap?'button':'span'
      out+='<'+tag+' '+(tap?'data-answer="'+i+'" aria-label="'+i+' jumps from zero"':'')+' style="position:relative;flex:1;min-width:0;width:auto;margin:0;background:transparent;color:'+(i===n?'#ab3600':'#194b52')+';padding:0;border:0;box-shadow:none;font-size:23px;line-height:26px"><span style="display:block;height:52px;line-height:52px">'+(i===n?'●':'┃')+'</span>'+(i===0?'0':i===d?'1':'·')+'</'+tag+'>'
    }
    return out+'</div></div>'
  }
  const bank=[],stats=skills.map(()=>({tries:0,hits:0})),best={}
  const item=(s,q,a,wrong=[],pic='')=>({s,q,a:String(a),options:[a,...wrong].map(String),pic})
  const add=(...args)=>bank.push(item(...args))
  const unit=d=>item(0,'Which is a unit fraction?', '1/'+d,['2/'+d,d+'/'+d])
  const part=(n,d,top)=>item(1,'What is the '+(top?'numerator':'denominator')+' of '+n+'/'+d+'?',top?n:d,[top?d:n,0])
  const share=d=>item(2,'One out of '+d+' equal pieces. Which fraction?', '1/'+d,[d+'/1',d+'/'+d],strip(1,d))
  const read=(n,d)=>item(3,'Which fraction is at the dot?',n+'/'+d,[(n+1)+'/'+d,n+'/'+(d+1)],line(n,d))
  const mark=(n,d)=>item(4,'Tap '+n+'/'+d+' on the line. Count the gaps from zero.',n,[],line(-1,d,true))
  const compare=d=>item(5,'Which is farther right?',(d-1)+'/'+d,['1/'+d],line(-1,d))
  for(const [d,b,c] of [[5,2,3],[7,4,6],[9,5,7],[8,3,2],[10,10,9]])add(0,'Which is a unit fraction?','1/'+d,[b+'/'+d,c+'/'+d])
  add(0,'A unit fraction always has what number on top?',1,[2,0])
  bank.push(part(1,6,false))
  add(2,'One quarter means one of how many equal parts?',4,[1,3],strip(1,4))
  bank.push(part(1,9,true))
  add(2,'How do we say 1/2?','One half',['One third','Two halves'])
  bank.push(unit(3))
  add(2,'How many equal pieces make a whole in eighths?',8,[1,4])
  bank.push(part(1,5,true))
  add(2,'Which means one half?','1/2',['2/1','2/2'])
  add(0,'Is 3/7 a unit fraction?','No',['Yes'])
  for(const d of [3,5,10,4,12])bank.push(share(d))
  for(const [q,ok,s] of [['Every unit fraction has 1 on top.',true,0],['2/5 is a unit fraction.',false,0],['1/8 means one of eight equal parts.',true,2],['1/3 and 1/6 are both unit fractions.',true,0],['The denominator counts all equal parts.',true,1]])add(s,q,String(ok),[String(!ok)])
  add(2,'One quarter of a circle is shaded. Which fraction is that?','1/4',['1/3','3/4'],'<div style="margin:12px auto;width:110px;height:110px;border:2px solid #18565b;border-radius:50%;background:linear-gradient(transparent 49%,#18565b 49% 51%,transparent 51%),linear-gradient(90deg,transparent 49%,#18565b 49% 51%,transparent 51%),conic-gradient(#168978 25%,white 25%)"></div>')
  bank.push(share(3))
  add(0,'Which group has three different unit fractions?','1/2, 1/3, 1/4',['1/2, 2/3, 1/4','1/2, 1/2, 1/3'])
  add(5,'Which piece is bigger for the same whole?','1/2',['1/4'],strip(1,2)+strip(1,4))
  add(2,'You take one of six equal chocolate pieces. What fraction did you take?','1/6',['5/6','6/6'])
  add(3,'For 1/4, how many equal gaps do we need?',4,[1,5])
  bank.push(part(3,5,false),part(2,6,true))
  add(3,'Which fraction is halfway from 0 to 1?','1/2',['1/3','1/4'],line(1,2))
  add(3,'What is the first mark after zero in eighths?','1/8',['2/8','1/7'],line(1,8))
  bank.push(read(1,4),read(3,5),read(4,6))
  for(const [n,d] of [[1,2],[1,3],[2,4],[3,5],[5,6]])bank.push(mark(n,d))
  add(3,'How many equal gaps do we need for 2/3?',3,[2,5])
  bank.push(read(3,4))
  add(5,'Find the halfway point.','1/2',['1/3','1/4'],line(-1,4))
  add(3,'Which mark comes just before 1 in fifths?','4/5',['3/5','5/5'],line(-1,5))
  add(3,'What does zero mean?','No part',['Half','One whole'])
  add(5,'How many jumps of 1/4 reach one whole?',4,[3,5],line(-1,4))
  bank.push(compare(4))
  add(5,'Which order goes from left to right?','1/4, 2/4, 3/4',['3/4, 2/4, 1/4','1/4, 3/4, 2/4'])
  bank.push(read(6,8))
  add(5,'Does 4/4 land on 1?','Yes',['No'],line(4,4))
  for(const n of [1,3,7])bank.push(mark(n,8))
  bank.push(compare(5),read(2,3),mark(3,4),compare(6))
  const btn=(id,label)=>'<button id="'+id+'">'+label+'</button>'
  const title=k=>['Find one part','Name the pieces','Sharing puzzles','Number lines','Jump to a fraction','Fraction explorer','Coach challenge'][k]
  function page(html){silence();show('<section class="panel challenge">'+html+'</section>');backHome()}
  function risk(s){const r=stats[s];return (r.tries-r.hits+1)/(r.tries+2)}
  function weakest(){
    return skills.map((_,s)=>s).filter(s=>stats[s].tries>stats[s].hits).sort((a,b)=>risk(b)-risk(a))[0]
  }
  function report(){
    return '<h2>Session report</h2><p>First tries correct · clears on restart</p>'+stats.map((r,s)=>r.tries?'<p>'+skills[s]+' · '+r.hits+' / '+r.tries+'</p>':'').join('')+'<p>'+(weakest()==null?'Try a new challenge.':'Practise next · '+skills[weakest()])+'</p>'
  }
  function menu(){
    page('<h1>Fraction studio</h1><p>Try 10 questions. Earn a certificate with 8 right on your first try.</p><div class="grid">'+Array.from({length:7},(_,k)=>btn('level'+k,(k<6?(k+1)+' · ':'')+title(k)+(best[k]!=null?' · '+best[k]+'/10':''))).join('')+'</div>'+report()+Object.keys(best).filter(k=>best[k]>=8).map(k=>btn('cert'+k,'🏅 '+title(k))).join(' '))
    for(let k=0;k<=6;k++){
      bind('level'+k,()=>run(k))
      if($('cert'+k))bind('cert'+k,()=>certificate(k))
    }
  }
  function certificate(k){
    page('<article style="border:6px double #b57d19;border-radius:20px;padding:20px;background:#fff9e6"><strong>🌈 FunKids Learning Studio</strong><h1>Certificate of achievement</h1><p style="font-size:52px;margin:6px">🏅</p><h2>'+title(k)+'</h2><p>You solved '+best[k]+' of 10 on your first try!</p><p>'+new Date().toLocaleDateString('en-GB')+'</p></article><p>Ask a grown-up to take a screenshot before closing the app.</p>'+btn('studio','Fraction studio'))
    bind('studio',menu)
  }
  function guide(s){
    return '<details id="guide"><summary>💡 Show me how · '+skills[s]+'</summary><p>'+tips[s]+'</p>'+(s<3?strip(1,[5,3,4][s]):line(2,[4,3,4][s-3]))+btn('teach','🔊 Hear the tip')+'</details>'
  }
  function run(k){
    let i=0,hits=0,rotation=0
    const recent=[]
    function generate(){
      const weak=weakest()
      const s=weak!=null&&i%2===0?weak:rotation%6
      const easy=risk(s)>.5
      const d=rand(3,easy?5:8),n=rand(1,d-1)
      return [unit(d),part(n,d,rand(0,1)===1),share(d),read(n,d),mark(n,d),compare(d)][s]
    }
    function ask(){
      if(i===10){
        best[k]=Math.max(best[k]||0,hits)
        page('<h1>⭐ '+hits+' / 10 first try</h1><p>You finished all ten!</p><div class="actions">'+(hits>=8?btn('award','🏅 View certificate'):'')+btn('again','Try again')+(k<6?btn('more','More → '+title(k+1)):'')+btn('studio','Fraction studio')+'</div>'+report())
        if(hits>=8)bind('award',()=>certificate(k))
        if(k<6)bind('more',()=>run(k+1))
        bind('again',()=>run(k));bind('studio',menu);return
      }
      let x=bank[k*10+i]
      if(k===6){
        for(let j=0;j<20;j++){
          x=generate()
          if(!recent.includes(x.q+x.a+x.pic))break
        }
        if(weakest()==null||i%2===1)rotation++
        recent.push(x.q+x.a+x.pic)
      }
      let first=true,done=false
      page('<small>'+title(k)+' · '+(i+1)+' / 10</small><h2>'+x.q+'</h2>'+x.pic+'<div class="actions">'+(x.s===4?'':shuffle(x.options).map(v=>'<button data-answer="'+v+'">'+v+'</button>').join(''))+'</div><p role="status" id="feedback"></p>'+guide(x.s)+'<p><button hidden id="next">Continue →</button></p>'+btn('studio','Fraction studio'))
      bind('studio',menu);bind('teach',()=>speak(tips[x.s]))
      if(i===0&&k!==6)$('guide').open=true
      const buttons=app.querySelectorAll('[data-answer]')
      buttons.forEach(b=>b.onclick=()=>{
        if(done)return
        const ok=b.dataset.answer===x.a
        if(first){
          stats[x.s].tries++
          if(ok){stats[x.s].hits++;hits++}
          first=false
        }
        if(!ok){
          $('feedback').textContent='Try again. Look at the example below. '
          $('guide').open=true
          return
        }
        done=true
        buttons.forEach(el=>el.disabled=true)
        b.style.background='#caf4dc';b.style.color='#134f45'
        $('feedback').textContent='⭐ Yes! '+(x.s===4?x.a+' jumps from zero.':tips[x.s])
        $('next').hidden=false
        $('next').focus()
      })
      bind('next',()=>{if(done){i++;ask()}})
    }
    ask()
  }
  return menu
})()

}
const body=offlineLessons.toString()
js=extendLessons(js,body.slice(body.indexOf('{')+1,body.lastIndexOf('}')))
new Function(js) // syntax check only, no execution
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
