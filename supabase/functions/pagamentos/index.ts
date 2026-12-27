// Mercado Pago: pagamento avulso de 30 dias (Checkout Pro: Pix ou cartão) e assinatura mensal no cartão.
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
async function confirmar(id: string, referencia = ''): Promise<string> {
  if (!/^\d{1,20}$/.test(id)) return 'ignorado';
  const r = await fetch(`${MP}/v1/payments/${id}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (r.status === 404) return 'ignorado';
  if (!r.ok) throw new Error(`consulta ${r.status}`);
  const p = await r.json();
  const [prof, plano] = String(p.external_reference || referencia).split(':');
  const preco = PLANOS[plano as keyof typeof PLANOS];
  if (!preco || p.currency_id !== 'BRL' || Number(p.transaction_amount) < preco) return 'ignorado';
  if (p.status !== 'approved') return 'pendente';
  const { data: novo, error } = await admin.rpc('confirmar_pagamento', { _mp_id: id, _prof: prof, _plano: plano, _valor: p.transaction_amount });
  if (error) throw new Error(error.message);
  // A cobrança mensal pode vir 31 dias depois: dá uma folga para o anúncio não sair do ar entre uma e outra.
  if (novo && (referencia || p.operation_type === 'recurring_payment')) {
    const folga = new Date(Date.now() + 35 * 86400000).toISOString();
    const r2 = await admin.from('assinaturas').update({ valido_ate: folga }).eq('profissional_id', prof).lt('valido_ate', folga);
    if (r2.error) console.error('folga', r2.error.message);
  }
  return 'aprovado';
}

async function mp(path: string, init: RequestInit = {}) {
  const r = await fetch(`${MP}${path}`, { ...init, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${path.split('?')[0]} ${r.status} ${await r.text()}`);
  return await r.json();
}

// A busca do Mercado Pago não filtra por external_reference, então filtramos aqui.
async function assinaturasDe(prof: string) {
  const achadas: { id: string; external_reference: string }[] = [];
  for (let offset = 0; offset < 2000; offset += 100) {
    const { results = [] } = await mp(`/preapproval/search?status=authorized&limit=100&offset=${offset}`);
    achadas.push(...results.filter((a: { external_reference?: string }) => a.external_reference?.startsWith(`${prof}:`)));
    if (results.length < 100) break;
  }
  return achadas;
}

// Registra cobranças aprovadas de uma assinatura (repetir não soma dias de novo).
async function cobrancas(preapproval: string, referencia: string) {
  const { results = [] } = await mp(`/authorized_payments/search?preapproval_id=${encodeURIComponent(preapproval)}`);
  for (const c of results) if (c.payment?.status === 'approved') await confirmar(String(c.payment.id), referencia);
}

async function dono(req: Request) {
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const { data: auth } = await admin.auth.getUser(jwt);
  if (!auth.user) return null;
  const { data: p } = await admin.from('profissionais').select('id,situacao').eq('user_id', auth.user.id).maybeSingle();
  return p ? { ...p, email: auth.user.email! } : null;
}

async function assinatura(req: Request, body: { acao: string; plano?: string; email?: string }) {
  const p = await dono(req);
  if (!p || p.situacao !== 'aprovado') return json({ erro: 'Cadastro indisponível.' }, 403);
  const ativas = await assinaturasDe(p.id);
  if (body.acao === 'cancelar') {
    for (const a of ativas) await mp(`/preapproval/${a.id}`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) });
    return json({ plano: null });
  }
  if (body.acao === 'situacao') {
    for (const a of ativas) await cobrancas(a.id, a.external_reference);
    return json({ plano: ativas[0]?.external_reference.split(':')[1] ?? null });
  }
  const plano = body.plano as keyof typeof PLANOS;
  if (plano !== 'normal' && plano !== 'destaque') return json({ erro: 'Plano inválido.' }, 400);
  if (ativas.length) return json({ erro: 'Você já tem uma assinatura. Cancele a atual antes de trocar.' });
  // Quem está no período grátis só é cobrado quando ele estiver acabando.
  const { data: s } = await admin.from('assinaturas').select('gratis_ate').eq('profissional_id', p.id).maybeSingle();
  const inicio = s?.gratis_ate ? Date.parse(s.gratis_ate) - 2 * 86400000 : 0;
  const criada = await mp('/preapproval', {
    method: 'POST',
    body: JSON.stringify({
      reason: `Achei Aqui - plano ${plano} (mensal)`,
      external_reference: `${p.id}:${plano}`,
      payer_email: String(body.email || p.email).trim(),
      back_url: `${SITE}/meu-cadastro`,
      status: 'pending',
      auto_recurring: {
        frequency: 1, frequency_type: 'months', transaction_amount: PLANOS[plano], currency_id: 'BRL',
        ...(inicio > Date.now() + 86400000 ? { start_date: new Date(inicio).toISOString() } : {}),
      },
    }),
  });
  return json({ url: criada.init_point });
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
    if (['assinar', 'situacao', 'cancelar'].includes(body.acao)) return await assinatura(req, body);
    // Retorno do checkout ({acao:'confirmar'}) ou webhook do Mercado Pago.
    const url = new URL(req.url);
    const tipo = body.acao === 'confirmar' ? 'payment' : body.type || url.searchParams.get('type') || url.searchParams.get('topic');
    const id = String(body.payment_id || body.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id') || '');
    if (tipo === 'subscription_authorized_payment' && /^\d{1,20}$/.test(id)) {
      const c = await mp(`/authorized_payments/${id}`);
      if (c.payment?.id && c.preapproval_id) {
        const a = await mp(`/preapproval/${c.preapproval_id}`);
        await confirmar(String(c.payment.id), a.external_reference);
      }
    }
    if (tipo !== 'payment') return json({ ok: true });
    return json({ status: await confirmar(id) });
  } catch (e) {
    console.error(e);
    return json({ erro: 'Falha ao processar o pagamento.' }, 500);
  }
});
