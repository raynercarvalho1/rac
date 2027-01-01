-- 122 · A cópia no Google Drive passa a levar tudo (decisão do dono, 01/01/2027: "pode salvar finanças sim, salve tudo"; docs/seguranca.md). Status: aplicada em 01/01/2027 (conferida por leitura). Pode rodar de novo sem erro.
-- Depende da 121, da 109 (rac_backup_ler), da 074 (espacos, arquivos) e dos cofres "familia" e "captura".
--   1) Tabelas: rac_backup_tabelas e rac_backup_ler ganham p_tudo (padrão false). Só a cópia cifrada do Drive pede true e leva também mf_* e inbox_*; o backup de domingo continua sem elas.
--      Credenciais (inbox_credenciais, segredos, autorizações) seguem fora: backup = false no catálogo, e a função continua conferindo o catálogo.
--   2) Arquivos: fotos, PDFs e vídeos vão uma vez só, em partes de até 16 MB. drive_backup_arquivos diz o que já está lá; volta para a fila o que mudou, o que sumiu da pasta, a troca de pasta e a troca de chave.
--      O que o dono apaga no RAC continua no Drive: cópia de segurança não acompanha exclusão.
-- QUEM EXECUTA: só o service_role com a senha da rotina (função garmin, tipo "backup_drive_arquivos").
-- Rollback: select cron.unschedule('rac-backup-drive-arquivos'); recriar as duas rac_backup_* da 105/109 sem p_tudo; drop function das sete drive_arquivos_*; drop table public.drive_backup_arquivos; as colunas arquivos_* podem ficar.
begin;

drop function if exists public.rac_backup_tabelas(text);
create or replace function public.rac_backup_tabelas(p_segredo text, p_tudo boolean default false) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  -- localidades_*: referência pública do IBGE, sem dono; mf_* e inbox_*: só na cópia cifrada do Drive
  return (select coalesce(jsonb_agg(c.tabela order by c.tabela), '[]'::jsonb) from public.seguranca_catalogo c
           where c.backup and c.tabela !~ '^localidades_' and (p_tudo is true or c.tabela !~ '^(mf|inbox)_') and to_regclass('public.' || c.tabela) is not null);
end $$;

drop function if exists public.rac_backup_ler(text, uuid, text);
create or replace function public.rac_backup_ler(p_segredo text, p_uid uuid, p_tabela text, p_tudo boolean default false) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare v_rel regclass; v_onde text; v_ordem text; v_out jsonb; v_colunas text[];
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_uid is null or exists (select 1 from public.membros m where m.membro = p_uid) then raise exception 'conta sem backup próprio' using errcode = '42501'; end if;
  if not exists (select 1 from public.seguranca_catalogo c where c.tabela = p_tabela and c.backup and c.tabela !~ '^localidades_' and (p_tudo is true or c.tabela !~ '^(mf|inbox)_')) then raise exception 'tabela fora do catálogo de backup' using errcode = '42501'; end if;
  v_rel := to_regclass('public.' || quote_ident(p_tabela));
  if v_rel is null then raise exception 'tabela inexistente'; end if;
  select array_agg(a.attname::text) into v_colunas from pg_catalog.pg_attribute a where a.attrelid = v_rel and a.attnum > 0 and not a.attisdropped;
  v_onde := case
    when 'espaco_id' = any (v_colunas) then
      't.espaco_id in (select e.id from public.espacos e where e.dono = $1)' || case p_tabela
        when 'captura_itens' then ' and t.criado_por = $1'
        when 'lugares' then ' and (t.tipo not in (''casa'', ''trabalho'') or t.criado_por = $1)'
        when 'arquivos' then ' and (t.estado = ''pronto'' or t.criado_por = $1)'
        else '' end
    when 'user_id' = any (v_colunas) then 't.user_id = $1'
    when 'dono' = any (v_colunas) then 't.dono = $1' end;
  if v_onde is null then raise exception 'tabela sem coluna de dono conhecida'; end if;
  if p_tabela = 'pessoal' then v_onde := v_onde || ' and t.chave not in (''atalho'', ''googleMaps'', ''calendario'')'; end if;
  select string_agg(format('t.%I', a.attname), ', ' order by k.n) into v_ordem
    from pg_catalog.pg_index i cross join lateral unnest(i.indkey) with ordinality k(att, n)
    join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.att
   where i.indrelid = v_rel and i.indisprimary;
  if v_ordem is null then raise exception 'tabela sem chave primária'; end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''page_token'' #- ''{bilhete,loc}''), ''[]''::jsonb) from (select t.* from %s t where %s order by %s) x', v_rel, v_onde, v_ordem)
    into v_out using p_uid;
  return v_out;
end $$;

alter table public.drive_backup add column if not exists arquivos_total   integer;
alter table public.drive_backup add column if not exists arquivos_prontos integer;
alter table public.drive_backup add column if not exists arquivos_bytes   bigint;
alter table public.drive_backup add column if not exists arquivos_em      timestamptz;   -- fim da última rodada
alter table public.drive_backup add column if not exists arquivos_trava   timestamptz;   -- rodada em andamento
alter table public.drive_backup add column if not exists arquivos_erro    text check (arquivos_erro ~ '^[a-z_]{1,40}$');
grant select (arquivos_total, arquivos_prontos, arquivos_bytes, arquivos_em, arquivos_erro) on public.drive_backup to authenticated;

-- uma linha por parte. O nome no Drive é só o id: o caminho verdadeiro viaja cifrado dentro do arquivo.
create table if not exists public.drive_backup_arquivos (
  id         uuid primary key default gen_random_uuid(),
  dono       uuid not null references auth.users(id) on delete cascade,
  origem     text not null check (origem in ('familia', 'captura', 'memorias')),
  caminho    text not null check (length(caminho) between 1 and 1024),
  parte      integer not null check (parte >= 0),
  versao     text,
  pasta      text,
  chave      text,
  drive_id   text check (drive_id ~ '^[A-Za-z0-9_-]{10,128}$'),
  enviado_em timestamptz,
  tentativas integer not null default 0,
  tentado_em timestamptz,
  unique (dono, origem, caminho, parte)
);
alter table public.drive_backup_arquivos enable row level security;
revoke all on public.drive_backup_arquivos from public, anon, authenticated, service_role;
drop policy if exists "mfa" on public.drive_backup_arquivos;
create policy "mfa" on public.drive_backup_arquivos as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));

-- o que é do dono: "familia" e "captura" só na pasta dele; Memórias, os arquivos prontos dos espaços dele (a mesma regra de rac_backup_ler), fora os da lixeira
create or replace function public.drive_arquivos_lista(p_uid uuid) returns table (origem text, caminho text, tamanho bigint, versao text, parte integer, partes integer)
  language sql stable security definer set search_path = '' as $$
  with a as (
    select o.bucket_id::text as origem, o.name::text as caminho, (o.metadata->>'size')::bigint as tamanho, coalesce(o.metadata->>'eTag', o.updated_at::text) as versao
      from storage.objects o
     where (o.bucket_id = 'familia' and split_part(o.name, '/', 1) = p_uid::text)
        or (o.bucket_id = 'captura' and split_part(o.name, '/', 2) = p_uid::text)
    union all
    select 'memorias', q.espaco_id || '/' || q.id || '/original.' || q.ext, q.tamanho, coalesce(q.hash, q.concluido_em::text, '')
      from public.arquivos q
     where q.espaco_id in (select e.id from public.espacos e where e.dono = p_uid) and q.estado = 'pronto' and q.excluido_em is null)
  select a.origem, a.caminho, a.tamanho, a.versao, g.n, ceil(a.tamanho / 16777216.0)::integer
    from a cross join lateral generate_series(0, ceil(a.tamanho / 16777216.0)::integer - 1) g(n)
   where a.tamanho > 0;
$$;

-- a vez da rodada: uma por vez (a função vive no máximo 150 segundos)
create or replace function public.drive_arquivos_reservar(p_segredo text, p_uid uuid) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare b public.drive_backup%rowtype;
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if exists (select 1 from public.membros m where m.membro = p_uid) then raise exception 'sem_permissao' using errcode = '42501'; end if;
  update public.drive_backup d set arquivos_trava = now()
   where d.dono = p_uid and d.estado = 'ativa' and (d.arquivos_trava is null or d.arquivos_trava < now() - interval '4 minutes') returning * into b;
  if b.dono is null then return null; end if;
  return (select jsonb_build_object('refresh', v.decrypted_secret, 'pasta', b.pasta_id)
            from vault.decrypted_secrets v where v.id = b.segredo_id and v.name = 'rac_drive_' || b.dono::text);
end $$;

-- o que falta, do menor para o maior. p_vivos: os arquivos que estão mesmo na pasta (o que sumiu de lá volta para a fila). Três falhas seguidas: só no dia seguinte.
create or replace function public.drive_arquivos_fila(p_segredo text, p_uid uuid, p_pasta text, p_chave text, p_vivos text[]) returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_vivos is null or p_pasta is null or p_chave is null then raise exception 'entrada_invalida' using errcode = '22023'; end if;
  update public.drive_backup_arquivos set drive_id = null where dono = p_uid and pasta = p_pasta and drive_id is not null and drive_id <> all (p_vivos);
  insert into public.drive_backup_arquivos (dono, origem, caminho, parte) select p_uid, l.origem, l.caminho, l.parte from public.drive_arquivos_lista(p_uid) l on conflict do nothing;
  return (select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from (
    select r.id, l.origem, l.caminho, l.tamanho, l.versao, l.parte, l.partes, case when r.pasta = p_pasta and r.chave = p_chave then r.drive_id end as antigo   -- na troca de chave a cópia antiga fica: ela ainda abre com o arquivo da chave antiga
      from public.drive_arquivos_lista(p_uid) l join public.drive_backup_arquivos r on r.dono = p_uid and r.origem = l.origem and r.caminho = l.caminho and r.parte = l.parte
     where (r.drive_id is null or r.pasta is distinct from p_pasta or r.chave is distinct from p_chave or r.versao is distinct from l.versao)
       and (r.tentativas < 3 or r.tentado_em < now() - interval '20 hours')
     order by r.tentativas, l.tamanho, l.caminho, l.parte limit 60) f);
end $$;

-- p_drive nulo = começou a tentar (conta antes de enviar, para uma queda no meio também contar); preenchido = chegou e foi conferido
create or replace function public.drive_arquivos_marcar(p_segredo text, p_uid uuid, p_id uuid, p_drive text, p_pasta text, p_chave text, p_versao text) returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_drive is null then
    update public.drive_backup_arquivos set tentativas = case when tentativas >= 3 then 1 else tentativas + 1 end, tentado_em = now() where id = p_id and dono = p_uid;
  else
    update public.drive_backup_arquivos set drive_id = p_drive, pasta = p_pasta, chave = p_chave, versao = p_versao, enviado_em = now(), tentativas = 0 where id = p_id and dono = p_uid;
  end if;
end $$;

-- fecha a rodada: solta a vez, guarda a conta para a tela e devolve quantos arquivos faltam. Sem pasta (caiu antes de chegar nela), a conta fica como estava.
create or replace function public.drive_arquivos_fechar(p_segredo text, p_uid uuid, p_pasta text, p_chave text, p_erro text) returns integer
  language plpgsql volatile security definer set search_path = '' as $$
declare v_total integer; v_prontos integer; v_bytes bigint;
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_pasta is not null then
    select count(*), count(*) filter (where x.ok), coalesce(sum(x.tamanho) filter (where x.ok), 0) into v_total, v_prontos, v_bytes from (
      select l.tamanho, bool_and(r.drive_id is not null and r.pasta = p_pasta and r.chave = p_chave and r.versao is not distinct from l.versao) as ok
        from public.drive_arquivos_lista(p_uid) l left join public.drive_backup_arquivos r on r.dono = p_uid and r.origem = l.origem and r.caminho = l.caminho and r.parte = l.parte
       group by l.origem, l.caminho, l.tamanho) x;
  end if;
  update public.drive_backup set arquivos_trava = null, arquivos_em = now(), arquivos_erro = p_erro, arquivos_total = coalesce(v_total, arquivos_total),
    arquivos_prontos = coalesce(v_prontos, arquivos_prontos), arquivos_bytes = coalesce(v_bytes, arquivos_bytes) where dono = p_uid;
  return v_total - v_prontos;
end $$;

-- chama a próxima rodada. A função garmin usa depois da cópia dos dados e enquanto houver fila andando.
create or replace function public.drive_arquivos_seguir(p_segredo text, p_uid uuid) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if not exists (select 1 from public.drive_backup where dono = p_uid and estado = 'ativa') then return false; end if;
  perform net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/garmin',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rac-rotina', p_segredo), body := '{"tipo":"backup_drive_arquivos"}'::jsonb, timeout_milliseconds := 150000);
  return true;
end $$;

-- repescagem de hora em hora: se uma rodada caiu no meio, a corrente para; aqui ela volta. Só chama se há o que enviar agora e ninguém está enviando; Drive cheio ou desligado espera a manhã.
create or replace function public.drive_arquivos_repescar() returns integer
  language plpgsql volatile security definer set search_path = '' as $$
declare b record; n integer := 0;
begin
  for b in select d.dono from public.drive_backup d
            where d.estado = 'ativa' and coalesce(d.arquivos_prontos, 0) < coalesce(d.arquivos_total, 1) and (d.arquivos_erro is null or d.arquivos_erro in ('arquivo', 'indisponivel', 'interno', 'banco'))
              and coalesce(greatest(d.arquivos_trava, d.arquivos_em), '-infinity') < now() - interval '10 minutes' loop
    if exists (select 1 from public.drive_arquivos_lista(b.dono) l join public.drive_backup_arquivos r on r.dono = b.dono and r.origem = l.origem and r.caminho = l.caminho and r.parte = l.parte
                where (r.drive_id is null or r.versao is distinct from l.versao) and (r.tentativas < 3 or r.tentado_em < now() - interval '20 hours')) then
      perform public.drive_arquivos_seguir((select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina'), b.dono); n := n + 1;
    end if;
  end loop;
  return n;
end $$;

do $$
declare f text;
begin
  foreach f in array array['rac_backup_tabelas(text,boolean)', 'rac_backup_ler(text,uuid,text,boolean)', 'drive_arquivos_lista(uuid)', 'drive_arquivos_reservar(text,uuid)', 'drive_arquivos_fila(text,uuid,text,text,text[])',
      'drive_arquivos_marcar(text,uuid,uuid,text,text,text,text)', 'drive_arquivos_fechar(text,uuid,text,text,text)', 'drive_arquivos_seguir(text,uuid)', 'drive_arquivos_repescar()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated, service_role';
    if f not in ('drive_arquivos_lista(uuid)', 'drive_arquivos_repescar()') then execute 'grant execute on function public.' || f || ' to service_role'; end if;   -- as duas são só de uso interno (a repescagem roda pelo agendamento)
  end loop;
end $$;

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('drive_backup_arquivos', true, false, '122', 'Cópia no Google Drive: o que já foi enviado (caminho, versão e id no Drive); refeito sozinho, ninguém lê nem grava direto')
on conflict (tabela) do nothing;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'rac-backup-drive-arquivos';
    perform cron.schedule('rac-backup-drive-arquivos', '23 * * * *', 'select public.drive_arquivos_repescar()');
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- Conferência (só leitura):
--   select has_function_privilege('authenticated', 'public.rac_backup_ler(text,uuid,text,boolean)', 'execute'), has_function_privilege('service_role', 'public.drive_arquivos_lista(uuid)', 'execute');   -- false, false
--   select arquivos_total, arquivos_prontos, arquivos_bytes, arquivos_erro from public.drive_backup;
