-- 121 · Cópia cifrada do backup no Google Drive do dono a cada 3 dias (pedido dele, 01/01/2027; docs/seguranca.md). Status: aplicada em 01/01/2027 (conferida por leitura). Pode rodar de novo sem erro.
-- Depende da 002 (membros), 008 (rac_rotina_ok), 022 (rac_aal_ok), 050 (seguranca_catalogo) e do Vault.
-- O QUE FICA ONDE
--   Vault                        : a autorização do Google (refresh token do escopo drive.file), nome "rac_drive_<dono>". Apagada a linha, o gatilho apaga o segredo.
--   public.drive_backup          : ponteiro e estado (conta, última cópia, último erro em código). O site só LÊ, sem a coluna do ponteiro.
--   public.drive_backup_pedidos  : o pedido de conexão em andamento (hash do state e verificador PKCE), uso único, 10 minutos. Ninguém lê nem grava direto.
-- QUEM EXECUTA: as funções são só do service_role (função garmin); ler o token exige também a senha da rotina, então um pedido do site nunca chega a ele.
--   drive_backup_agora() é a única do site: dono, 2ª etapa, já conectado e um pedido a cada 3 minutos; só dispara a mesma rotina.
-- Rollback: select cron.unschedule('rac-backup-drive'); drop table public.drive_backup, public.drive_backup_pedidos; drop function das nove (drive_*).
begin;

create table if not exists public.drive_backup (
  dono           uuid primary key references auth.users(id) on delete cascade,
  segredo_id     uuid not null unique,
  estado         text not null default 'ativa' check (estado in ('ativa', 'invalida')),
  conta          text not null check (length(conta) between 3 and 254),
  pasta_id       text check (pasta_id ~ '^[A-Za-z0-9_-]{10,128}$'),
  conectado_em   timestamptz not null default now(),
  ultimo_em      timestamptz,
  ultimo_dia     date,            -- o dia de Brasília da última cópia boa: é ele que conta os 3 dias
  ultimo_nome    text check (length(ultimo_nome) <= 80),
  ultimo_tamanho bigint check (ultimo_tamanho >= 0),
  guardadas      integer check (guardadas >= 0),
  tentado_em     timestamptz,
  pedido_em      timestamptz,
  erro           text check (erro ~ '^[a-z_]{1,40}$')   -- código fechado; nunca o texto do provedor
);
create table if not exists public.drive_backup_pedidos (
  estado_hash text primary key check (estado_hash ~ '^[0-9a-f]{64}$'),
  dono        uuid not null references auth.users(id) on delete cascade,
  verificador text not null check (length(verificador) between 43 and 128),
  expira_em   timestamptz not null
);

do $$
declare t text;
begin
  foreach t in array array['drive_backup', 'drive_backup_pedidos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
  end loop;
end $$;
drop policy if exists "so o dono" on public.drive_backup;
create policy "so o dono" on public.drive_backup for select to authenticated
  using (dono = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())));
grant select (dono, estado, conta, conectado_em, ultimo_em, ultimo_dia, ultimo_nome, ultimo_tamanho, guardadas, tentado_em, pedido_em, erro) on public.drive_backup to authenticated;   -- sem segredo_id nem pasta_id

create or replace function public.drive_apaga_segredo() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  delete from vault.secrets where id = old.segredo_id;
  return old;
end $$;
drop trigger if exists drive_backup_apaga_segredo on public.drive_backup;
create trigger drive_backup_apaga_segredo after delete on public.drive_backup for each row execute function public.drive_apaga_segredo();

create or replace function public.drive_oauth_abrir(p_dono uuid, p_estado_hash text, p_verificador text) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if p_dono is null or exists (select 1 from public.membros m where m.membro = p_dono) then raise exception 'sem_permissao' using errcode = '42501'; end if;
  delete from public.drive_backup_pedidos where dono = p_dono or expira_em < now();   -- uma conexão por vez
  insert into public.drive_backup_pedidos (estado_hash, dono, verificador, expira_em) values (p_estado_hash, p_dono, p_verificador, now() + interval '10 minutes');
end $$;

create or replace function public.drive_oauth_consumir(p_dono uuid, p_estado_hash text) returns text
  language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  delete from public.drive_backup_pedidos where estado_hash = p_estado_hash and dono = p_dono and expira_em >= now() returning verificador into v;   -- uso único
  if v is null then raise exception 'estado_invalido' using errcode = 'P0002'; end if;
  return v;
end $$;

create or replace function public.drive_guardar(p_dono uuid, p_refresh text, p_conta text, p_pasta text, p_erro text) returns void
  language plpgsql security definer set search_path = '' as $$
declare v_sid uuid; v_conta text; v_nome text := 'rac_drive_' || p_dono::text;
begin
  if p_dono is null or exists (select 1 from public.membros m where m.membro = p_dono) then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if coalesce(length(p_refresh), 0) not between 10 and 5000 then raise exception 'entrada_invalida' using errcode = '22023'; end if;
  select b.segredo_id, b.conta into v_sid, v_conta from public.drive_backup b where b.dono = p_dono for update;
  if v_conta <> p_conta then raise exception 'outra_conta' using errcode = '22023'; end if;   -- trocar de conta só depois de desligar: escolher a errada na tela do Google não muda o destino
  if v_sid is null then
    v_sid := vault.create_secret(p_refresh, v_nome, 'RAC: cópia do backup no Google Drive');
    insert into public.drive_backup (dono, segredo_id, conta, pasta_id, erro) values (p_dono, v_sid, p_conta, p_pasta, p_erro);
  else
    perform vault.update_secret(v_sid, p_refresh, v_nome, 'RAC: cópia do backup no Google Drive');
    update public.drive_backup set estado = 'ativa', pasta_id = coalesce(p_pasta, pasta_id), erro = p_erro, conectado_em = now(), pedido_em = null, tentado_em = null where dono = p_dono;
  end if;
end $$;

-- A vez de copiar, decidida e reservada no banco: passaram 3 dias de calendário da última cópia boa, ou o dono pediu agora. Dois disparos juntos: só um leva (3 minutos cobrem a rodada inteira).
-- Nulo = nada a fazer. É o único caminho até a autorização.
create or replace function public.drive_reservar(p_segredo text, p_uid uuid, p_hoje date) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare b public.drive_backup%rowtype;
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if exists (select 1 from public.membros m where m.membro = p_uid) then raise exception 'sem_permissao' using errcode = '42501'; end if;
  update public.drive_backup d set tentado_em = now(), pedido_em = null, erro = null
   where d.dono = p_uid and (d.tentado_em is null or d.tentado_em < now() - interval '3 minutes')
     and (d.pedido_em is not null or d.ultimo_dia is null or p_hoje - d.ultimo_dia >= 3)
   returning * into b;
  if b.dono is null then return null; end if;
  return (select jsonb_build_object('refresh', v.decrypted_secret, 'pasta', b.pasta_id, 'conectado_em', b.conectado_em)
            from vault.decrypted_secrets v where v.id = b.segredo_id and v.name = 'rac_drive_' || b.dono::text);
end $$;

-- o resultado da tentativa. p_conectado: se o dono reconectou no meio do caminho, a falha da autorização antiga não derruba a nova.
create or replace function public.drive_marcar(p_segredo text, p_uid uuid, p_conectado timestamptz, p_erro text, p_pasta text, p_dia date, p_nome text, p_tamanho bigint, p_guardadas integer) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_erro is null then
    update public.drive_backup set estado = 'ativa', erro = null, pasta_id = coalesce(p_pasta, pasta_id), ultimo_em = now(), ultimo_dia = p_dia, ultimo_nome = p_nome, ultimo_tamanho = p_tamanho, guardadas = p_guardadas
     where dono = p_uid and conectado_em = p_conectado;
  else
    update public.drive_backup b set erro = p_erro, pasta_id = coalesce(p_pasta, b.pasta_id), estado = case when p_erro = 'autorizacao' then 'invalida' else b.estado end
     where b.dono = p_uid and b.conectado_em = p_conectado;
  end if;
end $$;

-- para a rotina das 6h avisar quando a cópia parou, mesmo que o agendamento dela não esteja rodando: dias desde a última cópia boa (ou desde a conexão). Nulo = não conectado.
create or replace function public.drive_vigia(p_segredo text, p_uid uuid, p_hoje date) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  return (select jsonb_build_object('dias', p_hoje - coalesce(b.ultimo_dia, (b.conectado_em at time zone 'America/Sao_Paulo')::date), 'erro', b.erro) from public.drive_backup b where b.dono = p_uid);
end $$;

create or replace function public.drive_remover(p_dono uuid) returns boolean
  language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from public.drive_backup_pedidos where dono = p_dono;
  delete from public.drive_backup where dono = p_dono;   -- o gatilho apaga a autorização do Vault
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- "Copiar agora" do site: dispara a mesma rotina do agendamento. A senha sai do Vault direto para o pedido; o site não vê nada além de sim ou não.
create or replace function public.drive_backup_agora() returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_ok boolean;
begin
  if v_uid is null or public.rac_aal_ok() is not true or exists (select 1 from public.membros m where m.membro = v_uid) then raise exception 'sem_permissao' using errcode = '42501'; end if;
  update public.drive_backup set pedido_em = now() where dono = v_uid and (tentado_em is null or tentado_em < now() - interval '3 minutes') and (pedido_em is null or pedido_em < now() - interval '3 minutes') returning true into v_ok;
  if v_ok is not true then return false; end if;
  perform net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')),
    body := '{"tipo":"backup_drive"}'::jsonb, timeout_milliseconds := 150000);
  return true;
end $$;

do $$
declare f text;
begin
  foreach f in array array['drive_apaga_segredo()', 'drive_oauth_abrir(uuid,text,text)', 'drive_oauth_consumir(uuid,text)', 'drive_guardar(uuid,text,text,text,text)', 'drive_reservar(text,uuid,date)',
      'drive_marcar(text,uuid,timestamptz,text,text,date,text,bigint,integer)', 'drive_vigia(text,uuid,date)', 'drive_remover(uuid)', 'drive_backup_agora()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated, service_role';
    if f not in ('drive_apaga_segredo()', 'drive_backup_agora()') then execute 'grant execute on function public.' || f || ' to service_role'; end if;
  end loop;
end $$;
grant execute on function public.drive_backup_agora() to authenticated;

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('drive_backup', true, false, '121', 'Cópia no Google Drive: ponteiro para a autorização no Vault e estado da última cópia; fora do backup, pois a autorização não sai do Vault'),
  ('drive_backup_pedidos', true, false, '121', 'Cópia no Google Drive: pedido de conexão de uso único (10 minutos); ninguém lê nem grava direto')
on conflict (tabela) do nothing;

-- todo dia às 6h40 de Brasília; quem decide se já passaram 3 dias é drive_reservar, então uma falha tenta de novo no dia seguinte. Sem conexão, não faz nada.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'rac-backup-drive';
    perform cron.schedule('rac-backup-drive', '40 9 * * *', $c$select net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin', headers := jsonb_build_object('Content-Type', 'application/json', 'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')), body := '{"tipo":"backup_drive"}'::jsonb, timeout_milliseconds := 150000)$c$);
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- Conferência (só leitura):
--   select relname, relrowsecurity from pg_class where relname in ('drive_backup', 'drive_backup_pedidos');
--   select has_function_privilege('authenticated', 'public.drive_reservar(text,uuid,date)', 'execute'), has_function_privilege('anon', 'public.drive_backup_agora()', 'execute');   -- false, false
--   select jobname, schedule, active from cron.job where jobname = 'rac-backup-drive';
