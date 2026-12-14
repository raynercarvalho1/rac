-- 093 · Radar de Preços, Entrega 1 (14/12/2026; docs/radar.md, "Entrega 1"): a Central de Compras vira fonte de entrada do Radar,
-- com prioridade manual × sugerida, preço-alvo, favorito, identificação por regras e saída do Radar sem apagar nada.
-- APLICADA EM PRODUÇÃO em 14/12/2026 (conector Supabase, migration 20261214233404 093_radar_entrega1; conferida por leitura: 14 colunas, RLS, "casa" + "mfa", grants e catálogo).
-- Pode rodar de novo sem erro. Depende da 002 (dono_da_casa), da 022 (rac_aal_ok), da 043 (radar_itens), da 050 (seguranca_catalogo) e da 057 (Radar da casa).
-- DECISÕES DO DONO (Grill Me de 14/12/2026, docs/planejamento/19-registro-de-decisoes.md): evoluir o Radar existente; todos os produtos comprados entram;
-- a prioridade do dono e a sugerida ficam em campos separados e a sugestão nunca substitui a escolha manual; excluir do Radar não apaga compra nem histórico.
-- DESACOPLAMENTO: nada aqui referencia notas, itens, produtos ou compras_online. O Radar guarda o PRÓPRIO resumo do que foi pago (radar_origens),
-- copiado pelo site a partir da Central (NUCLEO.rdiPlano); sem a Central, o Radar continua funcionando com o último resumo.
-- ACESSO: dono e casa (Fernanda) leem e gravam, como o resto do Radar desde a 057 (dono = dono_da_casa()); trava restritiva "mfa"; nada para anon.
-- O servidor (service_role) só LÊ radar_origens, para o agendamento por prioridade da Entrega 2 (lição do erro registrado na 047: conceder antes de usar).
begin;

-- 1) radar_itens: prioridade (manual × sugerida), preço-alvo, favorito, identificação e saída do Radar
alter table public.radar_itens add column if not exists prioridade_manual text;
alter table public.radar_itens add column if not exists prioridade_sugerida text;
alter table public.radar_itens add column if not exists prioridade_motivo text;
alter table public.radar_itens add column if not exists sugerida_em timestamptz;
alter table public.radar_itens add column if not exists preco_alvo numeric(12,2);
alter table public.radar_itens add column if not exists favorito boolean not null default false;
alter table public.radar_itens add column if not exists categoria text;
alter table public.radar_itens add column if not exists medida_valor numeric(12,3);
alter table public.radar_itens add column if not exists medida_unidade text;
alter table public.radar_itens add column if not exists qtd_embalagem integer;
alter table public.radar_itens add column if not exists venda_por_kg boolean not null default false;
alter table public.radar_itens add column if not exists identificacao text not null default 'conferir';
alter table public.radar_itens add column if not exists removido_em timestamptz;
alter table public.radar_itens add column if not exists proxima_consulta_em timestamptz;

alter table public.radar_itens drop constraint if exists radar_itens_prioridade_manual;
alter table public.radar_itens add constraint radar_itens_prioridade_manual
  check (prioridade_manual is null or prioridade_manual in ('urgente', 'alta', 'normal', 'baixa', 'pausada'));
alter table public.radar_itens drop constraint if exists radar_itens_prioridade_sugerida;   -- a sugestão nunca é urgente nem pausada: essas são só do dono
alter table public.radar_itens add constraint radar_itens_prioridade_sugerida
  check (prioridade_sugerida is null or prioridade_sugerida in ('alta', 'normal', 'baixa'));
alter table public.radar_itens drop constraint if exists radar_itens_motivo;
alter table public.radar_itens add constraint radar_itens_motivo check (prioridade_motivo is null or length(prioridade_motivo) <= 300);
alter table public.radar_itens drop constraint if exists radar_itens_preco_alvo;
alter table public.radar_itens add constraint radar_itens_preco_alvo check (preco_alvo is null or (preco_alvo > 0 and preco_alvo <= 99999));
alter table public.radar_itens drop constraint if exists radar_itens_categoria;
alter table public.radar_itens add constraint radar_itens_categoria check (categoria is null or length(categoria) <= 60);
alter table public.radar_itens drop constraint if exists radar_itens_medida;   -- valor e unidade andam juntos (g ou ml)
alter table public.radar_itens add constraint radar_itens_medida check ((medida_valor is null and medida_unidade is null)
  or (medida_valor is not null and medida_unidade is not null and medida_valor > 0 and medida_valor <= 1000000 and medida_unidade in ('g', 'ml')));
alter table public.radar_itens drop constraint if exists radar_itens_embalagem;
alter table public.radar_itens add constraint radar_itens_embalagem check (qtd_embalagem is null or qtd_embalagem between 1 and 1000);
alter table public.radar_itens drop constraint if exists radar_itens_identificacao;
alter table public.radar_itens add constraint radar_itens_identificacao check (identificacao in ('ok', 'conferir', 'confirmada'));

-- 2) radar_origens: de onde o produto veio e o resumo do que foi pago (cópia do Radar; a compra original nunca é tocada)
create table if not exists public.radar_origens (
  id                uuid primary key default gen_random_uuid(),
  dono              uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  item_id           uuid not null,
  fonte             text not null default 'central' check (fonte in ('central')),
  chave             text not null check (length(chave) between 3 and 200),   -- identidade do produto na Central (NUCLEO.pcChave do nome, com as junções do dono)
  nome              text not null check (length(btrim(nome)) between 1 and 200),
  categoria         text check (categoria is null or length(categoria) <= 60),
  unidade           text not null default 'un' check (length(unidade) between 1 and 10),   -- unidade principal (kg e un nunca se misturam)
  compras           integer not null default 0 check (compras >= 0),
  primeira_compra   date,
  ultima_compra     date,
  ultimo_preco      numeric(12,2) check (ultimo_preco is null or ultimo_preco >= 0),
  ultimo_local      text check (ultimo_local is null or length(ultimo_local) <= 120),
  menor_preco       numeric(12,2) check (menor_preco is null or menor_preco >= 0),
  menor_data        date,
  maior_preco       numeric(12,2) check (maior_preco is null or maior_preco >= 0),
  preco_medio       numeric(12,2) check (preco_medio is null or preco_medio >= 0),
  media_anteriores  numeric(12,2) check (media_anteriores is null or media_anteriores >= 0),
  gasto_total       numeric(14,2) check (gasto_total is null or gasto_total >= 0),
  intervalo_dias    integer check (intervalo_dias is null or intervalo_dias >= 0),
  sincronizado_em   timestamptz not null default now(),
  criado_em         timestamptz not null default now(),
  unique (id, dono),
  /* sem apagar em cascata: um produto com origem não some por acidente (sair do Radar = removido_em) */
  foreign key (item_id, dono) references public.radar_itens (id, dono)
);
create unique index if not exists radar_origens_chave on public.radar_origens (dono, fonte, chave);
create index if not exists radar_origens_item on public.radar_origens (dono, item_id);

-- 3) radar_relacoes: o dono diz que dois produtos são (ou não são) o mesmo. Só decisão humana; nada aqui é sugestão.
create table if not exists public.radar_relacoes (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  item_a        uuid not null,
  item_b        uuid not null,
  tipo          text not null check (tipo in ('equivalente', 'nao_equivalente')),
  decidido_por  uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em     timestamptz not null default now(),
  constraint radar_relacoes_ordem check (item_a < item_b),
  foreign key (item_a, dono) references public.radar_itens (id, dono) on delete cascade,
  foreign key (item_b, dono) references public.radar_itens (id, dono) on delete cascade
);
create unique index if not exists radar_relacoes_par on public.radar_relacoes (dono, item_a, item_b);

-- 4) RLS da casa + trava "mfa"; nada para anon; privilégios mínimos
do $$
declare t text;
begin
  foreach t in array array['radar_origens', 'radar_relacoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "casa" on public.%I', t);
    execute format('create policy "casa" on public.%I for all to authenticated using (dono = (select public.dono_da_casa())) with check (dono = (select public.dono_da_casa()))', t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
  end loop;
end $$;
grant select, insert, update on public.radar_origens to authenticated;   -- sem delete: o resumo só é atualizado ou religado
grant select, insert, delete on public.radar_relacoes to authenticated;
grant select on public.radar_origens to service_role;                   -- agendamento por prioridade (Entrega 2) só lê

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('radar_origens', true, true, '093', 'Radar de Preços: resumo do que foi pago, copiado da Central pelo site (fonte de entrada, sem tocar nas compras); dono e casa (dono_da_casa); trava "mfa"; o servidor só lê'),
  ('radar_relacoes', true, true, '093', 'Radar de Preços: decisões do dono de que dois produtos são ou não o mesmo; dono e casa (dono_da_casa); trava "mfa"; sem service_role')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';

-- Conferência (só leitura), depois de aplicar:
--   select column_name from information_schema.columns where table_name = 'radar_itens' and column_name in ('prioridade_manual','prioridade_sugerida','preco_alvo','favorito','identificacao','removido_em');   -- 6
--   select tablename, policyname, permissive from pg_policies where tablename in ('radar_origens','radar_relacoes') order by 1, 2;   -- "casa" e "mfa" (RESTRICTIVE) nas duas
--   select table_name, grantee, privilege_type from information_schema.role_table_grants where table_name in ('radar_origens','radar_relacoes') and grantee in ('anon','service_role');   -- só service_role SELECT em radar_origens
