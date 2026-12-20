import {get} from '@vercel/blob'
import {current,read} from '../../customer'
import {prefix,grantKey,type Grant,type Receipt,fileAllowed} from '../../purchases'
export const dynamic='force-dynamic'
export async function GET(req:Request){
 const fail=()=>new Response('Ссылка недоступна. Откройте раздел «Мои материалы» в личном кабинете.',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'private, no-store'}})
 const q=new URL(req.url).searchParams
 const token=q.get('token'),id=q.get('order')||'',cover=q.get('cover')==='1'
 let path='',email=''
 if(token){
  if(cover||!/^[a-f0-9]{48}$/.test(token))return fail()
  const grant=(await read<Grant>(grantKey(token)))?.data
  if(!grant||grant.expires<=Date.now())return fail()
  path=grant.path
 }else{
  const user=await current(),guest=q.get('guest')==='1'
  if(!user||(guest&&!user.verified)||!/^[a-f0-9-]{36}$/.test(id))return fail()
  email=user.email
  path=prefix(email,guest?undefined:user.id)+id+'.json'
 }
 const data=(await read<Receipt>(path))?.data.data
 const n=Number(q.get('item'))
 if(!data||(email&&data.order.email!==email)||!Number.isInteger(n))return fail()
 const item=data.order.items[n]
 if(!item||(!cover&&!fileAllowed(data.payment,item)))return fail()
 const url=cover?item.cover:item.pdf
 const key=url?.match(/^\/api\/media\?key=((cover|pdf)-[a-f0-9-]{36})$/)
 if(!key||key[2]!== (cover?'cover':'pdf'))return fail()
 const file=await get('listoriya/media/'+key[1],{access:'private',useCache:false})
 if(!file||file.statusCode!==200)return fail()
 return new Response(file.stream,{headers:{'Content-Type':cover?file.blob.contentType||'image/jpeg':'application/pdf','Content-Disposition':cover?'inline':'attachment; filename="listoriya-'+item.id+'.pdf"','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'private, no-store'}})
}