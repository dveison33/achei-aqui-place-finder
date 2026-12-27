import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {subcategories} from '@/lib/subcategories';

const MAX=6;
const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const values=(slug:string)=>(subcategories[slug]||[]).map(([,value])=>value);
const all=[...new Set(Object.keys(subcategories).flatMap(values))];

/** Monta o campo "profissao": pesquisa, toca para selecionar ou adiciona o que não estiver na lista. */
export function ActivityPicker({slug,saved}:{slug:string|undefined;saved:string}){
  const [picked,setPicked]=useState(()=>saved.split(',').map(s=>s.trim()).filter(Boolean));
  const [text,setText]=useState('');
  const value=picked.join(', ');
  const term=plain(text);
  const has=(o:string)=>picked.some(p=>plain(p)===plain(o));
  const own=values(slug||'');
  // Sem digitar: opções da categoria. Digitando: procura em todas, com as da categoria primeiro.
  const found=(term?[...new Set([...own,...all])].filter(o=>plain(o).includes(term)):own).filter(o=>!has(o)).slice(0,8);
  const full=picked.length>=MAX;
  const add=(o:string)=>{if(!has(o)&&!full&&value.length+o.length+2<=200)setPicked(p=>[...p,o]);setText('');};
  const typed=text.replace(/,/g,' ').trim();
  const custom=typed.length>1&&!has(typed)&&!all.some(o=>plain(o)===term);
  return <fieldset className="rounded-lg border p-3 space-y-3">
    <legend className="px-1 font-semibold">O que você faz ou vende?</legend>
    <input type="hidden" name="profissao" value={value}/>
    <Input type="search" aria-label="Pesquisar o que você faz ou vende" placeholder="Pesquise: pizza, eletricista, celular..." value={text} maxLength={60} disabled={full} onChange={e=>setText(e.target.value)}
      onKeyDown={e=>{if(e.key!=='Enter')return;e.preventDefault();const first=term?found[0]:undefined;if(first)add(first);else if(custom)add(typed);}}/>
    {!full&&<div className="flex flex-wrap gap-2">
      {found.map(o=><button key={o} type="button" onClick={()=>add(o)} className="rounded-full border bg-background px-3 py-2 text-sm">{o}</button>)}
      {custom&&<button type="button" onClick={()=>add(typed)} className="rounded-full border border-dashed px-3 py-2 text-sm">+ Adicionar “{typed}”</button>}
    </div>}
    {picked.length>0&&<div className="space-y-2"><p className="text-sm font-semibold">Selecionados (toque para tirar):</p>
      <div className="flex flex-wrap gap-2">{picked.map(o=><button key={o} type="button" aria-label={`Tirar ${o}`} onClick={()=>setPicked(p=>p.filter(x=>x!==o))} className="rounded-full border bg-primary px-3 py-2 text-sm text-primary-foreground">{o} ×</button>)}</div></div>}
    {full&&<p className="text-sm">Você já escolheu {MAX}. Tire um para colocar outro.</p>}
  </fieldset>;
}
