-- 073 · CONFERÊNCIA EM PRODUÇÃO (somente leitura; rode DEPOIS da 073). Sem coordenadas na saída.
select
  (select count(*) from public.lugares) as lugares,
  (select count(*) from public.lugares where origem_ref like 'saudeLugares:mercados:%') as lugares_migrados,
  (select count(*) from public.lugares where origem_ref like 'saudeLugares:mercados:%' and origem = 'importado' and precisao = 'exata' and tipo = 'estabelecimento') as migrados_formato_ok,
  (select count(*) from public.mercados where lugar_id is not null) as mercados_vinculados,
  (select count(*) from public.lugares_geocache) as cache_linhas,
  (select count(*) from public.pessoal where chave = 'saudeLugares') as origem_intacta_linhas,
  (select count(*) from pg_tables where schemaname = 'public' and tablename in ('lugares', 'lugares_geocache') and rowsecurity) as tabelas_com_rls,
  (select count(*) from pg_policies where schemaname = 'public' and tablename in ('lugares', 'lugares_geocache') and policyname = 'mfa' and permissive = 'RESTRICTIVE') as travas_mfa,
  (select count(*) from information_schema.role_table_grants where table_schema = 'public' and table_name in ('lugares', 'lugares_geocache') and grantee in ('anon', 'public')) as grants_anon,
  has_function_privilege('anon', 'public.lug_publicos(uuid)', 'execute') as anon_executa_publicos,
  (select count(*) from public.seguranca_catalogo where tabela in ('lugares', 'lugares_geocache')) as no_catalogo;
