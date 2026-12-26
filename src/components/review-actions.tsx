import { Link } from '@tanstack/react-router';
import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {toast} from 'sonner';
import {useSession} from '@/lib/session-context';
import {getReviewContext,createReview,createResponse,createReport} from '@/lib/directory.functions';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Textarea} from './ui/textarea';
import {GuestReview} from './guest-review';
import {Stars,StarPicker} from './stars';
import {useState} from 'react';
export function ReviewActions({id,reviews}:{id:string;reviews:{id:string;responded:boolean}[]}){
 const session=useSession();const [rating,setRating]=useState(0);const qc=useQueryClient();const get=useServerFn(getReviewContext);const review=useServerFn(createReview);const response=useServerFn(createResponse);const report=useServerFn(createReport);
 const context=useQuery({queryKey:['review-context',id,session?.user.id],queryFn:()=>get({data:{id}}),enabled:!!session});
 function refreshed(message:string){qc.invalidateQueries({queryKey:['review-context',id]});qc.invalidateQueries({queryKey:['professional',id]});qc.invalidateQueries({queryKey:['admin']});qc.invalidateQueries({queryKey:['account']});toast.success(message);}
 const send=useMutation({mutationFn:review,onSuccess:()=>refreshed('Avaliação enviada. Ela aparecerá após publicação pelo administrador.'),onError:(e)=>toast.error(e.message)});
 const reply=useMutation({mutationFn:response,onSuccess:()=>refreshed('Resposta publicada.'),onError:(e)=>toast.error(e.message)});
 const flag=useMutation({mutationFn:report,onSuccess:()=>toast.success('Denúncia enviada para análise.'),onError:(e)=>toast.error(e.message)});
 if(!session)return <><GuestReview id={id}/><div className="status-card mt-6"><p>Para denunciar um cadastro ou uma avaliação, entre na sua conta.</p><Button asChild><Link to="/auth" search={{profissional:id}}>Entrar para denunciar</Link></Button></div></>;
 if(context.isPending)return <p>Consultando sua avaliação…</p>;
 if(context.isError)return <p role="alert">Não foi possível consultar sua avaliação. <Button variant="outline" onClick={()=>context.refetch()}>Tentar novamente</Button></p>;
 return <section className="mt-6"><h3 className="text-xl font-bold mb-4">Sua participação</h3>{context.data?.isOwner?<p className="status-card">Você não pode avaliar seu próprio cadastro. Responda às avaliações publicadas abaixo.</p>:context.data?.own?<div className="status-card"><strong>Sua avaliação · {context.data.own.publicada?'Publicada':'Pendente de publicação'}</strong><Stars value={context.data.own.nota}/><p>{context.data.own.comentario}</p><p>Uma avaliação por pessoa para cada profissional. O conteúdo não pode ser editado nem apagado.</p></div>:<form className="edit-form mb-6" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(!rating){toast.error('Toque nas estrelas para avaliar.');return;}send.mutate({data:{profissional_id:id,nota:rating,comentario:String(f.get('comentario'))}});}}><StarPicker value={rating} onChange={setRating}/><label>Seu comentário<Textarea name="comentario" maxLength={2000} required/></label><Button disabled={send.isPending}>Enviar avaliação para análise</Button></form>}
 {reviews.map(r=><div key={r.id} className="admin-card"><strong>Avaliação {reviews.indexOf(r)+1}</strong>{context.data?.isOwner&&!r.responded&&<form className="edit-form mt-4" onSubmit={e=>{e.preventDefault();reply.mutate({data:{profissional_id:id,avaliacao_id:r.id,resposta:String(new FormData(e.currentTarget).get('resposta'))}});}}><label>Sua resposta à avaliação {reviews.indexOf(r)+1}<Textarea name="resposta" required maxLength={2000}/></label><Button disabled={reply.isPending}>Publicar resposta</Button></form>}<form className="edit-form mt-4" onSubmit={e=>{e.preventDefault();flag.mutate({data:{profissional_id:id,avaliacao_id:r.id,motivo:String(new FormData(e.currentTarget).get('motivo'))}});e.currentTarget.reset();}}><label>Motivo da denúncia da avaliação {reviews.indexOf(r)+1}<Textarea name="motivo" maxLength={2000} required/></label><Button disabled={flag.isPending} variant="outline">Denunciar avaliação {reviews.indexOf(r)+1}</Button></form></div>)}
 <form className="edit-form mt-6" onSubmit={e=>{e.preventDefault();flag.mutate({data:{profissional_id:id,motivo:String(new FormData(e.currentTarget).get('motivo'))}});e.currentTarget.reset();}}><label>Denunciar este cadastro<Textarea name="motivo" maxLength={2000} required placeholder="Descreva o motivo da denúncia"/></label><Button disabled={flag.isPending} variant="outline">Enviar denúncia do cadastro</Button></form></section>;
}

export function OwnerReplies({id,reviews}:{id:string;reviews:{id:string;nota:number;comentario:string;respostas_avaliacoes:{resposta:string}|null}[]}){
 const qc=useQueryClient();const respond=useServerFn(createResponse);const mutation=useMutation({mutationFn:respond,onSuccess:()=>{qc.invalidateQueries({queryKey:['account']});qc.invalidateQueries({queryKey:['professional',id]});qc.invalidateQueries({queryKey:['admin']});toast.success('Resposta publicada.');},onError:(e)=>toast.error(e.message)});
 return <section className="mt-8"><h2 className="text-xl font-bold mb-3">Avaliações do seu cadastro</h2><p>Você pode responder às avaliações publicadas, mas não editar nem apagar o comentário do cliente.</p>{reviews.length===0&&<p>Nenhuma avaliação publicada.</p>}{reviews.map(r=><article key={r.id} className="admin-card"><Stars value={r.nota}/><p>{r.comentario}</p>{r.respostas_avaliacoes?<div className="status-card"><strong>Sua resposta</strong><p>{r.respostas_avaliacoes.resposta}</p></div>:<form className="edit-form" onSubmit={e=>{e.preventDefault();mutation.mutate({data:{profissional_id:id,avaliacao_id:r.id,resposta:String(new FormData(e.currentTarget).get('resposta'))}});}}><label>Resposta ao comentário<Textarea name="resposta" maxLength={2000} required/></label><Button disabled={mutation.isPending}>Publicar resposta</Button></form>}</article>)}</section>;
}
