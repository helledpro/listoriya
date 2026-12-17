"use client"
import {useEffect,useState,useRef} from "react"
import {House,ArrowUpDown,List,ArrowRight,Heart,ShoppingCart,LayoutGrid,ChevronRight,Search,SlidersHorizontal,X,Menu,ChevronDown,Check} from "lucide-react"
import type {Site,Product} from "./content"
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
const ageLabel=(b:Product)=>{if(!b.tags[0].length)return "";let values=b.tags[0];let end=values[values.length-1][2];return values[0][0]+'–'+end+(Number(end)<5?' года':' лет')}
export default function Shop({site}:{site:Site}){
 const {products:books,blocks:h}=site
 const empty:number[]=books.map(()=>0)
 const adminLink=site.owner?<a href="/admin">Управление сайтом</a>:null

 const [expanded,expand]=useState(false)
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[])
 const [cart,C]=useState(empty),[liked,L]=useState<number[]>([]),[chosen,set]=useState<string[]>([]),[query,Q]=useState(""),[limit,more]=useState(8),[sent,S]=useState(false),[panel,P]=useState(""),[index,I]=useState(0),[busy,B]=useState(false),[error,E]=useState(""),[code,K]=useState("")
 const [downloads,D]=useState(empty);const dialog=useRef<HTMLDialogElement>(null),key=useRef("")
 useEffect(()=>{try{const saved=JSON.parse(localStorage.listoriaPDF||'{}')
 const ids:string[]=saved.ids||Array.from({length:22},(_,i)=>'base'+i)
 C(books.map(b=>b.pdf&&saved.cart?.[ids.indexOf(b.id)]===1?1:0))
 L(books.flatMap((b,i)=>saved.liked?.includes(ids.indexOf(b.id))?[i]:[]))
 }catch{}},[])
 useEffect(()=>{if(panel){dialog.current?.showModal();dialog.current?.scrollTo(0,0)}else dialog.current?.close();document.body.style.overflow=panel?'hidden':'';return ()=>{document.body.style.overflow=''}},[panel])
 function save(c=cart,l=liked){C(c);L(l);try{localStorage.listoriaPDF=JSON.stringify({cart:c,liked:l,ids:books.map(b=>b.id)})}catch{}}
 function change(i:number,d:number){key.current="";save(cart.map((q,j)=>j===i?Math.min(1,Math.max(0,q+d)):q))}
 const total=books.reduce((s,b,i)=>s+b.price*cart[i],0),count=cart.reduce((a,b)=>a+b,0),book=books[index]
 function show(i:number){I(i);P("Набор")}
 function fav(i:number){let on=liked.includes(i);return <button className="circle fav" aria-label={on?"Убрать из избранного":"В избранное"} aria-pressed={on} onClick={()=>save(cart,on?liked.filter(j=>j!==i):[...liked,i])}><Heart size={21} fill={on?'#fb633b':'none'} color={on?'#fb633b':'currentColor'}/></button>}
 function buy(i:number){if(!books[i].pdf&&!cart[i])return <span>Скоро в продаже</span>;return cart[i]?(panel==="Корзина"?<button aria-label="Убрать из корзины" onClick={()=>change(i,-1)}><X size={20}/></button>:<button className="add" onClick={()=>P("Корзина")}>В корзине</button>):<button className="add" onClick={()=>change(i,1)}>{category!==null&&<ShoppingCart size={21}/>}В корзину</button>}
 const toggle=(t:string)=>{set(chosen.includes(t)?chosen.filter(x=>x!==t):[...chosen,t]);more(9)}
 const [help,helpSet]=useState('')
 function support(){S(false);E("");P("Контакты")}
 const [category,categorySet]=useState<string|null>(null)
 const [sort,sortSet]=useState('popular'),[list,listSet]=useState(false),[unfold,unfoldSet]=useState<number[]>([])
 function navigate(t:string|null,q=''){
   helpSet("");categorySet(t);expand(false);P("");set(t&&options.flat().includes(t)?[t]:[]);Q(q);more(9);sortSet('popular');unfoldSet([])
   requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))
 }
 useEffect(()=>{
   function restore(){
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
   if(location.hash!==hash)history.pushState(null,'',hash)
   navigate(t,q)
 }
 const sectionIndex=sections.slice(0,7).indexOf(category||'')
 const primary=groups[sectionIndex]??-1
 const filterOrder=[0,4,3,2,1,7,5,6,8,9]
 if(primary>=0)filterOrder.unshift(...filterOrder.splice(filterOrder.indexOf(primary),1))
 const active=category&&chosen.includes(category)?category:''
 const k=options.findIndex(g=>g.includes(active)),parent=groups.indexOf(k)
 const heading=primary>=0?h['title'+sectionIndex].replaceAll('\n',' '):active||'Каталог материалов'
 const description=primary>=0?h['caption'+sectionIndex].replaceAll('\n',' '):active===options[1][0]?'Задания, которые развивают сообразительность, внимание и умение рассуждать':(notes[k]?.[options[k]?.indexOf(active)]||'Игры и задания для занятий дома и в детском саду. Скачайте PDF и распечатайте на А4.')
 const norm=(x:string)=>x.toLowerCase().replaceAll('ё','е')
 const found=books.map((b,i)=>i).filter(i=>{let b=books[i];return (primary<0||b.tags[primary].length>0||(primary===8&&b.tags[5].includes("Детский сад")))&&options.every((group,k)=>!group.some(t=>chosen.includes(t))||b.tags[k].some(t=>chosen.includes(t)))&&norm([b.name,b.desc,...b.tags.flat()].join(' ')).includes(norm(query.trim()))})
 const enter=(j:number)=>go(sections[j])
 const flip=(g:number)=>unfoldSet(unfold.includes(g)?unfold.filter(v=>v!==g):[...unfold,g])
 const tagged=(i:number,t:string)=>Number(books[i].tags[9].includes(t))
 const sorted=[...found].sort((a,b)=>sort==="asc"?books[a].price-books[b].price:sort==="desc"?books[b].price-books[a].price:sort==="new"?tagged(b,'Новинки')-tagged(a,'Новинки'):(tagged(b,'Хиты продаж')-tagged(a,'Хиты продаж')||a-b)*(sort==='popular'?1:-1))
 const nav=<><button onClick={()=>go()}>Каталог</button>{sections.map((s,j)=><button key={s} onClick={()=>enter(j)}>{s}</button>)}{options[9].map(t=><button key={t} onClick={()=>go(t)}>{t}</button>)}</>
 const extra=info.map(t=><button key={t} onClick={()=>{S(false);E("");P(t)}}>{t}</button>)
 async function contact(e:React.FormEvent<HTMLFormElement>){e.preventDefault();B(true);E("");try{const r=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});if(!r.ok)throw Error();S(true)}catch{E('Проверьте почту и текст сообщения. Попробуйте ещё раз.')}finally{B(false)}}
 const logo=<a className={h.imageLogo?"logo":"logo wordmark"} href="#"><img className="brand" src={h.imageLogo||"/art/listoria.svg"} alt="Листория"/>{h.tagline&&<em>{!h.imageLogo&&h.tagline==="Игры и задания для детей"?<>Игры и задания<br/>для детей</>:h.tagline}</em>}</a>
 const order=[0,1,2,4,5,3,6,7]
 const short=['Логика и мышление','Математика и счёт','Внимание и восприятие','Речь и коммуникация','Моторика и графика']
 const links=[[0,1,2,3,4],[0,1,3,2,4],[0,3,5,8,7],[0,3,4,5,6],[0,1,2,3],[0,4,1,2,3],[0,3,4],[11,10]]
 const find=(e:React.FormEvent)=>{e.preventDefault();go("",query.trim())}
 const search=<form className="topfind" role="search" onSubmit={find}><button aria-label="Найти"><Search size={20}/></button><input type="search" aria-label="Поиск материалов" placeholder="Поиск..." value={query} onChange={e=>{Q(e.target.value);more(9)}}/></form>
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));B(true);E("")
 try{key.current ||= crypto.randomUUID();let r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id:key.current,cart,ids:books.map(b=>b.id),total})});if(r.status===409)return E("Каталог обновился. Перезагрузите страницу и проверьте корзину.");if(!r.ok)throw Error();K((await r.json() as {id:string}).id.slice(0,8).toUpperCase());D(cart);save(empty);key.current="";P("Пробный заказ")}catch{E("Не удалось сохранить заявку. Проверьте данные и попробуйте ещё раз.")}finally{B(false)}}
 return <main><header>{logo}<nav><button className="catalogBtn" aria-controls="mega" aria-expanded={expanded} onClick={()=>expand(!expanded)}><LayoutGrid size={21}/>Каталог<ChevronDown size={16}/></button>{options[9].map(t=><button key={t} onClick={()=>go(t)}>{t}</button>)}<button onClick={()=>P("О проекте")}>О проекте</button></nav>
 <div className="actions">{search}<button aria-label="Избранное" onClick={()=>P("Избранное")}><Heart fill={liked.length?"#ed8569":"none"}/></button><button className="basket" aria-label={"Корзина "+count} onClick={()=>P("Корзина")}><ShoppingCart size={25}/>{count>0&&<b>{count}</b>}</button><button className="mobile" aria-label="Меню" onClick={()=>P("Меню")}><Menu/></button></div></header>
 {expanded&&<div id="mega">{order.map(i=><div key={i}><button className="head" onClick={()=>enter(i)}><img alt="" src={'/icons/'+icons[i]+'.svg'}/>{h["title"+i].replaceAll("\n"," ")}</button>{links[i].map(j=>{const t=options[groups[i]][j];return <button key={j} onClick={()=>go(t)}>{(i===4||i===5)&&<img className="mini" alt="" src={"/icons/"+(i===4?["1f337","2600","1f342","2744"]:["1f384","1f380","2b50","1f514","1f338","1f680"])[j]+".svg"}/>}{i===1?short[j]:i===3&&j===0?'Игры на липучках':i===6&&j===3?'Материалы для занятий':i===7&&j===10?'Тематические наборы':t}</button>})}{i!==7&&i!==6&&links[i].length<options[groups[i]].length&&<button className="view" onClick={()=>enter(i)}>Показать все<ChevronRight size={13}/></button>}</div>)}</div>}
 {help?<Help route={help} h={h} contact={support}/>:category!==null?( <div className="collection">
 <div className="crumbs"><a href="#" aria-label="Главная"><House size={20}/></a><button onClick={()=>go()}>Каталог</button>{parent>=0&&<><ChevronRight/><button onClick={()=>enter(parent)}>{sections[parent]}</button></>}{(active||primary>=0)&&<><ChevronRight/><span>{heading}</span></>}</div>
 <div className="shelf">
 <aside aria-label="Фильтры каталога">
 {filterOrder.map(g=>{
 const items=(g===4?[0,3,4,1,11,2,5,6,7,8,9,10]:g===2?[0,3,5,8,1,2,4,6,7,9,10]:options[g].map((_,j)=>j))
 const n=g===primary?items.length:g===2?4:g===4?5:g===0?5:g===3?4:0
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
 <div className="catHero">
 <div><h1 className={heading.length>24?'long':''}>{heading==='Логика и мышление'?<>Логика<br/>и мышление</>:heading}</h1>
 <p>{description}</p><button onClick={()=>document.getElementById('results')?.scrollIntoView({behavior:'smooth'})}>Выбрать материалы <ArrowRight size={19}/></button></div>
 <span>Учимся<br/>играя!<Heart fill="#f3a448" stroke="none"/></span>
 </div>
 {primary>=0&&<select className="mobileSection" aria-label={labels[primary]} value="" onChange={e=>go(e.target.value)}><option value="" disabled>Выбрать подраздел</option>{options[primary].map(t=><option key={t} value={t}>{t}</option>)}</select>}
 <div id="results" className="sortline">
 <button className="filterMobile" onClick={()=>P("Фильтры")}><SlidersHorizontal size={17}/>Фильтры</button>
 <button aria-pressed={sort.startsWith('popular')} onClick={()=>sortSet(sort==='popular'?'popularRev':'popular')}><ArrowUpDown size={20}/>По популярности<ChevronDown size={14}/></button>
 <button aria-pressed={sort==='new'} onClick={()=>sortSet('new')}>По новизне</button>
 <button aria-pressed={sort==='asc'||sort==='desc'} onClick={()=>sortSet(sort==='asc'?'desc':'asc')}>По цене<ChevronDown size={16} style={{transform:sort==='asc'?'rotate(180deg)':''}}/></button>
 <div><button aria-label="Сетка" aria-pressed={!list} onClick={()=>listSet(false)}><LayoutGrid/></button><button aria-label="Список" aria-pressed={list} onClick={()=>listSet(true)}><List/></button></div>
 </div>
 {(chosen.some(t=>t!==active)||query)&&<div className="tags">{query&&<button onClick={()=>Q('')}>{query}<X size={15}/></button>}{chosen.filter(t=>t!==active).map(t=><button key={t} onClick={()=>toggle(t)}>{t}<X size={15}/></button>)}<button onClick={()=>go(primary>=0?sections[sectionIndex]:active)}>Сбросить фильтры</button></div>}
 {!found.length&&<div className="nothing"><h3>Нет подходящих материалов</h3><button className="add" onClick={()=>go()}>Все материалы</button></div>}
 <div className={'goods'+(list?' asList':'')}>{sorted.slice(0,limit).map(i=>{
 const b=books[i],badges=b.tags[9],badge=badges.includes('Акции')?'Акция':badges.includes('Хиты продаж')?'Хит':badges.includes('Новинки')?'Новинка':''
 const original=/^base\d+$/.test(b.id)&&b.cover==='/'+b.id.slice(4)+'.webp'
 return <article key={b.id}>
 <button className="picture" onClick={()=>show(i)}><img className={original?'':'uploaded'} loading="lazy" src={original?'/catalog/'+b.id+'.webp':b.cover} alt={b.name}/>{badge&&<b data-kind={badge}>{badge}</b>}</button>
 {fav(i)}
 <div className="itemInfo"><button onClick={()=>show(i)}>{b.name}</button>{list&&<p>{b.desc}</p>}
 <small>{ageLabel(b)} · {fmt(b.pages)}</small>
 <div><strong>{money(b.price)}</strong>{buy(i)}</div></div></article>})}</div>
 {limit<found.length&&<button className="cta more" onClick={()=>more(limit+9)}>Показать ещё</button>}
 </div></div></div>
):<>
 <section className={"hero"+(h.imageHero?" customhero":"")}><img fetchPriority="high" className="scene" src={h.imageHero||"/hero.webp"} alt="Девочка и лисёнок на солнечной поляне"/><div className="intro"><h1><span>{h.headline}</span><br/>{h.second}</h1><p>{h.motto}</p><button className="cta" onClick={()=>go()}>{h.button}<ChevronRight size={19}/></button></div>
 <div className="cloud">Для детей<br/>от 1 до 7 лет<Heart fill="#f3a448" stroke="none"/></div></section>
 <section id="sections" aria-label="Разделы каталога"><div className="tiles">{order.map(i=><button key={i} onClick={()=>enter(i)}><span style={{whiteSpace:"pre-line"}}>{h["title"+i]}<em>{h["caption"+i]}</em></span><img className="tileArt" alt="" src={h['imageTile'+i]||'/tile'+i+'.webp'}/><i><ChevronRight size={19}/></i></button>)}</div></section>
 <section id="books"><div className="row"><h2>{h.catalog}</h2><button className="bag" onClick={()=>P('Фильтры')}><SlidersHorizontal size={19}/>Фильтры{chosen.length>0&&<b>{chosen.length}</b>}</button></div>
 <div className="toolbar"><div className="filters">{options[0].map(t=><button key={t} aria-pressed={chosen.includes(t)} onClick={()=>toggle(t)}>{t}</button>)}</div><label className="search"><Search size={20}/><input aria-label="Поиск по каталогу" type="search" value={query} onChange={e=>{Q(e.target.value);more(9)}} placeholder="Найти задание"/></label></div>
 {(chosen.length>0||query)&&<div className="tags"><b aria-live="polite">Найдено · {found.length}</b>{chosen.map(t=><button key={t} onClick={()=>toggle(t)}>{t}<X size={15}/></button>)}<button className="all" onClick={()=>go()}>Сбросить всё</button></div>}
 {!found.length&&<div className="nothing"><h3>{chosen.includes('Физическое пособие')?'Пока доступны только PDF':'Нет подходящих материалов'}</h3><p>Попробуйте убрать часть фильтров или изменить запрос.</p><button className="add" onClick={()=>go()}>Все материалы</button></div>}
 <div className="grid">{found.slice(0,limit).map(i=>{const b=books[i];return <article key={i}><button className="cover" onClick={()=>show(i)}><img loading="lazy" src={b.cover} alt={b.name}/></button>{fav(i)}<div className="row"><button className="title" onClick={()=>show(i)}>{b.name}</button></div><div className="tags">{[ageLabel(b),b.tags[1][0].split(' и ')[0],b.tags[3][0],b.tags[4][0]].filter(Boolean).map(t=><small key={t}>{t}</small>)}</div><div className="meta">{fmt(b.pages)}</div><div className="row"><strong>{money(b.price)}</strong>{buy(i)}</div></article>})}</div>
 {limit<found.length&&<button className="cta more" onClick={()=>more(limit+8)}>Показать ещё {Math.min(8,found.length-limit)}</button>}</section>
 </>}
 {!help&&<section id="play"><h2>{h.guide}</h2><a className="sample" href={h.freePdf} download>Скачать пробный лист PDF</a>{[0,1,2].map(n=>[h["q"+n],h["a"+n]]).map(([q,a])=><details key={q}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}</section>}
 <footer className="storeFoot"><div>{logo}{adminLink}</div>
 <div className="footCols">
 <div><h3>О проекте</h3><button onClick={()=>P("О проекте")}>О Листории</button><a href="#catalog">Наши материалы</a><button onClick={support}>Сотрудничество</button></div>
 <div><h3>Покупателям</h3><a href="#faq/order">Как купить</a><a href="#faq/payment">Оплата</a><a href="#faq/download">Скачивание</a><a href="#faq/print">Печать</a></div>
 <div><h3>Информация</h3><a href="#faq">Вопросы и ответы</a><a href="#delivery">Доставка и возврат</a><a href="#rules">Правила использования материалов</a><a href="#terms">Пользовательское соглашение</a><a href="#privacy">Политика конфиденциальности</a></div>
 <div><h3>Поддержка</h3><button onClick={support}>Контакты</button><a href="#faq/support">Помощь с заказом</a><a href="#faq/account">Личный кабинет</a><a href={h.freePdf} download>Пробный лист PDF</a></div>
 </div></footer><div className="credits">Иллюстрации <a href="https://github.com/jdecked/twemoji">Twemoji</a> © Twitter и соавторы · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div>
 <dialog ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)P("")}} onClick={e=>{if(e.target===dialog.current&&!busy)P("")}} aria-label={panel}><div className="inside"><div className="row"><h3>{panel==="Набор"?book.name:panel}</h3><button className="circle" aria-label="Закрыть" disabled={busy} onClick={()=>P("")}><X/></button></div>
 {panel==="Меню"&&<>{search}<a href="#" onClick={()=>P("")}>Главная</a>{nav}<a href="#faq" onClick={()=>P("")}>Вопросы и ответы</a>{extra}{adminLink}</>}
 {panel==="Фильтры"&&<><div className="filterbody">{filterOrder.map(k=><details key={k} open={k===filterOrder[0]||options[k].some(x=>chosen.includes(x))}><summary>{labels[k]}<ChevronDown/></summary>{options[k].map(x=><label key={x}><input type="checkbox" checked={chosen.includes(x)} onChange={()=>toggle(x)}/>{x}</label>)}</details>)}</div><div className="filterend"><button onClick={()=>{set([]);Q("");more(9)}}>Сбросить</button><button className="add" onClick={()=>P("")}>Показать · {found.length}</button></div></>}
 {panel==="О проекте"&&<><p style={{whiteSpace:"pre-line"}}>{h.about}</p><a href={help?"#faq/use":"#play"} onClick={()=>P("")}>{h.guide}</a></>}
 {panel==="Контакты"&&(sent?<p>Сообщение сохранено. Спасибо за обратную связь!</p>:<form onSubmit={contact}><label>Ваша почта<input type="email" name="email" maxLength={254} required/></label><label>Сообщение<textarea name="message" rows={5} maxLength={2000} required placeholder={h.contact}/></label><a href="#privacy" onClick={()=>P("")}>Политика конфиденциальности</a>{error&&<p role="alert">{error}</p>}<button disabled={busy} className="cta">Отправить</button></form>)}
 
 {panel==="Доставка и оплата"&&<><p style={{whiteSpace:"pre-line"}}>{h.payment}</p><a className="cta" href={h.freePdf} download>Скачать пробный лист</a></>}
 {panel==="Набор"&&<><article><img src={book.cover} alt={book.name}/>{fav(index)}</article><p>{book.desc}</p>{book.sample&&<a className="sample" href={book.sample} target="_blank" rel="noopener">Открыть фрагмент PDF</a>}<p>{fmt(book.pages)} · {ageLabel(book)}</p><div className="tags">{book.tags.slice(1,8).flat().map(x=><button key={x} onClick={()=>go(x)}>{x}</button>)}</div><div className="row"><strong>{money(book.price)}</strong>{buy(index)}</div></>}
 {["Корзина","Избранное"].includes(panel)&&<>{books.map((b,i)=>(panel==="Корзина"?cart[i]>0:liked.includes(i))&&<div className="item" key={i}><button onClick={()=>show(i)}><img src={b.cover} alt={b.name}/></button><div><button onClick={()=>show(i)}>{b.name}</button><br/>{money(b.price)}</div>{panel==="Избранное"?fav(i):buy(i)}</div>)}
 {(panel==="Корзина"?!count:!liked.length)?<><p>{panel==="Корзина"?"Корзина пока пуста":"Нажмите на сердечко, чтобы сохранить набор здесь."}</p><a className="cta" href="#catalog" onClick={()=>P("")}>Выбрать набор</a></>:panel==="Корзина"&&<><h3 className="row">Итого <span>{money(total)}</span></h3><button className="cta" onClick={()=>{E("");P("Оформление")}}>Оформить заказ</button><button onClick={()=>P("")}>Продолжить покупки</button></>}</>}
 {panel==="Оформление"&&<form onSubmit={submit}>{books.map((b,i)=>cart[i]>0&&<div className="row" key={i}>{b.name}<b>{money(cart[i]*b.price)}</b></div>)}<strong>Итого {money(total)}</strong><label>Электронная почта<input type="email" name="email" autoComplete="email" required maxLength={254} onChange={()=>key.current=""} placeholder="name@example.ru"/></label><p>Тестовое оформление без оплаты. Можно указать тестовую почту. Ссылки на PDF появятся на экране сразу после оформления.</p><a href="#privacy" onClick={()=>P("")}>Политика конфиденциальности</a>{error&&<p role="alert">{error}</p>}<button disabled={busy} className="cta">{busy?"Отправляем…":"Получить пробные PDF"}</button><button type="button" disabled={busy} onClick={()=>P("Корзина")}>Вернуться в корзину</button></form>}
 {panel==="Пробный заказ"&&<><Check size={42}/><p>Заказ № {code}. Оплата не взималась. Сохраните файлы на устройство.</p>{books.map((b,i)=>downloads[i]>0&&<a key={i} className="sample" href={b.pdf} download>Скачать «{b.name}» · PDF</a>)}<button className="cta" onClick={()=>P("")}>Готово</button></>}</div></dialog></main>
}
