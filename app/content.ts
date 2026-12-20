import {options} from './books'
export type Product={id:string,rev:number,name:string,desc:string,price:number,pages:number,tags:string[][],cover:string,pdf:string,sample:string,state:'live'|'draft'|'deleted'}
export const originals:Product[]=[
 {
  "name": "Первые цвета и формы",
  "price": 0,
  "tags": [
   [
    "1–2 года",
    "2–3 года"
   ],
   [
    "Цвета и формы",
    "Внимание и восприятие",
    "Речь и коммуникация"
   ],
   [],
   [],
   [
    "Карточки",
    "Дидактические игры"
   ],
   [
    "Дом",
    "Детский сад"
   ],
   [
    "Электронный материал"
   ],
   [],
   [
    "Материалы для занятий"
   ],
   []
  ],
  "desc": "Показывайте малышу крупные карточки, называйте цвета и ищите пары вместе.",
  "pages": 4,
  "id": "demo-5",
  "rev": 0,
  "cover": "/catalog/base5.webp",
  "pdf": "/demo5.pdf",
  "sample": "",
  "state": "live"
 },
 {
  "name": "Зимние логические задания",
  "price": 0,
  "tags": [
   [
    "3–4 года"
   ],
   [
    "Логика и мышление",
    "Внимание и восприятие"
   ],
   [
    "Природа и растения"
   ],
   [
    "Зима"
   ],
   [
    "Рабочие листы",
    "Развивающие задания"
   ],
   [
    "Дом",
    "Детский сад"
   ],
   [
    "Электронный материал"
   ],
   [
    "Новый год"
   ],
   [
    "Материалы для занятий"
   ],
   []
  ],
  "desc": "Сравните снеговиков, найдите лишнюю картинку и продолжите зимний ряд.",
  "pages": 4,
  "id": "demo-4",
  "rev": 0,
  "cover": "/catalog/base4.webp",
  "pdf": "/demo4.pdf",
  "sample": "",
  "state": "live"
 },
 {
  "name": "Космическая школа",
  "price": 0,
  "tags": [
   [
    "5–7 лет"
   ],
   [
    "Подготовка к школе",
    "Математика и счёт",
    "Пространственное мышление"
   ],
   [
    "Космос"
   ],
   [
    "Весна"
   ],
   [
    "Рабочие листы",
    "Лабиринты",
    "Развивающие задания"
   ],
   [
    "Дом",
    "Детский сад"
   ],
   [
    "Электронный материал"
   ],
   [
    "День космонавтики",
    "День знаний"
   ],
   [
    "Материалы для занятий"
   ],
   []
  ],
  "desc": "Прочитайте слова, решите примеры и проведите ракету по лабиринту.",
  "pages": 4,
  "id": "demo-12",
  "rev": 0,
  "cover": "/catalog/base12.webp",
  "pdf": "/demo12.pdf",
  "sample": "",
  "state": "live"
 }
]
export function blank():Product{return {id:crypto.randomUUID(),rev:0,name:'',desc:'',price:149,pages:1,tags:options.map((g,i)=>i===6||i===5?[g[0]]:[]),cover:'',pdf:'',sample:'',state:'draft'}}
export type Site={owner:boolean,products:Product[],blocks:Record<string,string>,rev:number}
