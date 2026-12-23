import {get,put} from '@vercel/blob'
import {record,revision} from '../../legal-info'
import {answer,readSite} from '../../store'
import {startPayment,type Order,type PaymentResult} from '../../payment'

type RecordData={order:Order,payment:PaymentResult}
import {current,throttle,client,validMail} from '../../customer'
import {prefix,notify} from '../../purchases'
import {ready} from '../../mail'
async function checkout(order:Order,uid:string|undefined,legal:unknown){
 const path=prefix(order.email,uid)+order.id+'.json'
 async function existing(){
  const file=await get(path,{access:'private',useCache:false})
  if(!file||file.statusCode!==200)return null
  return (await new Response(file.stream).json()).data as RecordData
 }
 const prior=await existing()
 if(prior)return prior
 const data={order,payment:await startPayment(order)}
 try{
  await put(path,JSON.stringify({createdAt:new Date(),legal,data}),{access:'private',contentType:'application/json',allowOverwrite:false,addRandomSuffix:false})
  return data
 }catch(err){
  const saved=await existing()
  if(saved)return saved
  throw err
 }
}
export async function POST(req:Request){
 const bad=()=>new Response(null,{status:400})
 if(!req.headers.get('content-type')?.startsWith('application/json'))return bad()
 const data=await req.json().catch(()=>null) as ({accepted?:string,revision?:string,account?:boolean,email:string,id:string,cart:number[],ids:string[],total:number,confirm:boolean})|null
 if(!data||data.confirm!==true)return bad()
 const {cart,id,ids}=data
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():''
 if(!validMail(email))return bad()
 const site=await readSite()
 if(data.accepted!=='yes'||data.revision!==revision(site.rev))return answer({error:'conditions'},412)
 const {products:books}=site
 if(!Array.isArray(ids)||ids.length!==books.length||!books.every((b,i)=>b.id===ids[i]))return new Response(null,{status:409})
 if(typeof email!=='string'||email.length>254||!/^[^@\s]+@[^@\s]+\.\S+$/.test(email)||!Array.isArray(cart)||cart.length!==books.length||!cart.every(n=>n===0||n===1)||!cart.some(Boolean)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return bad()
 const total=books.reduce((sum,b,i)=>sum+b.price*cart[i],0)
 if(total!==data.total||books.some((b,i)=>cart[i]&&!b.pdf))return answer({error:'catalog'},409)
 const selected=books.filter((_,i)=>cart[i])
 const items=selected.map(({id,name,price,cover,pdf})=>({id,name,price,cover,pdf}))
 const order:Order={id,email,items,total,currency:'RUB'}
 try{
  const user=await current()
  if((data.account&&!user)||(user&&(!data.account||user.email!==email)))return answer({error:'session'},401)
  if(ready&&await throttle('order'+client(req),15,600))return answer({error:'limit'},429)
  const result=await checkout(order,user?.id,{...record(site),offered:site.blocks.offer})
  if(JSON.stringify(order)!==JSON.stringify(result.order))return answer({error:'conflict'},409)
  const payment=result.payment
  if(payment.status==='pending')return answer({id,status:payment.status,confirmationUrl:payment.confirmationUrl})
  // Never unlock a private paid PDF in simulation.
  const files=selected.map(b=>({name:b.name,url:b.price===0||/^\/demo\d+\.pdf$/.test(b.pdf)?b.pdf:null}))
  let mail='off'
  if(ready){
   try{mail=await throttle('order-mail'+email,6,900)?'failed':await notify(prefix(email,user?.id)+id+'.json')}
   catch{mail='failed'}
  }
  return answer({id,status:payment.status,files,total,mail})
 }catch{return answer({error:'unavailable'},503)}
}
