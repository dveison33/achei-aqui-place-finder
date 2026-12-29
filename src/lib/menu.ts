import {z} from 'zod';
import {subcategories} from './subcategories';

const name=z.string().trim().min(1).max(60);
const price=z.number().min(0).max(10000);
const option=z.object({nome:name,preco:price});

export const menuSchema=z.object({
  itens:z.array(z.object({nome:name,descricao:z.string().trim().max(200),preco:price.positive(),
    // Caminho no armazenamento ou desenho de demonstração do próprio site.
    foto:z.string().regex(/^(\/demo\/[a-z-]+\.svg|[0-9a-f-]{36}\/[0-9a-f-]{36}\/m[0-9a-z]{6,12})$/).optional()})).max(80),
  montar:z.object({
    titulo:name,
    tamanhos:z.array(z.object({nome:name,preco:price.positive()})).min(1).max(10),
    grupos:z.array(z.object({nome:name,max:z.number().int().min(1).max(30),opcoes:z.array(option).min(1).max(40)})).max(8),
  }).nullable(),
  entrega:price.nullable(),
  pix:z.object({tipo:z.enum(['cpf','cnpj','telefone','email','aleatoria']),chave:z.string().min(1).max(77),titular:name}).nullable().default(null),
});
export type Menu=z.infer<typeof menuSchema>;
export type CartLine={nome:string;detalhe:string;preco:number;qtd:number};

/** Devolve null quando não há cardápio ou o conteúdo salvo não é válido. */
export function parseMenu(value:unknown):Menu|null{
  const r=menuSchema.safeParse(value);
  return r.success&&(r.data.itens.length||r.data.montar)?r.data:null;
}
export const money=(v:number)=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const total=(lines:CartLine[],fee:number)=>Math.round((lines.reduce((s,l)=>s+l.preco*l.qtd,0)+fee)*100)/100;

export function orderMessage(store:string,lines:CartLine[],order:{nome:string;entrega:boolean;endereco:string;pagamento:string;obs:string},fee:number){
  return [`*Pedido pelo Achei Aqui* - ${store}`,'',
    ...lines.map(l=>`${l.qtd}x ${l.nome} - ${money(l.preco*l.qtd)}${l.detalhe?`\n   ${l.detalhe}`:''}`),'',
    order.entrega?`Entrega: ${order.endereco}${fee?` (taxa ${money(fee)})`:' (taxa a combinar)'}`:'Vou retirar no local',
    `Total: ${money(total(lines,order.entrega?fee:0))}`,
    `Pagamento: ${order.pagamento}`,
    `Nome: ${order.nome}`,
    ...(order.obs?[`Observação: ${order.obs}`]:[])].join('\n');
}

/** Ponto de partida para açaiterias; os preços dos tamanhos ficam para o dono preencher. */
export const acaiTemplate={titulo:'Monte seu açaí',
  tamanhos:['300 ml','500 ml','700 ml'],
  grupos:[
    {nome:'Frutas',max:3,opcoes:['Banana','Morango','Kiwi']},
    {nome:'Complementos',max:4,opcoes:['Granola','Leite em pó','Paçoca','Leite condensado','Confete']},
  ]};

/** Cardápio é para a categoria Comida ou quem marcou uma subcategoria de comida; "monte seu açaí" só para quem se identifica como açaí. */
export const sellsFood=(categorySlug:string|null|undefined,profissao:string)=>
  categorySlug==='comida'||profissao.split(',').some(v=>subcategories['comida']!.some(([,food])=>food===v.trim()));
export const sellsAcai=(categorySlug:string|null|undefined,nome:string,profissao:string)=>
  sellsFood(categorySlug,profissao)&&`${nome} ${profissao}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('acai');
export function allowedMenu(value:unknown,categorySlug:string|null|undefined,nome:string,profissao:string):Menu|null{
  const menu=sellsFood(categorySlug,profissao)?parseMenu(value):null;
  return menu&&parseMenu({...menu,montar:sellsAcai(categorySlug,nome,profissao)?menu.montar:null});
}
