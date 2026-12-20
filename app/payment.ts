// A provider response is not proof of settlement. Only a verified payment
// notification may grant access to paid private files.
export type Order = {
 id:string
 email:string
 items:{id:string,name:string,price:number,cover?:string,pdf?:string}[]
 total:number
 currency:'RUB'
}
export type PaymentResult =
 | {status:'simulated',provider:'simulation'}
 | {status:'succeeded'|'refunded'|'canceled',provider:'yookassa',paymentId:string}
 | {status:'pending',provider:'yookassa',paymentId:string,confirmationUrl:string}
export async function startPayment(_order:Order):Promise<PaymentResult>{
 return {provider:'simulation',status:'simulated'}
}
