CREATE TABLE public.pagamentos (
  mp_payment_id text PRIMARY KEY,
  profissional_id uuid NOT NULL REFERENCES public.profissionais(id) ON DELETE CASCADE,
  plano text NOT NULL CHECK (plano IN ('normal','destaque')),
  valor numeric(10,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pagamentos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pagamentos FROM anon, authenticated;
GRANT ALL ON public.pagamentos TO service_role;

CREATE FUNCTION public.confirmar_pagamento(_mp_id text, _prof uuid, _plano text, _valor numeric)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.pagamentos(mp_payment_id, profissional_id, plano, valor)
  VALUES (_mp_id, _prof, _plano, _valor) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.assinaturas SET situacao='ativo', pagamento_confirmado=true,
    valido_ate = GREATEST(now(), COALESCE(gratis_ate, now()), COALESCE(valido_ate, now())) + interval '30 days'
  WHERE profissional_id=_prof;
  IF NOT FOUND THEN RAISE EXCEPTION 'Assinatura não encontrada'; END IF;
  UPDATE public.profissionais SET destaque = (_plano='destaque') WHERE id=_prof;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.confirmar_pagamento(text,uuid,text,numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirmar_pagamento(text,uuid,text,numeric) TO service_role;