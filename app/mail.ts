import nodemailer from 'nodemailer'
import {hash,random,write,validMail,throttle} from './customer'
const env=process.env
export const origin=(env.LISTORIYA_URL||'https://listoriya.vercel.app').replace(/\/$/,'')
const sender=env.SMTP_USER||'listorya@yandex.ru'
export const ready=!!env.SMTP_PASSWORD&&validMail(sender)&&env.VERCEL_ENV!=='preview'
export async function send(email:string,subject:string,text:string){
 if(!ready||!validMail(email))throw Error('Mail unavailable')
 const port=Number(env.SMTP_PORT||465)
 const server=nodemailer.createTransport({
  host:env.SMTP_HOST||'smtp.yandex.ru',port,secure:port===465,requireTLS:true,
  auth:{user:sender,pass:env.SMTP_PASSWORD},connectionTimeout:8000,socketTimeout:15000,greetingTimeout:8000
 })
 const result=await server.sendMail({from:{name:'Листория',address:sender},to:{name:'',address:email},subject,text:text+'\n\nЛистория · Игры и задания для детей\nПоддержка — https://vk.me/listoriya_kids',disableFileAccess:true,disableUrlAccess:true})
 if(!result.accepted.length)throw Error('Mail rejected')
}
export type Ticket={email:string,version:string,purpose:'verify'|'register',expires:number}
export const ticketKey=(token:string)=>'listoriya/links/'+hash(token)+'.json'
export async function sendLink(email:string,purpose:Ticket['purpose'],version:string){
 if(await throttle('link:'+email,3,900))return
 const token=random()
 const title={register:'Завершите регистрацию',verify:'Подтвердите почту'}[purpose]
 await write(ticketKey(token),{email,version,purpose,expires:Date.now()+1800000},undefined,1)
 await send(email,title+' в «Листории»',title+(purpose==='verify'?'. Введите действующий пароль на сайте.':'. Перейдите по ссылке и задайте пароль.')+' Ссылка действует 30 минут и используется один раз.\n\n'+origin+'/account#'+purpose+'='+token+'\n\nЕсли вы не запрашивали письмо, проигнорируйте его. Никому не передавайте ссылку.')
}