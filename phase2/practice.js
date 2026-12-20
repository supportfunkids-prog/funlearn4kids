const aliases=['🦊 Fox','🐼 Panda','🐳 Whale','🐯 Tiger','🦉 Owl','🐝 Bee','🐸 Frog','🐢 Turtle']
const levels=['Starter','Growing','Challenge']
let activeDemo=null, saving=Promise.resolve(),pending=0,failed=false
const channel=window.BroadcastChannel?new BroadcastChannel('funkids-lock'):null
if(channel)channel.onmessage=()=>location.reload()
function suggest(d,level){
 const list=[]
 for(const type of ['math','spelling'])for(const [key,r] of Object.entries(d[type])){
   if(r.attempts>r.correct)list.push({type,key,risk:(r.attempts-r.correct)/(r.attempts+1)})
 }
 const weak=list.sort((a,b)=>b.risk-a.risk)[0]
 if(weak?.type==='spelling'){
   const k=Object.keys(words).find(k=>words[k].includes(weak.key))
   return {title:'Review “'+weak.key+'” and its word set',go:()=>spellLearn(k)}
 }
 const n=weak?Number(weak.key.split(':')[0]):[2,6,9][level]
 return {title:weak?'Review '+weak.key.replace(':',' × ')+' with equal groups':'Explore the '+n+' times table',go:()=>learn(n)}
}
function startPractice(result){
 clearTimeout(lockTimer)
 activeDemo=result;data=result.data
 $('parent').textContent='Finish practice'
 bind('parent',async()=>{await saving;if(!failed||confirm('Some scores were not saved. Leave practice?'))location.reload()})
 document.querySelector('aside').innerHTML='<strong>'+aliases[result.alias]+'</strong> · Fictional practice · <span role="status" id="sync">Cloud ready</span>'
 setTimeout(()=>location.reload(),1200000)
 home()
}
function save(){
 if(!activeDemo||failed)return
 const snapshot=structuredClone(data)
 pending++;$('sync').textContent='Saving…'
 saving=saving.then(async()=>{
   if(failed)return
   const {id,token,rev}=activeDemo
   try{
     await call('family',{op:'save',id,token,rev,data:snapshot})
     activeDemo.rev++
     if(!--pending)$('sync').textContent='Saved'
   }catch{failed=true;$('sync').textContent='Sync stopped. New results stay here only. Ask a parent to reopen practice.'}
 })
}
function profilePicker(){
 const box=document.createElement('section')
 box.className='panel'
 const pick=suggest(data,activeDemo?.level||0)
 box.innerHTML='<strong>'+(activeDemo?aliases[activeDemo.alias]:'Guest practice')+'</strong><p>'+pick.title+'</p><button id="suggested">Try this next</button>'
 app.prepend(box);bind('suggested',pick.go)
}