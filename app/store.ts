import {previousHosting,plannedHosting} from './hosting'
import {get,put} from '@vercel/blob'
import {cookies} from 'next/headers'
import {validKey} from './auth'
import {type Product,type Site} from './content'
import {defaults} from './defaults'
export const answer=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
export async function owner(_req?:Request){
 return validKey((await cookies()).get('__Host-listoriya')?.value||'')
}
export const writable=(req:Request)=>req.headers.get('x-listoria')==='edit'
type Row={id:string,data:string,rev:number}
async function records(){
 if(!process.env.BLOB_STORE_ID&&!process.env.BLOB_READ_WRITE_TOKEN)return {rows:[] as Row[],etag:''}
 const obj=await get('listoriya/cms.json',{access:'private',useCache:false})
 if(!obj)return {rows:[] as Row[],etag:''}
 if(obj.statusCode!==200)throw Error('Storage unavailable')
 return {rows:await new Response(obj.stream).json() as Row[],etag:obj.blob.etag}
}
export async function writeRecord(id:string,data:string,rev:number){
 const {rows,etag}=await records()
 if((rows.find(r=>r.id===id)?.rev||0)!==rev)return false
 const next=[{id,data,rev:rev+1},...rows.filter(r=>r.id!==id)]
 try{
 await put('listoriya/cms.json',JSON.stringify(next),{access:'private',contentType:'application/json',allowOverwrite:!!etag,ifMatch:etag||undefined,addRandomSuffix:false})
 return true
 }catch(e){if(e instanceof Error&&/precondition|already exists/i.test(e.message))return false;throw e}
}
export async function saveEvent(kind:'orders'|'messages',data:unknown){
 await put('listoriya/'+kind+'/'+crypto.randomUUID()+'.json',JSON.stringify({createdAt:new Date(),data}),{access:'private',contentType:'application/json',addRandomSuffix:false})
}
export async function readSite(admin=false):Promise<Site>{
 const {rows}=await records()
 const map=new Map<string,Product>()
 let blocks={...defaults},rev=0
 for(const r of rows){
 if(r.id==='home'){blocks={...blocks,...JSON.parse(r.data)};rev=r.rev}
 else map.set(r.id,{...JSON.parse(r.data),id:r.id,rev:r.rev})
 }
 const legacy:Record<string,string>={"seller":"Статус магазина\n«Листория» работает в режиме имитации покупки. Приём платежей отключён. Сведения о продавце и операторе персональных данных пока не опубликованы.\n\nПоддержка\nПо вопросам заказов пишите в сообщения сообщества «Листория» во ВКонтакте. Электронная почта для обращений и запросов о данных — listorya@yandex.ru.","rules":"Для семьи\nСохраняйте PDF и печатайте листы для занятий со своими детьми. Можно распечатать задание повторно или выбрать только нужные страницы.\n\nДля педагогов\nИспользуйте распечатки на занятиях в своей группе. Чтобы порекомендовать набор коллегам или родителям, отправьте ссылку на сайт.\n\nАвторские права\nПрава на тексты и иллюстрации остаются у правообладателей. Нельзя перепродавать файлы и распечатки, выкладывать PDF в открытый доступ, рассылать их в чатах или включать в свои коммерческие сборники без разрешения правообладателя.","delivery":"Электронные материалы\nНаборы доступны в формате PDF. После подтверждения заказа скачайте каждый файл в окне заказа. Если файл не открывается или не соответствует описанию, сообщите нам номер заказа, название набора и суть проблемы.\n\nВозврат оплаты\nПо вопросам об оформленном заказе обратитесь в сообщения сообщества и укажите номер заказа.","terms":"О сервисе\n«Листория» помогает подобрать задания по возрасту, теме и навыкам ребёнка. В корзине указана общая стоимость выбранных материалов. До подключения платёжной системы подтверждение заказа не влечёт списания денег.\n\nОформление\nПеред отправкой проверьте состав корзины. Сохраните номер заказа и скачайте нужные PDF до закрытия окна. Для использования материалов действуют правила, приведённые на отдельной странице.\n\nОбратная связь\nПо всем вопросам пишите в сообщения сообщества «Листория» во ВКонтакте. Не указывайте данные банковских карт, пароли и персональные данные детей.","privacy":"Обработка данных\nСведения об операторе, правовые основания обработки, сроки хранения и порядок удаления данных требуют уточнения до начала продаж.\n\nОформление заказов\nСайт сохраняет в базе адрес электронной почты, номер, дату, состав, сумму и статус заказа для его учёта. Платёжные реквизиты в форме не запрашиваются.\n\nЛичный кабинет\nДля входа сохраняются электронная почта, защищённый хеш пароля. Для авторизации используется cookie на 30 дней. Избранное сохраняется в кабинете. Заказы, сделанные после входа, связаны с профилем. После подтверждения почты доступны новые гостевые заказы на этот адрес. Для доставки служебных сообщений используется почтовый сервис. Удаление кабинета не удаляет записи заказов.\n\nОбращения\nКнопка «Написать в ВК» открывает чат сообщества во ВКонтакте. Сообщения отправляются через ВКонтакте и не сохраняются в форме на сайте. Не включайте в сообщение данные детей и платёжные сведения.\n\nХранение в браузере\nКорзина и избранное сохраняются на устройстве в локальном хранилище браузера. Их можно очистить в настройках данных сайта. Это не удаляет заказы из базы магазина.\n\nЗапросы о данных\nЧтобы уточнить, исправить или удалить сведения, обратитесь через сообщения сообщества во ВКонтакте и укажите, о каком заказе или сообщении идёт речь."}
 for(const k of Object.keys(legacy))if(blocks[k]===legacy[k])blocks[k]=defaults[k]
 if(blocks.privacy.includes(previousHosting)&&blocks.privacy.length+plannedHosting.length-previousHosting.length<=3000)blocks.privacy=blocks.privacy.replace(previousHosting,plannedHosting)
 // Replace stale built-in checkout copy saved by earlier CMS versions.
 for(const k of Object.keys(defaults)){
  if(!/^(about|payment|a0|terms|delivery|privacy|[a-z]+Answer\d+)$/.test(k))continue
  if((/резервн.{0,5} код|код[а]? восстановления|Забыли пароль/i.test(blocks[k])&&['accountAnswer0','accountAnswer1','privacy'].includes(k)))blocks[k]=defaults[k]
  if(/Ссылки по почте не отправляются|В кабинете бесплатные файлы|придумайте пароль и сохраните код|Укажите почту, код восстановления|Гостевые заказы туда|В разделе «Мои покупки» нажмите|Заказы, сделанные после входа, связаны с кабинетом|Истории покупок на сайте пока нет|Оформить заказ можно без регистрации|Для оформления заказа пароль не нужен|Проверьте папку «Загрузки». Если файла нет|пробн(ый|ые|ое|ого|ым|ом)|тестовом режиме|открыть первый лист|откройте фрагмент|списаний всё равно|тестовую почту/i.test(blocks[k]))blocks[k]=defaults[k]
 }
 const products=Array.from(map.values()).filter(b=>!b.id.startsWith('base')&&!['demo-5','demo-4','demo-12'].includes(b.id)&&(admin||b.state==='live'))
 return {products,blocks,rev,owner:admin}
}
