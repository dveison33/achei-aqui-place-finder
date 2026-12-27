import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {subcategories} from '@/lib/subcategories';
import {CategorySearch,plain,type Category} from '@/components/category-search';

const MAX=6;
const known=Object.values(subcategories).flat().map(([,value])=>value);

/** Monta o campo "profissao": subcategorias da categoria escolhida e, se quiser, de outras. */
export function ActivityPicker({slug,categories,saved}:{slug:string|undefined;categories:Category[];saved:string}){
  const parts=saved.split(',').map(s=>s.trim()).filter(Boolean);
  const [picked,setPicked]=useState(()=>parts.filter(p=>known.includes(p)));
  const [other,setOther]=useState(()=>parts.filter(p=>!known.includes(p)).join(', '));
  const [more,setMore]=useState('');
  const [search,setSearch]=useState('');
  const term=plain(search);
  const value=[...picked,other.trim()].filter(Boolean).join(', ');
  const full=picked.length>=MAX;
  const chips=(s:string)=><div className="flex flex-wrap gap-2">{(subcategories[s]||[]).filter(([l,v])=>!term||plain(l).includes(term)||plain(v).includes(term)).map(([label,v])=>{const on=picked.includes(v);return <button key={v} type="button" aria-pressed={on} disabled={!on&&(full||value.length+v.length+2>200)} onClick={()=>setPicked(p=>on?p.filter(x=>x!==v):[...p,v])} className={`rounded-full border px-3 py-2 text-sm disabled:opacity-40 ${on?'bg-primary text-primary-foreground':'bg-background'}`}>{label}</button>;})}</div>;
  const own=subcategories[slug||''];
  const others=categories.filter(c=>c.slug&&c.slug!==slug&&subcategories[c.slug]);
  return <fieldset className="rounded-lg border p-3 space-y-3">
    <legend className="px-1 font-semibold">O que você faz ou vende?</legend>
    <input type="hidden" name="profissao" value={value}/>
    {(own||more)&&<Input type="search" aria-label="Pesquisar subcategoria" placeholder="Pesquisar subcategoria..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>}
    {own&&<><p className="text-sm font-semibold">Subcategoria (toque para marcar, até {MAX}):</p>{chips(slug!)}</>}
    {others.length>0&&<div className="space-y-2">
      <CategorySearch label="Se enquadra em mais alguma categoria? (opcional)" categories={others} selected={others.find(c=>c.slug===more)?.id||''} onSelect={c=>{setMore(m=>m===c.slug?'':c.slug||'');setSearch('');}}/>
      {more&&more!==slug&&chips(more)}
    </div>}
    {picked.length>0&&<p className="text-sm">Selecionados: <strong>{picked.join(', ')}</strong></p>}
    <label className="block text-sm">{own?'Outro (se não estiver na lista)':'Escreva o que você faz ou vende'}<Input value={other} maxLength={Math.max(0,200-picked.join(', ').length-2)} onChange={e=>setOther(e.target.value)}/></label>
  </fieldset>;
}
