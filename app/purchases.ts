import {list,del} from '@vercel/blob'
import {hash,read,write,orderPrefix,random,type Customer} from './customer'
import type {Order,PaymentResult} from './payment'
import type {Product} from './content'
import {ready,send,origin} from './mail'
export type Receipt={createdAt:string,data:{order:Order,payment:PaymentResult}}
type Item=Order['items'][number]
export const guestPrefix=(email:string)=>'listoriya/guest/'+hash(email)+'/'
export const prefix=(email:string,uid?:string)=>uid?orderPrefix(uid):guestPrefix(email)
export const fileAllowed=(payment:PaymentResult,item:Item)=>payment.status==='succeeded'||(item.price===0&&payment.status==='simulated')
export const grantKey=(token:string)=>'listoriya/grants/'+hash(token)+'.json'
export type Grant={path:string,expires:number}
export async function* paths(folder:string){
 let cursor:string|undefined
 do{
  const page=await list({prefix:folder,limit:100,cursor})
  for(const blob of page.blobs)yield blob.pathname
  cursor=page.hasMore?page.cursor:undefined
 }while(cursor)
}
export async function historyFor(user:Customer,products:Product[]){
 const orders=[]
 for(const guest of user.verified?[false,true]:[false]){
  for await(const path of paths(prefix(user.email,guest?undefined:user.id))){
   const row=(await read<Receipt>(path))?.data
   if(!row||row.data.order.email!==user.email)continue
   const {order,payment}=row.data
   const items=order.items.map((item,index)=>{
    const {id,name,price}=item
    const live=products.find(p=>p.id===id)
    const endpoint='/api/library?order='+order.id+'&item='+index+'&guest='+Number(guest)
    const url=fileAllowed(payment,item)?item.pdf?endpoint:live?.price===0?live.pdf:null:null
    return {id,name,price,live:!!live,cover:item.cover?endpoint+'&cover=1':live?.cover,url}
   })
   orders.push({id:order.id,date:row.createdAt,total:order.total,status:payment.status,items,guest})
  }
 }
 return orders.sort((a,b)=>b.date.localeCompare(a.date))
}
// Only trusted server-side payment updates can change a receipt. Re-read it before delivery.
export async function notify(path:string,resend=false){
 const row=(await read<Receipt>(path))?.data
 if(!row||!ready)return 'off'
 const {order,payment}=row.data
 if(payment.status==='pending')return 'pending'
 const key='listoriya/notified/'+hash(path+':'+payment.status+(resend?':'+Math.floor(Date.now()/60000):''))+'.json'
 if(await read(key))return 'sent'
 const token=random()
 const files=order.items.map((i,n)=>i.pdf&&fileAllowed(payment,i)?i.name+'\n'+origin+'/api/library?token='+token+'&item='+n:'').filter(Boolean)
 if(files.length)await write(grantKey(token),{path,expires:Date.now()+86400000},undefined,2)
 const title={simulated:order.total?'Заказ оформлен без списания':'Бесплатный заказ',succeeded:'Заказ оплачен',refunded:'Возврат подтверждён',canceled:'Заказ отменён'}[payment.status]
 const number='№ '+order.id.slice(0,8).toUpperCase()
 const text=[title+' · '+number,order.items.map(i=>i.name+' — '+i.price+' ₽').join('\n'),'Сумма заказа — '+order.total+' ₽',
  payment.status==='simulated'&&order.total?'Это имитация оплаты. Платные PDF закрыты.':'',
  files.length?'Скачать PDF в течение 24 часов. Не пересылайте ссылки.\n'+files.join('\n\n'):'',
  'Ваш кабинет — '+origin+'/account\nДля гостевого заказа подтвердите этот адрес в кабинете.'].filter(Boolean).join('\n\n')
 try{await write(key,{at:Date.now()})}catch(e){if(await read(key))return 'sent';throw e}
 try{await send(order.email,'Листория · '+title+' '+number,text);return 'sent'}
 catch{await del(key);return 'failed'}
}
