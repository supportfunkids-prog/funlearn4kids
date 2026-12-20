let proof, lockTimer, view=0
async function call(path,body){
 const res=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json','X-FunKids':'parent'},body:JSON.stringify(body)}:{cache:'no-store'})
 if(!res.ok)throw Error(String(res.status))
 return res.json()
}
async function parent(){
 const ticket=++view
 clearTimeout(lockTimer)
 show('<section class="panel"><h1>Parent corner</h1><p>Checking access…</p></section>')
 try{
   const session=await call('parent')
   if(ticket!==view)return
   if(!window.renderParent)await new Promise((resolve,reject)=>{
     const script=document.createElement('script')
     script.src='/api/panel.js'
     script.onload=resolve;script.onerror=reject;document.head.append(script)
   })
   if(ticket!==view)return
   await window.renderParent(ticket)
   if(ticket!==view)return
   const out=document.createElement('button')
   out.textContent='Sign out';out.id='signOut';app.prepend(out)
   out.onclick=async()=>{
     out.disabled=true
     try{await call('logout',{});channel?.postMessage('lock');location.reload()}
     catch{out.disabled=false;out.textContent='Sign out failed · Retry'}
   }
   lockTimer=setTimeout(()=>{location.reload()},Math.max(0,Math.min(600000,session.expires*1000-Date.now()+500)))
 }catch(e){
   if(ticket!==view)return
   show('<section class="panel"><h1>Parent corner</h1><p>Adults only. Use your own device and keep its screen lock private. Sign out before sharing it. Signing out clears demo progress.</p><div class="actions"><button id="login">Sign in with a passkey</button><button class="secondary" id="invite">Set up parent access</button></div><p role="status" id="notice"></p><div id="approval"></div></section>')
   const notice=document.getElementById('notice')
   async function run(kind){
     if(!window.PublicKeyCredential?.parseRequestOptionsFromJSON){notice.textContent='Use a recent browser with passkey support.';return}
     try{
       notice.textContent='Waiting for verification…'
       const options=await call('start',{kind,secret:kind==='register'?proof:undefined})
       const key=kind==='register'?await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(options)}):await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(options)})
       const result=await call('finish',key.toJSON())
       if(result.registered){proof=null;document.getElementById('approval').replaceChildren();notice.textContent='Passkey saved. Sign in with your new passkey.'}
       else {channel?.postMessage('lock');await parent()}
     }catch(err){notice.textContent=kind==='register'&&err.message==='403'?'Approval missing or expired. Check the reference with the site owner.':'Verification incomplete. Please try again with an approved passkey.'}
   }
   bind('login',()=>run('login'))
   bind('invite',async()=>{
     proof ||= crypto.randomUUID()+crypto.randomUUID()
     const ref=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proof))),x=>x.toString(16).padStart(2,'0')).join('')
     document.getElementById('approval').innerHTML='<h2>One-time approval</h2><p>Send this public reference to the site owner. Keep this tab open without refreshing. After approval, create your passkey within 10 minutes.</p><p style="overflow-wrap:anywhere"><code>'+ref+'</code></p><button id="register">Create approved passkey</button>'
     bind('register',()=>run('register'))
   })
 }
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
