const paths=[
 ['Little Explorers','1–3','Explore together', ['look','sound','pairs','trace']],
 ['Curious Minds','4–5','Count, match and draw',['count','look','trace','pairs','add','dutch']],
 ['Young Achievers','6–8','Discover your next challenge',['add','sub','math','divide','mental','spell','english','dutch','pattern','pairs','trace']],
 ['Smart Scholars','9–10','Ready for a puzzle?',['fraction','story','mental','divide','math','english','grammar','spell','dutch','pattern','pairs','add','sub']]
]
const catalog={
 look:['🌈','Colours & shapes','Find the matching picture'],sound:['🐄','Animal sounds','Listen and find the animal'],pairs:['🦋','Memory garden','Turn over matching pairs'],trace:['✏️','Drawing slate','Trace letters and numbers'],count:['🍓','Counting','Count the fruit'],add:['➕','Addition','Put two groups together'],sub:['➖','Subtraction','See what is left'],divide:['🍎','Division','Share equally'],mental:['💡','Mental maths','Bridge through ten'],math:['🧩','Times tables','Learn and practise 1–12'],spell:['📖','Word Wizards','Listen and spell'],english:['🦉','English words','Meanings and opposites'],dutch:['🌷','Nederlands','Everyday Dutch words'],pattern:['🔍','Logic lab','Find the next item'],grammar:['📝','Grammar','Choose the missing word'],fraction:['🍰','Fractions','Read shaded parts'],story:['🛶','Word problems','Plan and solve']}
let pathIndex=2
const tally=r=>Object.values(r||{}).reduce((a,v)=>a+v.correct,0)
function stars(d){return d.trace+tally(d.math)+tally(d.spelling)+tally(d.skills)}
function badge(n){return n>=30?'🏆 Trailblazer':n>=15?'🚀 Adventurer':n>=5?'🌟 Explorer':'🌱 Starter'}
function journey(){
 silence()
 view++
 const [name,age,heading,ids]=paths[pathIndex],n=stars(data),pick=suggest(data,activeDemo?.level||0)
 const next=[5,15,30].find(v=>v>n)
 show('<section class="hero"><div><small>'+name+' · Ages '+age+'</small><h1>'+heading+'</h1><p>'+badge(n)+' · '+n+' stars'+(next?' · '+(next-n)+' to your next badge':' · All badges earned')+'</p><button id="suggested">'+(pathIndex<2?'Play together':pick.title)+' →</button></div><img src="/hills.svg" alt=""></section><nav class="routes" aria-label="Learning paths">'+paths.map(([label,range],i)=>'<button aria-pressed="'+(i===pathIndex)+'" id="route'+i+'">'+label+'<small>Ages '+range+'</small></button>').join('')+'</nav><h2>Choose an activity</h2><div class="grid lessons">'+ids.map(id=>{const [icon,title,desc]=catalog[id],r=data.skills?.[id];return '<button class="lesson" id="'+id+'"><span>'+icon+'</span><strong>'+title+'</strong><small>'+desc+'</small>'+(r?'<small>'+r.correct+' stars earned</small>':'')+'</button>'}).join('')+'</div>')
 paths.forEach((_,i)=>bind('route'+i,()=>{pathIndex=i;home()}))
 const open=id=>({trace:()=>slate(),math:mathMenu,spell:spellMenu,pairs:memory}[id]||(()=>round(id)))()
 ids.forEach(id=>bind(id,()=>open(id)))
 bind('suggested',pathIndex<2?()=>open(ids[0]):pick.go)
}
function record(id,ok){
 data.skills??={}
 const r=data.skills[id]??={correct:0,attempts:0}
 r.attempts++;if(ok)r.correct++
 save()
}
const rand=(min,max)=>min+Math.floor(Math.random()*(max-min+1))
const dots=n=>'● '.repeat(n)
function round(id,level=0){
 const photos=id==='look'||id==='sound'
 const questions=['look','sound','count','dutch'].includes(id)||(id==='add'&&pathIndex<2)?earlyQuestions(id,level):schoolQuestions(id,level)
 let i=0,score=0
 function ask(){
   silence()
   if(i===questions.length){
     show('<section class="panel challenge"><h1>🌟 '+score+' stars collected</h1><p>'+(level===4?'All five levels complete!':'Level '+(level+1)+' complete!')+'</p><div class="actions">'+(level<4?'<button id="more">More → Level '+(level+2)+'</button>':'')+'<button class="secondary" id="again">Play again</button></div></section>')
     if($('more'))bind('more',()=>round(id,level+1))
     bind('again',()=>round(id,level===4?0:level));backHome();return
   }
   const [q,right,b,c,hint,visual]=questions[i]
   const opts=shuffle([right,b,c]),index=animals.indexOf(right)
   const clip=recordings[index]
   const credit=clip?'<details><summary>Sound credit</summary>'+clip.by+' · Wikimedia Commons · '+clip.name+(index===5?' · CC BY-SA 3.0 · https://creativecommons.org/licenses/by-sa/3.0/':' · Public domain or CC0')+'<p>https://commons.wikimedia.org/wiki/File:'+clip.name+'</p></details>':''
   show('<section class="panel challenge"><small>'+catalog[id][1]+' · Level '+(level+1)+' of 5'+' · Question '+(i+1)+' of '+questions.length+'</small><h1>'+q+'</h1><div class="models">'+(visual||'')+'</div><button class="secondary" id="listen">🔊 '+(id==='sound'?'Play sound':'Listen')+'</button><div class="actions '+(photos?'pictures':'')+'">'+opts.map((v,j)=>'<button aria-label="'+v+'" class="choice" id="opt'+j+'">'+picture(id,v)+'</button>').join('')+'</div><p role="status" id="result">Choose one answer.</p><button hidden id="advance">'+(i===questions.length-1?'See results':'Continue →')+'</button>'+(id==='sound'?'<details><summary>Sound hint</summary><p id="soundHint">'+calls[index]+'!</p></details>'+credit:'')+'</section>')
   backHome()
   bind('listen',()=>{
     if(id==='sound')return animalCall(index)
     if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q);u.lang=id==='dutch'?'nl-NL':'en-GB';speechSynthesis.speak(u)}
   })
   if(id==='sound')animalCall(index)
   opts.forEach((v,j)=>bind('opt'+j,()=>{
     const ok=v===right
     if(ok)score++
     opts.forEach((o,k)=>{$('opt'+k).disabled=true;if(o===right)$('opt'+k).classList.add('correctChoice')})
     $('result').textContent=(ok?'⭐ Well done! '+(id==='sound'?right:''):'Good try. The answer is '+right+'. ')+(hint||'')
     record(id,ok);$('advance').hidden=false;$('advance').focus()
   }))
   bind('advance',()=>{i++;ask()})
 }
 ask()
}
function memory(level=0){
 if(!Number.isInteger(level))level=0
 silence()
 const icons=shuffle(['🍋','🦊','🌷','🐟','🦋','🌙','🚗','🍎','🐼','🍄','🌞','🐸']).slice(0,[2,3,4,6][pathIndex]+level)
 const cards=shuffle([...icons,...icons])
 let first=null,pairs=0,busy=false
 show('<h1>Memory garden</h1><strong>Level '+(level+1)+' of 5 · '+icons.length+' pairs</strong><p id="matches" role="status">Turn over two cards to find a pair.</p><div class="deck '+(icons.length===2?'tiny':'')+'">'+cards.map((v,i)=>'<button aria-label="Card '+(i+1)+'" id="card'+i+'">?</button>').join('')+'</div><button hidden id="more">More → Level '+Math.min(level+2,5)+'</button> <button hidden id="again" class="secondary">Play again</button>')
 backHome()
 bind('again',()=>memory(level===4?0:level))
 bind('more',()=>memory(level+1))
 cards.forEach((v,i)=>bind('card'+i,()=>{
   const el=$('card'+i)
   if(busy||first===el)return
   el.textContent=v;el.removeAttribute('aria-label')
   if(!first){first=el;return}
   const a=first;first=null
   if(a.textContent===v){
     a.disabled=el.disabled=true;pairs++;record('pairs',true)
     $('matches').textContent='⭐ '+pairs+' of '+icons.length+' pairs found'
     if(pairs===icons.length){
       $('again').hidden=false
       if(level<4)$('more').hidden=false
       else $('matches').textContent='🏆 All five levels complete!'
       $(level<4?'more':'again').focus()
     }
   }else{
     busy=true;record('pairs',false)
     setTimeout(()=>{for(const x of [a,el]){x.textContent='?';x.setAttribute('aria-label','Card '+(+x.id.slice(4)+1))}busy=false},900)
   }
 }))
}