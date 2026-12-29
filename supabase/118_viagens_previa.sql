-- 118 · Viagens: ver os preços de todas as companhias antes de criar a viagem (29/12/2026; docs/viagens.md).
-- APLICADA em 29/12/2026 (conferida por leitura). Pode rodar de novo sem erro enquanto não houver leitura 'calendario', 'hotel' ou 'feriado' (tipos da 119 e da 120, que passaram a valer). Depende da 116.
-- A prévia é uma linha de viagens_precos sem viagem (tipo 'previa'): gasta e conta como qualquer consulta, pela mesma porta (viagens_reservar). Criou a viagem com a mesma busca, a função dá a linha a ela
-- (viagem_id e tipo 'grupo') e não consulta de novo. Prévia que não virou viagem sai depois de 40 dias. RLS, trava "mfa" e leitura de dono e casa continuam as da 116 (a política olha a coluna dono).
-- Rollback: delete from public.viagens_precos where viagem_id is null; alter table public.viagens_precos drop constraint viagens_precos_previa, alter column viagem_id set not null;
--   refazer viagens_precos_tipo_check com os 4 tipos da 116; revoke update (viagem_id, tipo) on public.viagens_precos from service_role; rodar de novo viagens_reservar da 116.
begin;
alter table public.viagens_precos alter column viagem_id drop not null;
alter table public.viagens_precos drop constraint if exists viagens_precos_tipo_check;
alter table public.viagens_precos add constraint viagens_precos_tipo_check check (tipo in ('grupo', 'historico', 'detalhe', 'vizinha', 'previa'));
alter table public.viagens_precos drop constraint if exists viagens_precos_previa;
alter table public.viagens_precos add constraint viagens_precos_previa check ((viagem_id is null) = (tipo = 'previa'));   -- sem viagem, só a prévia; com viagem, nunca
grant update (viagem_id, tipo) on public.viagens_precos to service_role;

-- igual à 116, mais a limpeza das prévias antigas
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
  delete from public.viagens_precos where dono = v_dono and tipo = 'previa' and em < now() - interval '40 days';
  insert into public.viagens_uso (dono, dia, consultas) values (v_dono, v_dia, 1) on conflict (dono, dia) do update set consultas = public.viagens_uso.consultas + 1;
  insert into public.viagens_precos (dono, viagem_id, chave, tipo, origem, ida, volta, em)
    values (v_dono, (p_linha->>'viagem_id')::uuid, p_linha->>'chave', p_linha->>'tipo', p_linha->>'origem', (p_linha->>'ida')::date, (p_linha->>'volta')::date, clock_timestamp()) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;
revoke all on function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer) from public, anon, authenticated;
grant execute on function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer) to service_role;
commit;

-- Conferência (só leitura): select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.viagens_precos'::regclass and contype = 'c';
