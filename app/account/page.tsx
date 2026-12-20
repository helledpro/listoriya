"use client"
import {useEffect,useState} from 'react'
import {ArrowLeft,Download,LogOut,BookOpen,Heart,ReceiptText,Settings,MessageCircle} from 'lucide-react'
import './account.css'

type Purchase={id:string,date:string,total:number,guest:boolean,status:string,items:{id:string,name:string,live:boolean,cover?:string,url?:string,price:number}[]}
const rub=(n:number)=>n.toLocaleString('ru-RU')+' ₽'
async function request(data?:object){
 const r=await fetch('/api/account'+(data?'':'?orders=1'),data?{method:'POST',headers:{'Content-Type':'application/json','x-listoriya-account':'1'},body:JSON.stringify(data)}:{cache:'no-store'})
 const value=await r.json()
 if(!r.ok)throw Error(value.error||'Повторите попытку.')
 return value
}
type Saved={id:string,name:string,cover:string,price:number}
type Profile={email:string|null,verified:boolean,mail:boolean,orders?:Purchase[],saved?:Saved[]}
const tabs=['Мои материалы','Заказы и платежи','Избранное','Настройки']
const icons=[BookOpen,ReceiptText,Heart,Settings]
const status=(o:Purchase)=>({simulated:o.total?'Имитация оплаты · деньги не списаны':'Бесплатный заказ',succeeded:'Оплачено',refunded:'Деньги возвращены',canceled:'Отменён'} as Record<string,string>)[o.status]||'Ожидает оплаты'
const short=(o:Purchase)=>o.id.slice(0,8).toUpperCase()
const date=(o:Purchase)=>new Date(o.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})
function Password({name='password',current=false}:{name?:string,current?:boolean}){
 return <label>{current?'Пароль':'Новый пароль'}<input type="password" name={name} required minLength={10} maxLength={128} placeholder="От 10 символов" autoComplete={current?'current-password':'new-password'}/></label>
}
export default function Account(){
 const [profile,set]=useState<Profile|null>(null),[tab,T]=useState(0)
 const [mode,M]=useState('login'),[busy,B]=useState(false),[error,E]=useState(''),[code,C]=useState(''),[back,R]=useState(false)
 const [token,K]=useState(''),[notice,N]=useState(''),[deleting,D]=useState(false)
 const login=mode==='login',finish=mode==='finish',reset=mode==='reset',forgot=mode==='forgot'
 function change(m:string){M(m);E('');N('')}
 function fail(e:unknown){E(e instanceof Error?e.message:'Не удалось загрузить кабинет.')}
 useEffect(()=>{
  document.title='Личный кабинет — Листория'
  R(location.search==='?checkout=1')
  const link=location.hash.match(/^#(?:verify|reset|register)=([a-f0-9]{48})$/)
  if(link){K(link[1]);M('finish');history.replaceState(null,'',location.pathname)}
  if(location.hash==='#orders')T(1)
  let alive=true
  request().then(v=>{if(alive)set(v)}).catch(e=>{if(alive)fail(e)})
  function resume(e:PageTransitionEvent){if(e.persisted)location.reload()}
  window.addEventListener('pageshow',resume)
  return ()=>{alive=false;window.removeEventListener('pageshow',resume)}
 },[])
 async function run(action:string,data:Record<string,unknown>={}){
  if(busy)return
  B(true);E('');N('')
  try{
   const v=await request({action,...data,token:finish?token:undefined})
   if(v.sent){N('Если адрес подходит для этой операции, письмо со ссылкой придёт на почту. Проверьте также папку «Спам». Ссылка действует 30 минут.');return}
   if(action==='resend'){N('Письмо с заказом отправлено.');return}
   if(action==='favorite'){set(await request());return}
   if(v.recovery){C(v.recovery);M('done');return}
   location.replace(action==='logout'||action==='delete'?'/account':back?'/?checkout=1':'/account')
  }catch(e){fail(e)}finally{B(false)}
 }
 const form=(action:string)=>(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();run(action,Object.fromEntries(new FormData(e.currentTarget)))}
 const feedback=<>{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}</>
 const orders=profile?.orders||[]
 const materials=orders.flatMap(o=>o.items.filter(i=>i.url).map(i=>({...i,order:o}))).filter((i,n,all)=>all.findIndex(j=>j.id===i.id&&j.order.id===i.order.id)===n)
 const empty=(title:string,desc:string)=><div className="entry"><BookOpen size={42} color="#477744"/><h2>{title}</h2><p>{desc}</p><a className="cta" href="/#catalog">Выбрать материалы</a></div>
 return <main className="buyer">
 <div className="buyerTop"><a href={back?'/?checkout=1':'/'}><ArrowLeft size={18}/>{back?'К заказу':'В магазин'}</a><a href="/"><img src="/art/listoria.svg" alt="Листория" width="154"/></a></div>
 {!profile? <div role="status">{error?<button onClick={()=>location.reload()}>{error} Повторить</button>:'Загружаем кабинет…'}</div>:
 code?<div className="entry"><h1>Сохраните код восстановления</h1><p>Этот код заменяет предыдущий. Он показывается один раз. Никому его не передавайте.</p><code>{code}</code>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(code);N('Код скопирован')}catch{N('Выделите код и скопируйте вручную')}}}>Скопировать код</button>{feedback}
 <a className="cta" href={back?'/?checkout=1':'/account'}>{back?'Продолжить оформление':'В кабинет'}</a></div>:
 !profile.email||finish?<div className="entry">
 <h1>{finish?'Задайте пароль':reset||forgot?'Восстановление пароля':'Личный кабинет'}</h1>
 <p>{finish?'Сохраните новый пароль, чтобы подтвердить адрес и войти.':reset?'Введите сохранённый код и новый пароль.':forgot?'Укажите почту для получения одноразовой ссылки.':mode==='register'&&profile.mail?'Отправим ссылку для подтверждения почты и создания пароля.':'Все ваши заказы и материалы для печати в одном месте.'}</p>
 {(login||mode==='register')&&<div className="buyerTabs"><button disabled={busy} aria-pressed={login} onClick={()=>change('login')}>Вход</button><button disabled={busy} aria-pressed={!login} onClick={()=>change('register')}>Регистрация</button></div>}
 <form onSubmit={form(mode)}>
 {!finish&&<label>Электронная почта<input type="email" name="email" autoComplete="email" required maxLength={254} placeholder="name@example.ru"/></label>}
 {reset&&<label>Код восстановления<input name="code" required autoComplete="off"/></label>}
 {(login||finish||reset||!profile.mail)&&<Password key={mode} current={login}/>}
 {feedback}
 <button className="cta" disabled={busy}>{busy?'Подождите…':login?'Войти':reset||finish?'Сохранить пароль':profile.mail?'Получить ссылку':'Создать кабинет'}</button>
 </form>
 {(forgot||finish)&&<button disabled={busy} onClick={()=>change('reset')}>Ввести резервный код</button>}
 <button disabled={busy} onClick={()=>change(reset||forgot||finish?'login':profile.mail?'forgot':'reset')}>{reset||forgot||finish?'Вернуться ко входу':'Забыли пароль?'}</button>
 <a href="/#privacy" target="_blank" rel="noopener">Политика конфиденциальности</a>
 </div>:
 <><div className="buyerHead"><div><h1>Личный кабинет</h1><span>{profile.email}{profile.verified?' · Почта подтверждена':''}</span></div><button disabled={busy} onClick={()=>run('logout')}><LogOut size={18}/>Выйти</button></div>
 {back&&<a className="cta" href="/?checkout=1">Продолжить оформление</a>}
 <div className="buyerNav">{tabs.map((t,i)=>{const Icon=icons[i];return <button key={t} aria-pressed={tab===i} onClick={()=>{T(i);D(false);E('');N('')}}><Icon size={18}/>{t}</button>})}</div>
 {feedback}
 {profile.mail&&!profile.verified&&<div className="verifyBox"><p>Подтвердите почту, чтобы увидеть гостевые заказы, оформленные на этот адрес. По ссылке нужно будет задать пароль заново.</p><button disabled={busy} onClick={()=>run('verify')}>Подтвердить почту</button></div>}
 {tab===0&&(materials.length?<div className="shelf">{materials.map(i=><article key={i.order.id+i.id}>{i.cover&&<img src={i.cover} alt=""/>}<h2>{i.name}</h2><small>{date(i.order)} · № {short(i.order)}</small><a className="cta" href={i.url} download><Download size={18}/>Скачать PDF</a></article>)}</div>:orders.length?<div className="entry"><BookOpen size={40}/><h2>Пока нет доступных PDF</h2><p>Здесь появятся бесплатные и оплаченные материалы. Имитация оплаты не открывает платные файлы.</p><button className="cta" onClick={()=>T(1)}>Посмотреть заказы</button></div>:empty('Здесь будут ваши материалы','После покупки откройте этот раздел, чтобы снова скачать PDF.'))}
 {tab===1&&(orders.length?orders.map(o=><article key={String(o.guest)+o.id}><div className="buyerHead"><div><h2>Заказ № {short(o)}</h2><span>{date(o)}{o.guest?' · Гостевой заказ':''}</span></div><strong>{rub(o.total)}</strong></div>
 <p>{status(o)}</p>
 {o.items.map(i=><div className="buyerLine" key={i.id}>{i.cover&&<img src={i.cover} alt=""/>}<div>{i.live?<a href={'/product/'+i.id}>{i.name}</a>:<b>{i.name}</b>}<span>{rub(i.price)}</span>
 {i.url&&<a href={i.url} download><Download size={17}/>Скачать PDF</a>}</div></div>)}
 <div className="buyerHead">{profile.mail&&o.status!=='pending'&&<button disabled={busy} onClick={()=>run('resend',{id:o.id,guest:o.guest})}>Отправить на почту</button>}<button onClick={async()=>{try{await navigator.clipboard.writeText('Здравствуйте! Вопрос по заказу № '+short(o));N('Номер заказа скопирован. Вставьте его в сообщении ВК.')}catch{N('Укажите в сообщении заказ № '+short(o))}}}>Скопировать номер</button><a href="https://vk.me/listoriya_kids" target="_blank" rel="noopener"><MessageCircle size={18}/>Помощь с заказом № {short(o)}</a></div>
 </article>):empty('Заказов пока нет','Выберите первый набор для занятий.'))}
 {tab===2&&(profile.saved?.length?<div className="shelf">{profile.saved.map(i=><article key={i.id}><img src={i.cover} alt=""/><a href={'/product/'+i.id}>{i.name}</a><span>{rub(i.price)}</span><button disabled={busy} onClick={()=>run('favorite',{id:i.id,on:false})}>Убрать из избранного</button></article>)}</div>:empty('В избранном пока пусто','Нажмите на сердечко в каталоге, чтобы сохранить набор.'))}
 {tab===3&&<><article><h2>Смена пароля</h2><p>Введите действующий пароль, затем новый. На других устройствах потребуется войти заново.</p><form onSubmit={form('change')}><Password current/><Password name="next"/><button className="cta" disabled={busy}>Сменить пароль</button></form></article>
 <article><h2>Удаление аккаунта</h2><p>Профиль и избранное будут удалены. Вы потеряете доступ к покупкам из этого кабинета. Записи заказов останутся в учёте магазина.</p>
 {deleting?<form onSubmit={form('delete')}><Password current/><button disabled={busy} className="danger">Подтвердить удаление аккаунта</button><button type="button" onClick={()=>D(false)}>Отмена</button></form>:<button className="danger" onClick={()=>D(true)}>Удалить аккаунт</button>}</article></>}
 </>}
 </main>
}