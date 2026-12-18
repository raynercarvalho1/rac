-- 098 · Séries da musculação por treino (redesenho da Saúde, Lote 2, 18/12/2026; docs/saude.md). Aditiva e pode rodar de novo sem erro.
-- O que muda: tabela NOVA public.garmin_series, uma linha por treino de força (id = garmin_ativ.id):
--   series = as séries ativas tiradas do arquivo .FIT do relógio, na ordem do treino: [{e: exercício, r: repetições, p: peso do relógio em kg, t: segundos}] (até 200);
--   pesos  = o peso que o DONO digitou no RAC para cada série, por posição ({"0": 40, "3": 42.5}); opcional, nunca vem da Garmin.
--   Quem grava "series" é a função "garmin" (tipo "series" e a rotina diária), em nome do dono; o upsert da função não manda "pesos", então nunca apaga o que o dono digitou.
--   Treino sem séries no arquivo grava series = [] (não é pedido de novo).
-- Não muda: nenhuma linha existente; garmin_dia, garmin_ativ e garmin_rotas ficam como estão. Só o dono lê e grava (a casa/Fernanda fica de fora),
--   com a trava restritiva "mfa"; nada para anon. Entra no backup (NUCLEO.SEG_TABELAS).
-- Rollback: drop table public.garmin_series; (as séries se refazem pela função; só os pesos digitados se perderiam).
-- Requer a 007 (garmin), a 002 (membros) e a 022 (rac_aal_ok).
begin;

create table if not exists public.garmin_series (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         bigint not null,
  series     jsonb not null default '[]'::jsonb check (jsonb_typeof(series) = 'array' and jsonb_array_length(series) <= 200),
  pesos      jsonb not null default '{}'::jsonb check (jsonb_typeof(pesos) = 'object'),
  criado     timestamptz not null default now(),
  primary key (user_id, id)
);

do $$
declare t text;
begin
  foreach t in array array['garmin_series'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "so o dono" on public.%I', t);
    execute format($p$create policy "so o dono" on public.%I for all to authenticated
      using (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))
      with check (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))$p$, t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon', t);
  end loop;
end $$;
grant select, insert, update, delete on public.garmin_series to authenticated;
grant select, insert, update on public.garmin_series to service_role;   -- a rotina diária da função garmin grava como service_role (igual à garmin_rotas)

-- catálogo da auditoria (050)
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('garmin_series', true, true, '098', 'Séries da musculação por treino (do arquivo do relógio) e o peso digitado pelo dono; só o dono')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';
