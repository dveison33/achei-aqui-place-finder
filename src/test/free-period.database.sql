-- Regression check on the connected database. All fixture writes are rolled back.
-- Requires one existing non-admin profile without a professional registration.
DO $test$
DECLARE
 owner_id uuid; city_id uuid; category_id uuid; fixture_id uuid;
 original_role text := current_user; registered_at timestamptz; deadline timestamptz;
 affected integer;
BEGIN
 SELECT p.id INTO owner_id FROM public.perfis p WHERE NOT EXISTS(SELECT 1 FROM public.profissionais r WHERE r.user_id=p.id) AND NOT EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') LIMIT 1;
 IF owner_id IS NULL THEN RAISE EXCEPTION 'Test requires a non-admin profile without a registration'; END IF;
 SELECT id INTO city_id FROM public.cidades LIMIT 1;
 SELECT id INTO category_id FROM public.categorias LIMIT 1;
 BEGIN
  PERFORM set_config('request.jwt.claims',json_build_object('sub',owner_id,'role','authenticated')::text,true);
  PERFORM set_config('role','authenticated',true);
  BEGIN
   INSERT INTO public.profissionais(user_id,nome,profissao,cidade_id,categoria_id,whatsapp,autorizou_divulgacao) VALUES(owner_id,'Teste transacional','Serviço',city_id,category_id,'88999999999',false);
   RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Missing consent was accepted';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL; END;
  BEGIN
   INSERT INTO public.profissionais(user_id,nome,profissao,cidade_id,categoria_id,whatsapp,autorizou_divulgacao,aprovado) VALUES(owner_id,'Teste transacional','Serviço',city_id,category_id,'88999999999',true,true);
   RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Forged approval was accepted';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL; END;
  INSERT INTO public.profissionais(user_id,nome,profissao,cidade_id,categoria_id,whatsapp,autorizou_divulgacao,created_at)
   VALUES(owner_id,'Teste transacional','Serviço',city_id,category_id,'88999999999',true,'2099-01-01') RETURNING id,created_at INTO fixture_id,registered_at;
  IF NOT EXISTS(SELECT 1 FROM public.profissionais WHERE id=fixture_id AND aprovado AND situacao='aprovado' AND aceite_em=created_at) OR registered_at>now()+interval '1 minute' THEN RAISE EXCEPTION 'Automatic approval or original date failed'; END IF;
  SELECT gratis_ate INTO deadline FROM public.assinaturas WHERE profissional_id=fixture_id AND NOT pagamento_confirmado AND situacao='ativo';
  IF deadline IS DISTINCT FROM registered_at+interval '3 months' THEN RAISE EXCEPTION 'Trial is not three calendar months'; END IF;
  PERFORM set_config('role','anon',true);
  IF NOT EXISTS(SELECT 1 FROM public.profissionais WHERE id=fixture_id) THEN RAISE EXCEPTION 'New profile is not publicly visible through RLS'; END IF;
  PERFORM set_config('role','authenticated',true);
  UPDATE public.profissionais SET bairro='Teste de edição' WHERE id=fixture_id;
  BEGIN UPDATE public.profissionais SET destaque=true WHERE id=fixture_id; RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Owner changed feature'; EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL; END;
  BEGIN UPDATE public.profissionais SET created_at=now()+interval '1 year' WHERE id=fixture_id; RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Owner changed registration date'; EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL; END;
  UPDATE public.assinaturas SET pagamento_confirmado=true,valido_ate=now()+interval '1 year',gratis_ate=now()+interval '1 year' WHERE profissional_id=fixture_id;
  GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'Owner changed subscription through RLS'; END IF;
  DELETE FROM public.profissionais WHERE id=fixture_id;
  GET DIAGNOSTICS affected=ROW_COUNT; IF affected<>0 THEN RAISE EXCEPTION 'Owner deleted registration through RLS'; END IF;
  PERFORM set_config('role',original_role,true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  UPDATE public.profissionais SET situacao='recusado',aprovado=false WHERE id=fixture_id;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',owner_id,'role','authenticated')::text,true);
  PERFORM set_config('role','authenticated',true);
  UPDATE public.profissionais SET descricao='Edição após recusa' WHERE id=fixture_id;
  BEGIN UPDATE public.profissionais SET situacao='aprovado',aprovado=true WHERE id=fixture_id; RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Owner reactivated rejected profile'; EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL; END;
  BEGIN INSERT INTO public.profissionais(user_id,nome,profissao,cidade_id,categoria_id,whatsapp,autorizou_divulgacao) VALUES(owner_id,'Outro cadastro','Serviço',city_id,category_id,'88999999999',true); RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Owner recreated registration'; EXCEPTION WHEN unique_violation THEN NULL; END;
  IF (SELECT gratis_ate FROM public.assinaturas WHERE profissional_id=fixture_id) IS DISTINCT FROM deadline THEN RAISE EXCEPTION 'Trial restarted'; END IF;
  PERFORM set_config('role','anon',true);
  IF EXISTS(SELECT 1 FROM public.profissionais WHERE id=fixture_id) THEN RAISE EXCEPTION 'Rejected profile leaked through public RLS'; END IF;
  PERFORM set_config('role',original_role,true);
  PERFORM set_config('request.jwt.claims','{"role":"service_role"}',true);
  UPDATE public.profissionais SET situacao='pendente',aprovado=false WHERE id=fixture_id;
  PERFORM set_config('request.jwt.claims',json_build_object('sub',owner_id,'role','authenticated')::text,true);
  PERFORM set_config('role','authenticated',true);
  UPDATE public.profissionais SET descricao='Edição após retirada' WHERE id=fixture_id;
  BEGIN UPDATE public.profissionais SET situacao='aprovado',aprovado=true WHERE id=fixture_id; RAISE EXCEPTION USING ERRCODE='ZX002',MESSAGE='Owner reactivated withdrawn profile'; EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL; END;
  PERFORM set_config('role','anon',true);
  IF EXISTS(SELECT 1 FROM public.profissionais WHERE id=fixture_id) THEN RAISE EXCEPTION 'Withdrawn profile leaked through public RLS'; END IF;
  -- Intentional exception rolls back every fixture write and role/claim change.
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Regression checks passed';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'PASS: consent, trigger approval, three calendar months, public RLS, protected fields, duplicate rejection, withdrawal and rejection without restart; fixtures rolled back'; END;
END $test$;
