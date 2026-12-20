import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
const DB={prepare(q){let a=[];const s=db.prepare(q);return {bind(...b){a=b;return this},all(){return {results:s.all(...a)}},first(k){const r=s.get(...a);return k?r[k]:r},run(){return {meta:s.run(...a)}}}},batch(ss){return ss.map(s=>s.run())}}
const source=readFileSync('phase2/worker.mjs','utf8').split('\n').slice(2).join('\n')
writeFileSync('mock.mjs',`const panel="demo",generateRegistrationOptions=generate,generateAuthenticationOptions=generate
function generate(){return {challenge:"test"}}
const verifyRegistrationResponse=async()=>({verified:true,registrationInfo:{credential:{id:"abc",publicKey:[1],counter:0}}})
const verifyAuthenticationResponse=async()=>({verified:true,authenticationInfo:{newCounter:1}})
`+source)
const w=(await import('../mock.mjs')).default
const origin='https://funlearn4kids.pages.dev'
let cookie=''
async function check(path,status,data,from=origin){
 const body=JSON.stringify(data)
 const res=await w.fetch(new Request(origin+'/api/'+path,{method:data?'POST':'GET',body,headers:{cookie,origin:from,'Content-Type':'application/json','X-FunKids':'parent','Content-Length':String(body?.length||0)}}),{DB})
 assert.equal(res.status,status,path)
 return res.headers.get('Set-Cookie')?.split(';')[0]
}
await check('parent',401);await check('panel.js',401)
const req={kind:'register',secret:'test'}
await check('start',403,req)
const ref=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('test'))).toString('hex')
db.prepare("INSERT INTO parent_invites VALUES (?,unixepoch()+600)").run(ref)
cookie=await check('start',200,req)
await check('finish',200,{})
await check('finish',403,{})
await check('start',403,req)
cookie=await check('start',200,{kind:'login'})
const session=await check('finish',200,{id:'abc'})
await check('finish',403,{id:'abc'})
cookie=session
await check('panel.js',200)
await check('logout',403,{},'https://example.org')
db.exec('UPDATE parent_keys SET enabled=0')
await check('parent',401)
db.exec('UPDATE parent_keys SET enabled=1;UPDATE parent_sessions SET expires=0')
await check('parent',401)
db.exec('UPDATE parent_sessions SET expires=unixepoch()+60')
await check('parent',200)
await check('logout',200,{})
await check('parent',401)
const family=async (op,status=200,extra={})=>{
 const body=JSON.stringify({op,...extra})
 const r=await w.fetch(new Request(origin+'/api/family',{method:'POST',body,headers:{cookie,origin,'Content-Type':'application/json','Content-Length':String(body.length),'X-FunKids':'parent'}}),{DB})
 assert.equal(r.status,status,op)
 if(status===200)return r.json()
}
await family('list',403)
import {createHash} from 'node:crypto'
function signin(name){
 const sid=crypto.randomUUID()
 const digest=createHash('sha256').update(sid).digest('hex')
 db.prepare('INSERT OR IGNORE INTO parent_keys VALUES(?,?,0,?,1)').run(name,'[]',name)
 db.prepare('INSERT INTO parent_sessions VALUES(?,?,unixepoch()+600)').run(digest,name)
 cookie='__Host-parent='+sid
 return cookie
}
const a=signin('familyA'),fields={alias:1,level:0}
await family('create',403,fields)
fields.consent='demo-v1'
await family('create',200,fields)
await family('create',409,fields)
await family('create',403,{...fields,alias:'real name'})
const [one]=await family('list')
const b=signin('familyB')
assert.deepEqual(await family('list'),[])
for(const op of ['remove','edit','reset','launch'])await family(op,409,one)
await family('create',200,fields)
const [two]=await family('list')
cookie=a
const practice=await family('launch',200,one)
await family('list',403)
await family('save',409,{...practice,id:two.id})
await family('save',403,{...practice,data:{...practice.data,spelling:{unknown:{correct:0,attempts:1}}}})
await family('save',403,{...practice,data:{...practice.data,skills:{arbitrary:{correct:1,attempts:1}}}})
practice.data.skills={dutch:{attempts:2,correct:1}}
practice.data.math['6:4']={correct:0,attempts:1}
await family('save',200,practice)
await family('save',409,practice)
signin('familyA')
const [fresh]=await family('list')
assert.deepEqual(fresh.data,practice.data)
const next=await family('launch',200,fresh)
await family('save',409,{...practice,rev:1})
await family('save',200,next)
signin('familyA')
await family('reset',200,(await family('list'))[0])
await family('edit',200,{...(await family('list'))[0],alias:3})
assert.equal((await family('list'))[0].alias,3)
await family('erase')
assert.deepEqual(await family('list'),[])
cookie=b
assert.deepEqual(await family('list'),[two])
await family('remove',200,two)
assert.deepEqual(await family('list'),[])
console.log('PASS: authentication, isolation, resume, replacement, privacy, deletion')
