import {useQuery,useQueryClient,useMutation} from '@tanstack/react-query';
import {toast} from 'sonner';
import {supabase} from '@/integrations/supabase/client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';

type Config={ativa:boolean;meta_normal:number;meta_destaque:number;max_seguidos:number};
const fields=[['meta_normal','Meta do plano Normal',1000],['meta_destaque','Meta do plano Destaque',1000],['max_seguidos','Máximo de meses grátis seguidos',12]] as const;

/** Metas da garantia; o banco só deixa o administrador salvar. */
export function AdminGuarantee(){
  const qc=useQueryClient();
  const {data,isError}=useQuery({queryKey:['admin','guarantee'],queryFn:async()=>{const r=await supabase.from('garantia_config').select('ativa,meta_normal,meta_destaque,max_seguidos').single();if(r.error)throw r.error;return r.data;}});
  const save=useMutation({mutationFn:async(config:Config)=>{const r=await supabase.from('garantia_config').update(config).eq('id',true).select('id').single();if(r.error)throw r.error;},
    onSuccess:()=>{qc.invalidateQueries({queryKey:['admin','guarantee']});qc.invalidateQueries({queryKey:['account']});toast.success('Garantia salva.');},onError:()=>toast.error('Não foi possível salvar a garantia.')});
  return <section><h2 className="text-xl font-bold my-5">Garantia de contatos</h2>
    <p>Quem termina o período abaixo da meta de pessoas no WhatsApp ganha mais 30 dias, se o perfil estiver completo. Mudanças valem na próxima conferência diária.</p>
    {isError&&<p>Não foi possível carregar a garantia agora.</p>}
    {data&&<form key={JSON.stringify(data)} className="admin-card edit-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);
      save.mutate({ativa:f.get('ativa')==='on',meta_normal:Number(f.get('meta_normal')),meta_destaque:Number(f.get('meta_destaque')),max_seguidos:Number(f.get('max_seguidos'))});}}>
      <label className="reference-hidden"><input type="checkbox" name="ativa" defaultChecked={data.ativa}/>Garantia ligada</label>
      {fields.map(([name,label,max])=><label key={name}>{label}<Input name={name} type="number" inputMode="numeric" min={1} max={max} step={1} required defaultValue={data[name]}/></label>)}
      <Button disabled={save.isPending}>Salvar garantia</Button>
    </form>}
  </section>;
}
