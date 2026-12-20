import {writeRecord} from '../../store'
import {head} from '@vercel/blob'
import {answer,owner,readSite,writable} from '../../store'
import {defaults} from '../../defaults'
import {options} from '../../books'
import {originals} from '../../content'
export const dynamic='force-dynamic'
export async function GET(req:Request){
 const admin=await owner(req)
 if(new URL(req.url).searchParams.has('edit')){
  if(!admin)return answer({error:'Доступ только для владельца'},403)
  return answer(await readSite(true))
 }
 const site=await readSite()
 return answer({...site,owner:admin,products:site.products.map(b=>!admin&&b.price>0&&b.pdf.startsWith('/api/')?{...b,pdf:''}:b)})
}
const valid=async(x:string,kind:string,base?:string)=>{
 if(x===''||x===base)return true
 if(typeof x!=='string'||!x.startsWith('/api/media?key='+kind+'-')||!/^\/api\/media\?key=(cover|sample|pdf)-[0-9a-f-]{36}$/.test(x))return false
 try{await head('listoriya/media/'+x.split('=')[1]);return true}catch{return false}
}
export async function POST(req:Request){
 if(!writable(req)||!await owner(req))return answer({error:'Нет доступа'},403)
 const body=await req.json().catch(()=>null) as (import("../../content").Product & {blocks:Record<string,string>})|null
 const bad=(error:string)=>answer({error},400)
 if(!body||!Number.isSafeInteger(body.rev)||body.rev<0||typeof body.id!=='string')return bad('Некорректная запись')
 const {id,rev}=body
 let data:Record<string,unknown>={}
 if(id==='home'){
  for(const k of Object.keys(defaults)){
   const v=body.blocks?.[k]
   if(typeof v!=='string'||v.length>3000)return bad('Проверьте текст блока')
   if(k.startsWith('image')||k==='freePdf'){
    if(!await valid(v,k==='freePdf'?'sample':'cover',defaults[k]))return bad('Не удалось найти файл')
   }else if(!v.trim())return bad('Заполните текстовые поля')
   data[k]=v
  }
 }else{
  const base=originals.find(b=>b.id===id)
  if(!base&&!/^[a-f0-9-]{36}$/.test(id))return bad('Неизвестный материал')
  const {name,desc,price,pages,state,cover,pdf,sample,tags}=body
  if(typeof name!=='string'||!name.trim()||name.length>120||typeof desc!=='string'||desc.length>5000||!['live','draft','deleted'].includes(state)||!Number.isInteger(price)||price<0||price>999999||!Number.isInteger(pages)||pages<1||pages>9999)return bad('Проверьте название, цену и число страниц')
  if(!Array.isArray(tags)||tags.length!==options.length||!options.every((g,i)=>Array.isArray(tags[i])&&tags[i].every((v:string)=>g.includes(v))))return bad('Проверьте категории')
  if(state==='live'&&price>0&&base&&pdf===base.pdf)return bad('Для платного материала загрузите отдельный закрытый PDF.')
  if(state==='live'&&(!cover||!pdf||!desc.trim()||[0,1,4].some(i=>!tags[i].length)))return bad('Для публикации нужны обложка, PDF, описание, возраст, направление и формат')
  if(!(await valid(cover,'cover',base?.cover)&&await valid(pdf,'pdf',base?.pdf)&&await valid(sample,'sample',base?.sample)))return bad('Загрузите файлы заново')
  data={name:name.trim(),desc,price,pages,state,cover,pdf,sample,tags:options.map((g,i)=>i===6?[g[0]]:g.filter(t=>tags[i].includes(t)))}
 }
 const json=JSON.stringify(data)
 const changed=await writeRecord(id,json,rev)
 if(!changed)return answer({error:'Эта запись изменилась в другой вкладке. Обновите страницу.'},409)
 return answer(await readSite(true))
}
