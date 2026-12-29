import {matchesAd} from './search';
import { createServerFn } from '@tanstack/react-start';
import {activePromo} from '@/lib/promo';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { professionalSchema, consentSchema, reviewSchema, responseSchema, reportSchema, canReview, serviceLabel, rankScore } from './directory-rules';
import { isOpenNow } from './hours';
import { allowedMenu } from './menu';
import { parseJobs, isActive } from './jobs';
import { subcategories } from './subcategories';
export const getDirectory=createServerFn({method:'GET'}).inputValidator(z.object({q:z.string().max(200).optional(),categoria:z.string().max(150).optional(),cidade:z.string().max(150).optional()})).handler(async({data})=>{
 const {publicClient}=await import('./directory.server'); const db=publicClient();
 const [cities,categories]=await Promise.all([db.from('cidades').select('id,nome,estado,slug').eq('oculto',false).order('nome'),db.from('categorias').select('id,nome,slug').eq('oculto',false).order('nome')]);
 let query=db.from('profissionais').select('id,nome,profissao,bairro,descricao,horario,atendimento,whatsapp,fotos,destaque,vagas,promocao,cidade_id,categoria_id,cidades(nome,estado),categorias(nome)').order('destaque',{ascending:false}).order('nome').limit(500);
 const city=cities.data?.find(c=>c.slug===(data.cidade||'crateus-ce')) || (!data.cidade?cities.data?.[0]:undefined); if(city)query=query.eq('cidade_id',city.id); else query=query.eq('cidade_id','00000000-0000-0000-0000-000000000000');
 const cat=categories.data?.find(c=>c.slug===data.categoria);
 const result=await query;
 if(cities.error||categories.error||result.error){console.error('Falha no guia',cities.error||categories.error||result.error);throw new Error('Não foi possível carregar o guia. Tente novamente.');}
 const q=(data.q||'').trim();
 // Aparece na categoria do cadastro e nas outras em que marcou alguma subcategoria.
 const subs=new Set((subcategories[cat?.slug||'']||[]).map(([,value])=>value));
 const inCategory=!cat&&data.categoria?[]:(result.data||[]).filter(p=>!cat||p.categoria_id===cat.id||p.profissao.split(',').some(v=>subs.has(v.trim())));
 // Números mostrados nos quadros de categoria.
 const counts:Record<string,number>={};
 for(const c of categories.data||[]){const own=new Set((subcategories[c.slug]||[]).map(([,value])=>value));counts[c.slug]=(result.data||[]).filter(p=>p.categoria_id===c.id||p.profissao.split(',').some(v=>own.has(v.trim()))).length;}
 const jobCount=(result.data||[]).reduce((n,p)=>n+parseJobs(p.vagas).filter(j=>isActive(j)).length,0);
 const professionals=inCategory.filter(p=>matchesAd(`${p.nome} ${p.profissao} ${p.bairro} ${p.descricao} ${p.categorias?.nome||''} ${serviceLabel(p.atendimento)}`,q));
 // Quem está fechado continua aparecendo, depois dos abertos.
 const open=professionals;
 const closedCount=0;
 // Ordem: assinantes Destaque, depois a melhor nota considerando a quantidade de avaliações, depois nome.
 const notes=open.length?await db.from('avaliacoes').select('profissional_id,nota').eq('publicada',true).in('profissional_id',open.map(p=>p.id)):null;
 if(notes?.error)console.error('Falha ao ordenar por avaliações',notes.error);
 const stats=new Map<string,{sum:number;count:number}>();for(const r of notes?.data||[]){const t=stats.get(r.profissional_id)||{sum:0,count:0};stats.set(r.profissional_id,{sum:t.sum+r.nota,count:t.count+1});}
 const of=(id:string)=>stats.get(id)||{sum:0,count:0};const score=(id:string)=>rankScore(of(id).sum,of(id).count);
 const closed=(h:string)=>Number(isOpenNow(h)===false);
 const ranked=[...open].sort((a,b)=>closed(a.horario)-closed(b.horario)||Number(b.destaque)-Number(a.destaque)||score(b.id)-score(a.id)||of(b.id).count-of(a.id).count||a.nome.localeCompare(b.nome,'pt-BR')).slice(0,60);
 // A capa é a primeira foto da lista, escolhida pelo profissional.
 const covers=ranked.map(p=>p.fotos[0]).filter((path):path is string=>Boolean(path));
 const signed=covers.length?(await db.storage.from('fotos-profissionais').createSignedUrls(covers,300)).data||[]:[];
 const urls=new Map(signed.map(s=>[s.path,s.signedUrl]));
 return {cities:cities.data||[],categories:categories.data||[],counts,jobCount,promos:(result.data||[]).flatMap(p=>{const x=activePromo(p.promocao);return x?[{id:p.id,nome:p.nome,bairro:p.bairro,whatsapp:p.whatsapp,texto:x.texto,preco:x.preco,antes:x.antes}]:[];}).slice(0,12),recentJobs:(result.data||[]).flatMap(p=>parseJobs(p.vagas).filter(j=>isActive(j)).map(j=>({id:j.id,cargo:j.cargo,salario:j.salario,criada:j.criada,empresa:j.empresa||p.nome}))).sort((a,b)=>b.criada.localeCompare(a.criada)).slice(0,3),total:(result.data||[]).length,closedCount,professionals:ranked.map(p=>({...p,capa:urls.get(p.fotos[0]??'')||null,avaliacoes:of(p.id).count,nota:of(p.id).count?of(p.id).sum/of(p.id).count:null}))};
});
export const getProfessional=createServerFn({method:'GET'}).inputValidator(z.object({id:z.string().uuid()})).handler(async({data})=>{const {publicClient}=await import('./directory.server');const db=publicClient();const {data:p,error}=await db.from('profissionais').select('id,nome,profissao,bairro,descricao,horario,atendimento,whatsapp,instagram,latitude,longitude,fotos,cardapio,cidades(nome,estado),categorias(nome,slug)').eq('id',data.id).maybeSingle();if(error)throw new Error('Não foi possível carregar o perfil.');if(!p)return null;const [reviews,images]=await Promise.all([db.from('avaliacoes').select('id,nota,comentario,publicada,created_at,avaliacoes_visitantes(nome),respostas_avaliacoes(resposta,created_at)').eq('profissional_id',data.id),db.storage.from('fotos-profissionais').createSignedUrls(p.fotos,300)]);if(reviews.error)throw new Error('Não foi possível carregar as avaliações.');const menu=allowedMenu(p.cardapio,p.categorias?.slug,p.nome,p.profissao);const paths=(menu?.itens||[]).flatMap(i=>i.foto&&i.foto.split('/')[1]===p.id?[i.foto]:[]);const signed=paths.length?(await db.storage.from('fotos-profissionais').createSignedUrls(paths,3600)).data||[]:[];const links=new Map(signed.map(x=>[x.path,x.signedUrl]));return {...p,cardapio:menu&&{...menu,itens:menu.itens.map(i=>({...i,foto:i.foto?.startsWith('/demo/')?i.foto:links.get(i.foto??'')||undefined}))},reviews:reviews.data||[],images:(images.data||[]).map(i=>i.signedUrl).filter((url):url is string=>typeof url==='string')};});
export const getAccount=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const db=context.supabase;const [profile,professional,roles]=await Promise.all([db.from('perfis').select('nome').eq('id',context.userId).single(),db.from('profissionais').select('*').eq('user_id',context.userId).maybeSingle(),db.from('user_roles').select('role').eq('user_id',context.userId)]);if(profile.error||professional.error||roles.error)throw new Error('Não foi possível carregar sua conta.');const subscription=professional.data?await db.from('assinaturas').select('*').eq('profissional_id',professional.data.id).maybeSingle():null;const reviews=professional.data?await db.from('avaliacoes').select('id,nota,comentario,respostas_avaliacoes(resposta)').eq('profissional_id',professional.data.id).eq('publicada',true):null;if(reviews?.error)throw new Error('Não foi possível carregar suas avaliações.');const [ownCity,ownCategory]=professional.data?await Promise.all([db.from('cidades').select('id,nome').eq('id',professional.data.cidade_id).maybeSingle(),db.from('categorias').select('id,nome').eq('id',professional.data.categoria_id).maybeSingle()]):[null,null];return {ownCity:ownCity?.data??null,ownCategory:ownCategory?.data??null,reviews:reviews?.data||[],userId:context.userId,profile:profile.data,professional:professional.data,subscription:subscription?.data||null,admin:roles.data?.some(r=>r.role==='admin')||false};});
export const saveProfessional=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(professionalSchema.merge(consentSchema)).handler(async({context,data})=>{const db=context.supabase;const existing=await db.from('profissionais').select('id').eq('user_id',context.userId).maybeSingle();const result=existing.data?await db.from('profissionais').update(data).eq('id',existing.data.id).select('id').single():await db.from('profissionais').insert({...data,user_id:context.userId}).select('id').single();if(result.error)throw new Error('Não foi possível salvar. Confira os campos e tente novamente.');return result.data;});
export const saveDisplayName=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({nome:z.string().trim().min(2).max(100)})).handler(async({context,data})=>{const r=await context.supabase.from('perfis').update(data).eq('id',context.userId);if(r.error)throw new Error('Não foi possível salvar seu nome.');return {ok:true};});
export const getAdmin=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const db=context.supabase;const role=await db.from('user_roles').select('id').eq('user_id',context.userId).eq('role','admin').maybeSingle();if(!role.data)throw new Error('Esta área é exclusiva do administrador.');const [p,a,r,d]=await Promise.all([db.from('profissionais').select('*').order('created_at',{ascending:false}).limit(100),db.from('assinaturas').select('*').limit(100),db.from('avaliacoes').select('*,avaliacoes_visitantes(nome)').order('created_at',{ascending:false}).limit(100),db.from('denuncias').select('*').eq('situacao','pendente').limit(100)]);if(p.error||a.error||r.error||d.error)throw new Error('Não foi possível carregar os dados da administração.');const since=new Date(Date.now()-30*86400000).toISOString();const [c,m]=await Promise.all([db.from('cliques').select('id',{count:'exact',head:true}).gte('created_at',since),db.from('mercados').select('tipo').limit(500)]);const stats={contatos:c.count||0,mercados:(m.data||[]).filter(x=>x.tipo==='mercado').length,academias:(m.data||[]).filter(x=>x.tipo==='academia').length,vagas:(p.data||[]).reduce((n,x)=>n+parseJobs(x.vagas).filter(j=>isActive(j)).length,0)};return {stats,professionals:p.data||[],subscriptions:a.data||[],reviews:r.data||[],reports:d.data||[]};});
export const adminAction=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid(),action:z.enum(['approve','hide','reject','feature','unfeature','pay','unpay','publish','unpublish','delete-review','resolve']),validUntil:z.string().optional()})).handler(async({context,data})=>{const db=context.supabase;const role=await db.from('user_roles').select('id').eq('user_id',context.userId).eq('role','admin').maybeSingle();if(!role.data)throw new Error('Acesso não autorizado.');let error;if(data.action==='approve'||data.action==='hide'||data.action==='reject'){({error}=await db.from('profissionais').update({aprovado:data.action==='approve',situacao:data.action==='approve'?'aprovado':data.action==='reject'?'recusado':'pendente'}).eq('id',data.id));}else if(data.action==='feature'||data.action==='unfeature'){({error}=await db.from('profissionais').update({destaque:data.action==='feature'}).eq('id',data.id));}else if(data.action==='pay'||data.action==='unpay'){if(data.action==='pay'&&(!data.validUntil||!Number.isFinite(Date.parse(data.validUntil))||Date.parse(data.validUntil)<=Date.now()))throw new Error('Informe uma validade futura.');({error}=await db.from('assinaturas').update({garantia_seguidos:0,pagamento_confirmado:data.action==='pay',situacao:data.action==='pay'?'ativo':'pendente',valido_ate:data.action==='pay'?new Date(data.validUntil!).toISOString():null}).eq('profissional_id',data.id));}else if(data.action==='publish'){({error}=await db.from('avaliacoes').update({publicada:true}).eq('id',data.id));}else if(data.action==='delete-review'){const result=await db.from('avaliacoes').delete().eq('id',data.id).select('id').single();error=result.error;}else if(data.action==='unpublish'){({error}=await db.from('avaliacoes').update({publicada:false}).eq('id',data.id));}else{({error}=await db.from('denuncias').update({situacao:'resolvida'}).eq('id',data.id));}if(error)throw new Error('Não foi possível concluir a alteração.');return {ok:true};});

export const getReviewContext=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid()})).handler(async({context,data})=>{
 const db=context.supabase; const [own,owner]=await Promise.all([db.from('avaliacoes').select('id,nota,comentario,publicada').eq('profissional_id',data.id).eq('autor_id',context.userId).maybeSingle(),db.from('profissionais').select('id').eq('id',data.id).eq('user_id',context.userId).maybeSingle()]);
 if(own.error||owner.error)throw new Error('Não foi possível consultar sua avaliação.'); return {own:own.data,isOwner:!!owner.data};
});
export const createReview=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(reviewSchema).handler(async({context,data})=>{
 const db=context.supabase; const [professional,existing]=await Promise.all([db.from('profissionais').select('user_id').eq('id',data.profissional_id).maybeSingle(),db.from('avaliacoes').select('id').eq('autor_id',context.userId).eq('profissional_id',data.profissional_id).maybeSingle()]);
 if(professional.error||existing.error||!professional.data)throw new Error('Cadastro indisponível.');
 if(!canReview(context.userId,professional.data.user_id,!!existing.data))throw new Error('Você não pode avaliar a si mesmo nem enviar outra avaliação para este profissional.');
 const r=await db.from('avaliacoes').insert({...data,autor_id:context.userId,publicada:false});if(r.error)throw new Error('Não foi possível enviar. Você só pode avaliar uma vez cada profissional.');return {ok:true};
});
export const createResponse=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(responseSchema).handler(async({context,data})=>{const r=await context.supabase.from('respostas_avaliacoes').insert({...data,autor_id:context.userId});if(r.error)throw new Error('Só o profissional pode responder, uma vez, a uma avaliação publicada.');return {ok:true};});
export const createReport=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(reportSchema).handler(async({context,data})=>{const r=await context.supabase.from('denuncias').insert({...data,avaliacao_id:data.avaliacao_id??null,autor_id:context.userId,situacao:'pendente'});if(r.error)throw new Error('Não foi possível enviar a denúncia.');return {ok:true};});

export const getJobs=createServerFn({method:'GET'}).inputValidator(z.object({cidade:z.string().max(150).optional()})).handler(async({data})=>{
 const {publicClient}=await import('./directory.server');const db=publicClient();
 const {data:rows,error}=await db.from('profissionais').select('id,nome,bairro,whatsapp,vagas,cidades(slug)').limit(500);
 if(error){console.error('Falha nas vagas',error);throw new Error('Não foi possível carregar as vagas.');}
 const city=data.cidade||'crateus-ce';
 return (rows||[]).filter(p=>p.cidades?.slug===city).flatMap(p=>parseJobs(p.vagas).filter(j=>isActive(j)).map(j=>({...j,profissional_id:p.id,terceiro:Boolean(j.empresa),empresa:j.empresa||p.nome,bairro:j.empresa?'':p.bairro,whatsapp:j.whatsapp||p.whatsapp}))).sort((a,b)=>b.criada.localeCompare(a.criada));
});

export const getMarkets=createServerFn({method:'GET'}).inputValidator(z.object({cidade:z.string().max(150).optional(),tipo:z.enum(['mercado','academia']).optional()})).handler(async({data})=>{
 const {publicClient}=await import('./directory.server');const db=publicClient();
 const {data:rows,error}=await db.from('profissionais').select('id,nome,profissao,bairro,horario,atendimento,latitude,longitude,cidades(slug)').limit(500);
 if(error){console.error('Falha nos mercadinhos',error);throw new Error('Não foi possível carregar os mercadinhos.');}
 const city=data.cidade||'crateus-ce';
 const tipo=data.tipo||'mercado';const termos=tipo==='academia'?/academia|crossfit/i:/mercad|mercearia|mercantil/i;
 const listed=(rows||[]).filter(p=>p.cidades?.slug===city&&p.atendimento!=='online'&&termos.test(`${p.nome} ${p.profissao}`)).flatMap(p=>p.latitude==null||p.longitude==null?[]:[{perfil:true,whatsapp:'',id:p.id,nome:p.nome,bairro:p.bairro,horario:p.horario,latitude:p.latitude,longitude:p.longitude}]);
 const added=await db.from('mercados').select('id,nome,latitude,longitude,whatsapp,cidades(slug)').eq('tipo',tipo).limit(500);
 if(added.error)console.error('Falha nos mercados do administrador',added.error);
 return [...listed,...(added.data||[]).filter(m=>m.cidades?.slug===city).map(m=>({perfil:false,id:m.id,nome:m.nome,bairro:'',horario:'',latitude:m.latitude,longitude:m.longitude,whatsapp:m.whatsapp}))];
});

/** Tudo o que tem ponto no mapa na cidade; a distância é calculada no aparelho do visitante. */
export const getPlaces=createServerFn({method:'GET'}).inputValidator(z.object({cidade:z.string().max(150).optional()})).handler(async({data})=>{
 const {publicClient}=await import('./directory.server');const db=publicClient();
 const [ads,added]=await Promise.all([
  db.from('profissionais').select('id,nome,profissao,bairro,horario,atendimento,latitude,longitude,cidades(slug)').limit(500),
  db.from('mercados').select('id,nome,tipo,latitude,longitude,whatsapp,cidades(slug)').limit(500)]);
 if(ads.error){console.error('Falha no perto de você',ads.error);throw new Error('Não foi possível carregar os lugares.');}
 if(added.error)console.error('Falha nos locais do administrador',added.error);
 const city=data.cidade||'crateus-ce';
 return [
  ...(ads.data||[]).filter(p=>p.cidades?.slug===city&&p.atendimento!=='online').flatMap(p=>p.latitude==null||p.longitude==null?[]:[{perfil:true,id:p.id,nome:p.nome,servico:p.profissao,bairro:p.bairro,horario:p.horario,whatsapp:'',latitude:p.latitude,longitude:p.longitude}]),
  ...(added.data||[]).filter(m=>m.cidades?.slug===city).map(m=>({perfil:false,id:m.id,nome:m.nome,servico:m.tipo==='academia'?'Academia':'Mercado',bairro:'',horario:'',whatsapp:m.whatsapp,latitude:m.latitude,longitude:m.longitude}))];
});
