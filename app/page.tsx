import {owner,readSite} from './store'
import Shop from './shop'
export const dynamic='force-dynamic'
export default async function Page(){
 const site=await readSite()
 site.owner=await owner()
 if(!site.owner)for(const b of site.products)if(b.price>0&&b.pdf.startsWith('/api/'))b.pdf=''
 return <Shop site={site}/>
}
