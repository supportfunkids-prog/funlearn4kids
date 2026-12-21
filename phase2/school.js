const opposites=[
 'hot:cold big:small up:down open:closed wet:dry happy:sad tall:short in:out day:night fast:slow',
 'wide:narrow heavy:light early:late loud:quiet soft:hard full:empty old:new clean:dirty easy:difficult first:last',
 'arrive:leave begin:end push:pull buy:sell give:take enter:exit remember:forget win:lose rise:fall laugh:cry',
 'brave:timid kind:cruel honest:dishonest patient:impatient polite:rude careful:careless safe:dangerous simple:complex calm:agitated smooth:rough',
 'ancient:modern rare:common expand:shrink include:exclude accept:reject appear:disappear increase:decrease victory:defeat temporary:permanent flexible:rigid'
]
const grammarSets=[
 ['is are am','My sister|Our team|I|Our friends|My parents|The coach|The twins|We|He|You','0021100101','ready'],
 ['has have having','She|I|The baby|They|Our friends|This town|He|We|The winner|You','0101100101','a place here today'],
 ['was were being','The garden|We|You|The kitten|They|Her shoes|It|The doors|My coat|I','0110110100','wet yesterday'],
 ['a an am','owl|kite|apple|elephant|rabbit|island|tree|orange|flower|umbrella','1011010101',''],
 ['go goes going','She|They|I|My brother|The twins|He|We|My friend|You|Mia','1001010101','to school every Monday']
]
function schoolQuestions(id,l){
 const older=pathIndex===3
 return shuffle(Array.from({length:10},(_,i)=>{
   if(id==='english'){
     const pairs=opposites[l].split(' ').map(s=>s.split(':'))
     return ['The opposite of '+pairs[i][0],... [i,(i+2)%10,(i+5)%10].map(j=>pairs[j][1])]
   }
   if(id==='grammar'){
     const [choices,nouns,keys,end]=grammarSets[l],who=nouns.split('|')[i]
     const opts=choices.split(' '),right=opts.splice(+keys[i],1)[0]
     const prompt=l===3?'Complete the phrase: ___ '+who:who+' ___ '+end+'.'
     return [prompt,right,...opts]
   }
   const k=l+(older?1:0),a=2+i+10*k,b=rand(2,5+k*2)
   let q,n,h='',v=''
   if(id==='pattern'){
     const step=2+l+i%3,start=i+1+4*step
     const seq=Array.from({length:5},(_,j)=>l===4?i+1+j*j:l===3?(i+1)*2**j:l===2?start-step*j:i+1+step*j)
     n=seq.pop();q=seq.join(', ')+', ?'
     h=l===4?'Add successive odd numbers.':l===3?'Double each time.':(l===2?'Subtract ':'Add ')+step+'.'
   }
   if(id==='mental'){
     const x=10*(k+1)-1-i%5,y=2+i%5+Math.floor(i/5)+k
     q=x+' + '+y;n=x+y;h='Make '+10*(k+1)+' first, then add the rest.'
   }
   if(id==='add'){q=a+' + '+b;n=a+b;h='Count on from '+a+'.'}
   if(id==='sub'){q=(a+b)+' − '+b;n=a;h='Check by adding '+b+' back.'}
   if(id==='divide'){
     const x=2+(i+k)%Math.min(11,4+k),y=1+i+k%3
     q=x*y+' ÷ '+x;n=y;h='Which number times '+x+' gives '+x*y+'?'
   }
   if(id==='story'){
     const [group,item]=['bags apples','boxes pencils','shelves books','baskets oranges','rows chairs','teams players','vases flowers','trays cakes','packs cards','buses seats'][i].split(' ')
     const x=i+2+l,y=2+l+i%4
     q='There are '+x+' '+group+' with '+y+' '+item+' each. '
     n=x*y
     if(l<2){q+='How many '+item+' altogether?';h='Multiply the two numbers.'}
     else {q+='If '+l+' '+group+' are removed, how many '+item+' remain?';n-=l*y;h='Subtract first, then multiply.'}
   }
   if(id==='fraction'){
     const total=5+l+Math.floor(i/4),part=i%4+1
     const shaded=l%2===0,answer=shaded?part:total-part
     return ['What fraction is '+(shaded?'shaded':'unshaded')+'?',answer+'/'+total,(answer+1)+'/'+total,(answer-1)+'/'+total,'Count the requested parts over all parts.','<b class="bars">'+'▰'.repeat(part)+'<i>'+'▰'.repeat(total-part)+'</i></b>']
   }
   return [q,String(n),String(n+rand(1,3)),String(n-1),h,v]
 }))
}

const selectedTables=new Set()
function mathMenu(){
 const tables=Array.from({length:12},(_,i)=>i+1)
 show('<h1>Maths Adventure</h1><section class="panel"><h2>Mix your own quiz</h2><p>Pick one or more tables. Tap again to remove.</p><div class="actions">'+tables.map(n=>'<button id="mix'+n+'" aria-pressed="false"></button>').join('')+'</div><p role="status" id="selection"></p><div class="actions"><button id="startMix">Quiz selected tables</button><button class="secondary" id="clearMix">Clear</button></div></section><section class="panel"><h2>Learn one table</h2><div class="actions">'+tables.map(n=>'<button id="t'+n+'">'+n+' ×</button>').join('')+'</div><button id="mixed" '+(!data.learned.length?'disabled':'')+'>Quiz my learned tables</button><p>Learned tables: '+(data.learned.join(', ')||'None yet')+'</p></section>')
 function update(){
   for(const n of tables){
     const b=$('mix'+n),on=selectedTables.has(n)
     b.setAttribute('aria-pressed',String(on))
     b.className=on?'':'secondary'
     b.textContent=(on?'✓ ':'')+n+' ×'
   }
   $('startMix').disabled=!selectedTables.size
   $('selection').textContent=selectedTables.size?'Selected: '+[...selectedTables].join(', ')+' · 10 questions per level'+(selectedTables.size>10?' · Remaining tables appear next level.':''):'Select a table to start.'
 }
 for(const n of tables){
   bind('mix'+n,()=>{if(!selectedTables.delete(n))selectedTables.add(n);update()})
   bind('t'+n,()=>learn(n))
 }
 bind('clearMix',()=>{selectedTables.clear();update()})
 bind('startMix',()=>mathQuiz([...selectedTables]))
 bind('mixed',()=>mathQuiz([...data.learned]))
 update();backHome()
}
function mathQuiz(tables,level=0){
 if(!tables.length)return
 const pools=new Map(tables.map(n=>[n,prioritize(Array.from({length:12},(_,i)=>({prompt:n+' × '+(i+1)+' = ?',answer:String(n*(i+1)),key:n+':'+(i+1),help:(i+1)+' groups of '+n+' make '+n*(i+1)})),'math')]))
 const qs=shuffle(Array.from({length:10},(_,i)=>pools.get(tables[(level*10+i)%tables.length]).shift()))
 quiz(qs,'math',()=>{
   if(tables.length===1&&!data.learned.includes(tables[0])){data.learned.push(tables[0]);save()}
 },mathMenu,level,()=>mathQuiz(tables,level+1))
}
function spellLearn(k,level=0){
 const sets=Object.values(words),list=level<3?sets[(Object.keys(words).indexOf(k)+level)%sets.length]:prioritize(sets.flat().map(key=>({key})),'spelling').slice(0,10).map(q=>q.key)
 show('<h1>Learn new words</h1><section class="panel"><p>Level '+(level+1)+' of 5'+(level>=3?' · Mixed review':'')+'</p><div class="actions">'+list.map((w,i)=>'<button class="secondary" id="w'+i+'">'+w+' 🔊</button>').join('')+'</div><button id="start">Start spelling challenge</button></section>')
 list.forEach((w,i)=>bind('w'+i,()=>speak(w)))
 bind('start',()=>quiz(prioritize(list.map(key=>({key})),'spelling').map(({key:w})=>({prompt:'Listen and spell',answer:w,key:w,help:'The word is '+w,audio:w})),'spelling',()=>{},spellMenu,level,()=>spellLearn(k,level+1)))
 backHome()
}
function quiz(qs,type,onFinish,back,level,more,retry=false){let i=0,score=0,miss=[],locked=false;
function render(){let q=qs[i];
locked=false;
show('<h1>'+ (type==='math'?'Maths challenge':'Spelling challenge')+'</h1><section class="panel"><p>Level '+(level+1)+' of 5 · '+(retry?'Review · ':'')+'Question '+(i+1)+' of '+qs.length+'</p><progress value="'+i+'" max="'+qs.length+'"></progress><div class="big">'+q.prompt+'</div>'+(q.audio?'<button id="audio">🔊 Hear word</button>':'')+'<form id="answerForm"><label for="answer">Your answer</label><input id="answer" autocomplete="off" '+(type==='math'?'inputmode="numeric"':'autocapitalize="none" spellcheck="false"')+' required><button id="check">Check</button></form><div class="feedback" role="status" id="feedback">You can do it!</div><button id="next" hidden>Continue</button></section>');
backHome();
if(q.audio)bind('audio',()=>speak(q.audio));
$('answerForm').onsubmit=e=>{e.preventDefault();
if(locked)return;
let v=$('answer').value.trim().toLowerCase();
if(!v)return;
locked=true;
let ok=v===q.answer;
let r=data[type][q.key]||{attempts:0,correct:0};
r.attempts++;
if(ok){r.correct++;
score++}else miss.push(q);
data[type][q.key]=r;
save();
$('feedback').textContent=ok?'Excellent work!':'Good try! '+q.help;
$('check').disabled=true;
$('answer').disabled=true;
$('next').hidden=false;
$('next').focus()};
bind('next',()=>{if(++i<qs.length)render();
else finish()})}function finish(){onFinish();
show('<h1>'+(level===4?'All five levels complete!':'Level '+(level+1)+' complete!')+' 🌟</h1><section class="panel"><div class="big">'+score+' / '+qs.length+'</div><p>'+ (miss.length?'Mistakes help us learn. Try the tricky questions again.':'You answered every question correctly!')+'</p><div class="actions">'+(level<4?'<button id="more">More → Level '+(level+2)+'</button>':'')+(miss.length?'<button id="retry">Practise tricky questions</button>':'')+'<button id="back" class="secondary">Keep exploring</button></div></section>');
backHome();
if(level<4)bind('more',more);
if(miss.length)bind('retry',()=>quiz(miss,type,()=>{},back,level,more,true));
bind('back',back)}render()}
