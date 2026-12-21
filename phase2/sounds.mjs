import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
// Public domain or CC0 except Mudchute cow 1 (CC BY-SA 3.0). Keep recordings unchanged.
const sources=[
 ['Sheep_bleat.ogg','Eviatar Bach'],['George_vuf_1996.ogg','Broadbeer'],
 ['Ducks_snatching.ogg','Bert76'],['Meow_of_a_pleading_cat.oga','Heismark'],
 ['Small_rooster_crowing.ogg','alys'],['Mudchute_cow_1.ogg','Secretlondon'],
 ['Phoenicurus_phoenicurus.ogg','Oona Räisänen'],['Laubfrosch_Balzruf.OGG','Rabe19']]
const audio={}
for(const [i,[name,by]] of sources.entries()){
 const hash=createHash('md5').update(name).digest('hex')
 const url='https://upload.wikimedia.org/wikipedia/commons/'+hash[0]+'/'+hash.slice(0,2)+'/'+name
 try{
  const response=await fetch(url,{headers:{'User-Agent':'FunKidsLessons/1.0 (https://github.com/supportfunkids-prog/funlearn4kids)'},signal:AbortSignal.timeout(6000)})
  if(!response.ok)throw Error(String(response.status))
  const bytes=Buffer.from(await response.arrayBuffer())
  if(bytes.length>800000||bytes.toString('ascii',0,4)!=='OggS')throw Error('invalid audio')
  const path='/animal-'+i+'.ogg'
  writeFileSync('dist'+path,bytes)
  audio[i]={path,by,name}
 }catch(e){console.log('Using local sound model for',name,e.message)}
}
console.log('Animal recordings bundled:',Object.keys(audio).length)
export default audio
