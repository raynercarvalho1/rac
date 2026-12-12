-- 088 · Assistente pessoal (Entrega 5, 12/12/2026): resumos da Fernanda (papel casa) e arquivos pelo Atalhos para a Caixa de entrada.
-- APLICADA em produção em 12/12/2026 (Supabase MCP, antes do merge) e conferida por leitura: a política "casa compartilha" tem 'resumos-casa' (using e with check) e as duas funções executam só com service_role.
-- Pode rodar de novo sem erro. Depende da 064 (política "casa compartilha"), da 071 (captura_itens e bucket "captura") e da 085 (cap_atalho_criar).
--  1. A Fernanda escolhe os resumos dela (liga, desliga e hora) numa chave da linha do dono, como as outras preferências da casa: 'resumos-casa'.
--     As 7 chaves da 064 continuam; nenhuma outra chave pessoal fica visível para ela. A marca do que já saiu ('resumosEnviados-casa') só a função grava (service_role).
--  2. Arquivos pelo Atalhos ("Compartilhar com atalho" → função garmin, tipo captura com arquivo): a função pergunta o espaço pessoal de quem tem a chave
--     (cap_atalho_espaco), grava o arquivo no bucket privado "captura" na pasta desse espaço e do autor, e cria o item pendente (cap_atalho_arquivo).
--     O item só aceita anexo dentro da própria pasta (<espaco>/<autor>/<id>/...), como o site.
-- Para desfazer: rodar a 064 de novo (volta às 7 chaves) e drop function public.cap_atalho_arquivo(uuid, uuid, text, jsonb), public.cap_atalho_espaco(uuid).

drop policy if exists "casa compartilha" on public.pessoal;
create policy "casa compartilha" on public.pessoal for all to authenticated
  using (user_id = (select public.dono_da_casa())
         and chave in ('radar-config', 'radar-pagos', 'radar-vinculos', 'mercado-equivalencias', 'mercado-alertas', 'mercado-canais', 'mercado-areas', 'resumos-casa'))
  with check (user_id = (select public.dono_da_casa())
         and chave in ('radar-config', 'radar-pagos', 'radar-vinculos', 'mercado-equivalencias', 'mercado-alertas', 'mercado-canais', 'mercado-areas', 'resumos-casa'));

create or replace function public.cap_atalho_espaco(p_user uuid) returns uuid
  language sql stable security definer set search_path = '' as $$
  select id from public.espacos where dono = p_user and tipo = 'pessoal' limit 1
$$;
revoke all on function public.cap_atalho_espaco(uuid) from public, anon, authenticated;
grant execute on function public.cap_atalho_espaco(uuid) to service_role;

-- cria o item pendente com UM anexo já gravado no bucket; o mesmo id repetido (o Atalhos reenvia quando a rede oscila) não duplica
create or replace function public.cap_atalho_arquivo(p_user uuid, p_id uuid, p_texto text, p_anexo jsonb) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_texto text := left(btrim(regexp_replace(coalesce(p_texto, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]', '', 'g')), 2000);
  v_espaco uuid;
  v_path text := coalesce(p_anexo ->> 'path', '');
  v_tipo text := coalesce(p_anexo ->> 'tipo', '');
begin
  if p_id is null or jsonb_typeof(p_anexo) is distinct from 'object' then return jsonb_build_object('ok', false, 'erro', 'entrada_invalida'); end if;
  select id into v_espaco from public.espacos where dono = p_user and tipo = 'pessoal';
  if v_espaco is null then return jsonb_build_object('ok', false, 'erro', 'sem_espaco'); end if;
  if v_path not like v_espaco::text || '/' || p_user::text || '/' || p_id::text || '/%' or v_path like '%..%' then
    return jsonb_build_object('ok', false, 'erro', 'caminho_invalido');
  end if;
  if exists (select 1 from public.captura_itens where id = p_id) then return jsonb_build_object('ok', true, 'id', p_id, 'repetido', true); end if;
  insert into public.captura_itens (id, espaco_id, criado_por, tipo, conteudo, anexos, origem)
  values (p_id, v_espaco, p_user, case when v_tipo like 'image/%' then 'foto' else 'arquivo' end, v_texto,
          jsonb_build_array(jsonb_build_object('path', v_path, 'nome', left(coalesce(p_anexo ->> 'nome', 'arquivo'), 120), 'tipo', left(v_tipo, 100),
            'tamanho', coalesce((p_anexo ->> 'tamanho')::bigint, 0))), 'atalho');
  return jsonb_build_object('ok', true, 'id', p_id, 'repetido', false);
end $$;
revoke all on function public.cap_atalho_arquivo(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.cap_atalho_arquivo(uuid, uuid, text, jsonb) to service_role;

notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select pg_get_expr(polqual, polrelid) from pg_policy where polname = 'casa compartilha';               -- tem 'resumos-casa'
--   select has_function_privilege('authenticated', 'public.cap_atalho_arquivo(uuid,uuid,text,jsonb)', 'execute');   -- false
