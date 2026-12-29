-- 120 · Viagens: destinos da casa e o levantamento da passagem em cada feriado (29/12/2026; docs/viagens.md).
-- APLICADA em 29/12/2026 (conferida por leitura). Pode rodar de novo sem erro. Depende da 116, da 118 e da 119 (reexecutou uma delas? rode esta logo depois).
-- viagens_destinos = para onde a casa quer ir, de onde sai e quem vai. Dono e casa escrevem; o preço de cada feriado é uma linha de viagens_precos sem viagem (tipo 'feriado'), que só o servidor escreve, pela mesma porta e na mesma cota (viagens_reservar).
-- Leitura de feriado sai depois de 120 dias. RLS e trava "mfa" iguais às das outras tabelas de Viagens; nada para anon.
-- Rollback: delete from public.viagens_precos where tipo = 'feriado'; rodar de novo os checks de viagens_precos e a viagens_reservar da 118 e da 119; delete from public.seguranca_catalogo where tabela = 'viagens_destinos'; drop table public.viagens_destinos; drop function public.viagens_destinos_teto().
begin;
create table if not exists public.viagens_destinos (
  id         uuid primary key default gen_random_uuid(),
  dono       uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  criado_por uuid default auth.uid(),
  nome       text not null check (length(btrim(nome)) between 1 and 60),
  origem     text[] not null check (array_to_string(origem, ',', '?') ~ '^[A-Z]{3}(,[A-Z]{3}){0,2}$' and array_ndims(origem) = 1 and cardinality(origem) = length(array_to_string(origem, ',', '?')) / 4 + 1),
  destino    text[] not null check (array_to_string(destino, ',', '?') ~ '^[A-Z]{3}(,[A-Z]{3}){0,2}$' and array_ndims(destino) = 1 and cardinality(destino) = length(array_to_string(destino, ',', '?')) / 4 + 1),
  adultos    smallint not null default 2 check (adultos between 1 and 9),
  criancas   smallint not null default 0 check (criancas between 0 and 8),
  bebes      smallint not null default 0 check (bebes between 0 and 4),
  malas      smallint not null default 1 check (malas between 0 and 10),
  avisado    jsonb not null default '{}'::jsonb check (jsonb_typeof(avisado) = 'object' and length(avisado::text) <= 4000),   -- preço de referência de cada feriado, para o aviso de queda; só o servidor escreve
  criado_em  timestamptz not null default now(),
  constraint viagens_destinos_colo check (bebes <= adultos),
  constraint viagens_destinos_um unique (dono, destino)
);
alter table public.viagens_destinos enable row level security;
drop policy if exists "mfa" on public.viagens_destinos;
create policy "mfa" on public.viagens_destinos as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));
drop policy if exists "casa" on public.viagens_destinos;
create policy "casa" on public.viagens_destinos for all to authenticated using (dono = (select public.dono_da_casa())) with check (dono = (select public.dono_da_casa()));
-- até 8 destinos por dono (o mesmo teto do site): cada um custa umas 9 consultas da cota grátis
create or replace function public.viagens_destinos_teto() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('viagens_destinos' || new.dono::text, 0));
  if (select count(*) from public.viagens_destinos where dono = new.dono) >= 8 then raise exception 'limite_destinos' using errcode = '23514'; end if;
  return new;
end $$;
revoke all on function public.viagens_destinos_teto() from public, anon, authenticated;
drop trigger if exists viagens_destinos_teto on public.viagens_destinos;
create trigger viagens_destinos_teto before insert on public.viagens_destinos for each row execute function public.viagens_destinos_teto();
revoke all on public.viagens_destinos from public, anon, authenticated, service_role;
grant select, delete on public.viagens_destinos to authenticated;
grant insert (id, nome, origem, destino, adultos, criancas, bebes, malas) on public.viagens_destinos to authenticated;
grant update (nome, origem, destino, adultos, criancas, bebes, malas) on public.viagens_destinos to authenticated;
grant select, update (avisado) on public.viagens_destinos to service_role;

alter table public.viagens_precos drop constraint if exists viagens_precos_tipo_check;
alter table public.viagens_precos add constraint viagens_precos_tipo_check check (tipo in ('grupo', 'historico', 'detalhe', 'vizinha', 'previa', 'calendario', 'hotel', 'feriado'));
alter table public.viagens_precos drop constraint if exists viagens_precos_previa;
alter table public.viagens_precos add constraint viagens_precos_previa check ((viagem_id is null) = (tipo in ('previa', 'feriado')));   -- sem viagem, só a prévia e o feriado; com viagem, nunca

-- igual à 118, mais a limpeza das leituras antigas de feriado
create or replace function public.viagens_reservar(p_linha jsonb, p_restam integer, p_lida timestamptz, p_reserva integer, p_teto integer) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare v_dono uuid := (p_linha->>'dono')::uuid; v_dia date := (now() at time zone 'America/Sao_Paulo')::date; v_uso integer; v_abertas integer; v_id uuid;
begin
  if v_dono is null or p_restam is null or p_lida is null or p_reserva is null or p_teto is null then raise exception 'entrada_invalida'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('viagens_reservar', 0));   -- a cota é uma só: a trava vale para todos os donos
  select consultas into v_uso from public.viagens_uso where dono = v_dono and dia = v_dia;
  if coalesce(v_uso, 0) >= p_teto then return jsonb_build_object('erro', 'limite_dia'); end if;
  select count(*) into v_abertas from public.viagens_precos where em >= p_lida or (estado = 'andamento' and em > now() - interval '5 minutes');
  if p_restam - v_abertas - 1 < p_reserva then return jsonb_build_object('erro', 'sem_cota'); end if;
  -- a mesma busca de feriado pedida por dois aparelhos ao mesmo tempo: só a primeira consulta
  if p_linha->>'tipo' = 'feriado' and exists (select 1 from public.viagens_precos where dono = v_dono and tipo = 'feriado' and chave = p_linha->>'chave' and em > now() - interval '3 minutes') then return jsonb_build_object('erro', 'andamento'); end if;
  delete from public.viagens_precos where dono = v_dono and ((tipo = 'previa' and em < now() - interval '40 days') or (tipo = 'feriado' and em < now() - interval '120 days'));
  insert into public.viagens_uso (dono, dia, consultas) values (v_dono, v_dia, 1) on conflict (dono, dia) do update set consultas = public.viagens_uso.consultas + 1;
  insert into public.viagens_precos (dono, viagem_id, chave, tipo, origem, ida, volta, em)
    values (v_dono, (p_linha->>'viagem_id')::uuid, p_linha->>'chave', p_linha->>'tipo', p_linha->>'origem', (p_linha->>'ida')::date, (p_linha->>'volta')::date, clock_timestamp()) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;
revoke all on function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer) from public, anon, authenticated;
grant execute on function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer) to service_role;

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('viagens_destinos', true, true, '120', 'Viagens: destinos que a casa quer conhecer, para o levantamento dos feriados; dono e casa editam; trava "mfa"')
on conflict (tabela) do nothing;
notify pgrst, 'reload schema';
commit;

-- Conferência (só leitura): select policyname, permissive, cmd from pg_policies where tablename = 'viagens_destinos'; select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.viagens_precos'::regclass and contype = 'c';
