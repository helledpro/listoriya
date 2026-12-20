import {get,put,del} from '@vercel/blob'
import {answer,owner,readSite,writable} from '../../store'
export const dynamic='force-dynamic'
export async function POST(req:Request){
 if(!writable(req)||!await owner(req))return answer({error:'Нет доступа'},403)
 const kind=new URL(req.url).searchParams.get('kind')||''
 const max=(kind==='cover'?5:64)*1024*1024
 if(!['cover','pdf','sample'].includes(kind)||Number(req.headers.get('content-length'))>max)return answer({error:'Недопустимый размер файла'},400)
 let file=await req.arrayBuffer()
 const params=new URL(req.url).searchParams
 if(params.has('upload')){
  const id=params.get('upload')||'',part=Number(params.get('part')),count=Number(params.get('count'))
  if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isInteger(part)||!Number.isInteger(count)||part<0||part>=count||count<2||count>Math.ceil(max/3145728)||file.byteLength>3145728)return answer({error:'Неверная часть файла'},400)
  const keys=Array.from({length:count},(_,i)=>'listoriya/temp/'+id+'-'+i)
  await put(keys[part],file,{access:'private',addRandomSuffix:false,ttlDays:1})
  if(part<count-1)return answer({ok:true})
  const chunks=await Promise.all(keys.map(async path=>{
   const chunk=await get(path,{access:'private',useCache:false})
   if(!chunk||chunk.statusCode!==200)throw Error('Missing chunk')
   return await new Response(chunk.stream).arrayBuffer()
  }))
  file=await new Blob(chunks).arrayBuffer()
  await del(keys)
 }
 if(file.byteLength>max||file.byteLength<12)return answer({error:'Проверьте размер файла'},400)
 const bytes=new Uint8Array(file,0,12),sig=String.fromCharCode(...bytes)
 const mime=kind==='cover'?(sig.startsWith('\x89PNG\r\n\x1a\n')?'image/png':sig.startsWith('\xff\xd8\xff')?'image/jpeg':sig.startsWith('RIFF')&&sig.endsWith('WEBP')?'image/webp':''):sig.startsWith('%PDF-')?'application/pdf':''
 if(!mime)return answer({error:'Неверный формат файла'},400)
 const key=kind+'-'+crypto.randomUUID()
 await put('listoriya/media/'+key,file,{access:'private',contentType:mime,addRandomSuffix:false})
 return answer({url:'/api/media?key='+key})
}
export async function GET(req:Request){
 const key=new URL(req.url).searchParams.get('key')||''
 const missing=()=>new Response(null,{status:404})
 if(!/^(cover|sample|pdf)-[a-f0-9-]{36}$/.test(key))return missing()
 if(!await owner(req)){
  const site=await readSite(),url='/api/media?key='+key
  if(!site.products.some(b=>b.cover===url||b.sample===url||(b.price===0&&b.pdf===url))&&!Object.entries(site.blocks).some(([k,v])=>(k==='freePdf'||k.startsWith('image'))&&v===url))return missing()
 }
 const obj=await get('listoriya/media/'+key,{access:'private'})
 if(!obj||obj.statusCode!==200)return missing()
 return new Response(obj.stream,{headers:{'Content-Type':obj.blob.contentType||'application/octet-stream','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Disposition':key.startsWith('pdf-')?'attachment; filename="listoria-'+key+'.pdf"':'inline'}})
}
