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
w.eval(code+(guest?'':'\n'+read('phase2/panel.txt','utf8')))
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
dom.window.close()
console.log('PASS: dashboard, opt-in, practice, save and recommendations')