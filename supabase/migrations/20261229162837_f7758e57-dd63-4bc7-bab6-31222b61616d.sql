-- Além das 5 fotos do anúncio, o dono pode enviar fotos dos itens do cardápio (nome m + letras ou números) na própria pasta.
CREATE OR REPLACE FUNCTION achei_private.foto_permitida(_name text, _write boolean)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
SELECT EXISTS(SELECT 1 FROM public.profissionais p
  WHERE (_name IN (SELECT p.user_id::text||'/'||p.id::text||'/'||n FROM generate_series(1,5) n)
      OR _name ~ ('^'||p.user_id::text||'/'||p.id::text||'/m[0-9a-z]{6,12}$'))
    AND (p.user_id=auth.uid() OR (NOT _write AND achei_private.profissional_visivel(p.id))))
$function$;