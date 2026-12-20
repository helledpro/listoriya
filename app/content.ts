import {options} from './books'
export type Product={id:string,rev:number,name:string,desc:string,price:number,pages:number,tags:string[][],cover:string,pdf:string,sample:string,state:'live'|'draft'|'deleted'}
export const originals:Product[]=[]
export function blank():Product{return {id:crypto.randomUUID(),rev:0,name:'',desc:'',price:149,pages:1,tags:options.map((g,i)=>i===6||i===5?[g[0]]:[]),cover:'',pdf:'',sample:'',state:'draft'}}
export type Site={owner:boolean,products:Product[],blocks:Record<string,string>,rev:number}
