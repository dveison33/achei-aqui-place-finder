ALTER TABLE public.assinaturas ADD COLUMN gratis_ate timestamptz;
CREATE OR REPLACE FUNCTION public.validar_consentimento_situacao() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF NEW.situacao NOT IN ('pendente','aprovado','recusado') THEN RAISE EXCEPTION 'Situação inválida'; END IF;
IF TG_OP='INSERT' THEN
 IF NOT NEW.autorizou_divulgacao THEN RAISE EXCEPTION 'Autorize a divulgação e aceite a política'; END IF;
 IF auth.role() IS DISTINCT FROM 'service_role' AND NOT achei_private.has_role(auth.uid(),'admin') AND (NEW.situacao<>'pendente' OR NEW.aprovado OR NEW.destaque) THEN RAISE EXCEPTION 'Campos administrativos protegidos'; END IF;
 NEW.created_at=clock_timestamp(); NEW.aceite_em=NEW.created_at; NEW.politica_versao='2026-12-25'; NEW.situacao='aprovado';
ELSE
 IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN RAISE EXCEPTION 'Data original do cadastro protegida'; END IF;
 IF NEW.autorizou_divulgacao IS DISTINCT FROM OLD.autorizou_divulgacao THEN
  IF OLD.autorizou_divulgacao OR NOT NEW.autorizou_divulgacao THEN RAISE EXCEPTION 'Aceite registrado não pode ser alterado'; END IF;
  NEW.aceite_em=clock_timestamp(); NEW.politica_versao='2026-12-25';
 ELSIF NEW.aceite_em IS DISTINCT FROM OLD.aceite_em OR NEW.politica_versao IS DISTINCT FROM OLD.politica_versao THEN RAISE EXCEPTION 'Registro do aceite protegido'; END IF;
 IF (NEW.situacao IS DISTINCT FROM OLD.situacao OR NEW.aprovado IS DISTINCT FROM OLD.aprovado) AND auth.role() IS DISTINCT FROM 'service_role' AND NOT achei_private.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente admin altera a situação'; END IF;
END IF;
NEW.aprovado=(NEW.situacao='aprovado');
IF NEW.aprovado AND NOT NEW.autorizou_divulgacao THEN RAISE EXCEPTION 'Cadastro sem autorização'; END IF;
RETURN NEW; END $$;
DROP POLICY criar_profissional ON public.profissionais;
CREATE POLICY criar_profissional ON public.profissionais FOR INSERT TO authenticated WITH CHECK(user_id=(SELECT auth.uid()) AND aprovado AND NOT destaque AND situacao='aprovado' AND autorizou_divulgacao AND aceite_em IS NOT NULL);
CREATE OR REPLACE FUNCTION achei_private.criar_assinatura() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 INSERT INTO public.assinaturas(profissional_id,situacao,pagamento_confirmado,gratis_ate) VALUES(NEW.id,'ativo',false,NEW.created_at + interval '3 months'); RETURN NEW; END $$;
-- Only today's pending/consented registrations are migrated; already approved paid profiles are untouched.
INSERT INTO public.assinaturas(profissional_id,situacao,pagamento_confirmado,gratis_ate)
SELECT id,'ativo',false,created_at+interval '3 months' FROM public.profissionais WHERE situacao='pendente' AND autorizou_divulgacao
ON CONFLICT(profissional_id) DO UPDATE SET gratis_ate=EXCLUDED.gratis_ate,situacao='ativo';
UPDATE public.profissionais SET situacao='aprovado',aprovado=true WHERE situacao='pendente' AND autorizou_divulgacao;
CREATE OR REPLACE FUNCTION public.proteger_periodo_gratis() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF TG_OP='UPDATE' AND (NEW.gratis_ate IS DISTINCT FROM OLD.gratis_ate OR NEW.profissional_id IS DISTINCT FROM OLD.profissional_id OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN RAISE EXCEPTION 'Período grátis e vínculo original protegidos'; END IF;
 IF TG_OP='INSERT' THEN SELECT p.created_at+interval '3 months' INTO NEW.gratis_ate FROM public.profissionais p WHERE p.id=NEW.profissional_id; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER proteger_periodo_gratis BEFORE INSERT OR UPDATE ON public.assinaturas FOR EACH ROW EXECUTE FUNCTION public.proteger_periodo_gratis();
CREATE OR REPLACE FUNCTION achei_private.profissional_visivel(_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.profissionais p JOIN public.assinaturas a ON a.profissional_id=p.id WHERE p.id=_id AND p.aprovado AND p.situacao='aprovado' AND p.autorizou_divulgacao AND a.situacao='ativo' AND (a.gratis_ate>now() OR (a.pagamento_confirmado AND a.valido_ate>now()))) $$;