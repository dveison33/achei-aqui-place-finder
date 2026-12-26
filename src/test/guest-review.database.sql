DO $$
DECLARE p uuid; visitor uuid:=gen_random_uuid(); network text:=repeat('a',64); code text; review_id uuid; n integer; denied boolean;
BEGIN
 SELECT id INTO p FROM public.profissionais WHERE achei_private.profissional_visivel(id) LIMIT 1;
 IF p IS NULL THEN RAISE EXCEPTION 'Necessário um cadastro visível para o teste transacional'; END IF;
 BEGIN
  code:=public.enviar_avaliacao_visitante(p,'Nome privado de teste',5,'Teste transacional revertido',network,visitor);
  IF code<>'ok' THEN RAISE EXCEPTION 'Primeira avaliação deveria ser aceita'; END IF;
  SELECT avaliacao_id INTO review_id FROM public.avaliacoes_visitantes WHERE visitante_id=visitor;
  IF NOT EXISTS(SELECT 1 FROM public.avaliacoes WHERE id=review_id AND autor_id IS NULL AND NOT publicada) THEN RAISE EXCEPTION 'Avaliação deveria estar pendente e sem conta'; END IF;
  IF public.enviar_avaliacao_visitante(p,'Teste',4,'Repetição',network,visitor)<>'visitante' THEN RAISE EXCEPTION 'Segunda avaliação em 24 horas deveria ser bloqueada'; END IF;
  FOR i IN 2..10 LOOP
   IF public.enviar_avaliacao_visitante(p,'Teste',4,'Limite de rede',network,gen_random_uuid())<>'ok' THEN RAISE EXCEPTION 'Até dez envios por hora deveriam passar'; END IF;
  END LOOP;
  IF public.enviar_avaliacao_visitante(p,'Teste',4,'Décimo primeiro',network,gen_random_uuid())<>'rede' THEN RAISE EXCEPTION 'Décimo primeiro envio deveria ser bloqueado'; END IF;
  UPDATE public.avaliacoes_visitantes SET created_at=clock_timestamp()-interval '24 hours 1 minute' WHERE avaliacao_id=review_id;
  IF public.enviar_avaliacao_visitante(p,'Teste',4,'Novo dia',network,visitor)<>'ok' THEN RAISE EXCEPTION 'Após 24 horas deveria permitir novo envio'; END IF;
  IF has_table_privilege('anon','public.avaliacoes_visitantes','SELECT') THEN RAISE EXCEPTION 'Permissão direta de leitura privada deve estar revogada'; END IF;
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO n FROM public.avaliacoes WHERE id=review_id;
  IF n<>0 THEN RAISE EXCEPTION 'Avaliação pendente exposta publicamente'; END IF;
  SELECT count(nome) INTO n FROM public.avaliacoes_visitantes WHERE avaliacao_id=review_id;
  IF n<>0 THEN RAISE EXCEPTION 'Nome pendente acessível ao visitante'; END IF;
  denied:=false;
  BEGIN PERFORM public.enviar_avaliacao_visitante(p,'Teste',5,'Direto',network,gen_random_uuid());
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
  IF NOT denied THEN RAISE EXCEPTION 'Visitante chamou a função diretamente'; END IF;
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.avaliacoes SET publicada=true WHERE id=review_id;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>0 THEN RAISE EXCEPTION 'Usuário comum publicou avaliação'; END IF;
  denied:=false;
  BEGIN INSERT INTO public.avaliacoes(autor_id,profissional_id,nota,comentario,publicada) VALUES(NULL,p,5,'Envio direto',false);
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
  IF NOT denied THEN RAISE EXCEPTION 'Usuário comum inseriu avaliação sem conta diretamente'; END IF;
  EXECUTE 'RESET ROLE';
  UPDATE public.avaliacoes SET publicada=true WHERE id=review_id;
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO n FROM public.avaliacoes WHERE id=review_id;
  IF n<>1 THEN RAISE EXCEPTION 'Avaliação publicada deveria aparecer'; END IF;
  EXECUTE 'RESET ROLE';
  RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Reverter testes de avaliações';
 EXCEPTION WHEN SQLSTATE 'ZX002' THEN NULL;
 END;
 RAISE NOTICE 'Limites, privacidade e moderação verificados; dados temporários revertidos';
END $$;