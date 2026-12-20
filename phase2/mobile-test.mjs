import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {JSDOM} from 'jsdom'
import vm from 'node:vm'
const get=f=>read('dist/'+f,'utf8')
const url='https://funkids-play.pages.dev/'
const dom=new JSDOM(get('index.html'),{url,runScripts:'outside-only'})
const w=dom.window,d=w.document
w.matchMedia=()=>({matches:false})
w.scrollTo=()=>{}
w.eval(get('app.js')+';\n'+get('mobile.js'))
assert.ok(d.querySelector('#install'))
assert.equal(d.querySelector('#parent'),null)
let prompt=false
const event=new w.Event('beforeinstallprompt',{cancelable:true})
event.prompt=()=>{prompt=true}
w.dispatchEvent(event)
d.querySelector('#install').click()
assert.ok(prompt)
d.querySelector('#goMemory').click()
assert.ok(d.querySelector('#card0'))
d.querySelector('#goLearn').click()
assert.ok(d.querySelector('#route2'))
dom.window.close()
const handlers={},files=new Map(),deleted=[]
const self={location:new URL(url),addEventListener:(k,fn)=>handlers[k]=fn,skipWaiting(){},clients:{claim(){}}}
const cache={addAll:rs=>rs.forEach(r=>{const path=new URL(r.url).pathname;files.set(path,read('dist'+(path==='/'?'/index.html':path)))}),match:k=>files.get(k)}
vm.runInNewContext(get('sw.js'),{self,URL,Request,caches:{open:()=>cache,keys:()=>['funkids-play-old','unrelated'],delete:k=>deleted.push(k)},fetch(){throw Error('Network disabled')}})
let result
for(const name of ['install','activate']){handlers[name]({waitUntil:r=>result=r});await result}
assert.deepEqual(deleted,['funkids-play-old'])
for(const path of ['/','/app.js','/mobile.js','/hills.svg','/manifest.webmanifest','/icon-192.png','/icon-512.png']){
 result=null
 handlers.fetch({request:new Request(new URL(path,url)),respondWith:r=>result=r})
 assert.ok((await result).length>0)
}
handlers.fetch({request:new Request(url+'api/parent'),respondWith:()=>assert.fail()})
console.log('PASS: install prompt, mobile shortcuts, offline guest shell, cache isolation')
