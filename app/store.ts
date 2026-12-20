import {get,put} from '@vercel/blob'
import {cookies} from 'next/headers'
import {validKey} from './auth'
import {type Product,type Site} from './content'
import {defaults} from './defaults'
export const answer=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export async function owner(_req?:Request){
 return validKey((await cookies()).get('__Host-listoriya')?.value||'')
}
export const writable=(req:Request)=>req.headers.get('x-listoria')==='edit'
type Row={id:string,data:string,rev:number}
async function records(){
 if(!process.env.BLOB_STORE_ID&&!process.env.BLOB_READ_WRITE_TOKEN)return {rows:[] as Row[],etag:''}
 const obj=await get('listoriya/cms.json',{access:'private',useCache:false})
 if(!obj)return {rows:[] as Row[],etag:''}
 if(obj.statusCode!==200)throw Error('Storage unavailable')
 return {rows:await new Response(obj.stream).json() as Row[],etag:obj.blob.etag}
}
export async function writeRecord(id:string,data:string,rev:number){
 const {rows,etag}=await records()
 if((rows.find(r=>r.id===id)?.rev||0)!==rev)return false
 const next=[{id,data,rev:rev+1},...rows.filter(r=>r.id!==id)]
 try{
 await put('listoriya/cms.json',JSON.stringify(next),{access:'private',contentType:'application/json',allowOverwrite:!!etag,ifMatch:etag||undefined,addRandomSuffix:false})
 return true
 }catch(e){if(e instanceof Error&&/precondition|already exists/i.test(e.message))return false;throw e}
}
export async function saveEvent(kind:'orders'|'messages',data:unknown){
 await put('listoriya/'+kind+'/'+crypto.randomUUID()+'.json',JSON.stringify({createdAt:new Date(),data}),{access:'private',contentType:'application/json',addRandomSuffix:false})
}
export async function readSite(admin=false):Promise<Site>{
 const {rows}=await records()
 const map=new Map<string,Product>()
 let blocks={...defaults},rev=0
 for(const r of rows){
 if(r.id==='home'){blocks={...blocks,...JSON.parse(r.data)};rev=r.rev}
 else map.set(r.id,{...JSON.parse(r.data),id:r.id,rev:r.rev})
 }
 // Replace stale built-in checkout copy saved by earlier CMS versions.
 for(const k of Object.keys(defaults)){
  if(!/^(about|payment|a0|terms|delivery|privacy|[a-z]+Answer\d+)$/.test(k))continue
  if((/резервн.{0,5} код|код[а]? восстановления|Забыли пароль/i.test(blocks[k])&&['accountAnswer0','accountAnswer1','privacy'].includes(k)))blocks[k]=defaults[k]
  if(/Ссылки по почте не отправляются|В кабинете бесплатные файлы|придумайте пароль и сохраните код|Укажите почту, код восстановления|Гостевые заказы туда|В разделе «Мои покупки» нажмите|Заказы, сделанные после входа, связаны с кабинетом|Истории покупок на сайте пока нет|Оформить заказ можно без регистрации|Для оформления заказа пароль не нужен|Проверьте папку «Загрузки». Если файла нет|пробн(ый|ые|ое|ого|ым|ом)|тестовом режиме|открыть первый лист|откройте фрагмент|списаний всё равно|тестовую почту/i.test(blocks[k]))blocks[k]=defaults[k]
 }
 const products=Array.from(map.values()).filter(b=>!b.id.startsWith('base')&&!['demo-5','demo-4','demo-12'].includes(b.id)&&(admin||b.state==='live'))
 return {products,blocks,rev,owner:admin}
}
