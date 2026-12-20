import {list} from '@vercel/blob'
import {answer,readSite} from '../../store'
import {current,read,write,userKey,orderPrefix,signin,signout,random,derive,hash,equal,type Customer} from '../../customer'
import type {Order,PaymentResult} from '../../payment'

const unavailable=()=>answer({error:'Не удалось связаться с хранилищем. Попробуйте ещё раз.'},503)
export async function GET(req:Request){
 try{
  const user=await current()
  if(!user)return answer({email:null})
  if(!new URL(req.url).searchParams.has('orders'))return answer({email:user.email})
  const {products}=await readSite()
  const orders=[]
  let cursor:string|undefined
  do{
   const page=await list({prefix:orderPrefix(user.id),limit:12,cursor})
   const batch=await Promise.all(page.blobs.map(async blob=>{
    const row=(await read<{createdAt:string,data:{order:Order,payment:PaymentResult}}>(blob.pathname))?.data
    if(!row)return null
    const {order,payment}=row.data
    if(order.email!==user.email)return null
    const items=order.items.map(({id,name,price})=>{
     const b=products.find(p=>p.id===id)
     return {id,name,price,cover:b?.cover,url:price===0&&b?.price===0?b.pdf:null}
    })
    return {id:order.id,date:row.createdAt,total:order.total,status:payment.status,items}
   }))
   orders.push(...batch.filter(o=>o!==null))
   cursor=page.hasMore?page.cursor:undefined
  }while(cursor)
  return answer({email:user.email,orders:orders.sort((a,b)=>b.date.localeCompare(a.date))})
 }catch{return unavailable()}
}
async function limited(req:Request){
 const ip=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'unknown'
 const key='listoriya/attempts/'+hash(ip+'|'+Math.floor(Date.now()/600000))+'.json'
 const prev=await read<number>(key)
 if(prev&&prev.data>=24)return true
 try{await write(key,(prev?.data||0)+1,prev?.etag,1);return false}catch{return true}
}
export async function POST(req:Request){
 if(req.headers.get('x-listoriya-account')!=='1'||!req.headers.get('content-type')?.startsWith('application/json'))return answer({},403)
 try{
  const body=await req.json().catch(()=>null)
  if(body?.action==='logout'){await signout();return answer({ok:true})}
  const {action,password,code}=body||{}
  const email=typeof body?.email==='string'?body.email.trim().toLowerCase():''
  if(!['register','login','reset'].includes(action)||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||email.length>254||typeof password!=='string'||password.length<10||password.length>128)return answer({error:'Проверьте почту и пароль. Нужно от 10 до 128 символов.'},400)
  if(await limited(req))return answer({error:'Слишком много попыток. Попробуйте через 10 минут.'},429)
  const key=userKey(email),row=await read<Customer>(key),user=row?.data
  const invalid=()=>answer({error:'Проверьте почту и '+(action==='reset'?'код восстановления.':'пароль.')},401)
  if(action==='login'){
   const digest=await derive(password,user?.salt||random())
   if(!user||!equal(user.digest,digest))return invalid()
   await signin(user)
   return answer({email})
  }
  if(action==='reset'&&(!user||typeof code!=='string'||!equal(user.recovery,hash(code.trim()))))return invalid()
  if(action==='register'&&user)return answer({error:'Не удалось создать кабинет. Попробуйте войти или восстановить пароль.'},409)
  const salt=random(),recovery=random().slice(0,32)
  const account:Customer={id:user?.id||random(),email,salt,digest:await derive(password,salt),version:random(),recovery:hash(recovery)}
  await write(key,account,row?.etag)
  await signin(account)
  return answer({email,recovery})
 }catch{return unavailable()}
}