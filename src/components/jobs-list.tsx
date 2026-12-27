import {useQuery} from '@tanstack/react-query';
import {Link} from '@tanstack/react-router';
import {useServerFn} from '@tanstack/react-start';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {createReport,getJobs} from '@/lib/directory.functions';
import {whatsappUrl} from '@/lib/directory-rules';

export function JobsList({cidade}:{cidade:string|undefined}){
  const jobs=useQuery({queryKey:['jobs',cidade],queryFn:()=>getJobs({data:{cidade}})});
  const report=useServerFn(createReport);
  async function denounce(profissional_id:string,cargo:string){
    if(!window.confirm('Denunciar esta vaga ao administrador?'))return;
    try{await report({data:{profissional_id,motivo:`Denúncia da vaga: ${cargo}`}});toast.success('Denúncia enviada.');}
    catch{toast.error('Entre na sua conta para denunciar.');}
  }
  return <section id="lista" className="container-wide listings-section scroll-mt-20">
    <div className="section-heading"><div><h2>Vagas de emprego</h2><p className="section-description">Fale direto com quem está contratando.</p></div><Button asChild variant="outline"><Link to="/">Voltar</Link></Button></div>
    <p className="status-card mb-4 font-semibold">Nunca pague para conseguir um emprego: nem curso, nem exame, nem taxa.</p>
    {jobs.isPending?<p>Carregando vagas...</p>:jobs.isError?<p>Não foi possível carregar as vagas.</p>:!jobs.data.length?<p>Ainda não há vagas abertas. Se você tem um anúncio, publique a sua em Meu cadastro.</p>:
    <div className="grid gap-3">{jobs.data.map(j=><article key={j.id} className="admin-card">
      <h3 className="text-lg font-bold">{j.cargo}</h3>
      {j.terceiro?<p className="text-primary text-sm">{j.empresa}</p>:<Link to="/profissional/$id" params={{id:j.profissional_id}} className="text-primary text-sm">{j.empresa}{j.bairro&&` · ${j.bairro}`}</Link>}
      <p className="mt-2 text-sm whitespace-pre-wrap">{j.descricao}</p>
      <p className="mt-1 text-sm">{j.salario&&`Salário: ${j.salario} · `}Publicada em {new Date(j.criada).toLocaleDateString('pt-BR')}</p>
      <div className="admin-actions mt-3"><Button asChild><a href={`${whatsappUrl(j.whatsapp)}?text=${encodeURIComponent(`Olá! Vi no Achei Aqui a vaga de ${j.cargo} e tenho interesse.`)}`} target="_blank" rel="noopener noreferrer">Tenho interesse</a></Button><Button type="button" variant="ghost" onClick={()=>{void denounce(j.profissional_id,j.cargo);}}>Denunciar</Button></div>
    </article>)}</div>}
  </section>;
}
