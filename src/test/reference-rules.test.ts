import { describe, expect, it } from 'vitest';
import { referenceSchema, referenceSlug } from '@/lib/reference-rules';

describe('gestão de categorias e cidades', () => {
  it('aceita adicionar e renomear categoria sem excluir', () => {
    expect(referenceSchema.parse({ tipo: 'categoria', nome: ' Saúde ', oculto: false }).nome).toBe('Saúde');
  });
  it('permite ocultar uma opção existente', () => {
    expect(referenceSchema.parse({ tipo: 'categoria', id: '00000000-0000-4000-8000-000000000001', nome: 'Saúde', oculto: true }).oculto).toBe(true);
  });
  it('exige estado de duas letras para cidades', () => {
    expect(referenceSchema.safeParse({ tipo: 'cidade', nome: 'Crateús', oculto: false }).success).toBe(false);
    expect(referenceSchema.safeParse({ tipo: 'cidade', nome: 'Crateús', estado: 'Ceará', oculto: false }).success).toBe(false);
    expect(referenceSchema.parse({ tipo: 'cidade', nome: 'Crateús', estado: 'ce', oculto: false }).estado).toBe('CE');
  });
  it('rejeita nomes vazios, longos e campos administrativos inesperados', () => {
    for (const nome of ['', 'a', 'a'.repeat(101)]) expect(referenceSchema.safeParse({ tipo: 'categoria', nome, oculto: false }).success).toBe(false);
    expect(referenceSchema.safeParse({ tipo: 'categoria', nome: 'Saúde', oculto: false, role: 'admin' }).success).toBe(false);
  });
  it('gera identificadores seguros e diferentes para nomes iguais', () => {
    expect(referenceSlug('Casa & Saúde', 'abc')).toBe('casa-saude-abc');
    expect(referenceSlug('Casa', 'abc')).not.toBe(referenceSlug('Casa', 'def'));
  });
});