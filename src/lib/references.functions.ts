import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { referenceSchema, referenceSlug } from './reference-rules';

export const getAdminReferences = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase;
  const role = await db.from('user_roles').select('id').eq('user_id', context.userId).eq('role', 'admin').maybeSingle();
  if (role.error || !role.data) throw new Error('Acesso exclusivo do administrador.');
  const [cities, categories] = await Promise.all([
    db.from('cidades').select('id,nome,estado,oculto').order('nome'),
    db.from('categorias').select('id,nome,oculto').order('nome'),
  ]);
  if (cities.error || categories.error) throw new Error('Não foi possível carregar cidades e categorias.');
  return { cities: cities.data ?? [], categories: categories.data ?? [] };
});

export const saveReference = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(referenceSchema).handler(async ({ context, data }) => {
  const db = context.supabase;
  const role = await db.from('user_roles').select('id').eq('user_id', context.userId).eq('role', 'admin').maybeSingle();
  if (role.error || !role.data) throw new Error('Acesso exclusivo do administrador.');
  const id = data.id ?? crypto.randomUUID();
  const common = { nome: data.nome, oculto: data.oculto };
  const slug = referenceSlug(data.nome, id);
  const result = data.tipo === 'cidade'
    ? data.id ? await db.from('cidades').update({ ...common, estado: data.estado! }).eq('id', id).select('id').single() : await db.from('cidades').insert({ ...common, id, estado: data.estado!, slug }).select('id').single()
    : data.id ? await db.from('categorias').update(common).eq('id', id).select('id').single() : await db.from('categorias').insert({ ...common, id, slug }).select('id').single();
  if (result.error) throw new Error('Não foi possível salvar esta opção. Confira o nome e tente novamente.');
  return { ok: true };
});