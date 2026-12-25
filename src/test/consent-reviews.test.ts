import {describe,it,expect} from 'vitest';
import {consentSchema,reviewSchema,responseSchema,reportSchema,canReview,statusLabel} from '@/lib/directory-rules';
const id='00000000-0000-4000-8000-000000000001';
describe('Consentimento e avaliações',()=>{
 it('exige aceite explícito para cadastro profissional',()=>{expect(consentSchema.safeParse({autorizou_divulgacao:true}).success).toBe(true);expect(consentSchema.safeParse({autorizou_divulgacao:false}).success).toBe(false);expect(consentSchema.safeParse({}).success).toBe(false);});
 it('aceita somente nota inteira de 1 a 5',()=>{for(const nota of [1,2,3,4,5])expect(reviewSchema.safeParse({profissional_id:id,nota,comentario:'Bom atendimento'}).success).toBe(true);for(const nota of [0,6,2.5])expect(reviewSchema.safeParse({profissional_id:id,nota,comentario:'Bom atendimento'}).success).toBe(false);});
 it('exige comentário preenchido',()=>{expect(reviewSchema.safeParse({profissional_id:id,nota:5,comentario:'   '}).success).toBe(false);});
 it('impede o profissional de avaliar a si mesmo',()=>{expect(canReview('dono','dono',false)).toBe(false);expect(canReview('cliente','dono',false)).toBe(true);});
 it('impede uma segunda avaliação para o mesmo profissional',()=>{expect(canReview('cliente','dono',true)).toBe(false);});
 it('não exige cadastro de negócio para avaliar',()=>{expect(reviewSchema.safeParse({profissional_id:id,nota:4,comentario:'Recomendo'}).success).toBe(true);});
 it('não aceita publicação ou identidade enviadas pelo avaliador',()=>{expect(reviewSchema.parse({profissional_id:id,nota:5,comentario:'Ótimo',publicada:true,autor_id:'outra pessoa'})).toEqual({profissional_id:id,nota:5,comentario:'Ótimo'});});
 it('exige resposta preenchida',()=>{expect(responseSchema.safeParse({profissional_id:id,avaliacao_id:id,resposta:'   '}).success).toBe(false);expect(responseSchema.safeParse({profissional_id:id,avaliacao_id:id,resposta:'Obrigado!'}).success).toBe(true);});
 it('permite denúncias de cadastro ou de avaliação e exige motivo',()=>{expect(reportSchema.safeParse({profissional_id:id,motivo:'Informação incorreta'}).success).toBe(true);expect(reportSchema.safeParse({profissional_id:id,avaliacao_id:id,motivo:'Comentário ofensivo'}).success).toBe(true);expect(reportSchema.safeParse({profissional_id:id,motivo:''}).success).toBe(false);});
 it('distingue pendente, aprovado e recusado',()=>{expect(statusLabel('pendente')).toBe('Pendente');expect(statusLabel('aprovado')).toBe('Aprovado');expect(statusLabel('recusado')).toBe('Recusado');});
});
