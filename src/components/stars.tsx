import {Star} from 'lucide-react';

const color=(on:boolean)=>({color:'var(--orange)',fill:on?'var(--orange)':'none'});

export function Stars({value}:{value:number}){
  return <span role="img" aria-label={`${value} de 5 estrelas`} className="inline-flex gap-0.5 align-middle">{[1,2,3,4,5].map(n=><Star key={n} size={16} aria-hidden style={color(n<=value)}/>)}</span>;
}

export function StarPicker({value,onChange}:{value:number;onChange:(n:number)=>void}){
  return <fieldset><legend className="text-sm font-semibold mb-1">Toque nas estrelas</legend><div className="flex">{[1,2,3,4,5].map(n=><button key={n} type="button" aria-pressed={value===n} aria-label={`${n} ${n===1?'estrela':'estrelas'}`} className="grid h-12 w-12 place-items-center rounded-lg cursor-pointer" onClick={()=>onChange(n)}><Star size={32} aria-hidden style={color(n<=value)}/></button>)}</div></fieldset>;
}
