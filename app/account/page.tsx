"use client"
import {useEffect,useState} from 'react'
import {ArrowLeft,Download,LogOut,BookOpen} from 'lucide-react'
import './account.css'

type Purchase={id:string,date:string,total:number,status:string,items:{id:string,name:string,cover?:string,url?:string,price:number}[]}
const rub=(n:number)=>n.toLocaleString('ru-RU')+' ₽'
async function request(data?:object){
 const r=await fetch('/api/account'+(data?'':'?orders=1'),data?{method:'POST',headers:{'Content-Type':'application/json','x-listoriya-account':'1'},body:JSON.stringify(data)}:{cache:'no-store'})
 const value=await r.json()
 if(!r.ok)throw Error(value.error||'Повторите попытку.')
 return value
}
export default function Account(){
 const [profile,set]=useState<{email:string|null,orders?:Purchase[]}|null>(null)
 const [mode,M]=useState('login'),[busy,B]=useState(false),[error,E]=useState(''),[code,C]=useState(''),[back,R]=useState(false)
 const login=mode==='login',reset=mode==='reset'
 function change(m:string){M(m);E('')}
 function fail(e:unknown){E(e instanceof Error?e.message:'Не удалось загрузить кабинет.')}
 useEffect(()=>{
  document.title='Личный кабинет — Листория'
  R(location.search==='?checkout=1')
  let alive=true
  request().then(v=>{if(alive)set(v)}).catch(e=>{if(alive)fail(e)})
  function resume(e:PageTransitionEvent){if(e.persisted)location.reload()}
  window.addEventListener('pageshow',resume)
  return ()=>{alive=false;window.removeEventListener('pageshow',resume)}
 },[])
 async function submit(data?:FormData){
  if(busy)return
  B(true);E('')
  try{
   const v=await request(data?{action:mode,...Object.fromEntries(data)}:{action:'logout'})
   if(!data){set({email:null});C('');change('login');R(false)}
   else if(v.recovery){C(v.recovery);set({email:v.email})}
   else location.replace(back?'/?checkout=1':'/account')
  }catch(e){fail(e)}finally{B(false)}
 }
 return <main className="buyer">
 <div className="buyerTop"><a href={back?'/?checkout=1':'/'}><ArrowLeft size={18}/>{back?'К заказу':'В магазин'}</a><a href="/"><img src="/art/listoria.svg" alt="Листория" width="154"/></a></div>
 {!profile? <div role="status">{error?<button onClick={()=>location.reload()}>{error} Повторить</button>:'Загружаем кабинет…'}</div>:
 !profile.email?<div className="entry">
 <h1>{reset?'Восстановление пароля':'Личный кабинет'}</h1>
 <p>{reset?'Введите код, который вы сохранили при регистрации, и новый пароль.':'Здесь сохраняются ваши заказы и доступные для печати материалы.'}</p>
 {!reset&&<div className="buyerTabs"><button aria-pressed={login} onClick={()=>change('login')}>Вход</button><button aria-pressed={!login} onClick={()=>change('register')}>Регистрация</button></div>}
 <form onSubmit={e=>{e.preventDefault();submit(new FormData(e.currentTarget))}}>
 <label>Электронная почта<input type="email" name="email" autoComplete="email" required maxLength={254} placeholder="name@example.ru"/></label>
 {reset&&<label>Код восстановления<input name="code" required autoComplete="off"/></label>}
 <label>{login?'Пароль':'Новый пароль'}<input key={mode} type="password" name="password" required minLength={10} maxLength={128} placeholder="От 10 символов" autoComplete={login?'current-password':'new-password'}/></label>
 {error&&<p role="alert">{error}</p>}
 <button className="cta" disabled={busy}>{busy?'Подождите…':login?'Войти':reset?'Сменить пароль':'Создать кабинет'}</button>
 </form>
 <button disabled={busy} onClick={()=>change(reset?'login':'reset')}>{reset?'Вернуться ко входу':'Забыли пароль?'}</button>
 <a href="/#privacy" target="_blank" rel="noopener">Политика конфиденциальности</a>
 </div>:code?<div className="entry"><h1>Сохраните код восстановления</h1><p>Он понадобится, если вы забудете пароль. Код показывается один раз. Не передавайте его другим людям.</p><code>{code}</code>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(code);E('Код скопирован')}catch{E('Выделите код и скопируйте вручную')}}}>Скопировать код</button><span role="status">{error}</span>
 <a className="cta" href={back?'/?checkout=1':'/account'}>{back?'Продолжить оформление':'К моим покупкам'}</a></div>:
 <><div className="buyerHead"><div><h1>Мои покупки</h1><span>{profile.email}</span></div><button disabled={busy} onClick={()=>submit()}><LogOut size={18}/>Выйти</button></div>
 {error&&<p role="alert">{error}</p>}
 {back&&<a className="cta" href="/?checkout=1">Продолжить оформление</a>}
 {!profile.orders?.length?<div className="entry"><BookOpen size={42} color="#477744"/><h2>Покупок пока нет</h2><p>Оформите заказ после входа, и он появится здесь.</p><a className="cta" href="/#catalog">Выбрать материалы</a></div>:
 profile.orders.map(o=><article key={o.id}><div className="buyerHead"><div><h2>Заказ № {o.id.slice(0,8).toUpperCase()}</h2><span>{new Date(o.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})}</span></div><strong>{rub(o.total)}</strong></div>
 <p>{o.status==='simulated'?(o.total?'Имитация оплаты · деньги не списаны':'Бесплатный заказ'):'Ожидает оплаты'}</p>
 {o.items.map(i=><div className="buyerLine" key={i.id}>{i.cover&&<img src={i.cover} alt=""/>}<div>{i.cover?<a href={'/product/'+i.id}>{i.name}</a>:<b>{i.name}</b>}<span>{rub(i.price)}</span>
 {i.url?<a href={i.url} download><Download size={17}/>Скачать PDF</a>:<small>{i.price?'PDF откроется после реальной оплаты.':'Файл пока недоступен.'}</small>}</div></div>)}</article>)}
 <a href="https://vk.me/listoriya_kids">Помощь с заказом</a></>}
 </main>
}