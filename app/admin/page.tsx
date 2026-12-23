"use client"
import {useEffect,useState} from 'react'
import {Plus,Trash2,Pencil,Undo2,Search,ImagePlus,FileText,Check,ChevronDown,X} from 'lucide-react'
import {blank,type Product,type Site} from '../content'
import {defaults} from '../defaults'
import {options,labels} from '../books'
import {plannedHosting,activeHosting} from '../hosting'
import {documents,topics} from '../help-data'
import './admin.css'
const status={live:'На сайте',draft:'Черновик',deleted:'Удалён'}
const tabs=['Материалы','Главная и тексты','Удалённые']
const blocks:[string,Record<string,string>][]=[
 ['Шапка и баннер',{imageLogo:'Логотип',tagline:'Подпись к логотипу',headline:'Заголовок · первая строка',second:'Вторая строка',motto:'Подзаголовок',button:'Кнопка каталога',imageHero:'Фон баннера · горизонтальный, около 5:1'}],
 ['Каталог',{catalog:'Заголовок над товарами'}],
 ...[0,1,2,4,5,3,6,7].map((i):[string,Record<string,string>]=>['Раздел · '+defaults['title'+i].replace('\n',' '),{['title'+i]:'Название', ['caption'+i]:'Подпись',['imageTile'+i]:'Иллюстрация · квадрат'}]),
 ['Как заниматься',{guide:'Заголовок',q0:'Первый шаг',a0:'Описание',q1:'Второй шаг',a1:'Описание',q2:'Третий шаг',a2:'Описание'}],
 ['Информация',{about:'О проекте',payment:'Доставка и оплата'}],
 ['Документы',Object.fromEntries(Object.entries(documents).map(([id,[label]])=>[id,label]))],
 ...topics.map(([id,label,items]):[string,Record<string,string>]=>['Вопросы и ответы · '+label,Object.fromEntries(items.map(([question],i)=>[id+'Answer'+i,question]))])]
export default function Admin(){
 const [site,load]=useState<Site>(),[tab,T]=useState(0),[q,Q]=useState(''),[edit,E]=useState<Product>(),[home,H]=useState(defaults),[busy,B]=useState(false),[error,err]=useState(''),[msg,M]=useState(''),[dirty,D]=useState(false),[filter,F]=useState('all')
 useEffect(()=>{fetch('/api/content?edit=1',{cache:'no-store'}).then(async r=>{const s=await r.json() as Site & {error:string};if(!r.ok)throw Error(s.error);load(s);H(s.blocks)}).catch(e=>err(e.message))},[])
 useEffect(()=>{if(!dirty)return;function stop(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=''}window.addEventListener('beforeunload',stop);return()=>window.removeEventListener('beforeunload',stop)},[dirty])
 function reset(){D(false);err('');M('');E(undefined);Q('');F('all');window.scrollTo(0,0)}
 function switchTab(n:number){if(busy||dirty&&!confirm('Закрыть без сохранения изменений?'))return;reset();T(n);H(site!.blocks)}
 async function save(data:unknown,note:string){
  B(true);err('');M('')
  try{const r=await fetch('/api/content',{method:'POST',headers:{'Content-Type':'application/json','x-listoria':'edit'},body:JSON.stringify(data)})
   const s=await r.json() as Site & {error:string};if(!r.ok)throw Error(s.error)
   load(s);H(s.blocks);reset();M(note)
  }catch(e){err(e instanceof Error?e.message:'Ошибка сохранения')}finally{B(false)}
 }
 function update(key:string,value:unknown){D(true);err('');M('');if(edit)E({...edit,[key]:value});else H({...home,[key]:String(value)})}
 function file(key:string,title:string,kind='cover'){
  const image=kind==='cover',url=edit?String(edit[key as keyof Product]):home[key]
  const max=image?5:64
  async function send(f:File){
   if(f.size>max*1048576)return err('Файл больше '+max+' МБ')
   B(true);err('');M('Загружаем файл…')
   try{const size=3145728,count=Math.max(1,Math.ceil(f.size/size)),upload=crypto.randomUUID()
   for(let part=0;part<count;part++){
   const query=count>1?'&upload='+upload+'&part='+part+'&count='+count:''
   const r=await fetch('/api/media?kind='+kind+query,{method:'POST',headers:{'x-listoria':'edit','Content-Type':'application/octet-stream'},body:f.slice(part*size,(part+1)*size)});const data=await r.json() as {url:string,error:string};if(!r.ok)throw Error(data.error);if(data.url)update(key,data.url)}}
   catch(e){err(e instanceof Error?e.message:'Ошибка загрузки')}finally{B(false);M('')}
  }
  return <div key={key} className="upload">{url&&image?<img alt="" src={url}/>:image?<ImagePlus/>:<FileText/>}<div><b>{title}</b><span>{image?'PNG, JPG, WebP':'PDF'} до {max} МБ</span>{url&&<a href={url} target="_blank" rel="noopener">Открыть файл</a>}</div><label className="pick">{url?'Заменить':'Загрузить'}<input type="file" accept={image?'image/png,image/jpeg,image/webp':'application/pdf'} disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)send(f)}}/></label>{url&&<button type="button" aria-label="Сбросить файл" disabled={busy} onClick={()=>update(key,edit?'':defaults[key])}><X size={18}/></button>}</div>
 }
 function changeState(b:Product){
  const trash=b.state==='deleted'
  if(!trash&&!confirm('Убрать «'+b.name+'» с сайта? Материал и файлы можно будет восстановить.'))return
  save({...b,state:trash?'draft':'deleted'},trash?'Восстановлено в черновики.':'Материал перемещён в раздел «Удалённые».')
 }
 if(!site&&error)return <div className="cms"><form className="paper" onSubmit={async e=>{e.preventDefault();const r=await fetch('/api/login',{method:'POST',headers:{'x-listoria':'edit'},body:String(new FormData(e.currentTarget).get('key'))});if(r.ok)location.reload();else err('Неверный ключ')}}><h2>Листория · Управление</h2><label>Ключ владельца<input type="password" name="key" autoComplete="current-password" required/></label><p>{error}</p><button className="primary">Войти</button></form></div>
 if(!site)return <div className="cms"><div className="paper"><h2>{error||'Загружаем панель…'}</h2><a href="/">В магазин</a></div></div>
 const rows=site.products.filter(b=>(tab===2?b.state==='deleted':b.state!=='deleted'&&(filter==='all'||filter===b.state))&&b.name.toLowerCase().includes(q.trim().toLowerCase()))
 return <div className="cms">
 <div className="cmsbar"><img src={site.blocks.imageLogo||"/art/listoria.svg"} alt="Листория"/><b>Управление сайтом</b><button onClick={async()=>{await fetch('/api/login',{method:'POST',headers:{'x-listoria':'edit'},body:''});location.reload()}}>Выйти</button><a href="/" target="_blank" rel="noopener">Открыть магазин</a></div>
 <div className="ctabs">{tabs.map((t,i)=><button key={i} aria-pressed={i===tab} onClick={()=>switchTab(i)}>{t}</button>)}</div>
 {(error||msg)&&<div className={error?'notice fail':'notice'} role="status">{error||msg}</div>}
 <div className="ctop"><h1>{edit?site.products.some(b=>b.id===edit.id)?'Редактирование материала':'Новый материал':tabs[tab]}</h1>{tab===0&&!edit&&<button className="primary" disabled={busy} onClick={()=>{reset();E(blank())}}><Plus size={19}/>Добавить материал</button>}</div>
 {edit?<form key={edit.id} onSubmit={e=>{e.preventDefault();save(edit,edit.state==='live'?'Материал опубликован.':'Черновик сохранён.')}}>
 <fieldset disabled={busy}><div className="paper">
 <label>Название<input required maxLength={120} value={edit.name} onChange={e=>update('name',e.target.value)}/></label>
 <label>Описание<textarea rows={4} maxLength={5000} value={edit.desc} onChange={e=>update('desc',e.target.value)}/></label>
 <div className="pair"><label>Цена, ₽<input type="number" min={0} max={999999} required value={edit.price} onChange={e=>update('price',Number(e.target.value))}/></label><label>Страниц А4<input type="number" min={1} max={9999} required value={edit.pages||''} onChange={e=>update('pages',Number(e.target.value))}/></label></div>
 <p>При цене 0 ₽ полный файл доступен бесплатно. Имитация оплаты не открывает доступ к платным файлам, загруженным через админку.</p>
 {file('cover','Обложка')}{file('pdf','Полный материал','pdf')}{file('sample','Открытый фрагмент · необязательно','sample')}
 </div><div className="paper"><h3>Категории</h3><p>Укажите возраст, направление и формат. Отметьте все подходящие значения. Один материал появится во всех выбранных разделах без дублирования карточки.</p>
 {labels.map((t,i)=>i===6?null:<details key={i} open={[0,1,4].includes(i)}><summary>{t} · {edit.tags[i].length}<ChevronDown size={18}/></summary><div className="picks">{options[i].map(v=><button type="button" key={v} aria-pressed={edit.tags[i].includes(v)} onClick={()=>update('tags',edit.tags.map((g,j)=>j!==i?g:g.includes(v)?g.filter(x=>x!==v):[...g,v]))}>{v}</button>)}</div></details>)}</div>
 </fieldset><div className="dock"><button type="button" onClick={()=>switchTab(0)}>Отмена</button><label className="publish"><input type="checkbox" checked={edit.state==='live'} disabled={busy} onChange={e=>update('state',e.target.checked?'live':'draft')}/>Показывать на сайте</label><button className="primary" disabled={busy}><Check size={18}/>{edit.state==='live'?'Опубликовать':'Сохранить черновик'}</button></div></form>
 :tab===1?<form onSubmit={e=>{e.preventDefault();save({id:'home',rev:site.rev,blocks:home},'Главная страница обновлена.')}}>
 <div className="paper"><p>Сохраняйте короткие заголовки и подписи в одну или две строки. Изменения появятся в магазине после сохранения и обновления страницы.</p>
 {blocks.map(([title,fields],idx)=><details key={title} open={idx===0}><summary>{title}<ChevronDown size={18}/></summary>
 {Object.hasOwn(fields,'privacy')&&<div style={{background:'#f1f7e8',padding:16,borderRadius:14,margin:'12px 0'}}>
 <strong>Хостинг в политике конфиденциальности</strong>
 {home.privacy.includes(plannedHosting)?<>
 <p>Пока указан план переноса. После переноса сайта, данных кабинетов, заказов и файлов на REG.RU проверьте расположение серверов и резервных копий. Убедитесь, что Vercel Blob больше не используется.</p>
 <p>{activeHosting}</p>
 <button type="button" disabled={busy} onClick={()=>{if(confirm('Перенос завершён и размещение данных в России проверено? Изменится только текст политики. Для публикации сохраните изменения.'))update('privacy',home.privacy.replace(plannedHosting,activeHosting))}}>Подставить текст после переноса на REG.RU</button>
 </>:home.privacy.includes(activeHosting)?<><p>В тексте указан хостинг REG.RU в России. Изменения публикуются после сохранения.</p><button type="button" disabled={busy||home.privacy.length-activeHosting.length+plannedHosting.length>3000} onClick={()=>update('privacy',home.privacy.replace(activeHosting,plannedHosting))}>Вернуть текст о планируемом переносе</button></>:<p>Текст изменён вручную. Проверьте раздел «Обработка и сервисы» в политике ниже.</p>}
 </div>}
 {Object.entries(fields).map(([k,t])=>k.startsWith('image')||k==='freePdf'?file(k,t,k==='freePdf'?'sample':'cover'):<label key={k}>{t}<textarea rows={Object.hasOwn(documents,k)?12:idx===11?3:idx===13?12:idx>=12?5:2} maxLength={Object.hasOwn(documents,k)?3000:idx>=11?2500:k.startsWith('caption')?50:35} value={home[k]} onChange={e=>update(k,e.target.value)}/></label>)}
 <button type="button" className="revert" disabled={busy} onClick={()=>{if(confirm('Вернуть исходное содержание этого блока?')){H({...home,...Object.fromEntries(Object.keys(fields).map(k=>[k,defaults[k]]))});D(true)}}}>Вернуть исходный блок</button></details>)}</div>
 <div className="dock"><button type="button" onClick={()=>switchTab(1)}>Отменить правки</button><button className="primary" disabled={busy||!dirty}>Сохранить изменения</button></div></form>
 :<><div className="ctools"><label className="lookup"><Search size={18}/><input placeholder="Поиск по названию" type="search" value={q} onChange={e=>Q(e.target.value)}/></label>{tab===0&&<div className="picks">{[['all','Все'],['live','На сайте'],['draft','Черновики']].map(([v,t])=><button key={v} aria-pressed={filter===v} onClick={()=>F(v)}>{t}</button>)}</div>}</div>
 <div className="paper">{tab===2&&<p>При восстановлении материал попадёт в черновики. Для публикации откройте его и включите «Показывать на сайте».</p>}
 {rows.length===0&&<p>{q?'Ничего не найдено':'Здесь пока нет материалов'}</p>}
 {rows.map(b=><div className="record" key={b.id}>{b.cover?<img src={b.cover} alt=""/>:<FileText/>}<div><b>{b.name}</b><p>{b.price} ₽ · {b.pages} стр. · {status[b.state]}</p></div>
 {tab===0&&<button disabled={busy} onClick={()=>{reset();E(b)}}><Pencil size={17}/><span>Изменить</span></button>}
 <button type="button" className="trash" aria-label={tab===2?'Восстановить':'Удалить '+b.name} disabled={busy} onClick={()=>changeState(b)}>{tab===2?<><Undo2 size={17}/>Восстановить</>:<Trash2 size={18}/>}</button></div>)}</div></>}
 </div>
}
