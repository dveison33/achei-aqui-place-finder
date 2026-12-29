-- Cadastro grátis para sempre: só a situação 'ativo' decide a publicação.
CREATE OR REPLACE FUNCTION achei_private.assinatura_vigente(_situacao text,_gratis_ate timestamptz,_pagamento boolean,_valido_ate timestamptz,_agora timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT COALESCE(_situacao='ativo',false) $$;

-- O Destaque pago começa na hora e não soma o antigo período grátis.
CREATE OR REPLACE FUNCTION public.confirmar_pagamento(_mp_id text, _prof uuid, _plano text, _valor numeric)
RETURNS boolean LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.pagamentos(mp_payment_id, profissional_id, plano, valor)
  VALUES (_mp_id, _prof, _plano, _valor) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.assinaturas SET situacao='ativo', pagamento_confirmado=true, garantia_seguidos=0,
    valido_ate = GREATEST(now(), COALESCE(valido_ate, now())) + interval '30 days'
  WHERE profissional_id=_prof;
  IF NOT FOUND THEN RAISE EXCEPTION 'Assinatura não encontrada'; END IF;
  UPDATE public.profissionais SET destaque = (_plano='destaque') WHERE id=_prof;
  RETURN true;
END $$;

-- A garantia de contatos vale só para quem tem Destaque pago.
CREATE OR REPLACE FUNCTION achei_private.aplicar_garantia()
RETURNS integer LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE n integer;
BEGIN
  UPDATE public.assinaturas a
     SET valido_ate = GREATEST(now(), g.fim) + interval '30 days', garantia_seguidos = a.garantia_seguidos + 1
    FROM public.profissionais p CROSS JOIN LATERAL public.situacao_garantia(p.id) g
   WHERE a.profissional_id = p.id AND a.situacao = 'ativo' AND p.aprovado AND p.situacao = 'aprovado'
     AND p.destaque AND a.pagamento_confirmado
     AND g.ativa AND g.perfil_completo AND g.contatos < g.meta AND g.seguidos < g.max_seguidos
     AND g.fim > now() - interval '2 days' AND g.fim <= now() + interval '25 hours';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- Venceu o Destaque pago: o anúncio continua no ar, sem o destaque.
SELECT cron.schedule('destaque-vencido', '30 6 * * *', $cron$UPDATE public.profissionais p SET destaque=false FROM public.assinaturas a WHERE a.profissional_id=p.id AND p.destaque AND a.pagamento_confirmado AND a.valido_ate<now()$cron$);