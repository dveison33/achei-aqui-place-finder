import {z} from 'zod';

export const promoSchema=z.object({texto:z.string().trim().min(3).max(120),preco:z.string().trim().max(40),antes:z.string().trim().max(40).optional(),data:z.string().regex(/^\d{4}-\d{2}-\d{2}$/)});
export type Promo=z.infer<typeof promoSchema>;
export const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Fortaleza'});
/** A promoção vale só no dia em que foi publicada. */
export const activePromo=(value:unknown):Promo|null=>{const r=promoSchema.safeParse(value);return r.success&&r.data.data===today()?r.data:null;};

/** Exemplos só para mostrar como fica: nomes inventados, sem contato e sempre com a etiqueta "Exemplo". */
export const EXAMPLES=[
  {nome:'Pizzaria Modelo',bairro:'Centro',texto:'Pizza grande + refrigerante 2L',preco:'R$ 39,90',antes:'R$ 54,90'},
  {nome:'Loja Modelo de Celulares',bairro:'Centro',texto:'Película grátis na compra da capinha',preco:'R$ 30,00',antes:'R$ 45,00'},
];
export const EXAMPLE_BUSINESSES=[
  {nome:'Pizzaria Modelo',categoria:'Comida',bairro:'Centro',descricao:'Pizzas, esfihas e entrega na cidade.',destaque:true,nota:4.8,avaliacoes:12},
  {nome:'Studio Modelo',categoria:'Beleza',bairro:'São José',descricao:'Cabelo, unhas e sobrancelha com hora marcada.',destaque:false,nota:5,avaliacoes:3},
  {nome:'Eletricista Modelo',categoria:'Casa e obra',bairro:'Fátima',descricao:'Instalações e reparos com orçamento pelo WhatsApp.',destaque:false,nota:null,avaliacoes:0},
];
export const EXAMPLE_JOBS=[{cargo:'Atendente',empresa:'Pizzaria Modelo',salario:'A combinar'},{cargo:'Vendedor(a)',empresa:'Loja Modelo',salario:'R$ 1.650,00'}];
