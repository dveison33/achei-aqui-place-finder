import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {supabase} from '@/integrations/supabase/client';
import {activePromo,promoSchema,today,type Promo} from '@/lib/promo';

export function PromoEditor({id,saved}:{id:string;saved:unknown}){
  const qc=useQueryClient();
  const [promo,setPromo]=useState(()=>activePromo(saved));
  const [texto,setTexto]=useState(promo?.texto||'');
  const [preco,setPreco]=useState(promo?.preco||'');
  const [antes,setAntes]=useState(promo?.antes||'');
  const [busy,setBusy]=useState(false);
  async function save(next:Promo|null,message:string){
    setBusy(true);
    const r=await supabase.from('profissionais').update({promocao:next}).eq('id',id).select('id').single();
    setBusy(false);
    if(r.error){toast.error('Não foi possível salvar a promoção. Tente novamente.');return;}
    setPromo(next);void qc.invalidateQueries({queryKey:['directory']});void qc.invalidateQueries({queryKey:['account']});toast.success(message);
  }
  function publish(){
    const p=promoSchema.safeParse({texto,preco,antes,data:today()});
    if(!p.success){toast.error('Escreva a promoção com pelo menos 3 letras.');return;}
    void save(p.data,'Promoção publicada!');
  }
  return <details className="status-card">
    <summary className="cursor-pointer font-semibold">Promoção do dia</summary>
    <div className="mt-3 space-y-3">
      <p className="text-sm">{promo?'Sua promoção está no ar hoje.':'Aparece na página inicial só no dia em que você publicar.'}</p>
      <label className="block">Promoção<Input value={texto} maxLength={120} placeholder="Ex.: Pizza grande + refrigerante" onChange={e=>setTexto(e.target.value)}/></label>
      <label className="block">Preço (opcional)<Input value={preco} maxLength={40} placeholder="Ex.: R$ 45,00" onChange={e=>setPreco(e.target.value)}/></label>
      <label className="block">Preço antigo (opcional, só se for verdadeiro)<Input value={antes} maxLength={40} placeholder="Ex.: R$ 55,00" onChange={e=>setAntes(e.target.value)}/></label>
      <Button type="button" className="w-full" disabled={busy} onClick={publish}>{promo?'Atualizar promoção':'Publicar promoção de hoje'}</Button>
      {promo&&<Button type="button" variant="outline" className="w-full" disabled={busy} onClick={()=>{void save(null,'Promoção retirada.');setTexto('');setPreco('');setAntes('');}}>Retirar promoção</Button>}
    </div>
  </details>;
}
