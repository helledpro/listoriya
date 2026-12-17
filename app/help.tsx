import {ShoppingBag,CreditCard,Download,Printer,BookOpen,Package,UserRound,MessageCircle,ChevronDown,ArrowRight} from 'lucide-react'
import {documents,topics} from './help-data'
const icons=[ShoppingBag,CreditCard,Download,Printer,BookOpen,Package,UserRound,MessageCircle]
export function Help({route,h,contact}:{route:string,h:Record<string,string>,contact:()=>void}){
 const [page,topic]=route.split('/')
 const current=Math.max(0,topics.findIndex(([id])=>id===topic))
 const [id,title,items]=topics[current]
 const doc=Object.hasOwn(documents,page)
 return <section className="helpPage">
 <a href="#">Главная</a>　/　{doc?<a href="#faq">Вопросы и ответы</a>:'Помощь'}
 <h1>{doc?documents[page][0]:'Вопросы и ответы'}</h1>
 {doc?<div className="policy">{h[page].split(/\n\s*\n/).map((text,i)=>{
 const [heading,...lines]=text.split('\n')
 return lines.length?<div key={i}><h2>{heading}</h2><p>{lines.join('\n')}</p></div>:<p key={i}>{heading}</p>})}</div>:<>
 <p>Всё, что нужно знать о материалах, заказах и покупках в «Листории».</p>
 <div className="helpGrid"><div className="topics">{topics.map(([slug,name],i)=>{
 const Icon=icons[i]
 return <a key={slug} href={'#faq/'+slug} aria-current={current===i?'page':undefined}><Icon size={20}/>{name}</a>})}</div>
 <div className="answers" key={id}><h2>{title}</h2>
 {items.map(([question],i)=><details key={i}><summary>{question}<ChevronDown size={20}/></summary><p>{h[id+'Answer'+i]}</p></details>)}
 {id==='print'&&<a href={h.freePdf} download>Скачать пробный лист PDF</a>}
 {id==='use'&&<a href="#rules">Правила использования материалов</a>}
 {id==='goods'&&<a href="#delivery">Доставка и возврат</a>}
 {id==='order'&&<a href="#catalog">Перейти в каталог <ArrowRight size={17}/></a>}
 </div></div></>}
 <div className="ask"><strong>Остались вопросы?</strong><button onClick={contact}>Написать нам <ArrowRight size={18}/></button></div>
 </section>
}
