// Cache only fixed public resources. Never cache requests with user input.
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(version)
   await cache.addAll(files.map(path=>new Request(new URL(path,self.location.origin),{cache:'reload'})))
   await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   for(const key of await caches.keys())if(key.startsWith('funkids-play-')&&key!==version)await caches.delete(key)
   await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==self.location.origin||!files.includes(url.pathname))return
 event.respondWith((async()=>{
   const cache=await caches.open(version)
   const hit=await cache.match(url.pathname)
   return hit||fetch(request)
 })())
})
