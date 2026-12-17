import {validKey} from '../../auth'
import {NextResponse} from 'next/server'
export async function POST(req:Request){
 if(req.headers.get('x-listoria')!=='edit')return new Response(null,{status:403})
 const key=await req.text()
 if(key&&!validKey(key))return new Response(null,{status:403})
 const response=NextResponse.json({ok:true})
 response.cookies.set('__Host-listoriya',key,{secure:true,httpOnly:true,sameSite:'strict',path:'/',maxAge:key?28800:0})
 return response
}
