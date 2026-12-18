-- 096 · Central de Notificações (17/12/2026; docs/notificacoes.md): um só "carteiro" para todo Web Push do RAC, o histórico (sino) e o fim dos avisos para a casa.
-- APLICADA em produção em 17/12/2026 (apply_migration 20261217234442), conferida por leitura: funções só do service_role, RLS e "mfa", casa sem inscrições nem chaves de resumo, "casa sem push", catálogo. Pode rodar de novo sem erro. Depende da 002 (membros), da 003 (pessoal), da 011 (push_inscricoes), da 022 (rac_aal_ok), da 050 (seguranca_catalogo) e da 088 (política "casa compartilha").
-- Decisões do dono (17/12/2026):
--  1. Toda notificação passa por notif_destinos(): ela confere a preferência do dono (pessoal.notificacoes: geral, categoria, canal e tipo), registra o aviso
--     em notif_registro (o sino do site) e só então devolve os aparelhos. Nenhuma função lê push_inscricoes para enviar (tests/notificacoes.test.mjs confere).
--     Os interruptores que já existiam nos módulos (pessoal.resumos, newsletter.avisos, radar-config.push, mercado-alertas, inbox_contas.notificar) continuam valendo na origem.
--  2. A Fernanda (papel casa, tabela membros) nunca recebe notificação: o carteiro recusa qualquer membro, as inscrições dela são apagadas e a chave 'resumos-casa'
--     sai da política "casa compartilha" (volta às 7 chaves da 064). Supera a Entrega 5 (088) só nesse ponto.
--  3. E-mail do RAC não existe como canal (só push e o aviso dentro do site); o corpo de aviso de e-mail novo (remetente, assunto, prévia) nunca é guardado no registro.
begin;

-- ---------- 1. o histórico (sino): um aviso por linha, do próprio dono ----------
create table if not exists public.notif_registro (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  quando    timestamptz not null default now(),
  cat       text not null check (cat ~ '^[a-z_]{2,20}$'),
  tipo      text not null check (tipo ~ '^[a-z_]{2,20}$'),
  titulo    text not null check (length(titulo) <= 140),
  corpo     text check (corpo is null or length(corpo) <= 600),
  url       text check (url is null or (length(url) <= 200 and url ~ '^\./#')),
  status    text not null check (status in ('enviado', 'so_interno', 'bloqueado', 'sem_aparelho')),
  motivo    text check (motivo is null or length(motivo) <= 120),
  interno   boolean not null default true,
  aparelhos integer not null default 0,
  entregues integer,
  lido      boolean not null default false
);
create index if not exists notif_registro_dono on public.notif_registro (user_id, quando desc);

alter table public.notif_registro enable row level security;
drop policy if exists "so o dono" on public.notif_registro;
create policy "so o dono" on public.notif_registro for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "mfa" on public.notif_registro;
create policy "mfa" on public.notif_registro as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));
revoke all on public.notif_registro from public, anon, authenticated, service_role;
grant select, delete on public.notif_registro to authenticated;
grant update (lido) on public.notif_registro to authenticated;   -- o site só marca como lido; quem grava o aviso é o carteiro

-- ---------- 2. o catálogo: as categorias e os tipos que mandam push (mesma lista de NUCLEO.NTF_CATALOGO, conferida em tests/notificacoes.test.mjs) ----------
create or replace function public.notif_tipo_valido(p_cat text, p_tipo text) returns boolean
  language sql immutable set search_path = '' as $$
  select (p_cat, p_tipo) in (
    ('resumos', 'manha'), ('resumos', 'noite'),
    ('compras', 'precos'),
    ('radar', 'alertas'), ('radar', 'oportunidades'),
    ('ia', 'newsletter'),
    ('inbox', 'email'),
    ('sistema', 'monitor'), ('sistema', 'teste'))
$$;
revoke all on function public.notif_tipo_valido(text, text) from public, anon;

-- ---------- 3. a decisão: pode mandar push? pode mostrar no sino? (sem efeito colateral; a origem consulta antes de montar o aviso) ----------
-- pessoal.notificacoes = {ativo, cats:{<cat>:{ativo, push, interno, tipos:{<tipo>:bool}}}}; o que falta vale como ligado.
create or replace function public.notif_permitido(p_uid uuid, p_cat text, p_tipo text) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare p jsonb; c jsonb;
begin
  if p_uid is null then return jsonb_build_object('push', false, 'interno', false, 'motivo', 'sem destinatário'); end if;
  if exists (select 1 from public.membros m where m.membro = p_uid) then
    return jsonb_build_object('push', false, 'interno', false, 'motivo', 'perfil da casa não recebe notificações');
  end if;
  if (p_cat, p_tipo) = ('sistema', 'teste') then return jsonb_build_object('push', true, 'interno', false, 'motivo', null); end if;   -- o teste é pedido na hora, pelo próprio dono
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

-- ---------- 4. o carteiro: decide, registra e devolve os aparelhos ----------
-- devolve {registro, status, motivo, aparelhos:[{id,endpoint,p256dh,auth}]}; status: enviado | sem_aparelho | so_interno | bloqueado.
-- Só "enviado" traz aparelhos. "so_interno" e "bloqueado" contam como tratados na origem (não repetir o aviso na rodada seguinte).
create or replace function public.notif_destinos(p_uid uuid, p_cat text, p_tipo text, p_titulo text, p_corpo text default null, p_url text default null)
  returns jsonb
  language plpgsql volatile security definer set search_path = '' as $$
declare d jsonb; vpush boolean; vint boolean; n integer; reg bigint; st text; mot text; tit text; cor text; u text; l jsonb;
begin
  if not public.notif_tipo_valido(p_cat, p_tipo) then raise exception 'notificação fora do catálogo: %.%', p_cat, p_tipo using errcode = '22023'; end if;
  d := public.notif_permitido(p_uid, p_cat, p_tipo);
  if p_uid is null or exists (select 1 from public.membros m where m.membro = p_uid) then   -- a casa: nada enviado e nada registrado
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
  if (p_cat, p_tipo) <> ('sistema', 'teste') then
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

-- quantos aparelhos aceitaram (o serviço de push respondeu 2xx); sem registro (teste) não faz nada
create or replace function public.notif_entregue(p_registro bigint, p_entregues integer) returns void
  language sql volatile security definer set search_path = '' as $$
  update public.notif_registro set entregues = greatest(0, p_entregues) where id = p_registro
$$;
revoke all on function public.notif_entregue(bigint, integer) from public, anon, authenticated;
grant execute on function public.notif_entregue(bigint, integer) to service_role;

-- ---------- 5. a casa não recebe notificação (decisão do dono, 17/12/2026) ----------
delete from public.push_inscricoes x where exists (select 1 from public.membros m where m.membro = x.user_id);
delete from public.pessoal where chave in ('resumos-casa', 'resumosEnviados-casa');
drop policy if exists "casa compartilha" on public.pessoal;
create policy "casa compartilha" on public.pessoal for all to authenticated
  using (user_id = (select public.dono_da_casa())
         and chave in ('radar-config', 'radar-pagos', 'radar-vinculos', 'mercado-equivalencias', 'mercado-alertas', 'mercado-canais', 'mercado-areas'))
  with check (user_id = (select public.dono_da_casa())
         and chave in ('radar-config', 'radar-pagos', 'radar-vinculos', 'mercado-equivalencias', 'mercado-alertas', 'mercado-canais', 'mercado-areas'));
-- a inscrição de um membro nem entra (o site também não oferece mais o painel para a casa)
drop policy if exists "casa sem push" on public.push_inscricoes;
create policy "casa sem push" on public.push_inscricoes as restrictive for insert to authenticated
  with check (not exists (select 1 from public.membros m where m.membro = auth.uid()));

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('notif_registro', true, false, '096', 'Histórico das notificações (sino): só o dono lê, marca como lido e apaga; quem grava é o carteiro (notif_destinos); fica fora do backup, como push_inscricoes')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';

-- Conferência depois de aplicar:
--   select proname, proacl from pg_proc where proname like 'notif_%';                          -- execute só service_role (menos notif_tipo_valido)
--   select pg_get_expr(polqual, polrelid) from pg_policy where polname = 'casa compartilha';    -- sem 'resumos-casa'
--   select count(*) from push_inscricoes x join membros m on m.membro = x.user_id;             -- 0
