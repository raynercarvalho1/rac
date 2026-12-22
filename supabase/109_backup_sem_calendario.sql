-- 109 · O endereço do calendário do iPhone fora do backup do servidor (Lote 7 do plano de excelência, 22/12/2026). Aplicada em produção em 22/12/2026. Pode rodar de novo sem erro.
-- Por quê: pessoal.calendario guarda a impressão digital do endereço secreto. Se voltasse de um backup antigo, um endereço já trocado ou desligado abriria de novo (o mesmo motivo do atalho).
-- É a rac_backup_ler da 105 com uma chave a mais na exclusão; nada mais muda. Rollback: rodar de novo a função da 105.
begin;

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
  if p_tabela = 'pessoal' then v_onde := v_onde || ' and t.chave not in (''atalho'', ''googleMaps'', ''calendario'')'; end if;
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

commit;
notify pgrst, 'reload schema';
