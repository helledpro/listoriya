import {saveEvent} from '../../store'
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:400})
 const data=await req.json().catch(()=>null) as ({email:string,message:string})|null
 if(!data||typeof data.email!=='string'||!/^\S+@[^@\s]+\.\S+$/.test(data.email)||data.email.length>254||typeof data.message!=='string'||!data.message.trim()||data.message.length>2000)return new Response(null,{status:400})
 await saveEvent('messages',{email:data.email,message:data.message.trim()})
 return Response.json({ok:true})
}
