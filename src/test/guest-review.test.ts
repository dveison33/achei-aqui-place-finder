import { describe, expect, it } from 'vitest';
import { guestReviewSchema, guestReviewResult } from '@/lib/guest-review-rules';
const valid = { profissional_id: '00000000-0000-4000-8000-000000000001', nome: 'Maria', nota: 5, comentario: 'Ótimo atendimento', website: '' };
describe('avaliação sem conta', () => {
  it('aceita só nome, estrelas e comentário com referência válida', () => expect(guestReviewSchema.parse(valid)).toEqual(valid));
  it('rejeita estrelas fora de 1 a 5 e fracionadas', () => {
    for (const nota of [0,6,2.5]) expect(guestReviewSchema.safeParse({ ...valid, nota }).success).toBe(false);
  });
  it('rejeita campos administrativos enviados pelo visitante', () => {
    for (const field of ['publicada','autor_id','created_at','rede','visitante_id']) expect(guestReviewSchema.safeParse({ ...valid, [field]: true }).success).toBe(false);
  });
  it('valida limites de nome e comentário', () => {
    expect(guestReviewSchema.safeParse({ ...valid, nome: ' ' }).success).toBe(false);
    expect(guestReviewSchema.safeParse({ ...valid, nome: 'a'.repeat(101) }).success).toBe(false);
    expect(guestReviewSchema.safeParse({ ...valid, comentario: ' ' }).success).toBe(false);
    expect(guestReviewSchema.safeParse({ ...valid, comentario: 'a'.repeat(2001) }).success).toBe(false);
  });
  it('somente confirmação de envio representa sucesso; bloqueios não', () => {
    expect(guestReviewResult('ok').ok).toBe(true);
    for (const code of ['rede','visitante','armadilha','indisponivel','erro']) expect(guestReviewResult(code).ok).toBe(false);
  });
});