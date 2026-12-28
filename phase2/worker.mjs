import panel from './panel.txt'
import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server'

const rp='funlearn4kids.pages.dev', origin='https://'+rp
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const cookie=(key,value,ttl)=>'__Host-'+key+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl
const deny=()=>Response.json({error:'Access denied'},{status:403})
const vocab=new Set('cat dog sun hat pen cup fish book tree milk apple house water happy school garden flower rabbit yellow window because beautiful different together elephant important friendship wonderful remember adventure'.split(' '))
const count=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000
function clean(d){
 if(!count(d.trace)||!Array.isArray(d.learned)||d.learned.length>12||!d.learned.every(n=>count(n)&&n>=1&&n<=12))throw Error()
 const out={trace:d.trace,learned:[...new Set(d.learned)],math:{},spelling:{}}
 for(const type of ['math','spelling']){
   for(const [k,r] of Object.entries(d[type])){
     if(type==='math'?!/^(?:[1-9]|1[0-2]):(?:[1-9]|1[0-2])$/.test(k):!vocab.has(k))throw Error()
     if(!count(r.correct)||!count(r.attempts)||r.correct>r.attempts)throw Error()
     out[type][k]={correct:r.correct,attempts:r.attempts}
   }
 }
 out.skills={}
 for(const [k,r] of Object.entries(d.skills||{})){
   if(!['look','sound','pairs','count','add','sub','divide','mental','english','dutch','pattern','grammar','fraction','story'].includes(k)||!count(r.correct)||!count(r.attempts)||r.correct>r.attempts)throw Error()
   out.skills[k]={correct:r.correct,attempts:r.attempts}
 }
 return JSON.stringify(out)
}
async function familyApi(req,sql,sid,now){
 const size=Number(req.headers.get('Content-Length'))
 if(!size||size>18000)return deny()
 const {op,id,alias,level,consent,token,rev,data}=await req.json()
 const ok=()=>Response.json({ok:true})
 const conflict=()=>Response.json({error:'Refresh required'},{status:409})
 if(op==='save'){
   if(typeof token!=='string'||token.length!==64||!count(rev))return deny()
   const r=await sql('UPDATE practice_profiles SET stats=?, rev=rev+1 WHERE id=? AND grant_hash=? AND grant_until>? AND expires>? AND rev=? AND owner IN (SELECT owner FROM parent_keys WHERE enabled=1)',clean(data),id,await hash(token),now,now,rev).run()
   return r.meta.changes?ok():conflict()
 }
 const auth=await sql('SELECT s.owner FROM parent_sessions s JOIN parent_keys k ON k.owner=s.owner WHERE s.sid=? AND s.expires>? AND k.enabled=1',sid,now).first()
 if(!auth)return deny()
 const owner=auth.owner
 await sql('DELETE FROM practice_profiles WHERE expires<=?',now).run()
 if(op==='list'){
   const {results}=await sql('SELECT id,alias,level,stats,rev,created,expires FROM practice_profiles WHERE owner=? ORDER BY created',owner).all()
   return Response.json(results.map(({stats,...p})=>({...p,data:JSON.parse(stats)})))
 }
 if(op==='erase'){
   await sql('DELETE FROM practice_profiles WHERE owner=?',owner).run()
   return ok()
 }
 if(op==='create'||op==='edit'){
   if(!Number.isInteger(alias)||alias<0||alias>7||![0,1,2].includes(level))return deny()
   if(op==='create'){
     if(consent!=='demo-v1')return deny()
     const r=await sql('INSERT OR IGNORE INTO practice_profiles(id,owner,alias,level,stats,created,expires) VALUES (?,?,?,?,?,?,?)',random(),owner,alias,level,clean({trace:0,learned:[],math:{},spelling:{}}),now,now+604800).run()
     return r.meta.changes?ok():conflict()
   }
 }
 if(typeof id!=='string'||!count(rev))return deny()
 const args=[owner,id,rev]
 if(op==='launch'){
   const secret=random()
   const profile=await sql('UPDATE practice_profiles SET grant_hash=?,grant_until=? WHERE owner=? AND id=? AND rev=? RETURNING alias,level,stats,rev,id',await hash(secret),now+1200,...args).first()
   if(!profile)return conflict()
   const ended=await sql('DELETE FROM parent_sessions WHERE sid=?',sid).run()
   if(!ended.meta.changes)return deny()
   const {stats,...fields}=profile
   return Response.json({...fields,data:JSON.parse(stats),token:secret},{headers:{'Set-Cookie':cookie('parent','',0)}})
 }
 const q={edit:'UPDATE OR IGNORE practice_profiles SET alias=?,level=?,grant_hash=NULL,rev=rev+1',remove:'DELETE FROM practice_profiles',reset:'UPDATE practice_profiles SET stats=?,grant_hash=NULL,rev=rev+1'}
 if(!Object.hasOwn(q,op))return deny()
 const extra=op==='edit'?[alias,level]:op==='reset'?[clean({trace:0,learned:[],math:{},spelling:{}})]:[]
 const r=await sql(q[op]+' WHERE owner=? AND id=? AND rev=?',...extra,...args).run()
 return r.meta.changes?ok():conflict()
}
const schema=[
 'CREATE TABLE IF NOT EXISTS practice_profiles (id TEXT PRIMARY KEY, owner TEXT NOT NULL, alias INTEGER NOT NULL, level INTEGER NOT NULL, stats TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, rev INTEGER DEFAULT 0, grant_hash TEXT, grant_until INTEGER, UNIQUE(owner,alias))',
 'CREATE TABLE IF NOT EXISTS parent_invites (ref TEXT PRIMARY KEY, expires INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS parent_keys (id TEXT PRIMARY KEY, pub TEXT NOT NULL, counter INTEGER NOT NULL, owner TEXT UNIQUE NOT NULL, enabled INTEGER NOT NULL DEFAULT 1)',
 'CREATE TABLE IF NOT EXISTS parent_sessions (sid TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS parent_flows (token TEXT PRIMARY KEY, challenge TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL, expires INTEGER NOT NULL)'
]
let ready=false
async function api(req,db,path){
 const post=req.method==='POST'
 if(post && (req.headers.get('Origin')!==origin || req.headers.get('Content-Type')!=='application/json' || req.headers.get('X-FunKids')!=='parent')) return deny()
 if(!post && req.method!=='GET') return new Response(null,{status:405})
 const sql=(q,...args)=>args.length?db.prepare(q).bind(...args):db.prepare(q)
 if(path==='/api/health') return Response.json({staging:true,database:await sql('SELECT 1 AS ready').first('ready')===1})
 const read=k=>(req.headers.get('Cookie')||'').split('; ').find(s=>s.startsWith('__Host-'+k+'='))?.split('=')[1]||''
 const now=Math.floor(Date.now()/1000)
 if(!ready){await db.batch(schema.map(q=>sql(q)));ready=true}
 if(path==='/api/family'&&post)return familyApi(req,sql,await hash(read('parent')),now)
 if(path==='/api/panel.js'||path==='/api/parent'||path==='/api/logout'){
   const sid=await hash(read('parent'))
   if(post && path==='/api/logout'){
     await sql('DELETE FROM parent_sessions WHERE sid=?',sid).run()
     return Response.json({ok:true},{headers:{'Set-Cookie':cookie('parent','',0)}})
   }
   if(post||path==='/api/logout')return deny()
   const row=await sql('SELECT s.expires FROM parent_sessions s JOIN parent_keys k ON k.owner=s.owner WHERE s.sid=? AND s.expires>? AND k.enabled=1',sid,now).first()
   if(row && path==='/api/panel.js')return new Response(panel,{headers:{'Content-Type':'text/javascript'}})
   return row?Response.json({role:'parent',expires:row.expires}):new Response(null,{status:401})
 }
 if(!post||!['/api/start','/api/finish'].includes(path))return new Response(null,{status:404})
 if(!req.headers.has('Content-Length')||Number(req.headers.get('Content-Length'))>24576)return deny()
 const input=await req.json()
 if(path==='/api/start'){
   const enroll=input.kind==='register'
   if(!enroll && input.kind!=='login')return deny()
   const ref=enroll?await hash(input.secret):''
   if(enroll && !await sql('SELECT ref FROM parent_invites WHERE ref=? AND expires>?',ref,now).first())return deny()
   const opts=enroll?await generateRegistrationOptions({rpID:rp,rpName:'FunKids staging',userName:'Parent '+ref.slice(0,8),userID:enc.encode(ref),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}}):await generateAuthenticationOptions({rpID:rp,userVerification:'required'})
   const token=random()
   const result=await db.batch([
     sql('DELETE FROM parent_flows WHERE expires<=?',now),
     sql('DELETE FROM parent_sessions WHERE expires<=?',now),
     sql('DELETE FROM parent_invites WHERE expires<=?',now),
     sql('INSERT INTO parent_flows SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM parent_flows)<100',await hash(token),opts.challenge,input.kind,ref,now+120)
   ])
   if(!result[3].meta.changes)return new Response(null,{status:429})
   return Response.json(opts,{headers:{'Set-Cookie':cookie('flow',token,120)}})
 }
 const flow=await sql('DELETE FROM parent_flows WHERE token=? AND expires>? RETURNING *',await hash(read('flow')),now).first()
 if(!flow)return deny()
 const args={response:input,expectedOrigin:origin,expectedRPID:rp,expectedChallenge:flow.challenge,requireUserVerification:true}
 if(flow.kind==='register'){
   const result=await verifyRegistrationResponse(args)
   if(!result.verified)return deny()
   const c=result.registrationInfo.credential
   const saved=await db.batch([
     sql('INSERT INTO parent_keys SELECT ?,?,?,ref,1 FROM parent_invites WHERE ref=? AND expires>?',c.id,JSON.stringify([...c.publicKey]),c.counter,flow.ref,now),
     sql('DELETE FROM parent_invites WHERE ref=?',flow.ref)
   ])
   return saved[0].meta.changes?Response.json({registered:true}):deny()
 }
 const key=await sql('SELECT * FROM parent_keys WHERE id=? AND enabled=1',input.id).first()
 if(!key)return deny()
 const result=await verifyAuthenticationResponse({...args,credential:{id:key.id,publicKey:Uint8Array.from(JSON.parse(key.pub)),counter:key.counter}})
 if(!result.verified)return deny()
 const token=random()
 const updated=await sql('UPDATE parent_keys SET counter=? WHERE id=? AND counter=? AND enabled=1',result.authenticationInfo.newCounter,key.id,key.counter).run()
 if(!updated.meta.changes)return deny()
 await sql('INSERT INTO parent_sessions VALUES(?,?,?)',await hash(token),key.owner,now+600).run()
 return Response.json({ok:true},{headers:{'Set-Cookie':cookie('parent',token,600)}})
}
export default {async fetch(req,env,ctx){
 const url=new URL(req.url)
 if(url.origin!==origin)return new Response('Use the staging hostname',{status:403})
 let r
 try{
   if(url.pathname.startsWith('/api/'))r=await api(req,env.DB,url.pathname)
   else if(['GET','HEAD'].includes(req.method))r=await env.ASSETS.fetch(req)
   else r=deny()
 }catch{r=deny()}
 if(ctx && req.method==='GET' && url.pathname==='/' && r.ok && req.headers.get('Sec-Fetch-Dest')==='document'){
   ctx.waitUntil(env.DB.batch([
     env.DB.prepare('CREATE TABLE IF NOT EXISTS daily_views(day TEXT PRIMARY KEY, views INTEGER NOT NULL)'),
     env.DB.prepare("INSERT INTO daily_views VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET views=views+1"),
     env.DB.prepare("DELETE FROM daily_views WHERE day<date('now','-29 days')")
   ]).catch(()=>{}))
 }
 // Network document requests only. Never store visitor or learner identifiers.
 if(ctx && req.method==='GET' && url.pathname==='/play/' && r.ok && req.headers.get('Sec-Fetch-Dest')==='document' && r.headers.get('Content-Type')?.includes('text/html')){
   ctx.waitUntil(env.DB.batch([
     env.DB.prepare('CREATE TABLE IF NOT EXISTS guest_daily_views(day TEXT PRIMARY KEY, views INTEGER NOT NULL)'),
     env.DB.prepare("INSERT INTO guest_daily_views VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET views=views+1"),
     env.DB.prepare("DELETE FROM guest_daily_views WHERE day<date('now','-29 days')")
   ]).catch(()=>{}))
 }
 const out=new Response(r.body,r)
 out.headers.set('Cache-Control','private, no-store')
 out.headers.set('X-Robots-Tag','noindex, nofollow')
 out.headers.set('X-Content-Type-Options','nosniff')
 out.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()')
 out.headers.set('Referrer-Policy','no-referrer')
 out.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 return out
}}
