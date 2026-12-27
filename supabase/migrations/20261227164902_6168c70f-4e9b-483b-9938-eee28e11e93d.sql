ALTER POLICY registrar_clique ON public.cliques
WITH CHECK (tipo IN ('whatsapp','instagram') AND achei_private.profissional_visivel(profissional_id));