import {answer,readSite} from '../../store'
import {current,read,write,userKey,signin,signout,random,derive,hash,equal,type Customer,client,throttle,validMail} from '../../customer'
import {ready,sendLink,ticketKey,type Ticket} from '../../mail'
import {historyFor,notify,prefix} from '../../purchases'

const unavailable=()=>answer({error:'Не удалось выполнить запрос. Повторите попытку.'},503)
const invalid=()=>answer({error:'Проверьте почту и пароль или код восстановления.'},401)
const expired=()=>answer({error:'Ссылка уже использована или устарела. Запросите новую.'},400)
const limit=()=>answer({error:'Слишком много попыток. Попробуйте позже.'},429)
const ok=()=>answer({ok:true})
export async function GET(req:Request){
 try{
  const user=await current()
  if(!user)return answer({email:null,mail:ready})
  const base={email:user.email,mail:ready,verified:!!user.verified,favorites:user.favorites||[]}
  if(!new URL(req.url).searchParams.has('orders'))return answer(base)
  const {products}=await readSite()
  return answer({...base,orders:await historyFor(user,products),saved:products.filter(b=>base.favorites.includes(b.id)).map(({id,name,cover,price})=>({id,name,cover,price}))})
 }catch{return unavailable()}
}
const passwordOk=(s:unknown):s is string=>typeof s==='string'&&s.length>=10&&s.length<=128
type AccountRow=Customer&{deleted?:boolean}
export async function POST(req:Request){
 if(req.headers.get('x-listoriya-account')!=='1'||!req.headers.get('content-type')?.startsWith('application/json'))return answer({},403)
 try{
  const body=await req.json().catch(()=>null)
  const {action,password,code,token}=body||{}
  if(action==='logout'){await signout();return ok()}
  const savedAction=['change','delete','verify','favorite','resend'].includes(action)
  if(await throttle((action==='favorite'?'fav':'auth')+client(req),action==='favorite'?150:32,600))return limit()
  const session=savedAction?await current():null
  if(savedAction&&!session)return answer({error:'Войдите в кабинет заново.'},401)
  let email=session?.email||(typeof body?.email==='string'?body.email.trim().toLowerCase():'')
  let ticket:Ticket|undefined
  if(action==='finish'){
   if(typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token))return expired()
   ticket=(await read<Ticket>(ticketKey(token)))?.data
   if(!ticket||ticket.expires<=Date.now())return expired()
   email=ticket.email
  }
  if(!validMail(email))return answer({error:'Проверьте адрес электронной почты.'},400)
  const key=userKey(email),row=await read<AccountRow>(key)
  const user=row?.data.deleted?undefined:row?.data
  if(session&&session.version!==user?.version)return invalid()
  if(ticket&&ticket.version!==(row?.data.version||''))return expired()
  if(action==='favorite'&&user){
   if(typeof body.id!=='string'||!/^[a-f0-9-]{36}$/.test(body.id)||typeof body.on!=='boolean')return invalid()
   const ids=new Set(user.favorites||[])
   if(body.on)ids.add(body.id);else ids.delete(body.id)
   if(ids.size>500)return answer({error:'В избранном уже 500 материалов.'},400)
   const favorites=Array.from(ids)
   await write(key,{...user,favorites},row?.etag)
   return answer({favorites})
  }
  if(action==='resend'&&user){
   if(!ready||typeof body.id!=='string'||!/^[a-f0-9-]{36}$/.test(body.id)||(body.guest&&!user.verified))return invalid()
   if(await throttle('resend'+email,4,3600))return limit()
   const status=await notify(prefix(email,body.guest?undefined:user.id)+body.id+'.json',true)
   return status==='sent'?ok():unavailable()
  }
  if(action==='verify'||action==='forgot'||(action==='register'&&ready)){
   if(!ready)return answer({error:'Отправка писем пока не подключена.'},503)
   if((action==='verify'&&user)||(action==='forgot'&&user)||(action==='register'&&!user)){
    await sendLink(email,action==='forgot'?'reset':action==='verify'?'verify':'register',row?.data.version||'')
   }else if(action==='register'&&user&&!user.verified){
    await sendLink(email,'verify',user.version)
   }
   return answer({sent:true})
  }
  if(!passwordOk(password))return answer({error:'Пароль должен содержать от 10 до 128 символов.'},400)
  if(action==='login'||action==='delete'||action==='change'){
   const digest=await derive(password,user?.salt||random())
   if(!user||!equal(user.digest,digest))return invalid()
   if(action==='login'){await signin(user);return ok()}
   if(action==='delete'){
    await write(key,{deleted:true,version:random()},row?.etag)
    await signout()
    return ok()
   }
   if(!passwordOk(body.next)||body.next===password)return answer({error:'Укажите другой пароль длиной от 10 до 128 символов.'},400)
  }else if(action==='reset'){
   if(!user||typeof code!=='string'||!equal(user.recovery,hash(code.trim())))return invalid()
  }else if(action==='register'){
   if(user)return answer({error:'Попробуйте войти или восстановить пароль.'},409)
  }else if(action!=='finish'||!ticket)return invalid()
  const salt=random(),recovery=random().slice(0,32)
  const account:Customer={id:user?.id||random(),email,salt,digest:await derive(action==='change'?body.next:password,salt),version:random(),recovery:hash(recovery),verified:!!ticket||!!user?.verified,favorites:user?.favorites||[]}
  await write(key,account,row?.etag)
  await signin(account)
  return answer({email,recovery})
 }catch{return unavailable()}
}