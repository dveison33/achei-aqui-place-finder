import {useState} from 'react';
import {Input} from '@/components/ui/input';
import {dayKeys,dayLabels,emptyHours,formatHours,parseHours,type Hours} from '@/lib/hours';

function Time({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}){
  return <label className="flex-1 text-sm">{label}<Input type="time" required value={value} onChange={e=>onChange(e.target.value)}/></label>;
}

/** Monta o campo "horario" do formulário a partir dos dias e horas marcados. */
export function HoursPicker({saved}:{saved:string}){
  const [hours,setHours]=useState<Hours>(()=>parseHours(saved)??emptyHours());
  const [touched,setTouched]=useState(false);
  const old=parseHours(saved)?'':saved;
  const change=(part:Partial<Hours>)=>{setTouched(true);setHours(h=>({...h,...part}));};
  const check=(label:string,checked:boolean,onChange:(v:boolean)=>void)=>
    <label className="flex flex-row items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={checked} onChange={e=>onChange(e.target.checked)}/>{label}</label>;
  return <fieldset className="rounded-lg border p-3 space-y-3">
    <legend className="px-1 font-semibold">Horário de atendimento</legend>
    <input type="hidden" name="horario" value={old&&!touched?old:formatHours(hours)}/>
    {old&&!touched&&<p className="text-sm">Horário atual: {old}<br/>Para trocar, marque abaixo.</p>}
    {check('Atendo 24 horas, todos os dias',hours.always,always=>change({always}))}
    {!hours.always&&<>
      <p className="text-sm">Marque os dias em que você atende:</p>
      {dayKeys.map(k=>{const d=hours[k];return <div key={k} className="space-y-2">
        {check(dayLabels[k],d.open,open=>change({[k]:{...d,open}}))}
        {d.open&&<div className="flex gap-3"><Time label="Abre" value={d.from} onChange={from=>change({[k]:{...d,from}})}/><Time label="Fecha" value={d.to} onChange={to=>change({[k]:{...d,to}})}/></div>}
        {k==='week'&&d.open&&<>{check('Fecho para almoço',hours.lunch,lunch=>change({lunch}))}
          {hours.lunch&&<div className="flex gap-3"><Time label="Sai" value={hours.lunchFrom} onChange={lunchFrom=>change({lunchFrom})}/><Time label="Volta" value={hours.lunchTo} onChange={lunchTo=>change({lunchTo})}/></div>}</>}
      </div>;})}
    </>}
  </fieldset>;
}
