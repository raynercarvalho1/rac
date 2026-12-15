-- 094 · Radar de Preços, Entrega 2 (15/12/2026; docs/radar.md, "Entrega 2"): consulta dos catálogos públicos das lojas aprovadas no teste técnico
-- (Atacadão e Sam's Club, VTEX), alertas com histórico (radar_alertas) e o resumo das 8h (cron radar-resumo).
-- APLICADA EM PRODUÇÃO em 15/12/2026 (conector Supabase, mesmo texto; conferida por leitura: políticas, grants, crons e catálogo).
-- Pode rodar de novo sem erro. Depende da 002 (dono_da_casa), da 022 (rac_aal_ok), da 043/047 (Radar), da 045 (rac_rotina, Vault), da 050 (seguranca_catalogo) e da 093.
-- DECISÕES DO DONO (Grill Me de 14/12/2026): push imediato para Urgente (5%) ou abaixo do preço-alvo; Alta e Normal no resumo das 8h (10% e R$ 1,00);
-- Baixa só na tela; Pausada nunca; silêncio das 22h às 7h; push só para o dono; a Fernanda vê tudo na tela.
-- ACESSO: radar_alertas é escrito SÓ pelo servidor (service_role); dono e casa só leem (sem insert, update nem delete pelo site); trava "mfa"; nada para anon.
-- O servidor ganha só o mínimo para a consulta (lição do erro registrado na 047: conceder antes de usar).
begin;

-- 1) radar_alertas: cada oportunidade avisada (ou só mostrada na tela), amarrada à observação de preço (uma por preço; nunca avisa duas vezes o mesmo preço)
create table if not exists public.radar_alertas (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  item_id     uuid not null,
  oferta_id   uuid not null,
  preco_id    uuid not null,
  tipo        text not null check (tipo in ('imediato', 'resumo', 'tela')),
  motivo      text not null check (motivo in ('abaixo_do_alvo', 'abaixo_do_pago')),
  pct         numeric(7,2) check (pct is null or (pct >= -100 and pct <= 1000)),
  preco       numeric(12,2) not null check (preco > 0),
  referencia  numeric(12,2) check (referencia is null or referencia > 0),
  criado_em   timestamptz not null default now(),
  enviado_em  timestamptz,
  constraint radar_alertas_envio check (enviado_em is null or (tipo <> 'tela' and enviado_em >= criado_em)),
  foreign key (item_id, dono) references public.radar_itens (id, dono),
  foreign key (oferta_id, dono) references public.radar_ofertas (id, dono),
  foreign key (preco_id) references public.radar_precos (id)
);
create unique index if not exists radar_alertas_preco on public.radar_alertas (dono, preco_id);
create index if not exists radar_alertas_recentes on public.radar_alertas (dono, criado_em desc);
create index if not exists radar_alertas_oferta on public.radar_alertas (dono, oferta_id, criado_em desc);
create index if not exists radar_itens_proxima on public.radar_itens (dono, proxima_consulta_em);

-- 2) RLS da casa (só leitura) + trava "mfa"; nada para anon
alter table public.radar_alertas enable row level security;
drop policy if exists "casa" on public.radar_alertas;
create policy "casa" on public.radar_alertas for select to authenticated using (dono = (select public.dono_da_casa()));
do $$
declare t text;
begin
  foreach t in array array['radar_alertas'] loop   -- a trava "mfa" no mesmo laço das outras migrations (o teste da Central confere a cobertura)
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
  end loop;
end $$;
revoke all on public.radar_alertas from public, anon, authenticated, service_role;
grant select on public.radar_alertas to authenticated;
grant select, insert on public.radar_alertas to service_role;
grant update (enviado_em) on public.radar_alertas to service_role;

-- 3) servidor: o mínimo para a consulta dos catálogos
grant insert on public.radar_lojas to service_role;                                   -- cria a loja de catálogo do dono na 1ª rodada
grant insert on public.radar_ofertas to service_role;                                 -- oferta achada por regra (equivalência "provável" ou "confirmada" por EAN)
grant update (vendedor, codigo_loja, atualizado_em) on public.radar_ofertas to service_role;   -- nunca a equivalência: confirmar ou recusar é só do dono
grant update (proxima_consulta_em) on public.radar_itens to service_role;            -- agenda pela prioridade (nada mais do produto)
grant select (dono, cep_padrao) on public.radar_config to service_role;               -- região da loja pelo CEP salvo; o CEP nunca vai para log nem evidência

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('radar_alertas', true, true, '094', 'Radar de Preços: alertas de oferta (imediato, resumo das 8h ou só na tela), escritos só pelo servidor; dono e casa só leem; trava "mfa"')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';

-- 4) agendamentos (pg_cron + pg_net, com o segredo da rotina no Vault, como a 045): a rodada passa a cada 3 horas (consulta poucos produtos por vez)
--    e o resumo sai às 8h de Brasília (11h UTC; Brasília não tem horário de verão).
do $$
declare corpo text;
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('radar-rotina', 'radar-resumo');
    corpo := $c$select net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/radar', headers := jsonb_build_object('Content-Type', 'application/json', 'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')), body := jsonb_build_object('tipo', '%s'), timeout_milliseconds := 150000)$c$;
    perform cron.schedule('radar-rotina', '20 */3 * * *', format(corpo, 'rodada'));
    perform cron.schedule('radar-resumo', '3 11 * * *', format(corpo, 'resumo'));
  end if;
end $$;

-- Conferência (só leitura), depois de aplicar:
--   select policyname, permissive, cmd from pg_policies where tablename = 'radar_alertas' order by 1;   -- "casa" (SELECT) e "mfa" (RESTRICTIVE)
--   select grantee, privilege_type from information_schema.role_table_grants where table_name = 'radar_alertas' and grantee in ('anon','authenticated','service_role');   -- authenticated SELECT; service_role SELECT e INSERT
--   select jobname, schedule, active from cron.job where jobname like 'radar-%';   -- radar-rotina (20 */3) e radar-resumo (3 11)
