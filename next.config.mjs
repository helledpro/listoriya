// Retire direct links to the old starter pack as well as its product pages.
export default {
 async redirects(){
  const files=['/sample.pdf']
  for(let i=0;i<22;i++)files.push('/demo'+i+'.pdf','/sample'+i+'.pdf','/'+i+'.webp','/catalog/base'+i+'.webp','/product/base'+i)
  const active=new Set([4,5,12].flatMap(i=>['/demo'+i+'.pdf','/catalog/base'+i+'.webp']))
  return files.filter(file=>!active.has(file)).map(source=>({source,destination:'/',permanent:false}))
 }
}
