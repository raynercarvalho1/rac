-- 087 · Assistente pessoal (Entrega 3, 11/12/2026): teto por módulo na IA; Sinais com limite rígido de US$ 5/mês (decisão do dono, Doc 26 seção 3 item 2).
-- APLICADA em produção em 11/12/2026 (Supabase MCP; conferido: ia_config.limites_modulo_usd = {"sinais":5}, ia_reservar chama ia_comprometido_modulo_usd, execução só do service_role, Sinais no mês = 0).
-- Pode rodar de novo sem erro. Não muda a função rac-ia: ela já passa p_modulo (vem da definição da ação, não do site).
--  1. ia_config.limites_modulo_usd (jsonb): teto mensal em US$ por módulo; módulo ausente = só o teto global.
--  2. ia_comprometido_modulo_usd: a mesma conta de ia_comprometido_usd, só das execuções do módulo.
--  3. ia_reservar: o corpo da 016 sem mudança, mais a recusa orcamento_esgotado (escopo "modulo") logo depois do teto global e antes de gravar.
--  4. Sinais = 5.
-- Para desfazer: update public.ia_config set limites_modulo_usd = limites_modulo_usd - 'sinais';

alter table public.ia_config add column if not exists limites_modulo_usd jsonb not null default '{}'::jsonb;

create or replace function public.ia_comprometido_modulo_usd(p_dono uuid, p_mes date, p_modulo text) returns numeric
  language sql stable security definer set search_path = '' as $$
  select coalesce(sum(case u.estado
           when 'concluido' then coalesce(u.estimado_usd, u.reservado_usd) * coalesce((select c.fator_correcao from public.ia_config c where c.dono = p_dono), 1)
           when 'reservado' then u.reservado_usd
           when 'enviando'  then u.reservado_usd
           when 'incerto'   then u.reservado_usd
           when 'reconciliado' then case when u.reconciliado_cobrado then coalesce(u.reconciliado_usd, u.reservado_usd) else 0 end
           else 0 end), 0)
  from public.ia_uso u where u.dono = p_dono and u.mes = p_mes and u.modulo = p_modulo
$$;

create or replace function public.ia_reservar(p_dono uuid, p_user uuid, p_idempotencia text, p_modulo text, p_acao text,
                                              p_modelo text, p_reservado_usd numeric, p_tokens_contados integer, p_contagem_oficial boolean)
  returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_mes date := public.ia_mes_atual();
  v_modo text;
  v_reais text[];
  v_reais_casa text[];
  v_ex public.ia_uso%rowtype;
  v_teto numeric;
  v_comp numeric;
  v_lim_mod jsonb;
  v_comp_mod numeric;
  v_teto_mod numeric;
  v_id uuid;
begin
  if p_reservado_usd is null or p_reservado_usd <= 0 then
    return jsonb_build_object('ok', false, 'codigo', 'entrada_invalida');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('rac-ia:' || p_dono::text, 0));

  /* sem linha em ia_config: nada de reserva; com linha em DEMO (ou qualquer valor que não seja REAL): também não */
  select c.modo into v_modo from public.ia_config c where c.dono = p_dono;
  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'configuracao_ausente');
  end if;
  if v_modo is distinct from 'REAL' then
    return jsonb_build_object('ok', false, 'codigo', 'modo_demo');
  end if;

  /* a ação precisa estar liberada em REAL; e, para quem é da casa, liberada também para a casa */
  select c.acoes_reais, c.acoes_reais_casa into v_reais, v_reais_casa from public.ia_config c where c.dono = p_dono;
  if p_acao is null or not (p_acao = any (coalesce(v_reais, '{}'))) then
    return jsonb_build_object('ok', false, 'codigo', 'acao_em_demo');
  end if;
  if p_user is distinct from p_dono and not (p_acao = any (coalesce(v_reais_casa, '{}'))) then
    return jsonb_build_object('ok', false, 'codigo', 'papel_em_demo');
  end if;

  select * into v_ex from public.ia_uso where user_id = p_user and idempotencia = p_idempotencia;
  if found then
    return jsonb_build_object('ok', false, 'id', v_ex.id,
      'codigo', case when v_ex.estado in ('reservado', 'enviando') then 'em_andamento' else 'repetida' end);
  end if;

  if (select count(*) from public.ia_uso where user_id = p_user and estado in ('reservado', 'enviando')) >= 2
     or (select count(*) from public.ia_uso where user_id = p_user and criado_em > pg_catalog.now() - interval '1 minute') >= 10
     or (select count(*) from public.ia_uso where dono = p_dono and criado_em > pg_catalog.now() - interval '1 day') >= 150 then
    return jsonb_build_object('ok', false, 'codigo', 'limite_de_uso');
  end if;

  v_teto := public.ia_teto_usd(p_dono);
  v_comp := public.ia_comprometido_usd(p_dono, v_mes);
  if v_comp + p_reservado_usd > v_teto then
    return jsonb_build_object('ok', false, 'codigo', 'orcamento_esgotado', 'comprometido_usd', v_comp, 'teto_usd', v_teto);
  end if;

  /* teto do módulo (087): com limite definido, a reserva também precisa caber nele; limite que não é número recusa (nunca libera) */
  select c.limites_modulo_usd -> p_modulo into v_lim_mod from public.ia_config c where c.dono = p_dono;
  if v_lim_mod is not null then
    v_teto_mod := 0;
    if jsonb_typeof(v_lim_mod) = 'number' then
      v_teto_mod := (v_lim_mod #>> '{}')::numeric;
    end if;
    v_comp_mod := public.ia_comprometido_modulo_usd(p_dono, v_mes, p_modulo);
    if v_comp_mod + p_reservado_usd > v_teto_mod then
      return jsonb_build_object('ok', false, 'codigo', 'orcamento_esgotado', 'escopo', 'modulo', 'modulo', p_modulo,
        'comprometido_usd', v_comp_mod, 'teto_usd', v_teto_mod);
    end if;
  end if;

  insert into public.ia_uso (dono, user_id, idempotencia, modulo, acao, modelo, mes, reservado_usd, tokens_entrada_contados, contagem_oficial)
  values (p_dono, p_user, p_idempotencia, p_modulo, p_acao, p_modelo, v_mes, p_reservado_usd, p_tokens_contados, coalesce(p_contagem_oficial, false))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'comprometido_usd', v_comp + p_reservado_usd, 'teto_usd', v_teto);
end $$;

revoke all on function public.ia_comprometido_modulo_usd(uuid, date, text) from public, anon, authenticated;
grant execute on function public.ia_comprometido_modulo_usd(uuid, date, text) to service_role;
revoke execute on function public.ia_reservar(uuid, uuid, text, text, text, text, numeric, integer, boolean) from public, anon, authenticated;
grant execute on function public.ia_reservar(uuid, uuid, text, text, text, text, numeric, integer, boolean) to service_role;

update public.ia_config set limites_modulo_usd = limites_modulo_usd || '{"sinais":5}'::jsonb
 where limites_modulo_usd -> 'sinais' is distinct from '5'::jsonb;

-- conferir depois (só leitura):
--   select limites_modulo_usd from public.ia_config;
--   select public.ia_comprometido_modulo_usd(dono, public.ia_mes_atual(), 'sinais') from public.ia_config;
