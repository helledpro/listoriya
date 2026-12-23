import '../../legal.css'
import {notFound} from 'next/navigation'
import {readSite} from '../../store'
import {documents} from '../../help-data'
import {revision} from '../../legal-info'
import {messages} from '../../contacts'
export const dynamic='force-dynamic'
export default async function DocumentPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params
 if(!Object.hasOwn(documents,slug))notFound()
 const {blocks,rev}=await readSite()
 return <main className="legalPage"><a href="/">← Листория</a>
 <nav aria-label="Документы">{Object.entries(documents).map(([id,[title]])=><a key={id} href={'/legal/'+id} aria-current={id===slug?'page':undefined}>{title}</a>)}</nav>
 <article><small>{slug==='offer'?'Проект · ':''}Редакция {revision(rev)}</small>
 <h1>{documents[slug][0]}</h1>
 {[slug,...(['terms','offer','privacy'].includes(slug)?['seller']:[])].map(id=><section key={id}>{blocks[id].split(/\n\s*\n/).map((part,i)=>{
 const [heading,...body]=part.split('\n')
 return body.length?<div key={i}><h2>{heading}</h2><p>{body.join('\n')}</p></div>:<p key={i}>{heading}</p>})}</section>)}
 </article><a href={messages}>Написать в ВК</a> · <a href="mailto:listorya@yandex.ru">listorya@yandex.ru</a></main>
}