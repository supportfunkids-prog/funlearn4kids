(()=>{
 const el=id=>document.getElementById(id)
 let pending=null
 const installed=()=>navigator.standalone||window.matchMedia('(display-mode: standalone)').matches
 const install=el('install')
 install.hidden=installed()
 window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault()
   pending=event
   install.hidden=installed()
 })
 window.addEventListener('appinstalled',()=>{pending=null;install.hidden=true})
 install.onclick=async()=>{
   if(!pending)return el('installHelp').showModal()
   const event=pending
   pending=null
   try{await event.prompt();await event.userChoice}
   catch{el('installHelp').showModal()}
 }
 el('dismissInstall').onclick=()=>el('installHelp').close()
 el('goLearn').onclick=home
 el('goSlate').onclick=()=>slate()
 el('goMemory').onclick=memory
 el('goStars').onclick=()=>{
   const n=stars(data)
   el('badgeList').innerHTML='<p>'+n+' stars this session</p>'+[0,5,15,30].map(v=>'<p>'+badge(v)+' · '+(n>=v?'Earned':(v-n)+' stars to go')+'</p>').join('')
   el('trophies').showModal()
 }
 el('dismissStars').onclick=()=>el('trophies').close()
 let ready=false
 function status(){
   el('network').textContent=!navigator.onLine?'Offline · Guest practice':ready?'Ready offline':'Preparing offline activities…'
 }
 window.addEventListener('online',status)
 window.addEventListener('offline',status)
 if('serviceWorker' in navigator){
   status()
   navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})
     .then(()=>navigator.serviceWorker.ready)
     .then(()=>{ready=true;status()})
     .catch(()=>{el('network').textContent='Offline setup unavailable. Try again online.'})
 }
})()
