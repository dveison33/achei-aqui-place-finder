import {describe,it,expect} from 'vitest';
import {publicListing,professionalSchema,averageRating,whatsappUrl} from '@/lib/directory-rules';
const now=Date.parse('2026-12-25T12:00:00Z');
const active={situacao:'ativo',pagamento_confirmado:true,valido_ate:'2026-12-26T12:00:00Z'};
describe('Regras do guia',()=>{
it('somente aprovados com plano confirmado e vigente são públicos',()=>{expect(publicListing(true,active,now)).toBe(true);expect(publicListing(false,active,now)).toBe(false);expect(publicListing(true,{...active,pagamento_confirmado:false},now)).toBe(false);expect(publicListing(true,{...active,valido_ate:'2026-12-25T12:00:00Z'},now)).toBe(false);expect(publicListing(true,null,now)).toBe(false);expect(publicListing(true,{...active,situacao:'pendente'},now)).toBe(false);});
it('limita o cadastro a três fotos e não aceita campos administrativos',()=>{const p={nome:'Loja local',profissao:'Loja',cidade_id:'00000000-0000-4000-8000-000000000001',categoria_id:'00000000-0000-4000-8000-000000000002',bairro:'',descricao:'',horario:'',whatsapp:'88999999999',fotos:['1','2','3']};expect(professionalSchema.safeParse(p).success).toBe(true);expect(professionalSchema.safeParse({...p,fotos:['1','2','3','4']}).success).toBe(false);expect(professionalSchema.parse({...p,aprovado:true,destaque:true,user_id:'outro'})).not.toHaveProperty('aprovado');expect(professionalSchema.parse({...p,destaque:true})).not.toHaveProperty('destaque');expect(professionalSchema.parse({...p,user_id:'outro'})).not.toHaveProperty('user_id');});
it('calcula média somente de avaliações publicadas',()=>{expect(averageRating([{nota:5,publicada:true},{nota:3,publicada:true},{nota:1,publicada:false}])).toBe(4);expect(averageRating([])).toBeNull();});
it('abre WhatsApp com DDD e código do Brasil',()=>{expect(whatsappUrl('(88) 99999-9999')).toBe('https://wa.me/5588999999999');});
});
