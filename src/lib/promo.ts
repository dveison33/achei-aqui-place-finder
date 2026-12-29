import {z} from 'zod';

export const promoSchema=z.object({texto:z.string().trim().min(3).max(120),preco:z.string().trim().max(40),data:z.string().regex(/^\d{4}-\d{2}-\d{2}$/)});
export type Promo=z.infer<typeof promoSchema>;
export const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Fortaleza'});
/** A promoção vale só no dia em que foi publicada. */
export const activePromo=(value:unknown):Promo|null=>{const r=promoSchema.safeParse(value);return r.success&&r.data.data===today()?r.data:null;};

/** Só para mostrar como fica enquanto não há promoção de verdade: nomes inventados e sem contato. */
export const EXAMPLES=[
  {nome:'Lanchonete Modelo',texto:'X-burger com refrigerante',preco:'R$ 18,00'},
  {nome:'Loja Modelo de Celulares',texto:'Película com aplicação grátis na compra da capinha',preco:'R$ 30,00'},
  {nome:'Barbearia Modelo',texto:'Corte e barba no mesmo horário',preco:'R$ 35,00'},
];
