import {get,put,del} from '@vercel/blob'
import {cookies} from 'next/headers'
import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'

export const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
export const random=()=>randomBytes(24).toString('hex')
export const userKey=(email:string)=>'listoriya/customers/'+hash(email)+'.json'
export type Customer={email:string,id:string,salt:string,digest:string,recovery:string,version:string}
type Session={email:string,version:string,until:number}
export async function read<T>(path:string){
 const obj=await get(path,{access:'private',useCache:false})
 if(!obj)return null
 if(obj.statusCode!==200)throw Error('Storage unavailable')
 return {data:await new Response(obj.stream).json() as T,etag:obj.blob.etag}
}
export async function write(path:string,data:unknown,etag?:string,ttlDays?:number){
 await put(path,JSON.stringify(data),{access:'private',contentType:'application/json',allowOverwrite:!!etag,ifMatch:etag,addRandomSuffix:false,ttlDays})
}
export function derive(password:string,salt:string){
 return new Promise<string>((resolve,reject)=>scrypt(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024},(e,b)=>e?reject(e):resolve(b.toString('hex'))))
}
export const equal=(a:string,b:string)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const name='__Host-listoriya-buyer'
const path=(token:string)=>'listoriya/sessions/'+hash(token)+'.json'
export async function current(){
 const token=(await cookies()).get(name)?.value
 if(!token)return null
 const s=(await read<Session>(path(token)))?.data
 if(!s||s.until<=Date.now())return null
 const user=(await read<Customer>(userKey(s.email)))?.data
 return user&&user.version===s.version?user:null
}
export async function signout(){
 const jar=await cookies(),token=jar.get(name)?.value
 if(token)await del(path(token))
 jar.set(name,'',{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:0})
}
export async function signin({email,version}:Customer){
 const token=random(),maxAge=30*86400
 await write(path(token),{email,version,until:Date.now()+maxAge*1000},undefined,30)
 ;(await cookies()).set(name,token,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge})
}
export const orderPrefix=(id:string)=>'listoriya/purchases/'+id+'/'
