import panel from './panel.txt'
import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server'

const rp='funlearn4kids.pages.dev', origin='https://'+rp
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const cookie=(key,value,ttl)=>'__Host-'+key+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl
const deny=()=>Response.json({error:'Access denied'},{status:403})
const schema=[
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
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.origin!==origin)return new Response('Use the staging hostname',{status:403})
 let r
 try{
   if(url.pathname.startsWith('/api/'))r=await api(req,env.DB,url.pathname)
   else if(['GET','HEAD'].includes(req.method))r=await env.ASSETS.fetch(req)
   else r=deny()
 }catch{r=deny()}
 const out=new Response(r.body,r)
 out.headers.set('Cache-Control','private, no-store')
 out.headers.set('X-Robots-Tag','noindex, nofollow')
 out.headers.set('X-Content-Type-Options','nosniff')
 out.headers.set('Referrer-Policy','no-referrer')
 out.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 return out
}}
