const animals=['🐑 Sheep','🐕 Dog','🦆 Duck','🐈 Cat','🐓 Rooster','🐄 Cow','🐦 Bird','🐸 Frog','🐝 Bee','🐍 Snake']
const calls=['Baa','Woof','Quack','Meow','Cock-a-doodle-doo','Moo','Chirp','Ribbit','Buzz','Hiss']
let playing=null,voice=null,audioCtx=null
function silence(){
 if(playing){playing.pause();playing=null}
 if(voice){voice.stop();voice=null}
 if('speechSynthesis' in window)speechSynthesis.cancel()
}
function animalCall(i){
 silence()
 const hint=$('soundHint')
 const WebAudio=window.AudioContext||window.webkitAudioContext
 if(WebAudio)try{audioCtx??=new WebAudio();audioCtx.resume().catch(()=>{})}catch{}
 function model(){
   if(!audioCtx){if(hint)hint.textContent=calls[i]+'!';return}
   const [base,duration,pulses,noise]=[[245,.83,1,.05],[176,.62,2,.28],[320,.85,3,.18],[485,.94,1,.03],[500,1.8,4,.09],[117,1.4,1,.02],[2100,.93,3,.015],[112,.87,2,.12],[187,1.1,1,.12],[900,1.1,1,1]][i]
   const rate=audioCtx.sampleRate,buffer=audioCtx.createBuffer(1,Math.floor(rate*duration),rate),out=buffer.getChannelData(0)
   let phase=0,prev=0
   for(let j=0;j<out.length;j++){
    const t=j/rate,u=t/duration*pulses%1,n=Math.random()*2-1
    const f=base*(1+.06*Math.sin(t*46)+(i===3?.6*Math.sin(Math.PI*u)-.38*u:i===6?.35*Math.sin(5*u):i===8?.09*Math.sin(t*12):.32*Math.sin(Math.PI*u)-.17*u))
    phase+=2*Math.PI*f/rate
    const tone=Math.sin(phase)+.43*Math.sin(phase*2)+.32*Math.sin(phase*3)+.19*Math.sin(phase*5)
    out[j]=.22*Math.pow(Math.sin(Math.PI*u),.58)*((1-noise)*tone+noise*(n-prev))
    prev=n
   }
   voice=audioCtx.createBufferSource();voice.buffer=buffer;voice.connect(audioCtx.destination);voice.start()
 }
 if(!recordings[i]||!window.Audio)return model()
 const a=new Audio(recordings[i].path);playing=a;a.volume=.78
 const fallback=()=>{if(playing===a){playing=null;model()}}
 a.onerror=fallback
 a.play()?.catch(fallback)
 setTimeout(()=>{if(playing===a){a.pause();playing=null}},3900)
}
const paints={red:'#e43737',blue:'#1479da',yellow:'#ffd332',green:'#26a359',orange:'#ff8127',purple:'#8846d0',pink:'#f166a3',brown:'#925439',black:'#22252d',grey:'#929aa6'}
const forms={circle:'<circle cx="50" cy="50" r="44"/>',square:'<rect x="8" y="8" width="84" height="84" rx="4"/>',triangle:'<path d="M50 6L96 91H4Z"/>',star:'<path d="M50 3L63 35L97 37L71 59L80 94L50 74L20 94L29 59L3 37L37 35Z"/>',diamond:'<path d="M50 4L94 50L50 96L6 50Z"/>'}
const dutchLevels=[
 'de fiets:bicycle|de appel:apple|het huis:house|de hond:dog|de kat:cat|de vis:fish|de bal:ball|de zon:sun|de maan:moon|het boek:book',
 'rood:red|geel:yellow|blauw:blue|groen:green|oranje:orange|paars:purple|wit:white|zwart:black|roze:pink|bruin:brown',
 'de hand:hand|de neus:nose|het oor:ear|het oog:eye|de voet:foot|de mond:mouth|de arm:arm|het hoofd:head|het been:leg|de buik:tummy',
 'het brood:bread|de melk:milk|de kaas:cheese|de peer:pear|het ei:egg|het water:water|de banaan:banana|de wortel:carrot|de soep:soup|de aardbei:strawberry',
 'goedemorgen:good morning|dank je wel:thank you|tot morgen:see you tomorrow|welterusten:good night|kom hier:come here|ga zitten:sit down|kijk eens:look|goed gedaan:well done|tot ziens:goodbye|hoe gaat het:how are you'
]
function earlyQuestions(id,level){
 const ten=Array.from({length:10},(_,i)=>i)
 const pick=(list,index)=>[list[index],...shuffle(list.filter((_,k)=>k!==index)).slice(0,2)]
 return shuffle(ten).map(i=>{
   if(id==='look'){
     const colors=Object.keys(paints),shapes=Object.keys(forms)
     const shape=shapes[(level+i)%5],color=colors[i],alt=colors[(i+1+level)%10],other=shapes[(i+level+1)%5]
     const right=color+' '+shape
     return ['Find the '+right,right,(level===0?'':color+' ')+(level===0?alt+' '+other:other),colors[(i+6)%10]+' '+shape]
   }
   if(id==='sound'){
     const choices=level<2?pick(animals,i):[animals[i],animals[(i+level)%10],animals[(i+level+3)%10]]
     return ['Who makes this sound?',...choices]
   }
   if(id==='dutch'){
     const pairs=dutchLevels[level].split('|').map(v=>v.split(':'))
     return [pairs[i][0],...pick(pairs.map(v=>v[1]),i)]
   }
   const a=1+i%5+level,b=1+Math.floor(i/5)+level
   const n=id==='count'?1+i+level*2:a+b
   const icons=['🍎','🍓','🐥','🌷','🐠']
   return [id==='count'?'How many can you see?':a+' + '+b,String(n),String(n+1+rand(0,1)),String(n===1?4:n-1),'Count each picture once.',id==='count'?Array.from({length:n},(_,j)=>icons[(level+i)%5]+((j+1)%5?' ':'<br>')).join(''):dots(a)+'<br><em>'+dots(b)+'</em>']
 })
}
function picture(id,v){
 if(id==='sound')return '<span aria-hidden="true">'+v.split(' ')[0]+'</span>'
 if(id!=='look')return v
 const [color,shape]=v.split(' ')
 return '<svg viewBox="0 0 100 100" aria-hidden="true" fill="'+paints[color]+'" stroke="#223347" stroke-width="3" stroke-linejoin="round">'+forms[shape]+'</svg>'
}
function backHome(){
 const b=document.createElement('button');b.className='secondary backHome';b.textContent='← Back to home'
 b.onclick=()=>{silence();home()};app.append(b)
}
