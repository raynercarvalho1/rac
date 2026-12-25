-- 113 · Caixa de entrada sem arquivo repetido (pedido do dono, 24/12/2026). ESCRITA, ainda não aplicada. Pode rodar de novo sem erro. Requer a 070, a 071, a 074 e a 112.
-- O que muda (só funções: nenhuma tabela e nenhuma linha existente muda):
--   1) cap_repetido: o arquivo já está em Memórias ou na Caixa de quem envia? Compara o CONTEÚDO (o mesmo hash de public.arquivos, js/arquivos.js), não o nome. Só service_role e as funções abaixo.
--      Não conta: o que foi descartado na Caixa e a foto que está na lixeira de Memórias (quem envia de novo quer de volta). Anexo guardado antes desta migration não tem hash: vale nome e tamanho exato, só em foto e vídeo acima de 100 KB.
--      Item cujo arquivo não está mais no cofre também não conta: a recusa só vale com o arquivo guardado de fato.
--   2) cap_atalho_arquivo: confere antes de criar o item, com trava por pessoa (dois envios ao mesmo tempo não passam juntos). Sem o hash (função garmin antiga) funciona como na 112.
--   3) cap_repetido_meu: a mesma conferência para o site, sempre de quem está conectado.
-- Rollback: rodar de novo o bloco 4 da 112; drop function public.cap_repetido_meu(uuid, text[], text, bigint); drop function public.cap_repetido(uuid, uuid, text[], text, bigint);
begin;

create or replace function public.cap_repetido(p_user uuid, p_ignorar uuid, p_hashes text[], p_nome text, p_tamanho bigint) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare r record; v_esp uuid[];
begin
  -- só os espaços em uso onde a pessoa pode editar (as mesmas regras de rac_pode_no_espaco, que depende de quem está conectado): nada de outro espaço influencia a resposta, e o que está num espaço arquivado não impede guardar
  select array_agg(e.id) into v_esp from public.espacos e where e.arquivado_em is null
     and (e.dono = p_user or exists (select 1 from public.membros b where b.membro = p_user and b.dono = e.casa_de)
          or exists (select 1 from public.espaco_membros m where m.espaco_id = e.id and m.user_id = p_user and m.papel in ('administrador', 'editor')));
  select a.id, m.momento_id into r from public.arquivos a left join public.mem_midias m on m.arquivo_id = a.id
   where a.hash = any (p_hashes) and a.estado = 'pronto' and a.excluido_em is null and a.espaco_id = any (v_esp)
   order by a.criado_em limit 1;
  if found then return jsonb_build_object('onde', 'memorias', 'id', r.id, 'momento_id', r.momento_id); end if;
  select c.id, c.estado into r from public.captura_itens c
   where c.criado_por = p_user and c.espaco_id = any (v_esp) and c.id is distinct from p_ignorar and c.estado <> 'descartado'
     and exists (select 1 from jsonb_array_elements(c.anexos) x
                  where (x ->> 'hash' = any (p_hashes)
                         or (x ->> 'hash' is null and x ->> 'tipo' ~ '^(image|video)/' and p_tamanho > 102400 and x ->> 'tamanho' = p_tamanho::text and x ->> 'nome' = p_nome))
                    and exists (select 1 from storage.objects o where o.bucket_id = 'captura' and o.name = x ->> 'path'))
     and (c.destino ->> 'modulo' is distinct from 'memorias'
          or exists (select 1 from public.arquivos a where a.id::text = c.destino ->> 'arquivo_id' and a.estado = 'pronto' and a.excluido_em is null and a.espaco_id = any (v_esp)))
   order by (c.estado = 'pendente') desc, c.criado_em limit 1;
  if found then return jsonb_build_object('onde', 'caixa', 'id', r.id, 'estado', r.estado); end if;
  return null;
end $$;
revoke all on function public.cap_repetido(uuid, uuid, text[], text, bigint) from public, anon, authenticated;
grant execute on function public.cap_repetido(uuid, uuid, text[], text, bigint) to service_role;

create or replace function public.cap_repetido_meu(p_ignorar uuid, p_hashes text[], p_nome text, p_tamanho bigint) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not public.rac_aal_ok() then raise exception 'sem_permissao' using errcode = '42501'; end if;
  return public.cap_repetido((select auth.uid()), p_ignorar, p_hashes, p_nome, p_tamanho);
end $$;
revoke all on function public.cap_repetido_meu(uuid, text[], text, bigint) from public, anon;
grant execute on function public.cap_repetido_meu(uuid, text[], text, bigint) to authenticated;

create or replace function public.cap_atalho_arquivo(p_user uuid, p_id uuid, p_texto text, p_anexo jsonb) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_texto text := left(btrim(regexp_replace(coalesce(p_texto, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]', '', 'g')), 2000);
  v_espaco uuid;
  v_path text := coalesce(p_anexo ->> 'path', '');
  v_tipo text := coalesce(p_anexo ->> 'tipo', '');
  v_hash text := p_anexo ->> 'hash';
  v_rep jsonb;
begin
  if p_id is null or jsonb_typeof(p_anexo) is distinct from 'object' then return jsonb_build_object('ok', false, 'erro', 'entrada_invalida'); end if;
  if v_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'erro', 'entrada_invalida'); end if;
  select id into v_espaco from public.espacos where dono = p_user and tipo = 'pessoal';
  if v_espaco is null then return jsonb_build_object('ok', false, 'erro', 'sem_espaco'); end if;
  if v_path not like v_espaco::text || '/' || p_user::text || '/' || p_id::text || '/%' or v_path like '%..%' then
    return jsonb_build_object('ok', false, 'erro', 'caminho_invalido');
  end if;
  if exists (select 1 from public.captura_itens where id = p_id) then return jsonb_build_object('ok', true, 'id', p_id, 'repetido', true); end if;
  if v_hash is not null then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('captura:' || p_user::text, 0));
    v_rep := public.cap_repetido(p_user, p_id, array[v_hash], left(coalesce(p_anexo ->> 'nome', 'arquivo'), 120), coalesce((p_anexo ->> 'tamanho')::bigint, 0));
    if v_rep is not null then return jsonb_build_object('ok', true, 'id', v_rep ->> 'id', 'ja_guardado', v_rep); end if;
  end if;
  insert into public.captura_itens (id, espaco_id, criado_por, tipo, conteudo, anexos, origem, leitura)
  values (p_id, v_espaco, p_user, case when v_tipo like 'image/%' then 'foto' else 'arquivo' end, v_texto,
          jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('path', v_path, 'nome', left(coalesce(p_anexo ->> 'nome', 'arquivo'), 120), 'tipo', left(v_tipo, 100),
            'tamanho', coalesce((p_anexo ->> 'tamanho')::bigint, 0), 'hash', v_hash))), 'atalho',
          case when jsonb_typeof(p_anexo -> 'leitura') = 'object' then p_anexo -> 'leitura' end);
  return jsonb_build_object('ok', true, 'id', p_id, 'repetido', false,
    'recentes', (select count(*) from public.captura_itens c where c.criado_por = p_user and c.origem = 'atalho' and c.tipo = 'foto' and c.estado = 'pendente' and c.criado_em > now() - interval '5 minutes'));
end $$;
revoke all on function public.cap_atalho_arquivo(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.cap_atalho_arquivo(uuid, uuid, text, jsonb) to service_role;

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select has_function_privilege('authenticated', 'public.cap_repetido(uuid,uuid,text[],text,bigint)', 'execute'), has_function_privilege('anon', 'public.cap_repetido_meu(uuid,text[],text,bigint)', 'execute'), has_function_privilege('authenticated', 'public.cap_repetido_meu(uuid,text[],text,bigint)', 'execute');   -- false, false, true
