-- 105 · Backup do servidor pelo catálogo e falhas do aparelho da casa (Lote 1 do plano de excelência, 22/12/2026). Aplicada em produção em 22/12/2026. Pode rodar de novo sem erro.
-- O que muda:
--   1) rac_backup_tabelas / rac_backup_ler: a rotina de domingo da função garmin passa a copiar as tabelas marcadas com backup em seguranca_catalogo (antes: 11 fixas).
--      FICAM FORA, por decisão registrada (091 e 051: fechadas para o servidor): Minhas Finanças (mf_*) e Inbox (inbox_*). Elas saem no backup baixado pelo dono no site.
--      Só o service_role executa, e só com a senha da rotina (Vault): a função não ganha leitura direta das tabelas que nasceram sem service_role (espaços, captura, memórias).
--      Só leitura; só as linhas do dono; sem as chaves de acesso (atalho, Google Maps) nem o page_token do Radar.
--   2) erro_da_casa: o aparelho da Fernanda registra a falha técnica na página Sistema do dono (no máximo 30 por dia; só origem, mensagem e aparelho).
-- Rollback: drop function das três; a função garmin anterior não as usa.
begin;

create or replace function public.rac_backup_tabelas(p_segredo text) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  -- localidades_*: referência pública do IBGE, sem dono; mf_* e inbox_*: fechadas para o servidor
  return (select coalesce(jsonb_agg(c.tabela order by c.tabela), '[]'::jsonb) from public.seguranca_catalogo c
           where c.backup and c.tabela !~ '^(localidades|mf|inbox)_' and to_regclass('public.' || c.tabela) is not null);
end $$;
revoke all on function public.rac_backup_tabelas(text) from public, anon, authenticated;
grant execute on function public.rac_backup_tabelas(text) to service_role;

-- Uma tabela do catálogo inteira, em ordem da chave primária e numa leitura só (em páginas, uma gravação no meio repetiria ou pularia linha). Quais linhas são do dono:
--   espaço (espaco_id)  → os espaços dele, com as mesmas exceções do RLS (a captura é só de quem criou; casa/trabalho de outra pessoa e arquivo inacabado de outra pessoa ficam fora);
--   user_id ou dono     → a conta dele; espacos → os dele.
-- Tabela sem nenhuma dessas colunas dá erro (a rotina avisa), em vez de ficar fora em silêncio.
create or replace function public.rac_backup_ler(p_segredo text, p_uid uuid, p_tabela text) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare v_rel regclass; v_onde text; v_ordem text; v_out jsonb; v_colunas text[];
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_uid is null or exists (select 1 from public.membros m where m.membro = p_uid) then raise exception 'conta sem backup próprio' using errcode = '42501'; end if;
  if not exists (select 1 from public.seguranca_catalogo c where c.tabela = p_tabela and c.backup and c.tabela !~ '^(localidades|mf|inbox)_') then raise exception 'tabela fora do catálogo de backup' using errcode = '42501'; end if;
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
  if p_tabela = 'pessoal' then v_onde := v_onde || ' and t.chave not in (''atalho'', ''googleMaps'')'; end if;
  select string_agg(format('t.%I', a.attname), ', ' order by k.n) into v_ordem
    from pg_catalog.pg_index i cross join lateral unnest(i.indkey) with ordinality k(att, n)
    join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.att
   where i.indrelid = v_rel and i.indisprimary;
  if v_ordem is null then raise exception 'tabela sem chave primária'; end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''page_token''), ''[]''::jsonb) from (select t.* from %s t where %s order by %s) x', v_rel, v_onde, v_ordem)
    into v_out using p_uid;
  return v_out;
end $$;
revoke all on function public.rac_backup_ler(text, uuid, text) from public, anon, authenticated;
grant execute on function public.rac_backup_ler(text, uuid, text) to service_role;

create or replace function public.erro_da_casa(p_origem text, p_mensagem text, p_aparelho text default null) returns void
  language plpgsql volatile security definer set search_path = '' as $$
declare v_dono uuid;
begin
  select m.dono into v_dono from public.membros m where m.membro = auth.uid();
  if v_dono is null or coalesce(btrim(p_mensagem), '') = '' or public.rac_aal_ok() is not true then return; end if;   -- só um membro da casa registra por aqui (o dono grava direto)
  if (select count(*) from public.erros e where e.user_id = v_dono and e.origem like 'casa: %' and e.quando > now() - interval '1 day') >= 30 then return; end if;
  insert into public.erros (user_id, origem, mensagem, aparelho)
  values (v_dono, 'casa: ' || left(coalesce(p_origem, 'página'), 80), left(p_mensagem, 500), left(p_aparelho, 140));
end $$;
revoke all on function public.erro_da_casa(text, text, text) from public, anon, service_role;
grant execute on function public.erro_da_casa(text, text, text) to authenticated;

commit;
notify pgrst, 'reload schema';

-- Conferência depois de aplicar (só leitura):
--   select proname, proacl from pg_proc where proname in ('rac_backup_tabelas', 'rac_backup_ler', 'erro_da_casa');   -- as duas primeiras só service_role; a última só authenticated
--   depois de publicar a garmin: {"tipo":"backup"} pela rotina → {tabelas, linhas, falhas: 0, verificado: true}
