// Retire direct links to the old starter pack as well as its product pages.
export default {
 async redirects(){
  const files=['/sample.pdf','/product/demo-5','/product/demo-4','/product/demo-12']
  for(let i=0;i<22;i++)files.push('/demo'+i+'.pdf','/sample'+i+'.pdf','/'+i+'.webp','/catalog/base'+i+'.webp','/product/base'+i)
  return files.map(source=>({source,destination:'/',permanent:false}))
 }
}
