import {cache} from 'react'
import {notFound} from 'next/navigation'
import {owner,readSite} from '../../store'
import Shop from '../../shop'
export const dynamic='force-dynamic'
type Props={params:Promise<{id:string}>}
const lookup=cache(async(id:string)=>{
 const site=await readSite()
 const product=site.products.find(b=>b.id===id)
 if(!product)notFound()
 site.owner=await owner()
 if(!site.owner)for(const b of site.products)if(b.price>0&&b.pdf.startsWith('/api/'))b.pdf=''
 return {site,product}
})
export async function generateMetadata({params}:Props){
 const {product}=await lookup((await params).id)
 return {title:product.name+' — Листория',description:product.desc.slice(0,160)}
}
export default async function ProductPage({params}:Props){
 const {site,product}=await lookup((await params).id)
 return <Shop site={site} productId={product.id}/>
}
