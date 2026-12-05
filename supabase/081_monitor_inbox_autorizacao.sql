-- 081 · Monitor: conta do Inbox com a autorização expirada passa a contar como FALHA (05/12/2026). APLICADA em produção em 05/12/2026 (Supabase MCP; conferida: service_role lê estado e não endereço; inbox em "falhou" com 2 contas). Pode rodar de novo sem erro.
-- Por quê: as duas contas Gmail ficaram com a credencial inválida em 27/11 (refresh token do app OAuth em modo Teste) e saíram da rotina em silêncio:
-- a rotina só sincroniza contas com credencial ativa, então a última rodada (iCloud e Outlook) seguia "ok" e o Monitor e o alerta (monitor-alerta)
-- nunca avisaram. O que faz: (1) o service_role passa a ler SÓ a coluna estado de inbox_contas (o endereço continua fechado; a checagem abaixo prova);
-- (2) monitor_processos_em (067) ganha a CTE inb_aut: conta com estado erro_autenticacao e sincronização automática ligada deixa o processo inbox em
-- "falhou", com o motivo dizendo quantas contas e onde reconectar. Fora isso, a função é IDÊNTICA à da 067 em produção (conferido por hash em 05/12/2026).
-- Não muda tabela, política, trava, dado nem a view (select * da função, mesma assinatura).
begin;
grant select (estado) on public.inbox_contas to service_role;

create or replace function public.monitor_processos_em(p_agora timestamptz default now())
  returns table (dono uuid, processo text, nome text, fonte text, ultima_execucao timestamptz, ultimo_sucesso timestamptz, ultima_falha timestamptz,
                 falhas_7d integer, duracao_s numeric, registros text, estado text, motivo text, limite_min integer, alerta boolean)
  language sql stable set search_path = '' as $$
  with
  rot as (
    select l.user_id as dono, max(l.quando) as ultima, max(l.quando) filter (where l.ok) as ultimo_sucesso, max(l.quando) filter (where not l.ok) as ultima_falha,
           count(*) filter (where not l.ok and l.quando >= p_agora - interval '7 days')::integer as falhas_7d, (array_agg(l.ok order by l.quando desc))[1] as ultima_ok
    from public.rotina_log l group by l.user_id),
  nws as (
    select e.dono, max(coalesce(e.atualizado_em, e.criado_em)) as ultima from public.newsletter_edicoes e group by e.dono),
  sin as (
    select s.dono, s.conta_id, s.ultima_tentativa_em, s.ultima_ok_em, s.falhas_seguidas, s.duracao_ms, s.erro
    from public.inbox_sincronizacao s left join public.inbox_contas c on c.id = s.conta_id and c.dono = s.dono
    where s.ultima_tentativa_em is not null and coalesce(c.sync_auto, true)),
  sin_topo as (select s.dono, max(s.ultima_tentativa_em) as topo, max(s.ultima_ok_em) as ultimo_ok from sin s group by s.dono),
  inb as (
    select r.dono, t.topo as ultima, t.ultimo_ok, count(*)::integer as pastas, bool_or(r.falhas_seguidas > 0) as falhou,
           case when bool_and(r.duracao_ms is not null) then round(sum(r.duracao_ms) / 100.0) / 10 end as duracao_s,
           (array_agg(r.erro) filter (where r.falhas_seguidas > 0))[1] as erro, max(r.falhas_seguidas) as falhas_seguidas
    from sin r join sin_topo t on t.dono = r.dono and r.ultima_tentativa_em >= t.topo - interval '2 minutes' group by r.dono, t.topo, t.ultimo_ok),
  inb_off as (
    select c.dono from public.inbox_contas c group by c.dono having bool_and(c.sync_auto = false)),
  inb_aut as (   -- 081: conta com a autorização expirada SAI da rotina (o servidor não tenta de novo); sem isto o Monitor seguia "ok" com as outras contas
    select c.dono, count(*)::integer as n from public.inbox_contas c where c.estado = 'erro_autenticacao' and coalesce(c.sync_auto, true) group by c.dono),
  rad as (
    select r.dono, r.iniciada_em, r.terminada_em, r.status, r.ofertas_lidas, r.precos_gravados, r.falhas from public.radar_coletas r where r.origem = 'rotina'),
  rad_topo as (select r.dono, max(r.iniciada_em) as topo from rad r group by r.dono),
  rad_f as (
    select r.dono, min(r.iniciada_em) as ini, bool_and(r.status = 'falha') as todas_falharam, bool_or(r.status = 'em_andamento') as andando,
           sum(r.ofertas_lidas)::integer as lidas, sum(r.precos_gravados)::integer as grav, sum(r.falhas)::integer as fal, max(r.terminada_em) as fim
    from rad r join rad_topo t on t.dono = r.dono and r.iniciada_em >= t.topo - interval '30 minutes' group by r.dono),
  rad_h as (
    select r.dono, max(r.iniciada_em) filter (where r.status in ('ok', 'parcial')) as ult_ok, max(r.iniciada_em) filter (where r.status = 'falha') as ult_falha from rad r group by r.dono),
  fis as (
    select f.user_id as dono, max(f.atualizado_em) as ultima from public.notas_fiscais_entradas f group by f.user_id)
  select r.dono, 'rotina'::text, 'Rotina das 6h'::text, 'rotina_log'::text, r.ultima, r.ultimo_sucesso, r.ultima_falha, r.falhas_7d, null::numeric, null::text,
         case when not r.ultima_ok then 'falhou' when p_agora - r.ultima > interval '25 hours' then 'atrasado' else 'ok' end,
         case when not r.ultima_ok then 'a última execução falhou' when p_agora - r.ultima > interval '25 hours' then 'sem execução há mais de 25 h' end,
         1500, (not r.ultima_ok) or p_agora - r.ultima > interval '25 hours'
    from rot r
  union all
  select n.dono, 'newsletter', 'Newsletter (edições)', 'newsletter_edicoes', n.ultima, n.ultima, null::timestamptz, null::integer, null::numeric, null::text,
         case when p_agora - n.ultima > interval '14 hours' then 'atrasado' else 'ok' end,
         case when p_agora - n.ultima > interval '14 hours' then 'sem edição gravada há mais de 14 h' end,
         840, p_agora - n.ultima > interval '14 hours'
    from nws n
  union all
  select i.dono, 'inbox', 'Inbox (sincronização)', 'inbox_sincronizacao', i.ultima, i.ultimo_ok, null::timestamptz, null::integer, i.duracao_s,
         i.pastas || case when i.pastas = 1 then ' pasta sincronizada' else ' pastas sincronizadas' end,
         case when a.n > 0 or i.falhou then 'falhou' when p_agora - i.ultima > interval '30 minutes' then 'atrasado' else 'ok' end,
         case when a.n > 0 then case when a.n = 1 then '1 conta parou de sincronizar: a autorização expirou; reconecte em Inbox → Gerenciar contas' else a.n || ' contas pararam de sincronizar: a autorização expirou; reconecte em Inbox → Gerenciar contas' end
              when i.falhou then coalesce(i.erro, i.falhas_seguidas || ' falhas seguidas') when p_agora - i.ultima > interval '30 minutes' then 'sem sincronização há mais de 30 min' end,
         30, coalesce(a.n > 0, false) or i.falhou or p_agora - i.ultima > interval '30 minutes'
    from inb i left join inb_aut a on a.dono = i.dono
  union all
  select a.dono, 'inbox', 'Inbox (sincronização)', 'inbox_contas', null::timestamptz, null::timestamptz, null::timestamptz, null::integer, null::numeric, null::text,
         'falhou', case when a.n = 1 then '1 conta parou de sincronizar: a autorização expirou; reconecte em Inbox → Gerenciar contas' else a.n || ' contas pararam de sincronizar: a autorização expirou; reconecte em Inbox → Gerenciar contas' end, 30, true
    from inb_aut a where not exists (select 1 from inb i where i.dono = a.dono)
  union all
  select o.dono, 'inbox', 'Inbox (sincronização)', 'inbox_sincronizacao', null::timestamptz, null::timestamptz, null::timestamptz, null::integer, null::numeric, null::text,
         'desligado', 'a sincronização automática está desligada nas contas', 30, false
    from inb_off o where not exists (select 1 from inb i where i.dono = o.dono)
  union all
  select f.dono, 'radar', 'Radar de Preços (coleta)', 'radar_coletas', f.ini, h.ult_ok, h.ult_falha, null::integer,
         case when not f.andando and f.fim is not null then round(extract(epoch from f.fim - f.ini))::numeric end,
         f.lidas || ' ofertas lidas, ' || f.grav || ' preços gravados' || case when f.fal > 0 then ', ' || f.fal || ' com falha' else '' end,
         case when f.andando then 'ok' when f.todas_falharam then 'falhou' when p_agora - f.ini > interval '13 hours' then 'desconhecido' else 'ok' end,
         case when f.todas_falharam and not f.andando then 'todas as lojas falharam' when not f.andando and p_agora - f.ini > interval '13 hours' then 'sem registro no último horário previsto (só registra quando há oferta)' end,
         780, false
    from rad_f f join rad_h h on h.dono = f.dono
  union all
  select x.dono, 'fiscal_entradas', 'Central Fiscal (entrada no Mercado)', 'notas_fiscais_entradas', x.ultima, x.ultima, null::timestamptz, null::integer, null::numeric, null::text,
         case when p_agora - x.ultima > interval '450 minutes' then 'desconhecido' else 'ok' end,
         case when p_agora - x.ultima > interval '450 minutes' then 'sem registro no último horário previsto (só registra quando há o que tratar)' end,
         450, false
    from fis x
$$;
revoke all on function public.monitor_processos_em(timestamptz) from public, anon;
grant execute on function public.monitor_processos_em(timestamptz) to authenticated, service_role;

do $$
begin
  if not has_column_privilege('service_role', 'public.inbox_contas', 'estado', 'select') then raise exception 'o service_role deveria ler o estado das contas'; end if;
  if has_column_privilege('service_role', 'public.inbox_contas', 'endereco', 'select') then raise exception 'o service_role não deveria ler o endereço'; end if;
end $$;
commit;
notify pgrst, 'reload schema';
