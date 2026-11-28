-- 073 · PRÉVIA DA MIGRAÇÃO (somente leitura; rode ANTES da 073). Mostra o que a migração vai criar, sem coordenadas, nomes de pessoas ou endereços.
-- Compare com 073_conferir_producao.sql depois da aplicação: lugares_a_criar deve ser igual a lugares_migrados.
select
  (select count(*) from public.pessoal where chave = 'saudeLugares') as linhas_saudeLugares,
  (select count(*) from public.pessoal p cross join lateral jsonb_each(case when jsonb_typeof(p.valor -> 'mercados') = 'object' then p.valor -> 'mercados' else '{}'::jsonb end) k where p.chave = 'saudeLugares') as marcacoes_total,
  (select count(*) from public.pessoal p cross join lateral jsonb_each(case when jsonb_typeof(p.valor -> 'mercados') = 'object' then p.valor -> 'mercados' else '{}'::jsonb end) k
     where p.chave = 'saudeLugares' and jsonb_typeof(k.value) = 'object' and (k.value ->> 'lat') ~ '^-?[0-9]{1,3}(\.[0-9]+)?$' and (k.value ->> 'lon') ~ '^-?[0-9]{1,3}(\.[0-9]+)?$') as lugares_a_criar_se_validas,
  (select count(*) from public.pessoal p cross join lateral jsonb_each(case when jsonb_typeof(p.valor -> 'enderecos') = 'object' then p.valor -> 'enderecos' else '{}'::jsonb end) k where p.chave = 'saudeLugares') as enderecos_em_cache,
  (select count(*) from public.mercados) as mercados,
  (select count(*) from public.mercados m where exists (select 1 from public.pessoal p where p.chave = 'saudeLugares' and p.user_id = m.user_id and p.valor -> 'mercados' ? m.nome)) as mercados_com_marcacao,
  (select count(*) from public.pessoal p cross join lateral jsonb_object_keys(case when jsonb_typeof(p.valor -> 'mercados') = 'object' then p.valor -> 'mercados' else '{}'::jsonb end) k
     where p.chave = 'saudeLugares' and not exists (select 1 from public.mercados m where m.user_id = p.user_id and m.nome = k)) as marcacoes_sem_mercado_de_mesmo_nome,
  (select count(*) from public.espacos where tipo = 'pessoal') as espacos_pessoais,
  (select count(*) from public.garmin_rotas) as rotas_garmin,
  to_regclass('public.lugares') is not null as lugares_ja_existe;
