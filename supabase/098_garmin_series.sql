-- 098 · Séries de força por treino (Saúde, Lote 2). APLICADA EM PRODUÇÃO em 18/12/2026 (apply_migration 098_garmin_series, conferida por leitura); aditiva e pode rodar de novo sem erro.
-- O que muda: tabela NOVA public.garmin_series, uma linha por treino de força (id = garmin_ativ.id):
--   series  = as séries ativas lidas do arquivo .FIT do relógio [{ex, cat, reps, kg, seg}] (até 200), gravadas pela função "garmin";
--   ajustes = o que o dono digita no RAC por série ({"<índice>": {"kg": 40, "ex": "Supino"}}); a função nunca grava nesta coluna.
-- Não muda: nenhuma linha existente; garmin_ativ e garmin_rotas ficam como estão. Só o dono lê e grava (a casa fica de fora),
--   com a trava restritiva "mfa"; nada para anon. Entra no backup do site (NUCLEO.SEG_TABELAS).
-- Rollback: drop table public.garmin_series; (as séries se refazem pela função; os pesos digitados se perdem).
-- Requer a 007 (garmin), a 002 (membros) e a 022 (rac_aal_ok).
begin;

create table if not exists public.garmin_series (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id      bigint not null,
  series  jsonb not null default '[]'::jsonb check (jsonb_typeof(series) = 'array' and jsonb_array_length(series) <= 200),
  qtd     integer not null default 0 check (qtd >= 0 and qtd <= 200),
  ajustes jsonb not null default '{}'::jsonb check (jsonb_typeof(ajustes) = 'object'),
  criado  timestamptz not null default now(),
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
grant select, insert, update on public.garmin_series to service_role;   -- a rotina diária da função garmin grava como service_role

-- catálogo da auditoria (050)
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('garmin_series', true, true, '098', 'Séries de força por treino (exercício, repetições, peso) e os pesos digitados; só o dono')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';
