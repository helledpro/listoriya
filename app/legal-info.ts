export const revision=(rev:number)=>'2026-12-23.3.'+rev
export function record(site:{rev:number,blocks:Record<string,string>}){
 const {terms,rules,privacy,seller}=site.blocks
 return {acceptedAt:new Date().toISOString(),revision:revision(site.rev),accepted:{terms,rules},notice:{privacy,seller}}
}