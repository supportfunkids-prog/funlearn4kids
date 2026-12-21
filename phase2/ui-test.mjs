import {JSDOM} from 'jsdom'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const dom=new JSDOM(read('dist/index.html','utf8'),{runScripts:'outside-only',url:'https://funlearn4kids.pages.dev'})
const w=dom.window,d=w.document
w.scrollTo=()=>{}
w.structuredClone=structuredClone
const profile={alias:0,level:1,data:{trace:0,math:{},spelling:{},learned:[]},id:'test',rev:0,expires:Date.now()/1000+600}
const saved=[]
w.fetch=async (url,options)=>{
 const body=options.body&&JSON.parse(options.body)
 if(body?.op==='save')saved.push(body)
 return Response.json(body?.op==='list'?[profile]:{...profile,token:'demo'})
}
const guest=process.argv.includes('--guest')
const code=read('dist/app.js','utf8')
 w.Audio=class {play(){return Promise.resolve()}pause(){}}
w.eval(code+'\nwindow.earlyQuestions=earlyQuestions;window.guideFor=guideFor;window.readTrace=()=>data.trace;window.testC=()=>{idx=2;slate()};'+(guest?'':'\n'+read('phase2/panel.txt','utf8')))
const click=async selector=>{d.querySelector(selector).click();await new Promise(r=>setTimeout(r,20))}
if(!guest){
await click('#parent')
await click('#create')
assert.match(d.querySelector('#warning').textContent,/agree/)
await click('.launch')
await click('#suggested')
await click('#practice')
d.querySelector('#answer').value='0'
await click('#check')
assert.equal(saved.length,1)
assert.equal(Object.keys(saved[0].data.math).length,1)
assert.equal(d.querySelector('#sync').textContent,'Saved')
await click('#home')
assert.match(d.body.textContent,/Review/)
}else{
 assert.equal(d.querySelector('#parent'),null)
 assert.doesNotMatch(code,/fetch\(|localStorage|parent_sessions/)
}
for(const [i,ids] of [[0,['look','sound','pairs','trace']],[1,['count','add']],[2,['sub','divide','mental','english','dutch','spell']],[3,['grammar','pattern','story','fraction']]]){
 await click('#route'+i)
 for(const id of ids){
   if(id==='trace')continue
   await click('#'+id)
   if(id==='pairs'){await click('#card0');await click('#card1')}
   else if(id!=='spell'){await click('#opt0');assert.ok(!d.querySelector('#advance').hidden);await click('#advance')}
   await click('#home')
 }
}
if(guest){

 for(const id of ['look','sound','count','add','dutch']){
   d.querySelector(id==='sound'?'#route0':'#route1').click()
   d.querySelector('#'+id).click()
   for(let level=0;level<5;level++){
     const qs=w.earlyQuestions(id,level)
     assert.equal(qs.length,10)
     for(const q of qs)assert.equal(new Set(q.slice(1,4)).size,3)
     for(let q=1;q<=10;q++){
       assert.ok(d.body.textContent.includes('Level '+(level+1)+' of 5 · Question '+q+' of 10'))
       assert.ok(!d.querySelector('#more'))
       d.querySelector('#opt0').click()
       d.querySelector('#advance').click()
     }
     if(level<4)d.querySelector('#more').click()
     else assert.match(d.body.textContent,/All five levels complete/)
   }
   d.querySelector('.backHome').click()
 }
 d.querySelector('#route0').click()
 d.querySelector('#pairs').click()
 for(let n=2;n<=6;n++){
   assert.equal(d.querySelectorAll('.deck button').length,n*2)
   const buttons=[...d.querySelectorAll('.deck button')]
   const original=w.setTimeout
   w.setTimeout=fn=>fn()
   for(const a of buttons)for(const b of buttons)if(a!==b&&!a.disabled&&!b.disabled){a.click();b.click()}
   w.setTimeout=original
   assert.equal(d.querySelector('#again').hidden,false)
   if(n<6)d.querySelector('#more').click()
 }
 d.querySelector('.backHome').click()
 console.log('PASS: 250 early questions, five memory boards and home navigation')
}
// Check the actual slate controls using simulated pointer input.
w.HTMLCanvasElement.prototype.getContext=()=>({clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})
w.testC()
const canvas=d.querySelector('#canvas')
canvas.getBoundingClientRect=()=>({left:0,top:0,width:800,height:600})
canvas.setPointerCapture=()=>{}
function draw(lines){
 for(const line of lines){
   const event=([clientX,clientY])=>({clientX,clientY,pointerId:1})
   canvas.onpointerdown(event(line[0]))
   line.slice(1).forEach(pt=>canvas.onpointermove(event(pt)))
   canvas.onpointerup(event(line.at(-1)))
 }
}
const initial=w.readTrace()
for(const lines of [[],[[[450,100],[450,480]]],w.guideFor('D'),w.guideFor('O'),[[[303,124],[335,360]],[[308,114],[375,114],[420,158],[444,224],[444,280],[398,312],[350,324]]]]){
 draw(lines);await click('#done');await click('#next')
 assert.equal(d.querySelector('#next').disabled,true)
 assert.equal(w.readTrace(),initial)
}
draw(w.guideFor('C'));await click('#done')
assert.equal(w.readTrace(),initial+1)
assert.equal(d.querySelector('#next').disabled,false)
await click('#next')
assert.equal(d.querySelector('h2').textContent,'Practise D')
assert.equal(d.querySelector('#next').disabled,true)
dom.window.close()
console.log('PASS: dashboard, opt-in, practice, save and recommendations')