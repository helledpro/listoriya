import {get,put} from '@vercel/blob'
import {answer,readSite} from '../../store'
import {startPayment,type Order,type PaymentResult} from '../../payment'

type RecordData={order:Order,payment:PaymentResult}
import {current,orderPrefix} from '../../customer'
async function checkout(order:Order,uid?:string){
 const path=(uid?orderPrefix(uid):'listoriya/orders/')+order.id+'.json'
 async function existing(){
  const file=await get(path,{access:'private',useCache:false})
  if(!file||file.statusCode!==200)return null
  return (await new Response(file.stream).json()).data as RecordData
 }
 const prior=await existing()
 if(prior)return prior
 const data={order,payment:await startPayment(order)}
 try{
  await put(path,JSON.stringify({createdAt:new Date(),data}),{access:'private',contentType:'application/json',allowOverwrite:false,addRandomSuffix:false})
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
 const data=await req.json().catch(()=>null) as ({account?:boolean,email:string,id:string,cart:number[],ids:string[],total:number,confirm:boolean})|null
 if(!data||data.confirm!==true)return bad()
 const {email,cart,id,ids}=data
 const {products:books}=await readSite()
 if(!Array.isArray(ids)||ids.length!==books.length||!books.every((b,i)=>b.id===ids[i]))return new Response(null,{status:409})
 if(typeof email!=='string'||email.length>254||!/^[^@\s]+@[^@\s]+\.\S+$/.test(email)||!Array.isArray(cart)||cart.length!==books.length||!cart.every(n=>n===0||n===1)||!cart.some(Boolean)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return bad()
 const total=books.reduce((sum,b,i)=>sum+b.price*cart[i],0)
 if(total!==data.total||books.some((b,i)=>cart[i]&&!b.pdf))return answer({error:'catalog'},409)
 const selected=books.filter((_,i)=>cart[i])
 const items=selected.map(({id,name,price})=>({id,name,price}))
 const order:Order={id,email,items,total,currency:'RUB'}
 try{
  const user=await current()
  if((data.account&&!user)||(user&&(!data.account||user.email!==email)))return answer({error:'session'},401)
  const result=await checkout(order,user?.id)
  if(JSON.stringify(order)!==JSON.stringify(result.order))return answer({error:'conflict'},409)
  const payment=result.payment
  if(payment.status==='pending')return answer({id,status:payment.status,confirmationUrl:payment.confirmationUrl})
  // Never unlock a private paid PDF in simulation.
  const files=selected.map(b=>({name:b.name,url:b.price===0||/^\/demo\d+\.pdf$/.test(b.pdf)?b.pdf:null}))
  return answer({id,status:payment.status,files,total})
 }catch{return answer({error:'unavailable'},503)}
}
