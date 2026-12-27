import {useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {supabase} from '@/integrations/supabase/client';
import {jobSchema,parseJobs,isActive,expiresAt,JOB_DAYS,type Job} from '@/lib/jobs';

/** Vagas do anunciante, salvas à parte do formulário principal. */
export function JobsEditor({id,saved,admin}:{id:string;saved:unknown;admin:boolean}){
  const [empresa,setEmpresa]=useState('');
  const [whatsapp,setWhatsapp]=useState('');
  const qc=useQueryClient();
  const [jobs,setJobs]=useState(()=>parseJobs(saved));
  const [cargo,setCargo]=useState('');
  const [descricao,setDescricao]=useState('');
  const [salario,setSalario]=useState('');
  const [busy,setBusy]=useState(false);
  async function save(next:Job[],message:string){
    setBusy(true);
    const r=await supabase.from('profissionais').update({vagas:next}).eq('id',id).select('id').single();
    setBusy(false);
    if(r.error){toast.error('Não foi possível salvar a vaga. Tente novamente.');return false;}
    setJobs(next);qc.removeQueries({queryKey:['jobs']});void qc.invalidateQueries({queryKey:['account']});toast.success(message);return true;
  }
  async function publish(){
    const job=jobSchema.safeParse({id:crypto.randomUUID(),cargo,descricao,salario,criada:new Date().toISOString(),...(admin&&empresa.trim()?{empresa,whatsapp:whatsapp.replace(/\D/g,'')}:{})});
    if(!job.success){toast.error('Informe o cargo e uma descrição da vaga. Se for de outra empresa, coloque o WhatsApp com DDD.');return;}
    const active=jobs.filter(j=>isActive(j));
    if(active.length>=(admin?20:5)){toast.error('Limite de vagas abertas atingido.');return;}
    if(await save([job.data,...active],'Vaga publicada!')){setCargo('');setDescricao('');setSalario('');setEmpresa('');setWhatsapp('');}
  }
  return <details className="status-card">
    <summary className="cursor-pointer font-semibold">Vagas de emprego</summary>
    <div className="mt-3 space-y-3">
      {jobs.map(j=><div key={j.id} className="flex items-center gap-2 border-b pb-2"><div className="flex-1"><strong>{j.cargo}{j.empresa&&` · ${j.empresa}`}</strong><p className="text-sm">{isActive(j)?`No ar até ${expiresAt(j).toLocaleDateString('pt-BR')}`:'Vencida'}</p></div><Button type="button" variant="outline" size="sm" disabled={busy} onClick={()=>{void save(jobs.filter(x=>x.id!==j.id),'Vaga retirada.');}}>{isActive(j)?'Preenchida':'Apagar'}</Button></div>)}
      {admin&&<div className="space-y-2 rounded-lg border p-3"><p className="text-sm font-semibold">Vaga de outra empresa? (só administrador; deixe vazio se for sua)</p>
        <label className="block">Nome da empresa<Input value={empresa} maxLength={100} onChange={e=>setEmpresa(e.target.value)}/></label>
        <label className="block">WhatsApp dela com DDD<Input type="tel" value={whatsapp} onChange={e=>setWhatsapp(e.target.value)}/></label></div>}
      <label className="block">Cargo<Input value={cargo} maxLength={80} placeholder="Ex.: Atendente" onChange={e=>setCargo(e.target.value)}/></label>
      <label className="block">Descrição<Textarea value={descricao} maxLength={600} rows={4} placeholder="O que a pessoa vai fazer, horário, requisitos" onChange={e=>setDescricao(e.target.value)}/></label>
      <label className="block">Salário (opcional)<Input value={salario} maxLength={60} placeholder="Ex.: A combinar" onChange={e=>setSalario(e.target.value)}/></label>
      <p className="text-sm">A vaga fica {JOB_DAYS} dias no ar e o contato é pelo seu WhatsApp. Não exija idade, sexo, cor ou aparência, e nunca cobre nada do candidato.</p>
      <Button type="button" className="w-full" disabled={busy} onClick={publish}>Publicar vaga</Button>
    </div>
  </details>;
}
