import {saveEvent} from '../../store'
import {owner,readSite} from '../../store'
export async function POST(req:Request){
 const bad=()=>new Response(null,{status:400})
 if(!req.headers.get('content-type')?.startsWith('application/json'))return bad()
 const data=await req.json().catch(()=>null) as ({email:string,id:string,cart:number[],ids:string[],total:number})|null
 if(!data)return bad()
 const {email,cart,id,ids}=data
 const {products:books}=await readSite()
 if(!Array.isArray(ids)||ids.length!==books.length||!books.every((b,i)=>b.id===ids[i]))return new Response(null,{status:409})
 if(typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.\S+$/.test(email)||!Array.isArray(cart)||cart.length!==books.length||!cart.every(n=>n===0||n===1)||!cart.some(Boolean)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return bad()
 const total=books.reduce((sum,b,i)=>sum+b.price*cart[i],0)
 if(total!==data.total||(!await owner(req)&&books.some((b,i)=>cart[i]&&b.price>0&&b.pdf.startsWith('/api/'))))return new Response(null,{status:409})
 const items=books.map((b,i)=>({id:b.id,name:b.name,index:i,price:b.price})).filter(b=>cart[b.index])
 await saveEvent('orders',{id,email,items,total})
 return Response.json({id})
}
