import {createFileRoute,Link} from '@tanstack/react-router';
import {useEffect,useState} from 'react';
import {supabase} from '@/integrations/supabase/client';
import {head} from '@/lib/directory-rules';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
export const Route=createFileRoute('/reset-password')({head:()=>head('Redefinir senha'),component:Reset});
function Reset(){const [ready,setReady]=useState(false);const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);useEffect(()=>{const recovery=new URLSearchParams(window.location.hash.slice(1)).get('type')==='recovery';supabase.auth.getSession().then(({data})=>setReady(recovery&&!!data.session));},[]);return <main className="small-page auth-card"><h1>Redefinir senha</h1>{ready?<form onSubmit={async e=>{e.preventDefault();setBusy(true);const password=String(new FormData(e.currentTarget).get('password'));const r=await supabase.auth.updateUser({password});setMessage(r.error?'Não foi possível atualizar a senha.':'Senha atualizada. Você já pode entrar.');setBusy(false);}}><label>Nova senha<Input name="password" type="password" minLength={8} required autoComplete="new-password"/></label><Button disabled={busy}>Salvar nova senha</Button></form>:<p>Abra esta página pelo link de recuperação enviado ao seu e-mail.</p>}{message&&<p role="status">{message}</p>}<Link className="text-link" to="/auth">Voltar para entrar</Link></main>;}
