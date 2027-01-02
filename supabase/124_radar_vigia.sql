-- 124 · Radar de Preços, vigia de preços (02/01/2027; docs/radar.md, "Vigia de preços"): uma foto diária do catálogo público dos mercados,
-- o que mudou de preço desde a foto anterior e o estado de cada varredura. Pedido do dono em 02/01/2027: ser avisado da mudança de preço do que compra
-- e das maiores mudanças na base dos mercados, sem gastar IA.
-- APLICADA EM PRODUÇÃO em 02/01/2027 (conector Supabase, mesmo texto; conferida por leitura: RLS, políticas, permissões, funções e catálogo).
-- Pode rodar de novo sem erro. Depende da 002 (dono_da_casa), da 022 (rac_aal_ok), da 043/093/094 (Radar), da 050 (seguranca_catalogo) e da Central Fiscal (059).
-- ACESSO: as três tabelas são escritas SÓ pelo servidor, por função (radar_catalogo_gravar) ou pelo estado da varredura; dono e casa só leem; trava "mfa"; nada para anon.
-- O agendamento fica na 125, aplicada só depois da função publicada.
begin;

-- 1) a foto: um produto por código da loja, com o preço de agora e o de antes da última mudança
create table if not exists public.radar_catalogo (
  dono          uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  loja          text not null check (loja ~ '^[a-z0-9_]{2,30}$'),
  codigo        text not null check (length(codigo) between 1 and 40),
  nome          text not null check (length(nome) between 1 and 200),
  marca         text check (marca is null or length(marca) <= 80),
  ean           text check (ean is null or ean ~ '^(\d{8}|\d{12,14})$'),
  url           text not null check (url ~ '^https://[^\s]+$' and length(url) <= 500),
  por_kg        boolean not null default false,                                  -- produto de balança (preço do quilo = preco / peso_kg)
  peso_kg       numeric(9,3) check (peso_kg is null or peso_kg > 0),
  preco         numeric(12,2) not null check (preco > 0),                        -- o que se paga hoje sem clube (promoção, se houver)
  preco_normal  numeric(12,2) check (preco_normal is null or preco_normal > 0),  -- o preço "de"
  preco_clube   numeric(12,2) check (preco_clube is null or preco_clube > 0),    -- só quando é menor que `preco`
  preco_antes   numeric(12,2),                                                   -- o preço antes da última mudança vista
  mudou_em      timestamptz,
  disponivel    boolean not null default true,
  visto_em      timestamptz not null default now(),
  desconto_pct  numeric(5,1) generated always as (case when preco_normal > preco then round((1 - preco / preco_normal) * 100, 1) else 0 end) stored,
  primary key (dono, loja, codigo)
);
create index if not exists radar_catalogo_promocoes on public.radar_catalogo (dono, desconto_pct desc) where desconto_pct > 0;

-- 2) as mudanças que importam (5% ou mais e R$ 0,10 ou mais), guardadas por 90 dias
create table if not exists public.radar_mudancas (
  id      bigint generated always as identity primary key,
  dono    uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  loja    text not null check (loja ~ '^[a-z0-9_]{2,30}$'),
  codigo  text not null check (length(codigo) between 1 and 40),
  nome    text not null check (length(nome) between 1 and 200),
  url     text not null check (url ~ '^https://[^\s]+$' and length(url) <= 500),
  de      numeric(12,2) not null check (de > 0),
  para    numeric(12,2) not null check (para > 0),
  pct     numeric(8,2) not null,
  em      timestamptz not null default now()
);
create index if not exists radar_mudancas_recentes on public.radar_mudancas (dono, em desc);

-- 3) o estado de cada varredura (uma por loja e dia): onde parou, quanto leu e por que parou
create table if not exists public.radar_varreduras (
  dono          uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  loja          text not null check (loja ~ '^[a-z0-9_]{2,30}$'),
  dia           date not null,
  cursor        jsonb not null default '{}'::jsonb check (jsonb_typeof(cursor) = 'object' and pg_column_size(cursor) <= 500),
  paginas       integer not null default 0 check (paginas >= 0),
  linhas        integer not null default 0 check (linhas >= 0),
  mudancas      integer not null default 0 check (mudancas >= 0),
  falhas        integer not null default 0 check (falhas >= 0),
  parada        text check (parada is null or length(parada) <= 40),
  iniciada_em   timestamptz not null default now(),
  terminada_em  timestamptz,
  comparada_em  timestamptz,                                                     -- quando os produtos comprados foram comparados com a foto
  primary key (dono, loja, dia)
);

-- 4) RLS da casa (só leitura) + trava "mfa"; nada para anon; o servidor só com o que usa
do $$
declare t text;
begin
  foreach t in array array['radar_catalogo', 'radar_mudancas', 'radar_varreduras'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "casa" on public.%I', t);
    execute format('create policy "casa" on public.%I for select to authenticated using (dono = (select public.dono_da_casa()))', t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on public.%I to authenticated, service_role', t);
  end loop;
end $$;
grant insert, update on public.radar_varreduras to service_role;

-- 5) grava uma página do catálogo e anota o que mudou (compara com a linha de antes dentro do mesmo comando)
create or replace function public.radar_catalogo_gravar(p_dono uuid, p_loja text, p_linhas jsonb)
returns jsonb language sql security definer set search_path = '' as $$
  with l as (
    select distinct on (x.codigo) x.* from jsonb_to_recordset(p_linhas) as x(codigo text, nome text, marca text, ean text, url text, por_kg boolean, peso_kg numeric,
      preco numeric, preco_normal numeric, preco_clube numeric, disponivel boolean) where x.codigo <> '' and x.preco > 0 order by x.codigo),
  antes as (select c.codigo, c.preco from public.radar_catalogo c join l on l.codigo = c.codigo where c.dono = p_dono and c.loja = p_loja),
  g as (
    insert into public.radar_catalogo as c (dono, loja, codigo, nome, marca, ean, url, por_kg, peso_kg, preco, preco_normal, preco_clube, disponivel, visto_em)
    select p_dono, p_loja, l.codigo, l.nome, l.marca, l.ean, l.url, coalesce(l.por_kg, false), l.peso_kg, l.preco, l.preco_normal, l.preco_clube, coalesce(l.disponivel, true), now() from l
    on conflict (dono, loja, codigo) do update set nome = excluded.nome, marca = excluded.marca, ean = excluded.ean, url = excluded.url, por_kg = excluded.por_kg, peso_kg = excluded.peso_kg,
      preco_antes = case when c.preco <> excluded.preco then c.preco else c.preco_antes end, mudou_em = case when c.preco <> excluded.preco then now() else c.mudou_em end,
      preco = excluded.preco, preco_normal = excluded.preco_normal, preco_clube = excluded.preco_clube, disponivel = excluded.disponivel, visto_em = now()
    returning 1),
  m as (
    insert into public.radar_mudancas (dono, loja, codigo, nome, url, de, para, pct)
    select p_dono, p_loja, l.codigo, l.nome, l.url, a.preco, round(l.preco, 2), least(round((l.preco / a.preco - 1) * 100, 2), 99999) from l join antes a on a.codigo = l.codigo
    where coalesce(l.disponivel, true) and abs(round(l.preco, 2) - a.preco) >= 0.10 and abs(l.preco / a.preco - 1) >= 0.05
    returning 1)
  select jsonb_build_object('linhas', (select count(*) from g), 'mudancas', (select count(*) from m), 'novas', (select count(*) from l) - (select count(*) from antes));
$$;

-- 6) código de barras pelas notas fiscais: só preenche produto sem código, quando a nota liga um único código (com dígito verificador certo) a um único produto
create or replace function public.radar_ean_das_notas(p_dono uuid)
returns integer language sql security definer set search_path = '' as $$
  with c as (
    select e.mercado_nota_id as nota, lower(btrim(fi.descricao)) as descricao, regexp_replace(coalesce(fi.codigo, ''), '\D', '', 'g') as n
    from public.notas_fiscais_itens fi join public.notas_fiscais_entradas e on e.nota_id = fi.nota_id and e.user_id = fi.user_id
    where fi.user_id = p_dono and e.mercado_nota_id is not null),
  e as (   -- a mesma forma única de gtinValido (catalogo.ts): sem os zeros de enchimento, e nunca com 9 a 11 números
    select nota, descricao, case when length(ltrim(n, '0')) between 9 and 11 then lpad(ltrim(n, '0'), 12, '0') else ltrim(n, '0') end as ean from c where length(n) in (8, 12, 13, 14)),
  v as (   -- 13 dígitos começando em 2 é etiqueta de balança da própria loja, não identifica o produto
    select * from e where length(ean) in (8, 12, 13) and not (length(ean) = 13 and left(ean, 1) = '2')
      and right(ean, 1)::int = (select (10 - sum(substr(lpad(e.ean, 14, '0'), i, 1)::int * case when i % 2 = 1 then 3 else 1 end) % 10) % 10 from generate_series(1, 13) i)),
  lig as (
    select distinct v.ean, o.item_id from v
    join public.itens i on i.nota_id = v.nota and i.user_id = p_dono and lower(btrim(i.descricao)) = v.descricao
    join public.produtos p on p.id = i.produto_id join public.radar_origens o on o.dono = p_dono and lower(btrim(o.nome)) = lower(btrim(p.nome)) where o.item_id is not null),
  unicos as (select min(ean) as ean, item_id from lig group by item_id having count(*) = 1),
  ok as (select u.* from unicos u where (select count(*) from lig where lig.ean = u.ean) = 1 and not exists (select 1 from public.radar_itens r where r.dono = p_dono and r.gtin = u.ean)),
  g as (update public.radar_itens r set gtin = ok.ean from ok where r.id = ok.item_id and r.dono = p_dono and r.gtin is null and r.removido_em is null returning 1)
  select count(*)::integer from g;
$$;

-- 7) limpeza: mudanças e varreduras por 90 dias; produto que sumiu do catálogo há 60 dias sai da foto
create or replace function public.radar_vigia_limpar(p_dono uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.radar_mudancas where dono = p_dono and em < now() - interval '90 days';
  delete from public.radar_varreduras where dono = p_dono and dia < current_date - 90;
  delete from public.radar_catalogo where dono = p_dono and visto_em < now() - interval '60 days';
$$;
revoke all on function public.radar_catalogo_gravar(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.radar_ean_das_notas(uuid) from public, anon, authenticated;
revoke all on function public.radar_vigia_limpar(uuid) from public, anon, authenticated;
grant execute on function public.radar_catalogo_gravar(uuid, text, jsonb), public.radar_ean_das_notas(uuid), public.radar_vigia_limpar(uuid) to service_role;

-- 8) dois motivos novos de alerta: o preço caiu ou subiu desde a leitura anterior (a referência é o preço de antes)
alter table public.radar_alertas drop constraint if exists radar_alertas_motivo_check;
alter table public.radar_alertas add constraint radar_alertas_motivo_check check (motivo in ('abaixo_do_alvo', 'abaixo_do_pago', 'caiu', 'subiu'));

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('radar_catalogo', true, false, '124', 'Radar: foto diária do catálogo público dos mercados; fora do backup, pois é dado público refeito todo dia; só o servidor escreve; trava "mfa"'),
  ('radar_mudancas', true, false, '124', 'Radar: mudanças de preço do catálogo público nos últimos 90 dias; fora do backup; só o servidor escreve; trava "mfa"'),
  ('radar_varreduras', true, false, '124', 'Radar: estado de cada varredura de catálogo (onde parou e quanto leu); fora do backup; só o servidor escreve; trava "mfa"')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';

-- Conferência (só leitura), depois de aplicar:
--   select tablename, policyname, permissive, cmd from pg_policies where tablename in ('radar_catalogo','radar_mudancas','radar_varreduras') order by 1, 2;   -- "casa" (SELECT) e "mfa" (RESTRICTIVE)
--   select table_name, grantee, privilege_type from information_schema.role_table_grants where table_name in ('radar_catalogo','radar_mudancas','radar_varreduras') and grantee in ('anon','authenticated','service_role');
--   select proname, proacl from pg_proc where proname in ('radar_catalogo_gravar','radar_ean_das_notas','radar_vigia_limpar');   -- só postgres e service_role
