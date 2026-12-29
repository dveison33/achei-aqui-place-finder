-- Mercados cadastrados pelo administrador, só com nome e local (WhatsApp opcional).
CREATE TABLE public.mercados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cidade_id uuid NOT NULL REFERENCES public.cidades(id),
  nome text NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 100),
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  whatsapp text NOT NULL DEFAULT '' CHECK (whatsapp = '' OR whatsapp ~ '^[0-9]{10,15}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mercados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mercados FROM anon, authenticated;
GRANT SELECT ON public.mercados TO anon, authenticated;
GRANT INSERT, DELETE ON public.mercados TO authenticated;
GRANT ALL ON public.mercados TO service_role;
CREATE POLICY ver_mercados ON public.mercados FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY admin_mercados ON public.mercados FOR ALL TO authenticated
  USING (achei_private.has_role(auth.uid(), 'admin')) WITH CHECK (achei_private.has_role(auth.uid(), 'admin'));

-- A garantia conta o fim do período pago, não os antigos três meses grátis.
CREATE OR REPLACE FUNCTION public.situacao_garantia(_prof uuid)
RETURNS TABLE(ativa boolean, meta integer, contatos integer, perfil_completo boolean, seguidos integer, max_seguidos integer, fim timestamptz)
LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT c.ativa,
    CASE WHEN p.destaque THEN c.meta_destaque ELSE c.meta_normal END,
    (SELECT count(DISTINCT (COALESCE(k.visitante, k.id), (k.created_at AT TIME ZONE 'America/Fortaleza')::date))::integer
       FROM public.cliques k WHERE k.profissional_id = p.id AND k.tipo = 'whatsapp' AND k.created_at >= now() - interval '30 days'),
    cardinality(p.fotos) > 0 AND length(trim(COALESCE(p.descricao, ''))) >= 20 AND trim(COALESCE(p.horario, '')) <> '',
    a.garantia_seguidos, c.max_seguidos,
    CASE WHEN a.pagamento_confirmado THEN a.valido_ate END
  FROM public.profissionais p JOIN public.assinaturas a ON a.profissional_id = p.id CROSS JOIN public.garantia_config c
  WHERE p.id = _prof
$$;