-- A lista de buscas mais feitas não é mais mostrada no site: deixa de poder ser consultada por fora.
REVOKE EXECUTE ON FUNCTION public.mais_procuradas() FROM PUBLIC, anon, authenticated;