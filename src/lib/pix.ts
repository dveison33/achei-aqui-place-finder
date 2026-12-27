export const pixTypes={cpf:'CPF',cnpj:'CNPJ',telefone:'Celular',email:'E-mail',aleatoria:'Chave aleatória'} as const;
export type PixType=keyof typeof pixTypes;

/** Deixa a chave no formato que o banco espera; devolve null quando não confere com o tipo. */
export function pixKey(tipo:PixType,value:string):string|null{
  const v=value.trim();
  if(tipo==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=77?v.toLowerCase():null;
  if(tipo==='aleatoria')return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)?v.toLowerCase():null;
  if(tipo==='cnpj'){const c=v.replace(/[.\/\s-]/g,'').toUpperCase();return /^[0-9A-Z]{12}\d{2}$/.test(c)?c:null;}
  let d=v.replace(/\D/g,'');
  if(tipo==='cpf')return d.length===11?d:null;
  if(d.length>11&&d.startsWith('55'))d=d.slice(2);
  return d.length===10||d.length===11?`+55${d}`:null;
}

const field=(id:string,value:string)=>id+String(value.length).padStart(2,'0')+value;
const plain=(s:string,max:number)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ]/g,'').trim().toUpperCase().slice(0,max).trim();

export function crc16(text:string){
  let crc=0xffff;
  for(let i=0;i<text.length;i++){
    crc^=text.charCodeAt(i)<<8;
    for(let b=0;b<8;b++)crc=crc&0x8000?((crc<<1)^0x1021)&0xffff:(crc<<1)&0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4,'0');
}

/** "Pix copia e cola" (BR Code estático do Banco Central) com o valor do pedido. */
export function pixCode(key:string,holder:string,city:string,amount:number){
  const body=field('00','01')+field('26',field('00','br.gov.bcb.pix')+field('01',key))+field('52','0000')+field('53','986')
    +field('54',amount.toFixed(2))+field('58','BR')+field('59',plain(holder,25)||'LOJA')+field('60',plain(city,15)||'BRASIL')+field('62',field('05','***'))+'6304';
  return body+crc16(body);
}
