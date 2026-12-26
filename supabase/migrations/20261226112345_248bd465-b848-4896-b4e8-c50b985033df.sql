CREATE OR REPLACE FUNCTION achei_private.foto_permitida(_name text, _write boolean)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT EXISTS(SELECT 1 FROM public.profissionais p WHERE _name IN (SELECT p.user_id::text||'/'||p.id::text||'/'||n FROM generate_series(1,5) n) AND (p.user_id=auth.uid() OR (NOT _write AND achei_private.profissional_visivel(p.id)))) $$;

CREATE OR REPLACE FUNCTION public.validar_profissional()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$ BEGIN
IF cardinality(NEW.fotos)>5 THEN RAISE EXCEPTION 'Limite de cinco fotos'; END IF;
IF NEW.nome='' OR NEW.profissao='' OR NEW.whatsapp !~ '^[0-9]{10,15}$' THEN RAISE EXCEPTION 'Dados profissionais inválidos'; END IF;
IF EXISTS(SELECT 1 FROM unnest(NEW.fotos) f WHERE f NOT IN (SELECT NEW.user_id::text||'/'||NEW.id::text||'/'||n FROM generate_series(1,5) n)) THEN RAISE EXCEPTION 'Foto fora do cadastro'; END IF;
IF TG_OP='UPDATE' THEN
 IF NEW.id<>OLD.id OR NEW.user_id<>OLD.user_id THEN RAISE EXCEPTION 'Não é permitido alterar o dono'; END IF;
 IF (NEW.aprovado IS DISTINCT FROM OLD.aprovado OR NEW.destaque IS DISTINCT FROM OLD.destaque) AND auth.role()<>'service_role' AND NOT achei_private.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Somente administrador altera aprovação e destaque'; END IF;
END IF;
RETURN NEW; END $$;