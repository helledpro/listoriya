"use client"
import {Accept} from "./accept"
import {useEffect,useState,useRef} from "react"
import {UserRound,ArrowLeft,FileText,Printer,House,ArrowUpDown,List,ArrowRight,Heart,ShoppingCart,LayoutGrid,ChevronRight,Search,SlidersHorizontal,X,Menu,ChevronDown,Check} from "lucide-react"
import type {Site,Product} from "./content"
import {Contacts} from './contacts'
import {Help} from './help'
import {documents} from './help-data'
import {labels,options} from "./books"
const money=(n:number)=>n.toLocaleString("ru-RU")+" ₽"
const sections=['По возрасту','Развитие и обучение','По тематикам','По формату','Сезонные материалы','Праздники','Для детского сада','Большие сборники']
const groups=[0,1,2,4,3,7,8,4],icons=['1f9f8','1f9e9','1f3a8','1f4da','1f342','1f381','1f3eb','1f4d6']
const notes=[
['Первые цвета, формы и пары','Сортировка, животные и игры на липучках','Счёт, сравнение и закономерности','Речь, логика и ориентирование в пространстве','Чтение, задачи и подготовка к школе'],
['Продолжить ряд и найти лишнее','Посчитать и сравнить группы','Найти отличие и подобрать пару','Рассказать историю по картинкам','Провести линии и вырезать детали','Пройти лабиринт и найти путь','Сравнить предметы по признакам','Нарисовать и собрать аппликацию','Рассмотреть природу и мир вокруг','Прочитать слова и решить примеры','Повторить ритм и провести линии двумя руками'],
['Лес, ферма и подводный мир','Бабочки, пчёлы и птицы','Сад, огород и урожай','Машины, поезда и путешествия','Инструменты и занятия взрослых','Лес, цветы и погода','Комнаты и домашние дела','Истории и персонажи','Планеты и ракеты','Города, регионы и народы','Еда и продукты'],
['Цветы и первые насекомые','Ягоды и подводный мир','Урожай и осенние изменения','Снеговики и новогодние игры']]
const info=['О проекте','Доставка и оплата','Контакты']
const fmt=(n:number)=>'PDF · '+n+(n%100>=11&&n%100<=14?' страниц':n%10===1?' страница':n%10>=2&&n%10<=4?' страницы':' страниц')+' · А4'
const shortSkills=['Логика','Математика','Внимание','Речь','Моторика','Пространственное мышление','Цвета и формы','Творчество','Окружающий мир','Подготовка к школе','Нейроигры']
function visibleTraits(tags:string[][]){
 const format=tags[4].find(t=>t!=='Развивающие задания')||tags[4][0]
 return Array.from(new Set([...tags[0],...tags[1],...tags[3],format].filter(Boolean)))
}
export default function Shop({site,productId}:{site:Site,productId?:string}){
 const {products:books,blocks:h}=site
 const index=books.findIndex(b=>b.id===productId)
 const empty:number[]=books.map(()=>0)
 const adminLink=site.owner?<a href="/admin">Управление сайтом</a>:null

 const [expanded,expand]=useState(false)
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[])
 const [cart,C]=useState(empty),[liked,L]=useState<number[]>([]),[chosen,set]=useState<string[]>([]),[query,Q]=useState(""),[limit,more]=useState(8),[panel,P]=useState(""),[busy,B]=useState(false),[error,E]=useState(""),[code,K]=useState("")
 const [downloads,D]=useState<{name:string,url:string|null}[]>([])
 const [email,setEmail]=useState(''),[amount,setAmount]=useState(0)
 const [sending,setSending]=useState(false),[delivery,setDelivery]=useState(''),[mailEnabled,setMail]=useState(false)
 const acceptance=useRef<{accepted:FormDataEntryValue|null,revision:FormDataEntryValue|null}|null>(null)
 const localLikes=useRef<number[]>([])
 const [buyer,identify]=useState<string|null|undefined>(undefined)
 useEffect(()=>{
  let alive=true
  function sync(){
   fetch('/api/account',{cache:'no-store'}).then(async r=>{
    if(!r.ok)throw Error()
    const user=await r.json()
    if(!alive)return
    identify(user.email)
    setMail(user.mail)
    if(user.email)L(books.flatMap((b,i)=>user.favorites?.includes(b.id)?[i]:[]))
    else L(localLikes.current)
    setEmail(user.email||'')
    if(location.search==='?checkout=1'){
     history.replaceState(history.state,'',location.pathname)
     P('Корзина')
    }
   }).catch(()=>{if(alive)identify(undefined)})
  }
  sync()
  const resume=(e:PageTransitionEvent)=>{if(e.persisted)sync()}
  window.addEventListener('pageshow',resume)
  return ()=>{alive=false;window.removeEventListener('pageshow',resume)}
 },[])
 const locked=books.some((b,i)=>cart[i]&&b.price>0&&!/^\/demo\d+\.pdf$/.test(b.pdf))
 const dialog=useRef<HTMLDialogElement>(null),key=useRef("")
 useEffect(()=>{function sync(){try{const saved=JSON.parse(localStorage.listoriaPDF||'{}')
 const ids:string[]=saved.ids||Array.from({length:22},(_,i)=>'base'+i)
 C(books.map(b=>saved.cart?.[ids.indexOf(b.id)]===1?1:0))
 localLikes.current=books.flatMap((b,i)=>saved.liked?.includes(ids.indexOf(b.id))?[i]:[])
 if(!buyer)L(localLikes.current)
 }catch{}}
 sync();window.addEventListener('pageshow',sync);window.addEventListener('storage',sync)
 return ()=>{window.removeEventListener('pageshow',sync);window.removeEventListener('storage',sync)}
 },[books,buyer])
 useEffect(()=>{if(panel){dialog.current?.showModal();dialog.current?.scrollTo(0,0)}else dialog.current?.close();document.body.style.overflow=panel?'hidden':'';return ()=>{document.body.style.overflow=''}},[panel])
 function save(c=cart,l=liked){C(c);L(l);try{localStorage.listoriaPDF=JSON.stringify({cart:c,liked:buyer?localLikes.current:l,ids:books.map(b=>b.id)})}catch{}}
 function change(i:number,d:number){key.current="";save(cart.map((q,j)=>j===i?Math.min(1,Math.max(0,q+d)):q))}
 const total=books.reduce((s,b,i)=>s+b.price*cart[i],0),count=cart.reduce((a,b)=>a+b,0),book=books[index]
 function remember(){if(!productId&&!help)history.replaceState({...history.state,listoriaView:{hash:location.hash,category,chosen,query,limit,sort,list,unfold,y:window.scrollY}},'')}
 function linkFor(i:number){
  return {href:'/product/'+encodeURIComponent(books[i].id)+(category?'#from='+encodeURIComponent(category):''),onClick:(e:React.MouseEvent<HTMLAnchorElement>)=>{
   if(productId||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
   remember()
  }}
 }
 async function toggleFav(i:number,on:boolean){
  if(!buyer){save(cart,on?liked.filter(j=>j!==i):[...liked,i]);return}
  if(sending)return
  setSending(true)
  try{
   const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json','x-listoriya-account':'1'},body:JSON.stringify({action:'favorite',id:books[i].id,on:!on})})
   if(!r.ok)throw Error()
   const {favorites}=await r.json()
   L(books.flatMap((b,n)=>favorites.includes(b.id)?[n]:[]))
  }catch{window.alert('Не удалось обновить избранное. Обновите страницу и повторите попытку.')}
  finally{setSending(false)}
 }
 function fav(i:number){let on=liked.includes(i);return <button className="circle fav" aria-label={on?"Убрать из избранного":"В избранное"} aria-pressed={on} disabled={sending||buyer===undefined} onClick={()=>toggleFav(i,on)}><Heart size={21} fill={on?'#fb633b':'none'} color={on?'#fb633b':'currentColor'}/></button>}
 function buy(i:number){return cart[i]?(panel==="Корзина"?<button aria-label="Убрать из корзины" onClick={()=>change(i,-1)}><X size={20}/></button>:<button className="add" onClick={()=>P("Корзина")}>В корзине</button>):<button className="add" onClick={()=>change(i,1)}>{category!==null&&<ShoppingCart size={21}/>}В корзину</button>}
 const toggle=(t:string)=>{set(chosen.includes(t)?chosen.filter(x=>x!==t):[...chosen,t]);more(9)}
 const [help,helpSet]=useState('')
 const [category,categorySet]=useState<string|null>(null)
 const [sort,sortSet]=useState('popular'),[list,listSet]=useState(false),[unfold,unfoldSet]=useState<number[]>([])
 const [origin,originSet]=useState('')
 function navigate(t:string|null,q=''){
   helpSet("");categorySet(t);expand(false);P("");set(t&&options.flat().includes(t)?[t]:[]);Q(q);more(9);sortSet('popular');unfoldSet([])
   requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))
 }
 useEffect(()=>{
   function restore(){
     if(productId){originSet(new URLSearchParams(location.hash.slice(1)).get('from')||'');return}
     const saved=history.state?.listoriaView
     if(saved&&saved.hash===location.hash){
       helpSet('');expand(false);P('');categorySet(saved.category);set(saved.chosen);Q(saved.query);more(saved.limit);sortSet(saved.sort);listSet(saved.list);unfoldSet(saved.unfold)
       requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo({top:saved.y,behavior:'instant'})))
       return
     }
     const parts=location.hash.slice(1).split('?')
     const page=parts[0].split('/')[0]
     const isHelp=page==='faq'||Object.hasOwn(documents,page)
     helpSet(isHelp?parts[0]:'')
     if(isHelp||!parts[0])requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))
     if(parts[0]!=='catalog'){categorySet(null);set([]);Q('');expand(false);P("");return}
     const params=new URLSearchParams(parts[1]),t=params.get('section')||''
     navigate(sections.includes(t)||options.flat().includes(t)?t:'',params.get('q')||'')
   }
   restore();window.addEventListener('hashchange',restore)
   return ()=>window.removeEventListener('hashchange',restore)
 },[])
 function go(t='',q=''){
   const params=new URLSearchParams()
   if(t)params.set('section',t)
   if(q)params.set('q',q)
   const hash='#catalog'+(params.size?'?'+params:'')
   if(productId){location.assign('/'+hash);return}
   if(location.hash!==hash){remember();history.pushState(null,'',hash)}else history.replaceState({...history.state,listoriaView:null},'',hash)
   navigate(t,q)
 }
 const sectionIndex=sections.slice(0,7).indexOf(category||'')
 const primary=groups[sectionIndex]??-1
 const filterOrder=[0,4,3,2,1,7,5,6,8,9]
 if(primary>=0)filterOrder.unshift(...filterOrder.splice(filterOrder.indexOf(primary),1))
 const active=category&&chosen.includes(category)?category:''
 const k=options.findIndex(g=>g.includes(active)),parent=active===sections[7]?-1:groups.indexOf(k)
 const available=options.map((group,g)=>group.map(t=>books.filter(b=>b.tags[g].includes(t))))
 const has=(g:number,j:number)=>!!available[g][j]?.length
 const nonempty=(i:number)=>i===7?has(4,11):available[groups[i]].some(a=>a.length)
 const source=book?.tags.flat().includes(origin)||sections.slice(0,7).includes(origin)?origin:book?.tags[0][0]||''
 const trail=source===sections[7]?-1:groups.indexOf(options.findIndex(g=>g.includes(source)))
 const backLink=source?'/#catalog?section='+encodeURIComponent(source):'/#catalog'
 function backToShelf(e:React.MouseEvent<HTMLAnchorElement>){
   if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&document.referrer===location.origin+'/'&&history.length>1){e.preventDefault();history.back()}
 }
 const heading=primary>=0?h['title'+sectionIndex].replaceAll('\n',' '):active||'Каталог материалов'
 const description=primary>=0?h['caption'+sectionIndex].replaceAll('\n',' '):active===options[1][0]?'Задания, которые развивают сообразительность, внимание и умение рассуждать':(notes[k]?.[options[k]?.indexOf(active)]||'Игры и задания для занятий дома и в детском саду. Скачайте PDF и распечатайте на А4.')
 function traits(b:Product,full=false){
   const values=full?Array.from(new Set(b.tags.flat())):visibleTraits(b.tags)
   return <ul className="traits" aria-label="Характеристики материала">{values.map(t=><li key={t}><button type="button" title={t} onClick={()=>go(t)}>{full?t:(shortSkills[options[1].indexOf(t)]||t)}</button></li>)}</ul>
 }
 const norm=(x:string)=>x.toLowerCase().replaceAll('ё','е')
 const found=books.map((b,i)=>i).filter(i=>{let b=books[i];return (primary<0||b.tags[primary].length>0||(primary===8&&b.tags[5].includes("Детский сад")))&&options.every((group,k)=>!group.some(t=>chosen.includes(t))||b.tags[k].some(t=>chosen.includes(t)))&&norm([b.name,b.desc,...b.tags.flat()].join(' ')).includes(norm(query.trim()))})
 const enter=(j:number)=>go(sections[j])
 const flip=(g:number)=>unfoldSet(unfold.includes(g)?unfold.filter(v=>v!==g):[...unfold,g])
 const tagged=(i:number,t:string)=>Number(books[i].tags[9].includes(t))
 const sorted=[...found].sort((a,b)=>sort==="asc"?books[a].price-books[b].price:sort==="desc"?books[b].price-books[a].price:sort==="new"?tagged(b,'Новинки')-tagged(a,'Новинки'):(tagged(b,'Хиты продаж')-tagged(a,'Хиты продаж')||a-b)*(sort==='popular'?1:-1))
 const nav=<><button onClick={()=>go()}>Все материалы</button>{sections.map((s,j)=>nonempty(j)&&<button key={s} onClick={()=>enter(j)}>{s}</button>)}{options[9].map((t,j)=>has(9,j)&&<button key={t} onClick={()=>go(t)}>{t}</button>)}</>
 const extra=info.map(t=><button key={t} onClick={()=>{E("");P(t)}}>{t}</button>)
 const logo=<a className={h.imageLogo?"logo":"logo wordmark"} href="/"><img className="brand" src={h.imageLogo||"/art/listoria.svg"} alt="Листория"/>{h.tagline&&<em>{!h.imageLogo&&h.tagline==="Игры и задания для детей"?<>Игры и задания<br/>для детей</>:h.tagline}</em>}</a>
 const order=[0,1,2,4,5,3,6,7].filter(nonempty)
 const short=['Логика и мышление','Математика и счёт','Внимание и восприятие','Речь и коммуникация','Моторика и графика']
 const links=[[0,1,2,3,4],[0,1,3,2,4],[0,3,5,8,7],[0,3,4,5,6],[0,1,2,3],[0,4,1,2,3],[0,3,4],[11,10]].map((a,i)=>a.filter(j=>has(groups[i],j)))
 const colors=['#ffe2bd','#d3edff','#ffdfb9','#d7eee9','#e2e5ff','#ffd9dc','#fae6bd','#ebdcff']
 const prompts=['Сколько лет ребёнку?','Что будем развивать?','Что интересно ребёнку?','Как будем заниматься?','Выберите время года','К какому празднику готовимся?','Что нужно для группы?','Несколько игр и заданий в одном наборе']
 const used=new Set<string>()
 const branches=primary<0?[]:options[primary].flatMap((t,j)=>{
   const matches=available[primary][j],n=matches.length
   if(!n)return []
   const preferred=primary===0?['base5','base0','base4','base8','base12'][j]:''
   const b=matches.find(b=>b.id===preferred)||matches.find(b=>!used.has(b.id))||matches[0]
   used.add(b.id)
   const image=/^base\d+$/.test(b.id)&&b.cover==='/'+b.id.slice(4)+'.webp'?'/catalog/'+b.id+'.webp':b.cover
   return [<button className="branch" key={t} onClick={()=>go(t)}>
    <img alt="" src={image}/><span><strong>{t}</strong>{notes[primary]?.[j]&&<small>{notes[primary][j]}</small>}
    <em>{n} {n%100>=11&&n%100<=14?'материалов':n%10===1?'материал':n%10>=2&&n%10<=4?'материала':'материалов'}<ArrowRight size={18}/></em></span>
   </button>]
 })
 function banner(i:number){
   return <div className="hubBanner" style={{background:'linear-gradient(112deg,#fffaf1,'+colors[i]+')'}}><div><h1>{heading}</h1><p>{prompts[i]}</p></div><img src={h['imageTile'+i]||'/tile'+i+'.webp'} alt=""/></div>
 }
 const find=(e:React.FormEvent)=>{e.preventDefault();go("",query.trim())}
 const search=books.length>0&&<form className="topfind" role="search" onSubmit={find}><button aria-label="Найти"><Search size={20}/></button><input type="search" aria-label="Поиск материалов" placeholder="Поиск..." value={query} onChange={e=>{Q(e.target.value);more(9)}}/></form>
 function productCard(i:number){
 const b=books[i],badges=b.tags[9],badge=badges.includes('Акции')?'Акция':badges.includes('Хиты продаж')?'Хит':badges.includes('Новинки')?'Новинка':''
 const original=/^base\d+$/.test(b.id)&&b.cover==='/'+b.id.slice(4)+'.webp'
 return <article key={b.id}>
 <a className="picture" {...linkFor(i)}><img className={original?'':'uploaded'} loading="lazy" src={original?'/catalog/'+b.id+'.webp':b.cover} alt={b.name}/>{badge&&<b data-kind={badge}>{badge}</b>}</a>
 {fav(i)}
 <div className="itemInfo"><a {...linkFor(i)}>{b.name}</a>{traits(b)}{primary<0&&list&&<p>{b.desc}</p>}
 <small>{fmt(b.pages)}</small>
 <div><strong>{money(b.price)}</strong>{buy(i)}</div></div></article>}
 async function submit(){
  if(busy||!count)return
  B(true);E("")
  try{
   key.current ||= crypto.randomUUID()
   const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account:!!buyer,email:email.trim(),confirm:true,...acceptance.current,id:key.current,cart,ids:books.map(b=>b.id),total})})
   if(r.status===412)return E("Обновите страницу и примите актуальные условия.")
   if(r.status===429)return E("Слишком много попыток. Повторите позже.")
   if(r.status===401)return E("Вход в кабинет изменился. Обновите страницу и проверьте заказ.")
   if(r.status===409)return E("Состав или стоимость заказа изменились. Обновите страницу и проверьте корзину.")
   if(r.status===400)return E("Вернитесь к оформлению и проверьте почту и состав заказа.")
   if(!r.ok)throw Error()
   const result=await r.json()
   if(result.status==='pending'&&result.confirmationUrl){location.assign(result.confirmationUrl);return}
   if(result.status!=='simulated'||result.id!==key.current||!Array.isArray(result.files))throw Error()
   setDelivery(result.mail);K(result.id.slice(0,8).toUpperCase());D(result.files);setAmount(result.total)
   save(empty);key.current="";setEmail(buyer||"");P("Заказ оформлен")
  }catch{E("Не удалось оформить заказ. Корзина сохранена. Попробуйте ещё раз.")}
  finally{B(false)}
 }
 const emptyCatalog=<section className="nothing" style={{margin:'32px auto',padding:'32px 18px',maxWidth:720,textAlign:'center',borderRadius:24,background:'linear-gradient(115deg,#f3f9e6,#fff8eb)'}}>
 <h2 style={{color:'#204627',margin:'0 0 10px'}}>Готовим материалы для занятий</h2>
 <p>Скоро здесь появятся игры и задания для печати.</p>
 {site.owner&&<a className="cta" href="/admin">Добавить материал</a>}
 </section>
 return <main><header>{logo}<nav><button className="catalogBtn" aria-controls="mega" aria-expanded={expanded} onClick={()=>books.length?expand(!expanded):go()}><LayoutGrid size={21}/>Каталог{books.length>0&&<ChevronDown size={16}/>}</button>{options[9].map((t,j)=>has(9,j)&&<button key={t} onClick={()=>go(t)}>{t}</button>)}<button onClick={()=>P("О проекте")}>О проекте</button></nav>
 <div className="actions">{search}<a href="/account" aria-label="Личный кабинет" title={buyer?'Мои покупки':'Личный кабинет'}><UserRound size={23}/></a><button aria-label="Избранное" onClick={()=>P("Избранное")}><Heart fill={liked.length?"#ed8569":"none"}/></button><button className="basket" aria-label={"Корзина "+count} onClick={()=>P("Корзина")}><ShoppingCart size={25}/>{count>0&&<b>{count}</b>}</button><button className="mobile" aria-label="Меню" onClick={()=>P("Меню")}><Menu/></button></div></header>
 {expanded&&<div id="mega">{order.map(i=><div key={i}><button className="head" onClick={()=>enter(i)}><img alt="" src={'/icons/'+icons[i]+'.svg'}/>{h["title"+i].replaceAll("\n"," ")}</button>{links[i].map(j=>{const t=options[groups[i]][j];return <button key={j} onClick={()=>go(t)}>{(i===4||i===5)&&<img className="mini" alt="" src={"/icons/"+(i===4?["1f337","2600","1f342","2744"]:["1f384","1f380","2b50","1f514","1f338","1f680"])[j]+".svg"}/>}{i===1?short[j]:i===3&&j===0?'Игры на липучках':i===6&&j===3?'Материалы для занятий':i===7&&j===10?'Тематические наборы':t}</button>})}{i!==7&&links[i].length<available[groups[i]].filter(a=>a.length).length&&<button className="view" onClick={()=>enter(i)}>Показать все<ChevronRight size={13}/></button>}</div>)}<button className="seeAll" onClick={()=>go()}>Все материалы <ArrowRight size={17}/></button></div>}
 {book?<section className="productPage">
 <div className="crumbs"><a href="/" aria-label="Главная"><House size={18}/></a><ChevronRight/><a href="/#catalog">Каталог</a>{trail>=0&&<><ChevronRight/><button onClick={()=>enter(trail)}>{sections[trail]}</button></>}{source&&<><ChevronRight/><a href={backLink} onClick={origin?backToShelf:undefined}>{source}</a></>}<ChevronRight/><span>{book.name}</span></div>
 <div className="productLayout">
 <div className="gallery">
 {/^base\d+$/.test(book.id)&&book.cover==='/'+book.id.slice(4)+'.webp'?
 <div className="bigArt"><img src={'/catalog/'+book.id+'.webp'} alt={book.name} fetchPriority="high"/></div>:<div className="bigArt paperView"><img src={book.cover} alt={book.name}/></div>}
 </div>
 <div className="productCopy">
 <h1>{book.name}</h1>
 <div className="fileInfo"><FileText size={19}/>{fmt(book.pages)}</div>
 <p>{book.desc}</p>
 {traits(book)}
 <div className="purchase"><strong>{money(book.price)}</strong>{buy(index)}{fav(index)}</div>
 <div className="printNote"><Printer size={21}/><span>Электронный материал для печати на А4.</span></div>
 <details><summary>Все характеристики<ChevronDown size={18}/></summary>{traits(book,true)}</details>
 </div></div>
 <a className="returnLink" href={backLink} onClick={backToShelf}>Вернуться к материалам</a>
 </section>:help?<Help route={help} h={h}/>:category!==null&&!books.length?<div className="collection"><div className="crumbs"><a href="/">Главная</a><ChevronRight/>Каталог</div>{emptyCatalog}</div>:category!==null?( <div className="collection">
 <div className="crumbs"><a href="/" aria-label="Главная"><House size={20}/></a><button onClick={()=>go()}>Каталог</button>{parent>=0&&<><ChevronRight/><button onClick={()=>enter(parent)}>{sections[parent]}</button></>}{(active||primary>=0)&&<><ChevronRight/><span>{heading}</span></>}</div>
 {primary>=0?<div className="hub">
 {banner(sectionIndex)}
 <div className="hubBar"><h2>{['Возраст ребёнка','Направления развития','Темы','Форматы занятий','Времена года','Праздничные подборки','Материалы для воспитателей'][sectionIndex]}</h2><button onClick={()=>go()}>Все материалы <ArrowRight size={17}/></button></div>
 <div className="branchGrid">{branches}</div>
 {sorted.length>0&&<div className="listing featured"><h2>Популярные материалы раздела</h2><div className="goods">{sorted.slice(0,3).map(productCard)}</div>
</div>}
 </div>:<div className="shelf">
 <aside aria-label="Фильтры каталога">
 {filterOrder.map(g=>{
 if(active&&g===k)return null
 const items=(g===4?[0,3,4,1,11,2,5,6,7,8,9,10]:g===2?[0,3,5,8,1,2,4,6,7,9,10]:options[g].map((_,j)=>j)).filter(j=>has(g,j))
 if(!items.length)return null
 const n=g===2?4:g===4?5:g===0?5:g===3?4:0
 const open=unfold.includes(g)
 return <div key={g} className="facet">
 {n?<h3>{labels[g]}</h3>:<button aria-expanded={open} onClick={()=>flip(g)}>{labels[g]}<ChevronDown size={16}/></button>}
 {items.filter((j,pos)=>open||pos<n||chosen.includes(options[g][j])).map(j=>{
 const t=options[g][j],icon=g===3?['1f337','2600','1f342','2744'][j]:g===2?['1f43b','1f41d','1f34e','1f697','1f527','1f332','1f3eb','1f4d6','1f680','1f30e','1f373'][j]:''
 return <label key={t} className={icon?'illustrated':''}><input type="checkbox" checked={chosen.includes(t)} onChange={()=>toggle(t)}/>{icon&&<img src={'/icons/'+icon+'.svg'} alt=""/>}{t==='Большие сборники'?'Сборники':t}</label>})}
 {n>0&&items.length>n&&<button className="reveal" onClick={()=>flip(g)}>{open?'Свернуть':'Показать ещё'}<ChevronDown size={15}/></button>}
 </div>})}
 </aside>
 <div className="listing">
 {active===sections[7]?banner(7):<div className="catHero">
 <div><h1 className={heading.length>24?'long':''}>{heading==='Логика и мышление'?<>Логика<br/>и мышление</>:heading}</h1>
 <p>{description}</p><button onClick={()=>document.getElementById('results')?.scrollIntoView({behavior:'smooth'})}>Выбрать материалы <ArrowRight size={19}/></button></div>
 <span>Учимся<br/>играя!<Heart fill="#f3a448" stroke="none"/></span>
 </div>}
  <div id="results" className="sortline">
 <button className="filterMobile" onClick={()=>P("Фильтры")}><SlidersHorizontal size={17}/>Фильтры</button>
 <button aria-pressed={sort.startsWith('popular')} onClick={()=>sortSet(sort==='popular'?'popularRev':'popular')}><ArrowUpDown size={20}/>По популярности<ChevronDown size={14}/></button>
 <button aria-pressed={sort==='new'} onClick={()=>sortSet('new')}>По новизне</button>
 <button aria-pressed={sort==='asc'||sort==='desc'} onClick={()=>sortSet(sort==='asc'?'desc':'asc')}>По цене<ChevronDown size={16} style={{transform:sort==='asc'?'rotate(180deg)':''}}/></button>
 <div><button aria-label="Сетка" aria-pressed={!list} onClick={()=>listSet(false)}><LayoutGrid/></button><button aria-label="Список" aria-pressed={list} onClick={()=>listSet(true)}><List/></button></div>
 </div>
 {(chosen.some(t=>t!==active)||query)&&<div className="tags">{query&&<button onClick={()=>Q('')}>{query}<X size={15}/></button>}{chosen.filter(t=>t!==active).map(t=><button key={t} onClick={()=>toggle(t)}>{t}<X size={15}/></button>)}<button onClick={()=>go(active)}>Сбросить фильтры</button></div>}
 {!found.length&&<div className="nothing"><h3>Нет подходящих материалов</h3><button className="add" onClick={()=>go()}>Все материалы</button></div>}
 <div className={'goods'+(list?' asList':'')}>{sorted.slice(0,limit).map(productCard)}</div>
 {limit<found.length&&<button className="cta more" onClick={()=>more(limit+9)}>Показать ещё</button>}
 </div></div>}</div>
):<>
 <section className={"hero"+(h.imageHero?" customhero":"")}><img fetchPriority="high" className="scene" src={h.imageHero||"/hero.webp"} alt="Девочка и лисёнок на солнечной поляне"/><div className="intro"><h1><span>{h.headline}</span><br/>{h.second}</h1><p>{h.motto}</p><button className="cta" onClick={()=>go()}>{h.button}<ChevronRight size={19}/></button></div>
 <div className="cloud">Для детей<br/>от 1 до 7 лет<Heart fill="#f3a448" stroke="none"/></div></section>
 {!books.length?emptyCatalog:<><section id="sections" aria-label="Разделы каталога"><div className="tiles">{order.map(i=><button key={i} onClick={()=>enter(i)}><span style={{whiteSpace:"pre-line"}}>{h["title"+i]}<em>{h["caption"+i]}</em></span><img className="tileArt" alt="" src={h['imageTile'+i]||'/tile'+i+'.webp'}/><i><ChevronRight size={19}/></i></button>)}</div></section>
 <section id="books"><div className="row"><h2>{h.catalog}</h2><button className="bag" onClick={()=>P('Фильтры')}><SlidersHorizontal size={19}/>Фильтры{chosen.length>0&&<b>{chosen.length}</b>}</button></div>
 <div className="toolbar"><div className="filters">{options[0].map((t,j)=>has(0,j)&&<button key={t} aria-pressed={chosen.includes(t)} onClick={()=>toggle(t)}>{t}</button>)}</div><label className="search"><Search size={20}/><input aria-label="Поиск по каталогу" type="search" value={query} onChange={e=>{Q(e.target.value);more(9)}} placeholder="Найти задание"/></label></div>
 {(chosen.length>0||query)&&<div className="tags"><b aria-live="polite">Найдено · {found.length}</b>{chosen.map(t=><button key={t} onClick={()=>toggle(t)}>{t}<X size={15}/></button>)}<button className="all" onClick={()=>go()}>Сбросить всё</button></div>}
 {!found.length&&<div className="nothing"><h3>{chosen.includes('Физическое пособие')?'Пока доступны только PDF':'Нет подходящих материалов'}</h3><p>Попробуйте убрать часть фильтров или изменить запрос.</p><button className="add" onClick={()=>go()}>Все материалы</button></div>}
 <div className="grid">{found.slice(0,limit).map(i=>{const b=books[i];return <article key={i}><a className="cover" {...linkFor(i)}><img loading="lazy" src={b.cover} alt={b.name}/></a>{fav(i)}<div className="row"><a className="title" {...linkFor(i)}>{b.name}</a></div>{traits(b)}<div className="meta">{fmt(b.pages)}</div><div className="row"><strong>{money(b.price)}</strong>{buy(i)}</div></article>})}</div>
 {limit<found.length&&<button className="cta more" onClick={()=>more(limit+8)}>Показать ещё {Math.min(8,found.length-limit)}</button>}</section></>}
 </>}
 {!help&&!productId&&<section id="play"><h2>{h.guide}</h2>{[0,1,2].map(n=>[h["q"+n],h["a"+n]]).map(([q,a])=><details key={q}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}</section>}
 <footer className="storeFoot"><div>{logo}{adminLink}</div>
 <div className="footCols">
 <div><h3>О проекте</h3><button onClick={()=>P("О проекте")}>О Листории</button><a href="/#catalog">Наши материалы</a></div>
 <div><h3>Покупателям</h3><a href="/#faq/order">Как купить</a><a href="/#faq/payment">Оплата</a><a href="/#faq/download">Скачивание</a><a href="/#faq/print">Печать</a></div>
 <div><h3>Информация</h3><a href="/#faq">Вопросы и ответы</a>{Object.entries(documents).map(([id,[title]])=><a key={id} href={'/legal/'+id}>{title}{id==='offer'?' (проект)':''}</a>)}</div>
 <div><h3>Контакты и поддержка</h3><Contacts/><a href="/account">Личный кабинет</a></div>
 </div></footer><div className="credits">Иллюстрации <a href="https://github.com/jdecked/twemoji">Twemoji</a> © Twitter и соавторы · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div>
 <dialog ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)P("")}} onClick={e=>{if(e.target===dialog.current&&!busy)P("")}} aria-label={panel}><div className="inside"><div className="row"><h3>{panel}</h3><button className="circle" aria-label="Закрыть" disabled={busy} onClick={()=>P("")}><X/></button></div>
 {panel==="Меню"&&<>{search}<a href="/" onClick={()=>P("")}>Главная</a>{nav}<a href="/account">Личный кабинет</a><a href="/#faq" onClick={()=>P("")}>Вопросы и ответы</a>{extra}{adminLink}</>}
 {panel==="Фильтры"&&<><div className="filterbody">{filterOrder.filter(g=>(!active||g!==k)&&available[g].some(a=>a.length)).map(k=><details key={k} open={k===filterOrder[0]||options[k].some(x=>chosen.includes(x))}><summary>{labels[k]}<ChevronDown/></summary>{options[k].filter((_,j)=>has(k,j)).map(x=><label key={x}><input type="checkbox" checked={chosen.includes(x)} onChange={()=>toggle(x)}/>{x}</label>)}</details>)}</div><div className="filterend"><button onClick={()=>{set(active?[active]:[]);Q("");more(9)}}>Сбросить</button><button className="add" onClick={()=>P("")}>Показать · {found.length}</button></div></>}
 {panel==="О проекте"&&<><p style={{whiteSpace:"pre-line"}}>{h.about}</p><a href={help||productId?"/#faq/use":"#play"} onClick={()=>P("")}>{h.guide}</a></>}
 {panel==="Контакты"&&<><p>По всем вопросам пишите в сообщения сообщества ВКонтакте.</p><Contacts/></>}
 
 {panel==="Доставка и оплата"&&<><p style={{whiteSpace:"pre-line"}}>{h.payment}</p></>}
 {["Корзина","Избранное"].includes(panel)&&<>{books.map((b,i)=>(panel==="Корзина"?cart[i]>0:liked.includes(i))&&<div className="item" key={i}><a {...linkFor(i)}><img src={b.cover} alt={b.name}/></a><div><a {...linkFor(i)}>{b.name}</a><br/>{money(b.price)}</div>{panel==="Избранное"?fav(i):buy(i)}</div>)}
 {(panel==="Корзина"?!count:!liked.length)?<><p>{panel==="Корзина"?"Корзина пока пуста":"Нажмите на сердечко, чтобы сохранить набор здесь."}</p><a className="cta" href="/#catalog" onClick={()=>P("")}>Выбрать набор</a></>:panel==="Корзина"&&<><h3 className="row">Итого <span>{money(total)}</span></h3><button className="cta" onClick={()=>{E("");P("Оформление заказа")}}>Оформить заказ</button><button onClick={()=>P("")}>Продолжить покупки</button></>}</>}
 {panel==="Оформление заказа"&&<form className="payFlow" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);acceptance.current={accepted:f.get("accepted"),revision:f.get("revision")};E("");P("Оплата")}}>
 <div className="bill">{books.map((b,i)=>cart[i]>0&&<div key={b.id}>{b.name}<b>{money(b.price)}</b></div>)}<div><strong>Итого</strong><strong>{money(total)}</strong></div></div>
 {buyer?<p>Заказ сохранится в разделе «Мои покупки».<br/><b>{buyer}</b></p>:<><a className="cta" href="/account?checkout=1">Войти или зарегистрироваться</a><p>Войдите, чтобы сохранить заказ в кабинете. {mailEnabled?'Гостевой заказ можно найти в кабинете после подтверждения почты.':'Можно оформить заказ без входа. Для истории покупок войдите заранее.'}</p><label>Электронная почта<input type="email" name="email" autoComplete="email" required pattern="[^@ ]+@[^@ ]+[.][^@ ]+" maxLength={254} value={email} onChange={e=>{key.current="";setEmail(e.target.value)}} placeholder="name@example.ru"/></label></>}
 <Accept rev={site.rev}/><a href="/legal/delivery" target="_blank" rel="noopener">Получение и возврат</a>
 <button className="cta" disabled={!count}>Проверить заказ <ArrowRight size={18}/></button><button type="button" onClick={()=>P("Корзина")}>Вернуться в корзину</button></form>}
 {panel==="Оплата"&&<div className="payFlow">
 <div className="paySummary"><span>К оплате</span><strong>{money(total)}</strong><small>{email}</small></div>
 <p>Это имитация оплаты. Деньги не спишутся, данные карты не нужны.</p>
 {locked&&<p>Закрытые PDF останутся недоступны до подключения оплаты.</p>}
 {error&&<p role="alert">{error}</p>}
 <button type="button" disabled={busy||!count} className="cta" onClick={submit}>{busy?"Оформляем заказ…":"Подтвердить без списания"}</button>
 <button disabled={busy} onClick={()=>{E("");P("Оформление заказа")}}>Изменить заказ</button></div>}
 {panel==="Заказ оформлен"&&<div className="payFlow">
 <div className="paySummary" role="status"><Check size={30}/><strong>Заказ № {code}</strong><span>Сумма заказа · {money(amount)}</span><small>Деньги не списаны</small></div>
 {delivery==='sent'&&<p>Письмо с заказом отправлено. Ссылки на доступные PDF действуют 24 часа.</p>}
 {delivery==='failed'&&<p>Заказ сохранён, но письмо отправить не удалось. Сохраните номер заказа и обратитесь в поддержку.</p>}
 {buyer?<a className="cta" href="/account#orders">Мои покупки</a>:downloads.some(f=>f.url)&&<p>Сохраните PDF на устройство до закрытия окна.</p>}
 {downloads.map((f,i)=>f.url?<a className="sample" key={i} href={f.url} download>Скачать «{f.name}» · PDF</a>:<p key={i}>«{f.name}» — файл доступен только после реальной оплаты.</p>)}
 <button className="cta" onClick={()=>P("")}>Готово</button></div>}</div></dialog></main>
}
