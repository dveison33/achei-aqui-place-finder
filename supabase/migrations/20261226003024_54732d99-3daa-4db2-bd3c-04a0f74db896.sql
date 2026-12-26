DO $$
DECLARE category_id uuid:=gen_random_uuid(); city_id uuid:=gen_random_uuid(); n integer; denied boolean;
BEGIN
 BEGIN
  INSERT INTO public.categorias(id,nome,slug,oculto) VALUES(category_id,'Teste de categoria','teste-'||category_id,true);
  INSERT INTO public.cidades(id,nome,estado,slug,oculto) VALUES(city_id,'Teste de cidade','CE','teste-'||city_id,true);
  UPDATE public.categorias SET nome='Categoria renomeada' WHERE id=category_id;
  IF NOT EXISTS(SELECT 1 FROM public.categorias WHERE id=category_id AND nome='Categoria renomeada') THEN RAISE EXCEPTION 'Renomear deve preservar o registro'; END IF;
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000099',true);
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO n FROM public.categorias WHERE id=category_id;
  IF n<>0 THEN RAISE EXCEPTION 'Categoria oculta exposta ao visitante'; END IF;
  SELECT count(*) INTO n FROM public.cidades WHERE id=city_id;
  IF n<>0 THEN RAISE EXCEPTION 'Cidade oculta exposta ao visitante'; END IF;
  EXECUTE 'RESET ROLE';
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.categorias SET nome='Alteração proibida' WHERE id=category_id;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>0 THEN RAISE EXCEPTION 'Usuário comum alterou categoria'; END IF;
  UPDATE public.cidades SET oculto=false WHERE id=city_id;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>0 THEN RAISE EXCEPTION 'Usuário comum alterou cidade'; END IF;
  denied:=false;
  BEGIN
   INSERT INTO public.categorias(nome,slug) VALUES('Não permitido','nao-permitido-'||category_id);
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
  IF NOT denied THEN RAISE EXCEPTION 'Usuário comum criou categoria'; END IF;
  denied:=false;
  BEGIN DELETE FROM public.cidades WHERE id=city_id;
  EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
  IF NOT denied THEN RAISE EXCEPTION 'Exclusão de cidade não foi bloqueada'; END IF;
  EXECUTE 'RESET ROLE';
  UPDATE public.categorias SET oculto=false WHERE id=category_id;
  UPDATE public.cidades SET oculto=false WHERE id=city_id;
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO n FROM public.categorias WHERE id=category_id;
  IF n<>1 THEN RAISE EXCEPTION 'Categoria reexibida não aparece'; END IF;
  SELECT count(*) INTO n FROM public.cidades WHERE id=city_id;
  IF n<>1 THEN RAISE EXCEPTION 'Cidade reexibida não aparece'; END IF;
  EXECUTE 'RESET ROLE';
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Reverter registros temporários';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 END;
 RAISE NOTICE 'Testes de referências passaram; registros temporários revertidos';
END $$;