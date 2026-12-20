import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
const DB={prepare(q){let a=[];const s=db.prepare(q);return {bind(...b){a=b;return this},first(k){const r=s.get(...a);return k?r[k]:r},run(){return {meta:s.run(...a)}}}},batch(ss){return ss.map(s=>s.run())}}
const source=readFileSync('phase2/worker.mjs','utf8').split('\n').slice(2).join('\n')
writeFileSync('mock.mjs',`const panel="demo",generateRegistrationOptions=generate,generateAuthenticationOptions=generate
function generate(){return {challenge:"test"}}
const verifyRegistrationResponse=async()=>({verified:true,registrationInfo:{credential:{id:"abc",publicKey:[1],counter:0}}})
const verifyAuthenticationResponse=async()=>({verified:true,authenticationInfo:{newCounter:1}})
`+source)
const w=(await import('./mock.mjs')).default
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
console.log('PASS')
