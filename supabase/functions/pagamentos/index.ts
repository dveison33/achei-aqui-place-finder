// Pagamento avulso de 30 dias pelo Mercado Pago (Checkout Pro: Pix ou cartão).
// Publicada com verify_jwt=false porque o webhook não envia login; a ação "criar" valida o usuário aqui.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://achei-aqui-place-finder.lovable.app';
const PLANOS = { normal: 19.9, destaque: 39.9 } as const;
const MP = 'https://api.mercadopago.com';
const URL_SB = Deno.env.get('SUPABASE_URL')!;
const token = () => Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')!;
const admin = createClient(URL_SB, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Nunca confia no que chega: consulta o pagamento no Mercado Pago antes de liberar.
async function confirmar(id: string): Promise<string> {
  if (!/^\d{1,20}$/.test(id)) return 'ignorado';
  const r = await fetch(`${MP}/v1/payments/${id}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (r.status === 404) return 'ignorado';
  if (!r.ok) throw new Error(`consulta ${r.status}`);
  const p = await r.json();
  const [prof, plano] = String(p.external_reference || '').split(':');
  const preco = PLANOS[plano as keyof typeof PLANOS];
  if (!preco || p.currency_id !== 'BRL' || Number(p.transaction_amount) < preco) return 'ignorado';
  if (p.status !== 'approved') return 'pendente';
  const { error } = await admin.rpc('confirmar_pagamento', { _mp_id: id, _prof: prof, _plano: plano, _valor: p.transaction_amount });
  if (error) throw new Error(error.message);
  return 'aprovado';
}

async function criar(req: Request, plano: keyof typeof PLANOS) {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const { data: auth } = await admin.auth.getUser(jwt);
  if (!auth.user) return json({ erro: 'Entre na sua conta.' }, 401);
  const { data: p } = await admin.from('profissionais').select('id,situacao').eq('user_id', auth.user.id).maybeSingle();
  if (!p || p.situacao !== 'aprovado') return json({ erro: 'Cadastro indisponível para pagamento.' }, 403);
  const volta = `${SITE}/meu-cadastro`;
  const r = await fetch(`${MP}/checkout/preferences`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: [{ title: `Achei Aqui - plano ${plano} (30 dias)`, quantity: 1, currency_id: 'BRL', unit_price: PLANOS[plano] }],
      external_reference: `${p.id}:${plano}`,
      back_urls: { success: volta, pending: volta, failure: volta },
      auto_return: 'approved',
      notification_url: `${URL_SB}/functions/v1/pagamentos`,
      payment_methods: { excluded_payment_types: [{ id: 'ticket' }] },
    }),
  });
  if (!r.ok) {
    console.error('preferencia', r.status, await r.text());
    return json({ erro: 'Não foi possível abrir o pagamento.' }, 502);
  }
  return json({ url: (await r.json()).init_point });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido.' }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.acao === 'criar') {
      if (body.plano !== 'normal' && body.plano !== 'destaque') return json({ erro: 'Plano inválido.' }, 400);
      return await criar(req, body.plano);
    }
    // Retorno do checkout ({acao:'confirmar'}) ou webhook do Mercado Pago.
    const url = new URL(req.url);
    const tipo = body.acao === 'confirmar' ? 'payment' : body.type || url.searchParams.get('type') || url.searchParams.get('topic');
    const id = String(body.payment_id || body.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id') || '');
    if (tipo !== 'payment') return json({ ok: true });
    return json({ status: await confirmar(id) });
  } catch (e) {
    console.error(e);
    return json({ erro: 'Falha ao processar o pagamento.' }, 500);
  }
});
