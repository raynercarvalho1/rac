-- 106 · Um aviso por semana para a Fernanda (o gasto da Central de Compras) e o arquivo do Napper pelo atalho (decisões do dono, 22/12/2026). Aplicada em produção em 22/12/2026. Pode rodar de novo sem erro. Requer a 096.
-- O que muda:
--   1) o catálogo ganha compras.semana_casa, o ÚNICO tipo que um membro da casa pode receber; o dono nunca recebe esse, e é ele quem liga ou desliga (pessoal.notificacoes);
--   2) o carteiro devolve os aparelhos do membro só para esse tipo, sem registro no sino (o histórico é do dono);
--   3) o aparelho dela volta a poder se inscrever (sai a política "casa sem push"); todos os outros avisos continuam recusados no carteiro, inclusive o de teste.
--   4) a função garmin ganha só o que falta: ler a view compras e INCLUIR (nunca alterar nem apagar) em bebe e registros, para o CSV do Napper.
-- Rollback: rodar de novo os blocos 2 a 4 da 096 e recriar a política "casa sem push" (bloco 5).
begin;

create or replace function public.notif_tipo_valido(p_cat text, p_tipo text) returns boolean
  language sql immutable set search_path = '' as $$
  select (p_cat, p_tipo) in (
    ('resumos', 'manha'), ('resumos', 'noite'),
    ('compras', 'precos'), ('compras', 'semana_casa'),
    ('radar', 'alertas'), ('radar', 'oportunidades'),
    ('ia', 'newsletter'),
    ('inbox', 'email'),
    ('sistema', 'monitor'), ('sistema', 'teste'))
$$;
revoke all on function public.notif_tipo_valido(text, text) from public, anon;

create or replace function public.notif_permitido(p_uid uuid, p_cat text, p_tipo text) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare p jsonb; c jsonb; v_dono uuid; v_da_casa boolean := (p_cat, p_tipo) = ('compras', 'semana_casa');
begin
  if p_uid is null then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'sem destinatário'); end if;
  select m.dono into v_dono from public.membros m where m.membro = p_uid;
  if found then
    if v_da_casa is not true then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'perfil da casa não recebe notificações'); end if;
    select valor into p from public.pessoal where user_id = v_dono and chave = 'notificacoes';
    if p->'ativo' = 'false'::jsonb or p #> '{cats,compras,ativo}' = 'false'::jsonb or p #> '{cats,compras,tipos,semana_casa}' = 'false'::jsonb then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'aviso desligado'); end if;
    return jsonb_build_object('push', true, 'interno', false, 'motivo', null);
  end if;
  if (p_cat, p_tipo) = ('sistema', 'teste') then return jsonb_build_object('push', true, 'interno', false, 'motivo', null); end if;   -- o teste é pedido na hora, pelo próprio dono
  if v_da_casa then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'aviso só para a casa'); end if;
  select valor into p from public.pessoal where user_id = p_uid and chave = 'notificacoes';
  p := coalesce(p, '{}'::jsonb);
  if jsonb_typeof(p) <> 'object' then p := '{}'::jsonb; end if;
  if p->'ativo' = 'false'::jsonb then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'todas as notificações desligadas'); end if;
  c := coalesce(p->'cats'->p_cat, '{}'::jsonb);
  if jsonb_typeof(c) <> 'object' then c := '{}'::jsonb; end if;
  if c->'ativo' = 'false'::jsonb then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'categoria desligada'); end if;
  if c->'tipos'->p_tipo = 'false'::jsonb then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'aviso desligado'); end if;
  return jsonb_build_object('push', coalesce(c->'push', 'true'::jsonb) <> 'false'::jsonb, 'interno', coalesce(c->'interno', 'true'::jsonb) <> 'false'::jsonb,
    'motivo', case when c->'push' = 'false'::jsonb then 'push desligado nesta categoria' end);
end $$;
revoke all on function public.notif_permitido(uuid, text, text) from public, anon, authenticated;
grant execute on function public.notif_permitido(uuid, text, text) to service_role;

create or replace function public.notif_destinos(p_uid uuid, p_cat text, p_tipo text, p_titulo text, p_corpo text default null, p_url text default null)
  returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare d jsonb; vpush boolean; vint boolean; n integer; reg bigint; st text; mot text; tit text; cor text; u text; l jsonb; v_membro boolean;
begin
  if not public.notif_tipo_valido(p_cat, p_tipo) then raise exception 'notificação fora do catálogo: %.%', p_cat, p_tipo using errcode = '22023'; end if;
  d := public.notif_permitido(p_uid, p_cat, p_tipo);
  v_membro := exists (select 1 from public.membros m where m.membro = p_uid);
  if p_uid is null or (v_membro and (d->>'push')::boolean is not true) or (p_cat, p_tipo) = ('compras', 'semana_casa') and not v_membro then   -- nada enviado e nada registrado
    return jsonb_build_object('registro', null, 'status', 'bloqueado', 'motivo', d->>'motivo', 'aparelhos', '[]'::jsonb);
  end if;
  vpush := (d->>'push')::boolean; vint := (d->>'interno')::boolean; mot := d->>'motivo';
  select count(*) into n from public.push_inscricoes x where x.user_id = p_uid;
  st := case when vpush and n > 0 then 'enviado' when vpush then 'sem_aparelho' when vint then 'so_interno' else 'bloqueado' end;
  if st = 'sem_aparelho' then mot := 'nenhum aparelho com notificações ativas'; end if;
  -- e-mail novo: remetente, assunto e prévia ficam só no aparelho; o registro guarda o fato, não o conteúdo
  tit := case when p_cat = 'inbox' then 'E-mail novo' else left(coalesce(nullif(btrim(p_titulo), ''), 'Aviso do RAC'), 140) end;
  cor := case when p_cat = 'inbox' then null else left(p_corpo, 600) end;
  u := case when p_url ~ '^\./#' and length(p_url) <= 200 then p_url end;
  if (p_cat, p_tipo) <> ('sistema', 'teste') and not v_membro then
    insert into public.notif_registro (user_id, cat, tipo, titulo, corpo, url, status, motivo, interno, aparelhos)
      values (p_uid, p_cat, p_tipo, tit, cor, u, st, mot, vint and st <> 'bloqueado', case when st = 'enviado' then n else 0 end)
      returning notif_registro.id into reg;
    delete from public.notif_registro r where r.user_id = p_uid and r.quando < now() - interval '90 days';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'endpoint', x.endpoint, 'p256dh', x.p256dh, 'auth', x.auth) order by x.id), '[]'::jsonb) into l
    from public.push_inscricoes x where x.user_id = p_uid and st = 'enviado';
  return jsonb_build_object('registro', reg, 'status', st, 'motivo', mot, 'aparelhos', l);
end $$;
revoke all on function public.notif_destinos(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.notif_destinos(uuid, text, text, text, text, text) to service_role;

drop policy if exists "casa sem push" on public.push_inscricoes;

grant select on public.compras to service_role;
grant insert on public.bebe, public.registros to service_role;

commit;
notify pgrst, 'reload schema';

-- Conferência depois de aplicar (só leitura; <membro> = um id de membros):
--   select public.notif_permitido(membro, 'compras', 'semana_casa'), public.notif_permitido(membro, 'resumos', 'manha'), public.notif_permitido(dono, 'compras', 'semana_casa') from public.membros;
--     → push true · push false (perfil da casa) · push false (só para a casa)
