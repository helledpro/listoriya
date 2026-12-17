import {createHash} from 'node:crypto'
export function validKey(value:string){return createHash('sha256').update(value).digest('hex')==='e347ff8f8ec2cab6eff57222ba8375ed3a1ca244437febf445fce6dc059d5cae'}
