import {useState} from 'react';
import {Input} from '@/components/ui/input';

/** Opções por categoria (slug). Categorias criadas depois usam só o campo "Outro". */
const options:Record<string,string[]>={
  'comida':['Açaí','Hambúrguer','Pizza','Espetinho','Marmita','Lanches','Salgados','Doces e bolos','Sorvete','Pastel','Restaurante','Bebidas','Cozinheira'],
  'casa-e-obra':['Eletricista','Pedreiro','Encanador','Pintor','Gesseiro','Venda de ar-condicionado','Instalação de ar-condicionado','Manutenção de ar-condicionado','Montador de móveis','Móveis planejados','Serralheiro','Energia solar','Diarista','Mecânico','Guincho'],
  'lojas':['Venda de ar-condicionado','Instalação de ar-condicionado','Manutenção de ar-condicionado','Celulares e acessórios','Conserto de celular','Roupas','Roupa infantil','Calçados','Motos','Veículos','Peças e oficina','Móveis','Material de construção','Cosméticos','Mercadinho'],
};
const MAX=5;

/** Monta o campo "profissao" a partir do que foi marcado. */
export function ActivityPicker({slug,saved}:{slug:string|undefined;saved:string}){
  const list=options[slug||'']||[];
  const all=Object.values(options).flat();
  const parts=saved.split(',').map(s=>s.trim()).filter(Boolean);
  const [picked,setPicked]=useState(()=>parts.filter(p=>all.includes(p)));
  const [other,setOther]=useState(()=>parts.filter(p=>!all.includes(p)).join(', '));
  const chosen=picked.filter(p=>list.includes(p));
  const value=[...chosen,other.trim()].filter(Boolean).join(', ');
  return <fieldset className="rounded-lg border p-3 space-y-3">
    <legend className="px-1 font-semibold">O que você faz ou vende?</legend>
    <input type="hidden" name="profissao" value={value}/>
    {list.length>0&&<><p className="text-sm">Toque para marcar (até {MAX}):</p>
      <div className="flex flex-wrap gap-2">{list.map(o=>{const on=chosen.includes(o);return <button key={o} type="button" aria-pressed={on} disabled={!on&&(chosen.length>=MAX||value.length+o.length+2>100)} onClick={()=>setPicked(p=>on?p.filter(x=>x!==o):[...p,o])} className={`rounded-full border px-3 py-2 text-sm disabled:opacity-40 ${on?'bg-primary text-primary-foreground':'bg-background'}`}>{o}</button>;})}</div></>}
    <label className="block text-sm">{list.length?'Outro (se não estiver na lista)':'Escreva aqui'}<Input value={other} maxLength={Math.max(0,100-chosen.join(', ').length-2)} onChange={e=>setOther(e.target.value)}/></label>
  </fieldset>;
}
