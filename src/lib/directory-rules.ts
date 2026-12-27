import { z } from 'zod';
export const professionalSchema = z.object({ nome:z.string().trim().min(2).max(100), profissao:z.string().trim().min(2).max(200), cidade_id:z.string().uuid(), categoria_id:z.string().uuid(), bairro:z.string().trim().max(100), descricao:z.string().trim().max(2000), horario:z.string().trim().max(250), atendimento:z.enum(['presencial','online','ambos']).default('presencial'), whatsapp:z.string().regex(/^\d{10,15}$/), fotos:z.array(z.string()).max(5), latitude:z.number().min(-90).max(90).nullable().default(null), longitude:z.number().min(-180).max(180).nullable().default(null), instagram:z.string().regex(/^[A-Za-z0-9._]{0,30}$/).default('') });
export function publicListing(approved:boolean, subscription:{situacao:string; pagamento_confirmado:boolean; valido_ate:string|null; gratis_ate?:string|null}|null, now:number) { return approved && subscription !== null && subscription.situacao==='ativo' && ((subscription.gratis_ate!=null && Date.parse(subscription.gratis_ate)>now) || (subscription.pagamento_confirmado && subscription.valido_ate!==null && Date.parse(subscription.valido_ate)>now)); }
export function averageRating(reviews:{nota:number;publicada:boolean}[]) { const published=reviews.filter(r=>r.publicada); return published.length ? published.reduce((sum,r)=>sum+r.nota,0)/published.length : null; }
export function whatsappUrl(phone:string) { const digits=phone.replace(/\D/g,''); return `https://wa.me/${digits.length<=11?'55':''}${digits}`; }
export function head(title:string,description='Encontre profissionais e comércios em Crateús-CE. O que você precisa está perto de você.') { return {meta:[{title:`${title} | Achei Aqui`},{name:'description',content:description},{property:'og:title',content:`${title} | Achei Aqui`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}; }

export const consentSchema = z.object({ autorizou_divulgacao: z.literal(true) });
export const reviewSchema = z.object({ profissional_id:z.string().uuid(), nota:z.number().int().min(1).max(5), comentario:z.string().trim().min(1).max(2000) });
export const responseSchema = z.object({ avaliacao_id:z.string().uuid(), profissional_id:z.string().uuid(), resposta:z.string().trim().min(1).max(2000) });
export const reportSchema = z.object({ profissional_id:z.string().uuid(), avaliacao_id:z.string().uuid().optional(), motivo:z.string().trim().min(1).max(2000) });
export function canReview(userId:string, ownerId:string, existing:boolean) { return userId!==ownerId && !existing; }
export function statusLabel(status:string) { return status==='aprovado'?'Aprovado':status==='recusado'?'Recusado':'Pendente'; }

export function freePeriodLabel(until:string) { return `Período grátis até ${new Date(until).toLocaleDateString('pt-BR',{timeZone:'America/Fortaleza'})}`; }

/** Selo mostrado na busca e no anúncio. */
export const serviceLabel=(v:string)=>v==='online'?'Só atendimento online':v==='ambos'?'Atendimento presencial e online':'Atendimento presencial';

/** Nota para ordenar: poucas avaliações pesam menos (começa como 5 avaliações de 3,5). */
export const rankScore=(sum:number,count:number)=>(sum+3.5*5)/(count+5);
