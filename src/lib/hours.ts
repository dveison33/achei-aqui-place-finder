export type Day={open:boolean;from:string;to:string};
export type Hours={always:boolean;week:Day;sat:Day;sun:Day;lunch:boolean;lunchFrom:string;lunchTo:string};

export const dayLabels={week:'Segunda a sexta',sat:'Sábado',sun:'Domingo'} as const;
export const dayKeys=['week','sat','sun'] as const;
const ALWAYS='Atendimento 24 horas, todos os dias';

export function emptyHours():Hours{
  const day=():Day=>({open:false,from:'08:00',to:'18:00'});
  return {always:false,week:day(),sat:day(),sun:day(),lunch:false,lunchFrom:'12:00',lunchTo:'14:00'};
}

/** Texto salvo no cadastro e mostrado no perfil. Vazio quando nada foi marcado. */
export function formatHours(h:Hours):string{
  if(h.always)return ALWAYS;
  if(!dayKeys.some(k=>h[k].open))return '';
  return dayKeys.map(k=>{
    const d=h[k];
    if(!d.open)return `${dayLabels[k]}: fechado`;
    const time=k==='week'&&h.lunch?`${d.from} às ${h.lunchFrom} e ${h.lunchTo} às ${d.to}`:`${d.from} às ${d.to}`;
    return `${dayLabels[k]}: ${time}`;
  }).join('\n');
}

/** Lê de volta o texto gerado acima; devolve null para horários antigos digitados à mão. */
export function parseHours(text:string):Hours|null{
  const h=emptyHours();
  if(!text)return h;
  if(text===ALWAYS)return {...h,always:true};
  const lines=text.split(/\r?\n/);
  if(lines.length!==3)return null;
  const t='(\\d{2}:\\d{2})';
  for(const [i,k] of dayKeys.entries()){
    const line=lines[i]!;
    if(line===`${dayLabels[k]}: fechado`)continue;
    const m=line.match(new RegExp(`^${dayLabels[k]}: ${t} às ${t}(?: e ${t} às ${t})?$`));
    if(!m)return null;
    if(m[3]){
      if(k!=='week')return null;
      h.lunch=true;h.lunchFrom=m[2]!;h.lunchTo=m[3];h.week={open:true,from:m[1]!,to:m[4]!};
    }else h[k]={open:true,from:m[1]!,to:m[2]!};
  }
  return h;
}
