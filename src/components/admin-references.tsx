import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { getAdminReferences, saveReference } from '@/lib/references.functions';
import { referenceSchema } from '@/lib/reference-rules';
import { Button } from './ui/button';
import { Input } from './ui/input';

export const adminReferencesOptions = () => queryOptions({ queryKey: ['admin-references'], queryFn: () => getAdminReferences() });

export function AdminReferences() {
  const { data } = useSuspenseQuery(adminReferencesOptions());
  const qc = useQueryClient();
  const save = useServerFn(saveReference);
  const mutation = useMutation({ mutationFn: save, onSuccess: () => {
    ['admin-references', 'references', 'directory', 'account', 'professional'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));
    toast.success('Opção salva. Nenhum cadastro foi excluído.');
  }, onError: e => toast.error(e.message) });
  function form(tipo: 'categoria' | 'cidade', item?: { id: string; nome: string; oculto: boolean; estado?: string }) {
    const title = tipo === 'cidade' ? 'Cidade' : 'Categoria';
    return <form key={item ? `${item.id}-${item.nome}-${item.oculto}` : tipo} className="admin-card edit-form" onSubmit={e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const parsed = referenceSchema.safeParse({ tipo, ...(item ? { id: item.id } : {}), nome: String(f.get('nome')), ...(tipo === 'cidade' ? { estado: String(f.get('estado')) } : {}), oculto: f.get('oculto') === 'on' });
      if (!parsed.success) { toast.error('Informe nome de 2 a 100 caracteres e, para cidades, estado com duas letras.'); return; }
      mutation.mutate({ data: parsed.data });
    }}>
      <h3>{item ? `${item.nome}${item.oculto ? ' · oculta' : ''}` : `Adicionar ${title.toLowerCase()}`}</h3>
      <label>{title}: nome<Input name="nome" defaultValue={item?.nome} required minLength={2} maxLength={100} /></label>
      {tipo === 'cidade' && <label>Estado (sigla)<Input name="estado" defaultValue={item?.estado} required minLength={2} maxLength={2} pattern="[A-Za-z]{2}" /></label>}
      <label className="reference-hidden"><input type="checkbox" name="oculto" defaultChecked={item?.oculto ?? false} />Ocultar da busca e de novos cadastros</label>
      <Button disabled={mutation.isPending}>{item ? 'Salvar alterações' : `Adicionar ${title.toLowerCase()}`}</Button>
    </form>;
  }
  return <section><h2 className="text-xl font-bold my-5">Categorias e cidades</h2><p>Adicione, renomeie ou oculte opções. Os cadastros já vinculados são preservados. Desmarque a opção de ocultar para voltar a exibir.</p><h3 className="text-lg font-bold mb-3">Categorias</h3>{form('categoria')}{data.categories.map(item => form('categoria', item))}<h3 className="text-lg font-bold my-3">Cidades</h3>{form('cidade')}{data.cities.map(item => form('cidade', item))}</section>;
}