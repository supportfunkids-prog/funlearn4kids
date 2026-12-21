// Each pair is a point on a 0–9 grid. Spaces separate pen strokes.
const shapes={
 A:'094089 2666',B:'0900506173645404 54648587786909',C:'81603011030719396988',D:'090050718386785909',
 E:'80000989 0464',F:'800009 0464',G:'816030110307193969887555',H:'0009 8089 0484',I:'2060 4049 2969',
 J:'20808769492918',K:'0009 800489',L:'000989',M:'0900468089',N:'09008980',O:'306081838769391907031130',
 P:'0900607183746505',Q:'306081838769391907031130 5689',R:'0900607183746505 4589',S:'816020010314748688692908',
 T:'0080 4049',U:'00071939697880',V:'004980',W:'0029456980',X:'0089 8009',Y:'004580 4549',Z:'00800989',
 a:'75633314050719295978 7379',b:'0009 05143363748678592908',c:'74633314050719295978',d:'7079 75633314050719295978',
 e:'057574633314050719295978',f:'71402229 0353',g:'55534222130406173756 52584919',h:'0009 051433637479',
 i:'3031 3339',j:'5051 53583918',k:'0009 730679',l:'3039',m:'0309 0513334449 4563839499',n:'0309 051333637479',
 o:'336374767859291907051433',p:'0209 03122242535546361605',q:'5259 534222130406173756',r:'0309 06144363',
 s:'7463231404256678692908',t:'20283958 0353',u:'030719395978 7379',v:'033973',w:'0319456983',x:'0379 7309',
 y:'023762 62371909',z:'03730979',
 1:'124049 1979',2:'0211206071830989',3:'01804465768769491908',4:'6069 600686',5:'80000464758678692908',
 6:'7160301104071929597886653506',7:'008029',8:'452403012060818364451406081969887645',9:'837160201103152565838778692918',
 10:'011019 0929 60809197895947434160'
}
// Sample line segments independently of pointer event frequency.
function samples(lines){
 const out=[]
 for(const line of lines){
   if(line.length===1)out.push(line[0])
   for(let i=1;i<line.length;i++){
     const [x,y]=line[i-1],[u,v]=line[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/4))
     for(let j=0;j<=n;j++)out.push([x+(u-x)*j/n,y+(v-y)*j/n])
   }
 }
 return out
}
function guideFor(ch){
 const lines=shapes[ch].split(' ').map(s=>s.match(/../g).map(([x,y])=>[40*x,40*y]))
 const xs=lines.flat().map(p=>p[0]),dx=400-(Math.min(...xs)+Math.max(...xs))/2
 return lines.map(line=>line.map(([x,y])=>[x+dx,y+120]))
}
function matchesTrace(ch,lines,free){
 const target=samples(guideFor(ch)), ink=samples(lines)
 if(!ink.length||ink.length>5000)return false
 function bounds(points){
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(const [x,y] of points){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
   return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t}
 }
 const a=bounds(ink),b=bounds(target)
 if(a.h<80)return false
 const scale=free?b.h/a.h:1
 if(Math.abs(a.w*scale-b.w)>Math.max(58,b.w*.38)||Math.abs(a.h*scale-b.h)>76)return false
 const points=free?ink.map(([x,y])=>[(x-a.x)*scale+b.x,(y-a.y)*scale+b.y]):ink
 // A C must keep its mouth open, including when written without the guide.
 if((ch==='C'||ch==='c')&&points.some(([x,y])=>x>b.x+b.w*.12&&Math.abs(y-b.y)<b.h*.19))return false
 function close(from,to){
   let misses=0,total=0
   for(const [x,y] of from){
     let best=Infinity
     for(const [u,v] of to)best=Math.min(best,(x-u)**2+(y-v)**2)
     if(best>65**2)return false
     if(best>36**2)misses++
     total+=Math.sqrt(best)
   }
   return misses/from.length<.095&&total/from.length<23
 }
 return close(points,target)&&close(target,points)
}
function slate(step=-1){
 const guided=Number.isInteger(step)&&step>=0
 const course=[...'ABCDEFGHIJ',...'KLMNOPQRST',...'UVWXYZabcd',...'efghijklmn',...Array.from({length:10},(_,i)=>String(i+1))]
 silence()
 const chars=mode==='upper'?[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']:mode==='lower'?[...'abcdefghijklmnopqrstuvwxyz']:Array.from({length:10},(_,i)=>String(i+1))
 idx=(idx+chars.length)%chars.length
 const ch=guided?course[step]:chars[idx]
 show('<h1>My magic slate</h1><div class="actions"><button id="upper">ABC</button><button id="lower">abc</button><button id="num">123</button></div><section class="panel"><h2>Practise '+ch+'</h2><p>Trace the whole shape, then check it to unlock Next.</p><div class="slate"><canvas id="canvas" width="800" height="600" aria-label="Trace '+ch+'"></canvas></div><div class="actions"><button id="listen">🔊 Listen</button><button id="clear" class="secondary">Clear</button><button id="free" class="secondary">'+(free?'Show guide':'Try without guide')+'</button><button id="done">Check my writing</button></div><div class="feedback" id="feedback" role="status"></div><div class="actions"><button id="prev" class="secondary">Previous</button><button id="next" disabled>Next</button></div></section>')
 const c=$('canvas'),ctx=c.getContext('2d'),msg=$('feedback')
 let lines=[],pen=null,passed=false,retry=false,awarded=false
 function paint(line,width,color){
   ctx.beginPath();ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color
   ctx.moveTo(...line[0]);for(const pt of line)ctx.lineTo(...pt);ctx.stroke()
 }
 function clearSlate(){
   lines=[];passed=retry=false;pen=null
   ctx.clearRect(0,0,800,600)
   if(!free)for(const line of guideFor(ch))paint(line,50,'#d7d2ef')
   $('next').disabled=true;$('done').disabled=false
   msg.style.background='#eef4ff';msg.textContent='Try '+ch+'. Take your time.'
 }
 clearSlate()
 backHome()
 if(pathIndex===1||pathIndex===2){
   const path=document.createElement('button')
   path.className='secondary'
   path.textContent=guided?'Level '+(1+Math.floor(step/10))+' of 5 · '+(step%10+1)+' of 10 · Exit course':'Start 5 levels'
   path.onclick=()=>slate(guided?-1:0)
   $('num').after(path)
 }
 function point(e){const r=c.getBoundingClientRect();return [(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*600/r.height]}
 c.onpointerdown=e=>{
   if(pen!==null||passed)return
   if(retry)clearSlate()
   pen=e.pointerId;c.setPointerCapture(pen)
   lines.push([point(e)])
 }
 c.onpointermove=e=>{
   if(pen!==e.pointerId)return
   const line=lines.at(-1),p=point(e),q=line.at(-1)
   if(Math.hypot(q[0]-p[0],q[1]-p[1])<2)return
   paint([q,p],15,'#5145a6');line.push(p)
 }
 c.onpointerup=e=>{if(pen===e.pointerId){c.onpointermove(e);pen=null}}
 c.onpointercancel=c.onlostpointercapture=e=>{if(pen===e.pointerId)pen=null}
 bind('clear',clearSlate);bind('listen',()=>speak(ch))
 bind('free',()=>{free=!free;$('free').textContent=free?'Show guide':'Try without guide';clearSlate()})
 bind('done',()=>{
   if(pen!==null||passed)return
   if(!matchesTrace(ch,lines,free)){
     retry=true;msg.style.background='#fff0cc'
     msg.textContent='Try '+ch+' again. '+(ch.toLowerCase()==='c'?'Leave the right side open. ':'Follow the whole shape. ')+'Start drawing to try again.'
     return
   }
   passed=true;$('done').disabled=true;$('next').disabled=false
   msg.style.background='#e1f6e8';msg.textContent='You traced '+ch+'! Choose Next when you are ready.'
   if(!awarded){awarded=true;data.trace++;save()}
 })
 for(const [id,m] of [['upper','upper'],['lower','lower'],['num','number']])bind(id,()=>{mode=m;idx=0;free=false;slate()})
 $('prev').disabled=guided?step===0:idx===0
 bind('prev',()=>{if(guided)return slate(step-1);if(idx>0){idx--;slate()}})
 bind('next',()=>{if(!passed)return
   if(!guided){idx++;slate();return}
   if(step%10!==9)return slate(step+1)
   show('<section class="panel"><h1>⭐ '+(step===49?'All five levels complete!':'Level '+Math.ceil((step+1)/10)+' complete!')+'</h1><button id="more">'+(step===49?'Play again':'More → Level '+(Math.floor(step/10)+2))+'</button></section>')
   bind('more',()=>slate((step+1)%50));backHome()})
}