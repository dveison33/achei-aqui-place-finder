import { z } from 'zod';

export const referenceSchema = z.object({
  tipo: z.enum(['categoria', 'cidade']),
  id: z.string().uuid().optional(),
  nome: z.string().trim().min(2).max(100),
  estado: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
  oculto: z.boolean(),
}).strict().superRefine((data, ctx) => {
  if (data.tipo === 'cidade' && !data.estado) ctx.addIssue({ code: 'custom', message: 'Informe a sigla do estado.', path: ['estado'] });
});

export function referenceSlug(nome: string, id: string) {
  const base = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'opcao';
  return `${base}-${id}`;
}