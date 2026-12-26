ALTER TABLE public.categorias ADD COLUMN oculto boolean NOT NULL DEFAULT false;
ALTER TABLE public.cidades ADD COLUMN oculto boolean NOT NULL DEFAULT false;
REVOKE DELETE ON public.categorias, public.cidades FROM anon, authenticated;
DROP POLICY categorias_publicas ON public.categorias;
CREATE POLICY categorias_publicas ON public.categorias FOR SELECT TO anon,authenticated USING (NOT oculto);
DROP POLICY cidades_publicas ON public.cidades;
CREATE POLICY cidades_publicas ON public.cidades FOR SELECT TO anon,authenticated USING (NOT oculto);
CREATE POLICY categoria_do_cadastro ON public.categorias FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.profissionais p WHERE p.categoria_id=categorias.id AND p.user_id=(SELECT auth.uid())));
CREATE POLICY cidade_do_cadastro ON public.cidades FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.profissionais p WHERE p.cidade_id=cidades.id AND p.user_id=(SELECT auth.uid())));
CREATE OR REPLACE FUNCTION public.validar_referencia() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 NEW.nome=btrim(NEW.nome);
 IF length(NEW.nome)<2 OR length(NEW.nome)>100 OR NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(NEW.slug)>150 THEN RAISE EXCEPTION 'Nome ou identificador inválido'; END IF;
 IF TG_TABLE_NAME='cidades' THEN NEW.estado=upper(btrim(NEW.estado)); IF NEW.estado !~ '^[A-Z]{2}$' THEN RAISE EXCEPTION 'Informe a sigla do estado'; END IF; END IF;
 IF TG_OP='UPDATE' AND NEW.slug IS DISTINCT FROM OLD.slug THEN RAISE EXCEPTION 'Identificador original protegido'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER validar_referencia BEFORE INSERT OR UPDATE ON public.categorias FOR EACH ROW EXECUTE FUNCTION public.validar_referencia();
CREATE TRIGGER validar_referencia BEFORE INSERT OR UPDATE ON public.cidades FOR EACH ROW EXECUTE FUNCTION public.validar_referencia();
CREATE OR REPLACE FUNCTION public.validar_referencias_profissional() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF TG_OP='INSERT' THEN
  IF NOT EXISTS(SELECT 1 FROM cidades WHERE id=NEW.cidade_id AND NOT oculto) OR NOT EXISTS(SELECT 1 FROM categorias WHERE id=NEW.categoria_id AND NOT oculto) THEN RAISE EXCEPTION 'Escolha cidade e categoria disponíveis'; END IF;
 ELSE
  IF NEW.cidade_id IS DISTINCT FROM OLD.cidade_id AND NOT EXISTS(SELECT 1 FROM cidades WHERE id=NEW.cidade_id AND NOT oculto) THEN RAISE EXCEPTION 'Cidade indisponível'; END IF;
  IF NEW.categoria_id IS DISTINCT FROM OLD.categoria_id AND NOT EXISTS(SELECT 1 FROM categorias WHERE id=NEW.categoria_id AND NOT oculto) THEN RAISE EXCEPTION 'Categoria indisponível'; END IF;
 END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.validar_referencias_profissional() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validar_referencias_profissional BEFORE INSERT OR UPDATE ON public.profissionais FOR EACH ROW EXECUTE FUNCTION public.validar_referencias_profissional();