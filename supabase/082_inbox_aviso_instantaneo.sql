-- APLICADA em produção em 06/12/2026 (Supabase MCP; conferido: tabelas assinaturas e disparo no schema privado, sem acesso de anon/authenticated).
-- RAC Inbox · Lote 10: aviso instantâneo do Gmail e do Outlook (docs/inbox.md, "Lote 10"). Pode rodar de novo sem estragar nada. Depende da 052 (schema privado inbox_cofre), da 063 e do
-- agendamento inbox-sync (055/080: segredos rac_rotina e rac_chave_publica no Vault).
--
-- O QUE FAZ
--   1) inbox_cofre.assinaturas (schema PRIVADO, fora da Data API): a assinatura de aviso de cada conta Gmail/Outlook. Do Outlook guarda o ID da assinatura na Graph e o HASH SHA-256 do
--      clientState (o segredo em si nunca é guardado); do Gmail, o endereço (é por ele que o Pub/Sub avisa). Validade e a última tentativa (com código fechado de erro).
--   2) inbox_cofre.disparo + inbox_cofre.disparar_rotina(): a função rac-inbox-aviso pede a rotina de sincronização AGORA; o banco faz no máximo um disparo a cada 8 segundos
--      (um e-mail costuma gerar vários avisos) com o MESMO pedido do pg_cron (pg_net, chave pública + senha da rotina, ambas lidas do Vault). A rotina a cada 2 min continua como rede de segurança.
-- Nada do e-mail é gravado aqui. Só o dono das funções (postgres, usado pelas Edge Functions por conexão direta) acessa.

begin;

create table if not exists inbox_cofre.assinaturas (
  conta_id     uuid primary key,
  dono         uuid not null,
  provedor     text not null check (provedor in ('gmail', 'outlook')),
  endereco     text not null check (endereco = lower(endereco) and length(endereco) between 3 and 254),
  externo_id   text check (externo_id is null or externo_id ~ '^[A-Za-z0-9_.-]{1,200}$'),
  segredo_hash text check (segredo_hash is null or segredo_hash ~ '^[0-9a-f]{64}$'),
  expira_em    timestamptz,
  renovada_em  timestamptz,
  renovar      boolean not null default false,
  tentativa_em timestamptz not null default now(),
  erro         text check (erro is null or erro ~ '^[a-z][a-z0-9_]{1,40}$'),
  foreign key (conta_id, dono) references public.inbox_contas (id, dono) on delete cascade
);
create index if not exists assinaturas_outlook on inbox_cofre.assinaturas (externo_id) where provedor = 'outlook';
create index if not exists assinaturas_gmail on inbox_cofre.assinaturas (endereco) where provedor = 'gmail';
revoke all on inbox_cofre.assinaturas from public, anon, authenticated, service_role;

create table if not exists inbox_cofre.disparo (id integer primary key check (id = 1), ultimo_em timestamptz);
insert into inbox_cofre.disparo (id) values (1) on conflict (id) do nothing;
revoke all on inbox_cofre.disparo from public, anon, authenticated, service_role;

create or replace function inbox_cofre.disparar_rotina() returns boolean
  language plpgsql security definer set search_path = '' as $$
declare v_ok boolean;
begin
  update inbox_cofre.disparo set ultimo_em = now() where id = 1 and (ultimo_em is null or ultimo_em < now() - interval '8 seconds') returning true into v_ok;
  if v_ok is not true then return false; end if;   -- já pedido há instantes: a rotina em andamento (ou a próxima) cobre este aviso
  perform net.http_post(
    url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/rac-inbox',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'rac_chave_publica'),
      'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')),
    body := '{"operacao":"rotina_sync"}'::jsonb,
    timeout_milliseconds := 120000);
  return true;
end $$;
revoke all on function inbox_cofre.disparar_rotina() from public, anon, authenticated, service_role;

commit;

-- conferir depois (só leitura):
--   select provedor, externo_id is not null as tem_id, segredo_hash is not null as tem_segredo, expira_em, renovada_em, erro from inbox_cofre.assinaturas;
--   select ultimo_em from inbox_cofre.disparo;
-- Rollback: drop function inbox_cofre.disparar_rotina(); drop table inbox_cofre.disparo; drop table inbox_cofre.assinaturas;
--   (as assinaturas do Outlook expiram sozinhas em até 2 dias; o watch do Gmail, em até 7.)
