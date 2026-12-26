ALTER TABLE public.avaliacoes ALTER COLUMN autor_id DROP NOT NULL;
CREATE TABLE public.avaliacoes_visitantes (
 avaliacao_id uuid PRIMARY KEY REFERENCES public.avaliacoes(id),
 profissional_id uuid NOT NULL REFERENCES public.profissionais(id),
 nome text NOT NULL,
 rede_hash text NOT NULL,
 visitante_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.avaliacoes_visitantes TO service_role;
ALTER TABLE public.avaliacoes_visitantes ENABLE ROW LEVEL SECURITY;
CREATE INDEX avaliacoes_visitantes_rede_idx ON public.avaliacoes_visitantes(rede_hash,created_at);
CREATE INDEX avaliacoes_visitantes_visitante_idx ON public.avaliacoes_visitantes(visitante_id,profissional_id,created_at);
CREATE INDEX avaliacoes_visitantes_profissional_idx ON public.avaliacoes_visitantes(profissional_id);
CREATE TRIGGER atualizar_timestamp BEFORE UPDATE ON public.avaliacoes_visitantes FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
CREATE OR REPLACE FUNCTION public.enviar_avaliacao_visitante(_profissional uuid,_nome text,_nota integer,_comentario text,_rede text,_visitante uuid) RETURNS text LANGUAGE plpgsql SET search_path=public AS $$
DECLARE _id uuid; _agora timestamptz:=clock_timestamp();
BEGIN
 IF _nome IS NULL OR length(btrim(_nome))<2 OR length(_nome)>100 OR _nota IS NULL OR _nota<1 OR _nota>5 OR _comentario IS NULL OR length(btrim(_comentario))<1 OR length(_comentario)>2000 OR _rede IS NULL OR _rede !~ '^[a-f0-9]{64}$' OR _visitante IS NULL THEN RAISE EXCEPTION 'Dados da avaliação inválidos'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_rede,0));
 PERFORM pg_advisory_xact_lock(hashtextextended(_visitante::text,1));
 IF NOT achei_private.profissional_visivel(_profissional) THEN RETURN 'indisponivel'; END IF;
 IF EXISTS(SELECT 1 FROM avaliacoes_visitantes WHERE visitante_id=_visitante AND profissional_id=_profissional AND created_at>_agora-interval '24 hours') THEN RETURN 'visitante'; END IF;
 IF (SELECT count(*) FROM avaliacoes_visitantes WHERE rede_hash=_rede AND created_at>_agora-interval '1 hour')>=10 THEN RETURN 'rede'; END IF;
 INSERT INTO avaliacoes(autor_id,profissional_id,nota,comentario,publicada) VALUES(NULL,_profissional,_nota,btrim(_comentario),false) RETURNING id INTO _id;
 INSERT INTO avaliacoes_visitantes(avaliacao_id,profissional_id,nome,rede_hash,visitante_id,created_at) VALUES(_id,_profissional,btrim(_nome),_rede,_visitante,_agora);
 RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.enviar_avaliacao_visitante(uuid,text,integer,text,text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.enviar_avaliacao_visitante(uuid,text,integer,text,text,uuid) TO service_role;