import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {supabase} from '@/integrations/supabase/client';
import {menuSchema,acaiTemplate} from '@/lib/menu';
import {pixKey,pixTypes,type PixType} from '@/lib/pix';

type Row={nome:string;preco:string;descricao?:string};
type Group={nome:string;max:string;opcoes:Row[]};

const num=(v:string)=>Number(v.replace(',','.'))||0;
const txt=(v:number)=>String(v).replace('.',',');

function Rows({rows,set,add,hint,described}:{rows:Row[];set:(r:Row[])=>void;add:string;hint:string;described?:boolean}){
  const edit=(i:number,part:Partial<Row>)=>set(rows.map((r,j)=>j===i?{...r,...part}:r));
  return <div className="space-y-2">
    {rows.map((r,i)=><div key={i} className="space-y-1">
      <div className="flex gap-2"><Input className="flex-1" aria-label="Nome" placeholder={hint} maxLength={60} value={r.nome} onChange={e=>edit(i,{nome:e.target.value})}/><Input className="w-24" aria-label="Preço" inputMode="decimal" placeholder="R$" value={r.preco} onChange={e=>edit(i,{preco:e.target.value})}/><Button type="button" variant="outline" aria-label="Remover" onClick={()=>set(rows.filter((_,j)=>j!==i))}>×</Button></div>
      {described&&<Input aria-label="Descrição" placeholder="Descrição (opcional)" maxLength={200} value={r.descricao||''} onChange={e=>edit(i,{descricao:e.target.value})}/>}
    </div>)}
    <Button type="button" variant="outline" size="sm" onClick={()=>set([...rows,{nome:'',preco:''}])}>+ {add}</Button>
  </div>;
}

/** Cadastro do cardápio e do "monte o seu", salvo à parte do formulário principal. */
export function MenuEditor({id,saved,acai}:{id:string;saved:unknown;acai:boolean}){
  const start=menuSchema.safeParse(saved).data;
  const qc=useQueryClient();
  const [items,setItems]=useState<Row[]>(start?.itens.map(i=>({nome:i.nome,descricao:i.descricao,preco:txt(i.preco)}))||[]);
  const [builder,setBuilder]=useState(Boolean(start?.montar));
  const [title,setTitle]=useState(start?.montar?.titulo||'Monte seu açaí');
  const [sizes,setSizes]=useState<Row[]>(start?.montar?.tamanhos.map(t=>({nome:t.nome,preco:txt(t.preco)}))||[]);
  const [groups,setGroups]=useState<Group[]>(start?.montar?.grupos.map(g=>({nome:g.nome,max:String(g.max),opcoes:g.opcoes.map(o=>({nome:o.nome,preco:o.preco?txt(o.preco):''}))}))||[]);
  const [fee,setFee]=useState(start?.entrega?txt(start.entrega):'');
  const [busy,setBusy]=useState(false);
  const [pixType,setPixType]=useState<PixType>(start?.pix?.tipo||'telefone');
  const [key,setKey]=useState(start?.pix?.chave||'');
  const [holder,setHolder]=useState(start?.pix?.titular||'');
  const group=(i:number,part:Partial<Group>)=>setGroups(g=>g.map((x,j)=>j===i?{...x,...part}:x));
  const template=()=>{setTitle(acaiTemplate.titulo);setSizes(acaiTemplate.tamanhos.map(nome=>({nome,preco:''})));setGroups(acaiTemplate.grupos.map(g=>({nome:g.nome,max:String(g.max),opcoes:g.opcoes.map(nome=>({nome,preco:''}))})));};
  async function save(){
    const used=(r:Row[])=>r.filter(x=>x.nome.trim()||x.preco.trim());
    const chave=key.trim()?pixKey(pixType,key):null;
    if(key.trim()&&(!chave||!holder.trim())){toast.error(chave?'Informe o nome de quem recebe o Pix.':'A chave Pix não confere com o tipo escolhido.');return;}
    const menu={
      pix:chave?{tipo:pixType,chave,titular:holder}:null,
      itens:used(items).map(i=>({nome:i.nome,descricao:i.descricao||'',preco:num(i.preco)})),
      montar:acai&&builder?{titulo:title,tamanhos:used(sizes).map(t=>({nome:t.nome,preco:num(t.preco)})),
        grupos:groups.map(g=>({nome:g.nome,max:Math.round(num(g.max))||1,opcoes:used(g.opcoes).map(o=>({nome:o.nome,preco:num(o.preco)}))}))}:null,
      entrega:fee.trim()?num(fee):null,
    };
    const parsed=menuSchema.safeParse(menu);
    if(!parsed.success){toast.error('Confira o cardápio: cada item e tamanho precisa de nome e preço, e cada grupo de nome e opções.');return;}
    setBusy(true);
    const empty=!parsed.data.itens.length&&!parsed.data.montar&&!parsed.data.pix;
    const r=await supabase.from('profissionais').update({cardapio:empty?null:parsed.data}).eq('id',id).select('id').single();
    setBusy(false);
    if(r.error){toast.error('Não foi possível salvar o cardápio. Tente novamente.');return;}
    qc.removeQueries({queryKey:['professional']});
    void qc.invalidateQueries({queryKey:['account']});
    toast.success(empty?'Cardápio removido do anúncio.':'Cardápio salvo!');
  }
  return <details className="status-card">
    <summary className="cursor-pointer font-semibold">Cardápio e pedidos</summary>
    <div className="mt-3 space-y-4">
      <p className="text-sm">O cliente monta o pedido no seu anúncio e envia pronto para o seu WhatsApp.</p>
      <div><p className="font-semibold mb-2">Itens do cardápio</p><Rows rows={items} set={setItems} add="Adicionar item" hint="Ex.: X-burger" described/></div>
      {acai&&<label className="flex flex-row items-center gap-2"><input type="checkbox" checked={builder} onChange={e=>setBuilder(e.target.checked)}/>Oferecer "Monte seu açaí"</label>}
      {acai&&builder&&<div className="space-y-4 rounded-lg border p-3">
        <Button type="button" variant="outline" onClick={()=>{if(!sizes.length&&!groups.length||window.confirm('Trocar o que está preenchido pelo modelo de açaí?'))template();}}>Usar modelo de açaí</Button>
        <label className="block">Nome<Input value={title} maxLength={60} onChange={e=>setTitle(e.target.value)}/></label>
        <div><p className="font-semibold mb-2">Tamanhos e preços</p><Rows rows={sizes} set={setSizes} add="Adicionar tamanho" hint="Ex.: 500 ml"/></div>
        {groups.map((g,i)=><GroupEditor key={i} g={g} change={part=>group(i,part)} remove={()=>setGroups(x=>x.filter((_,j)=>j!==i))}/>)}
        <Button type="button" variant="outline" onClick={()=>setGroups(g=>[...g,{nome:'',max:'3',opcoes:[]}])}>+ Adicionar grupo (frutas, caldas...)</Button>
      </div>}
      <label className="block">Taxa de entrega em R$ (vazio = a combinar)<Input inputMode="decimal" value={fee} onChange={e=>setFee(e.target.value)}/></label>
      <div className="space-y-2 rounded-lg border p-3">
        <p className="font-semibold">Receber por Pix direto na sua conta (opcional)</p>
        <p className="text-sm">O dinheiro vai do cliente para você. A chave e o nome ficam visíveis no anúncio.</p>
        <label className="block">Tipo de chave <select className="rounded-md border bg-background p-2" value={pixType} onChange={e=>setPixType(e.target.value as PixType)}>{Object.entries(pixTypes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label className="block">Chave Pix<Input value={key} maxLength={77} autoCapitalize="none" onChange={e=>setKey(e.target.value)}/></label>
        <label className="block">Nome de quem recebe<Input value={holder} maxLength={60} onChange={e=>setHolder(e.target.value)}/></label>
      </div>
      <Button type="button" className="w-full" disabled={busy} onClick={save}>{busy?'Salvando...':'Salvar cardápio'}</Button>
    </div>
  </details>;
}

function GroupEditor({g,change,remove}:{g:Group;change:(p:Partial<Group>)=>void;remove:()=>void}){
  return <div className="space-y-2 border-t pt-3">
    <div className="flex gap-2"><Input className="flex-1" aria-label="Nome do grupo" placeholder="Nome do grupo" maxLength={60} value={g.nome} onChange={e=>change({nome:e.target.value})}/><Button type="button" variant="outline" onClick={remove}>Remover grupo</Button></div>
    <label className="block text-sm">Cliente pode escolher até<Input className="w-24" inputMode="numeric" value={g.max} onChange={e=>change({max:e.target.value})}/></label>
    <p className="text-sm">Opções (preço vazio = incluso)</p>
    <Rows rows={g.opcoes} set={opcoes=>change({opcoes})} add="Adicionar opção" hint="Ex.: Morango"/>
  </div>;
}
