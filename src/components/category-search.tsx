import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {subcategories} from '@/lib/subcategories';

export const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export type Category={id:string;nome:string;slug?:string|undefined};

/** Barra de pesquisa de categorias; também acha pelo nome de uma subcategoria. */
export function CategorySearch({label,categories,selected,onSelect}:{label:string;categories:Category[];selected:string;onSelect:(c:Category)=>void}){
  const [text,setText]=useState('');
  const term=plain(text);
  const found=categories.filter(c=>!term||plain(c.nome).includes(term)||(subcategories[c.slug||'']||[]).some(([l,v])=>plain(l).includes(term)||plain(v).includes(term)));
  return <div className="space-y-2">
    <p className="text-sm font-semibold">{label}</p>
    <Input type="search" aria-label={label} placeholder="Pesquisar categoria..." value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>
    <div className="flex flex-wrap gap-2">{found.map(c=><button key={c.id} type="button" aria-pressed={selected===c.id} onClick={()=>{onSelect(c);setText('');}} className={`rounded-full border px-3 py-2 text-sm ${selected===c.id?'bg-primary text-primary-foreground':'bg-background'}`}>{c.nome}</button>)}
      {!found.length&&<span className="text-sm">Nenhuma categoria com esse nome.</span>}</div>
  </div>;
}
