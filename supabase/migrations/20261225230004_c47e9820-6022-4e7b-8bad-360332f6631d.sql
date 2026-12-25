ALTER TABLE public.profissionais ADD COLUMN autorizou_divulgacao boolean NOT NULL DEFAULT false, ADD COLUMN aceite_em timestamptz, ADD COLUMN politica_versao text, ADD COLUMN situacao text NOT NULL DEFAULT 'pendente';
UPDATE public.profissionais SET situacao=CASE WHEN aprovado THEN 'aprovado' ELSE 'pendente' END;
CREATE FUNCTION public.validar_consentimento_situacao() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.situacao NOT IN ('pendente','aprovado','recusado') THEN RAISE EXCEPTION 'Situação inválida'; END IF;
IF TG_OP='INSERT' THEN
 IF NOT NEW.autorizou_divulgacao THEN RAISE EXCEPTION 'Autorize a divulgação e aceite a política'; END IF;
 NEW.aceite_em=clock_timestamp(); NEW.politica_versao='2026-12-25';
 IF auth.role() IS DISTINCT FROM 'service_role' AND NOT achei_private.has_role(auth.uid(),'admin') AND (NEW.situacao<>'pendente' OR NEW.aprovado) THEN RAISE EXCEPTION 'Somente admin aprova ou recusa'; END IF;
ELSE
 IF NEW.autorizou_divulgacao IS DISTINCT FROM OLD.autorizou_divulgacao THEN
  IF OLD.autorizou_divulgacao OR NOT NEW.autorizou_divulgacao THEN RAISE EXCEPTION 'Aceite registrado não pode ser alterado'; END IF;
  NEW.aceite_em=clock_timestamp(); NEW.politica_versao='2026-12-25';
 ELSIF NEW.aceite_em IS DISTINCT FROM OLD.aceite_em OR NEW.politica_versao IS DISTINCT FROM OLD.politica_versao THEN RAISE EXCEPTION 'Registro do aceite protegido'; END IF;
 IF (NEW.situacao IS DISTINCT FROM OLD.situacao OR NEW.aprovado IS DISTINCT FROM OLD.aprovado) AND auth.role() IS DISTINCT FROM 'service_role' AND NOT achei_private.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente admin aprova ou recusa'; END IF;
END IF;
NEW.aprovado=(NEW.situacao='aprovado');
IF NEW.aprovado AND NOT NEW.autorizou_divulgacao THEN RAISE EXCEPTION 'Cadastro sem autorização'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER consentimento_situacao BEFORE INSERT OR UPDATE ON public.profissionais FOR EACH ROW EXECUTE FUNCTION public.validar_consentimento_situacao();
DROP POLICY criar_profissional ON public.profissionais;
CREATE POLICY criar_profissional ON public.profissionais FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND NOT aprovado AND NOT destaque AND situacao='pendente' AND autorizou_divulgacao AND aceite_em IS NOT NULL);
CREATE OR REPLACE FUNCTION achei_private.profissional_visivel(_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.profissionais p JOIN public.assinaturas a ON a.profissional_id=p.id WHERE p.id=_id AND p.aprovado AND p.situacao='aprovado' AND p.autorizou_divulgacao AND a.situacao='ativo' AND a.pagamento_confirmado AND a.valido_ate>now()) $$;
CREATE OR REPLACE FUNCTION public.validar_avaliacao() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.nota<1 OR NEW.nota>5 OR length(btrim(NEW.comentario))=0 OR length(NEW.comentario)>2000 THEN RAISE EXCEPTION 'Informe nota de 1 a 5 e comentário de até 2000 caracteres'; END IF;
IF TG_OP='INSERT' AND EXISTS(SELECT 1 FROM public.profissionais WHERE id=NEW.profissional_id AND user_id=NEW.autor_id) THEN RAISE EXCEPTION 'Não é permitido avaliar a si mesmo'; END IF;
IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.autor_id IS DISTINCT FROM OLD.autor_id OR NEW.profissional_id IS DISTINCT FROM OLD.profissional_id OR NEW.nota IS DISTINCT FROM OLD.nota OR NEW.comentario IS DISTINCT FROM OLD.comentario OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN RAISE EXCEPTION 'Conteúdo da avaliação não pode ser editado'; END IF;
RETURN NEW; END $$;
CREATE TABLE public.respostas_avaliacoes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), avaliacao_id uuid NOT NULL UNIQUE REFERENCES public.avaliacoes(id), profissional_id uuid NOT NULL REFERENCES public.profissionais(id), autor_id uuid NOT NULL REFERENCES public.perfis(id), resposta text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT ON public.respostas_avaliacoes TO authenticated; GRANT SELECT ON public.respostas_avaliacoes TO anon; GRANT ALL ON public.respostas_avaliacoes TO service_role;
ALTER TABLE public.respostas_avaliacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY respostas_publicas ON public.respostas_avaliacoes FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.avaliacoes a WHERE a.id=avaliacao_id AND a.publicada AND achei_private.profissional_visivel(a.profissional_id)));
CREATE POLICY resposta_propria ON public.respostas_avaliacoes FOR SELECT TO authenticated USING(autor_id=auth.uid());
CREATE POLICY admin_respostas ON public.respostas_avaliacoes FOR SELECT TO authenticated USING(achei_private.has_role(auth.uid(),'admin'));
CREATE POLICY responder_avaliacao ON public.respostas_avaliacoes FOR INSERT TO authenticated WITH CHECK(autor_id=auth.uid() AND EXISTS(SELECT 1 FROM public.profissionais p JOIN public.avaliacoes a ON a.profissional_id=p.id WHERE p.id=respostas_avaliacoes.profissional_id AND p.user_id=auth.uid() AND a.id=respostas_avaliacoes.avaliacao_id AND a.publicada));
CREATE FUNCTION public.validar_resposta() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF length(btrim(NEW.resposta))=0 OR length(NEW.resposta)>2000 OR NOT EXISTS(SELECT 1 FROM public.avaliacoes WHERE id=NEW.avaliacao_id AND profissional_id=NEW.profissional_id) THEN RAISE EXCEPTION 'Resposta inválida'; END IF; NEW.created_at=clock_timestamp(); NEW.updated_at=NEW.created_at; RETURN NEW; END $$;
CREATE TRIGGER validar_resposta BEFORE INSERT ON public.respostas_avaliacoes FOR EACH ROW EXECUTE FUNCTION public.validar_resposta();
CREATE TRIGGER atualizar_resposta BEFORE UPDATE ON public.respostas_avaliacoes FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
CREATE INDEX respostas_profissional_idx ON public.respostas_avaliacoes(profissional_id); CREATE INDEX respostas_autor_idx ON public.respostas_avaliacoes(autor_id);
ALTER TABLE public.denuncias ADD COLUMN avaliacao_id uuid REFERENCES public.avaliacoes(id);
CREATE INDEX denuncias_avaliacao_idx ON public.denuncias(avaliacao_id);
CREATE FUNCTION public.validar_denuncia() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF length(btrim(NEW.motivo))=0 OR length(NEW.motivo)>2000 THEN RAISE EXCEPTION 'Informe o motivo'; END IF; IF NEW.avaliacao_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.avaliacoes a WHERE a.id=NEW.avaliacao_id AND a.profissional_id=NEW.profissional_id AND a.publicada) THEN RAISE EXCEPTION 'Avaliação inválida para denúncia'; END IF; RETURN NEW; END $$;
CREATE TRIGGER validar_denuncia BEFORE INSERT ON public.denuncias FOR EACH ROW EXECUTE FUNCTION public.validar_denuncia();