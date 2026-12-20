window.renderParent=async function(ticket){
 const profiles=await call('family',{op:'list'})
 if(ticket!==view)return
 const today=new Date().toLocaleDateString()
 const options=(list,i)=>list.map((v,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+v+'</option>').join('')
 const fields=(a,l)=>'<label>Avatar and nickname <select class="alias">'+options(aliases,a)+'</select></label> <label>Starting level <select class="level">'+options(levels,l)+'</select></label>'
 show('<h1>Family practice</h1><p>Choose a fictional learner. Starting practice signs you out and gives this tab 20 minutes to save work for that learner. Starting again on another device stops the previous tab from saving.</p><div role="alert" id="warning"></div><button id="print" class="secondary">Print weekly reports</button><div id="cards"></div><section class="panel"><h2>Add a demo learner</h2><p>For adult testing only. Use invented results. We save the avatar, level, dates, completed tables, tracing count and scores by question or activity in the EU staging database. Typed answers and drawings stay on this device. Profiles expire after seven days and are removed on the next family visit. You can export or delete them below.</p><div class="actions">'+fields(aliases.findIndex((a,i)=>!profiles.some(p=>p.alias===i)),0)+'</div><p><label><input type="checkbox" id="agree"> I agree to save this fictional profile and its practice results for testing.</label></p><button id="create">Add demo learner</button></section><div class="actions"><button id="export" class="secondary">Export family data</button><button id="erase" class="secondary">Withdraw and delete all demo profiles</button></div>')
 async function run(body){
   try{
     const result=await call('family',body)
     if(body.op==='launch'){
       if(view!==ticket)return location.reload()
       channel?.postMessage('lock')
       startPractice(result)
     }else if(view===ticket)await parent()
   }catch(e){
     if(view!==ticket)return
     if(e.message==='403')return location.reload()
     $('warning').textContent='Change not saved. Choose an unused nickname or reopen Parent corner to load the latest results.'
     window.scrollTo(0,0)
   }
 }
 const read=el=>({alias:+el.querySelector('.alias').value,level:+el.querySelector('.level').value})
 bind('print',()=>window.print())
 for(const p of profiles){
   const el=document.createElement('section')
   el.className='panel'
   const metric=(type,title)=>{
     const rows=Object.values(p.data[type]),sum=k=>rows.reduce((n,r)=>n+r[k],0)
     const n=sum('attempts'),c=sum('correct')
     return '<div><strong>'+title+'</strong><p>'+(n?c+' of '+n+' correct · '+Math.round(100*c/n)+'%':'Ready to start')+'</p><progress aria-label="'+title+' accuracy" value="'+c+'" max="'+(n||1)+'"></progress></div>'
   }
   el.innerHTML='<h2>'+aliases[p.alias]+'</h2><p>'+levels[p.level]+' · Expires '+new Date(p.expires*1000).toLocaleDateString()+'</p><div class="grid">'+metric('math','Maths')+metric('spelling','Spelling')+'<div><strong>Slate</strong><p>'+p.data.trace+' drawings completed</p></div></div><p>Next practice · '+suggest(p.data,p.level).title+'</p><button class="launch">Start practice</button><details><summary>Manage learner</summary><div class="actions">'+fields(p.alias,p.level)+'<button class="edit">Save changes</button><button class="reset secondary">Clear scores</button><button class="remove secondary">Delete learner</button></div></details>'
   const section=document.createElement('section')
   section.className='report'
   const rows=Object.entries(p.data.skills||{}).map(([id,r])=>'<p>'+catalog[id][1]+' · '+r.correct+' / '+r.attempts+' correct</p>').join('')
   section.innerHTML='<strong>Weekly report · '+badge(stars(p.data))+'</strong><p>'+new Date((p.created||p.expires-604800)*1000).toLocaleDateString()+' – '+today+' · '+stars(p.data)+' stars</p>'+rows+'<p>Completed tables · '+(p.data.learned.join(', ')||'None yet')+'</p><p>Try together · '+suggest(p.data,p.level).title+'</p>'
   el.querySelector('.launch').before(section)
   $('cards').append(el)
   for(const op of ['launch','edit','reset','remove'])el.querySelector('.'+op).onclick=()=>{
     if(['remove','reset'].includes(op)&&!confirm((op==='remove'?'Delete this demo profile and its results':'Clear all scores')+' for '+aliases[p.alias]+'?'))return
     run({op,id:p.id,rev:p.rev,...read(el)})
   }
 }
 bind('create',()=>{
   if(!$('agree').checked){$('agree').focus();$('warning').textContent='Please agree before saving a fictional profile.';return}
   run({op:'create',consent:'demo-v1',...read($('create').closest('section'))})
 })
 bind('erase',()=>{if(confirm('Delete all demo learners and scores for this account? Your parent passkey will stay active.'))run({op:'erase'})})
 bind('export',()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(profiles.map(({id,alias,level,...rest})=>({...rest,nickname:aliases[alias],level:levels[level]})),null,2)],{type:'application/json'}))
   a.download='FunKids-demo.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 })
}