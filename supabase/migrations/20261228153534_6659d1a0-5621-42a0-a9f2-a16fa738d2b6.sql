ALTER TABLE public.cliques ADD COLUMN IF NOT EXISTS visitante uuid;
CREATE INDEX IF NOT EXISTS cliques_prof_tipo_data ON public.cliques(profissional_id, tipo, created_at);
ALTER TABLE public.assinaturas ADD COLUMN IF NOT EXISTS garantia_seguidos integer NOT NULL DEFAULT 0;

CREATE TABLE public.garantia_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  ativa boolean NOT NULL DEFAULT true,
  meta_normal integer NOT NULL DEFAULT 10 CHECK (meta_normal BETWEEN 1 AND 1000),
  meta_destaque integer NOT NULL DEFAULT 20 CHECK (meta_destaque BETWEEN 1 AND 1000),
  max_seguidos integer NOT NULL DEFAULT 3 CHECK (max_seguidos BETWEEN 1 AND 12)
);
INSERT INTO public.garantia_config DEFAULT VALUES;
ALTER TABLE public.garantia_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.garantia_config FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.garantia_config TO authenticated;
GRANT ALL ON public.garantia_config TO service_role;
CREATE POLICY ver_garantia ON public.garantia_config FOR SELECT TO authenticated USING (true);
CREATE POLICY admin_garantia ON public.garantia_config FOR UPDATE TO authenticated
  USING (achei_private.has_role(auth.uid(), 'admin')) WITH CHECK (achei_private.has_role(auth.uid(), 'admin'));

-- Uma pessoa por dia; clique antigo, sem visitante, conta sozinho. Respeita a RLS de quem chama.
CREATE OR REPLACE FUNCTION public.situacao_garantia(_prof uuid)
RETURNS TABLE(ativa boolean, meta integer, contatos integer, perfil_completo boolean, seguidos integer, max_seguidos integer, fim timestamptz)
LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT c.ativa,
    CASE WHEN p.destaque THEN c.meta_destaque ELSE c.meta_normal END,
    (SELECT count(DISTINCT (COALESCE(k.visitante, k.id), (k.created_at AT TIME ZONE 'America/Fortaleza')::date))::integer
       FROM public.cliques k WHERE k.profissional_id = p.id AND k.tipo = 'whatsapp' AND k.created_at >= now() - interval '30 days'),
    cardinality(p.fotos) > 0 AND length(trim(COALESCE(p.descricao, ''))) >= 20 AND trim(COALESCE(p.horario, '')) <> '',
    a.garantia_seguidos, c.max_seguidos,
    GREATEST(a.gratis_ate, CASE WHEN a.pagamento_confirmado THEN a.valido_ate END)
  FROM public.profissionais p JOIN public.assinaturas a ON a.profissional_id = p.id CROSS JOIN public.garantia_config c
  WHERE p.id = _prof
$$;
REVOKE ALL ON FUNCTION public.situacao_garantia(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.situacao_garantia(uuid) TO authenticated, service_role;

-- Roda uma vez por dia: quem está vencendo sem bater a meta ganha mais 30 dias.
CREATE OR REPLACE FUNCTION achei_private.aplicar_garantia()
RETURNS integer LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE n integer;
BEGIN
  UPDATE public.assinaturas a
     SET valido_ate = GREATEST(now(), g.fim) + interval '30 days', pagamento_confirmado = true, garantia_seguidos = a.garantia_seguidos + 1
    FROM public.profissionais p CROSS JOIN LATERAL public.situacao_garantia(p.id) g
   WHERE a.profissional_id = p.id AND a.situacao = 'ativo' AND p.aprovado AND p.situacao = 'aprovado'
     AND g.ativa AND g.perfil_completo AND g.contatos < g.meta AND g.seguidos < g.max_seguidos
     AND g.fim > now() - interval '2 days' AND g.fim <= now() + interval '25 hours';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION achei_private.aplicar_garantia() FROM PUBLIC, anon, authenticated;

-- Pagou: a contagem de meses grátis seguidos recomeça.
CREATE OR REPLACE FUNCTION public.confirmar_pagamento(_mp_id text, _prof uuid, _plano text, _valor numeric)
RETURNS boolean LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.pagamentos(mp_payment_id, profissional_id, plano, valor)
  VALUES (_mp_id, _prof, _plano, _valor) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.assinaturas SET situacao='ativo', pagamento_confirmado=true, garantia_seguidos=0,
    valido_ate = GREATEST(now(), COALESCE(gratis_ate, now()), COALESCE(valido_ate, now())) + interval '30 days'
  WHERE profissional_id=_prof;
  IF NOT FOUND THEN RAISE EXCEPTION 'Assinatura não encontrada'; END IF;
  UPDATE public.profissionais SET destaque = (_plano='destaque') WHERE id=_prof;
  RETURN true;
END $$;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('garantia-cliques', '15 6 * * *', 'SELECT achei_private.aplicar_garantia()');