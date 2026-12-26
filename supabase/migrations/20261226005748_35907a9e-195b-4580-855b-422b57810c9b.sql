ALTER TABLE public.avaliacoes_visitantes DROP CONSTRAINT avaliacoes_visitantes_avaliacao_id_fkey;
ALTER TABLE public.avaliacoes_visitantes ADD CONSTRAINT avaliacoes_visitantes_avaliacao_id_fkey FOREIGN KEY (avaliacao_id) REFERENCES public.avaliacoes(id) ON DELETE CASCADE;
ALTER TABLE public.respostas_avaliacoes DROP CONSTRAINT respostas_avaliacoes_avaliacao_id_fkey;
ALTER TABLE public.respostas_avaliacoes ADD CONSTRAINT respostas_avaliacoes_avaliacao_id_fkey FOREIGN KEY (avaliacao_id) REFERENCES public.avaliacoes(id) ON DELETE CASCADE;
ALTER TABLE public.denuncias DROP CONSTRAINT denuncias_avaliacao_id_fkey;
ALTER TABLE public.denuncias ADD CONSTRAINT denuncias_avaliacao_id_fkey FOREIGN KEY (avaliacao_id) REFERENCES public.avaliacoes(id) ON DELETE SET NULL;
GRANT SELECT (avaliacao_id, nome) ON public.avaliacoes_visitantes TO anon, authenticated;
CREATE POLICY nome_visitante_publicado ON public.avaliacoes_visitantes FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.avaliacoes a WHERE a.id = avaliacoes_visitantes.avaliacao_id AND a.publicada AND achei_private.profissional_visivel(a.profissional_id)));
CREATE POLICY admin_nome_visitante ON public.avaliacoes_visitantes FOR SELECT TO authenticated USING (achei_private.has_role((SELECT auth.uid()), 'admin'::public.app_role));