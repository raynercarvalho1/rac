-- 085 · Assistente pessoal (Entrega 1, 11/12/2026): funções para os resumos e a captura por voz (atalho da Siri). Os agendamentos ficam na 086.
-- APLICADA em produção em 11/12/2026 (Supabase MCP; conferido em pg_proc: SECURITY DEFINER, search_path vazio, EXECUTE só do service_role). Pode rodar de novo sem erro. Depende da 071 (captura_itens) e da 070 (espacos).
-- Por quê: a função garmin (rotina "resumo") precisa saber quantos itens esperam na Caixa de entrada, e o atalho da Siri grava nela. O service_role NÃO tem
-- acesso a captura_itens nem a espacos (071 fecha tudo e só abre ao authenticated). Em vez de abrir a tabela, duas funções estreitas, SECURITY DEFINER,
-- executáveis SÓ pelo service_role: cap_pendentes (conta) e cap_atalho_criar (grava um texto na Caixa do dono do atalho, origem 'atalho').
-- Para desfazer: drop function public.cap_atalho_criar(uuid, text); drop function public.cap_pendentes(uuid);

create or replace function public.cap_pendentes(p_user uuid) returns integer
  language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.captura_itens where criado_por = p_user and estado = 'pendente'
$$;
revoke all on function public.cap_pendentes(uuid) from public, anon, authenticated;
grant execute on function public.cap_pendentes(uuid) to service_role;

-- grava na Caixa de entrada (espaço pessoal) de quem é dono da chave do atalho; o mesmo texto repetido em 2 minutos não duplica
-- (o Atalhos do iPhone pode reenviar quando a rede oscila)
create or replace function public.cap_atalho_criar(p_user uuid, p_texto text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_texto text := left(btrim(regexp_replace(coalesce(p_texto, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]', '', 'g')), 2000);
  v_espaco uuid;
  v_id uuid;
begin
  if length(v_texto) = 0 then return jsonb_build_object('ok', false, 'erro', 'vazio'); end if;
  select id into v_espaco from public.espacos where dono = p_user and tipo = 'pessoal';
  if v_espaco is null then return jsonb_build_object('ok', false, 'erro', 'sem_espaco'); end if;
  select id into v_id from public.captura_itens
    where criado_por = p_user and conteudo = v_texto and origem = 'atalho' and criado_em > now() - interval '2 minutes' limit 1;
  if v_id is not null then return jsonb_build_object('ok', true, 'id', v_id, 'repetido', true); end if;
  v_id := gen_random_uuid();
  insert into public.captura_itens (id, espaco_id, criado_por, tipo, conteudo, origem) values (v_id, v_espaco, p_user, 'texto', v_texto, 'atalho');
  return jsonb_build_object('ok', true, 'id', v_id, 'repetido', false);
end $$;
revoke all on function public.cap_atalho_criar(uuid, text) from public, anon, authenticated;
grant execute on function public.cap_atalho_criar(uuid, text) to service_role;

-- conferir depois (só leitura):
--   select has_function_privilege('authenticated', 'public.cap_atalho_criar(uuid,text)', 'execute');   -- false
--   select has_function_privilege('service_role', 'public.cap_pendentes(uuid)', 'execute');             -- true
