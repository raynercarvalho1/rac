-- 091 · Minhas Finanças (13/12/2026; docs/minhas-financas.md): estrutura própria do centro financeiro pessoal do dono (rota #minhas-financas).
-- status: APLICADA em produção em 13/12/2026 (conector Supabase, apply_migration "091_minhas_financas"; conferida por leitura: 15 tabelas com RLS, 15 "so o dono" + 15 "mfa" restritivas, 0 grants a anon/service_role, 15 linhas no catálogo; Fernanda testada no banco real: 0 linhas, gravação negada).
-- Pode rodar de novo sem erro. Depende da 002 (membros), da 022 (rac_aal_ok) e da 050 (seguranca_catalogo).
--
-- INDEPENDÊNCIA (decisão do dono, 13/12/2026): nenhuma tabela, chave estrangeira, view ou função daqui toca Central de Compras, Central Fiscal,
-- Minha Casa ou as Finanças antigas (#financas, chave contas da pessoal). Tudo tem o prefixo mf_ e nada fora do módulo lê estas tabelas.
-- PRIVACIDADE: SÓ O DONO. Política "so o dono" = dono = auth.uid() E quem está logado não é membro da casa (a Fernanda fica de fora mesmo
-- chamando a API direto) + trava restritiva "mfa" (2ª etapa). Nada para anon. NENHUM privilégio para service_role: as funções de servidor do RAC
-- (resumo da manhã, Monitor, backup semanal, IA) não conseguem ler estes dados nem por engano; a Edge Function minhas-financas grava COMO o dono
-- (com o JWT dele), sob esta mesma RLS.
-- SEM CREDENCIAL: nenhuma coluna guarda senha, token ou chave de API; o provedor de Open Finance é autenticado só no servidor (Secrets da função).
-- VALORES: numeric(14,2), nunca ponto flutuante. Datas de movimento em date (dia de calendário de Brasília); carimbos em timestamptz.
-- ISOLAMENTO POR CONSTRUÇÃO: toda filha referencia a pai por chave composta (id, dono): uma linha nunca aponta para dado de outra pessoa.
begin;

-- 1) Configuração do módulo (uma linha por dono)
create table if not exists public.mf_config (
  dono                uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  alerta_limite_pct   smallint not null default 80 check (alerta_limite_pct between 1 and 100),
  dias_desatualizado  smallint not null default 3 check (dias_desatualizado between 1 and 30),
  sync_auto_horas     smallint not null default 12 check (sync_auto_horas between 0 and 168),   -- 0 = só quando eu pedir
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now()
);

-- 2) Conexões com instituições (um "item" do provedor de Open Finance por instituição). Sem credencial: só o identificador do item.
create table if not exists public.mf_conexoes (
  id                       uuid primary key default gen_random_uuid(),
  dono                     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provedor                 text not null check (provedor ~ '^[a-z][a-z0-9_]{1,31}$'),
  externo_id               text not null check (length(externo_id) between 1 and 128),
  instituicao              text not null check (length(btrim(instituicao)) between 1 and 80),
  instituicao_chave        text not null default 'outra' check (instituicao_chave ~ '^[a-z][a-z0-9_]{1,31}$'),
  instituicao_codigo       text check (instituicao_codigo is null or length(instituicao_codigo) <= 64),
  estado                   text not null default 'ativa'
                           check (estado in ('ativa', 'sincronizando', 'atualizar_consentimento', 'erro', 'desconectada')),
  produtos                 text[] not null default '{}' check (array_length(produtos, 1) is null or array_length(produtos, 1) <= 20),
  consentimento_em         timestamptz,
  consentimento_expira_em  timestamptz,
  ultima_sync_em           timestamptz,
  ultima_sync_ok_em        timestamptz,
  ultimo_erro              text check (ultimo_erro is null or ultimo_erro ~ '^[a-z][a-z0-9_]{1,40}$'),   -- código fechado; nunca o texto do provedor
  falhas_seguidas          integer not null default 0 check (falhas_seguidas >= 0),
  criado_em                timestamptz not null default now(),
  atualizado_em            timestamptz not null default now(),
  desconectada_em          timestamptz,
  constraint mf_conexoes_desconexao check ((estado = 'desconectada') = (desconectada_em is not null)),
  unique (dono, provedor, externo_id),
  unique (id, dono)
);

-- 3) Contas (sincronizadas ou cadastradas por mim)
create table if not exists public.mf_contas (
  id                  uuid primary key default gen_random_uuid(),
  dono                uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conexao_id          uuid,
  origem              text not null default 'manual' check (origem in ('sincronizada', 'manual')),
  externo_id          text check (externo_id is null or length(externo_id) between 1 and 128),
  instituicao         text not null check (length(btrim(instituicao)) between 1 and 80),
  nome                text not null check (length(btrim(nome)) between 1 and 80),
  tipo                text not null default 'corrente' check (tipo in ('corrente', 'poupanca', 'pagamento', 'investimento', 'dinheiro', 'outra')),
  numero_final        text check (numero_final is null or numero_final ~ '^[0-9]{1,4}$'),
  moeda               text not null default 'BRL' check (moeda ~ '^[A-Z]{3}$'),
  saldo               numeric(14,2),
  saldo_disponivel    numeric(14,2),
  saldo_em            timestamptz,
  incluir_patrimonio  boolean not null default true,
  arquivada_em        timestamptz,
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  constraint mf_contas_conexao foreign key (conexao_id, dono) references public.mf_conexoes (id, dono) on delete cascade,
  constraint mf_contas_origem check ((origem = 'sincronizada') = (conexao_id is not null and externo_id is not null)),
  constraint mf_contas_arquivar check (arquivada_em is null or origem = 'manual'),
  unique (dono, conexao_id, externo_id),
  unique (id, dono)
);

-- 4) Cartões de crédito (limite NUNCA entra no patrimônio)
create table if not exists public.mf_cartoes (
  id                  uuid primary key default gen_random_uuid(),
  dono                uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conexao_id          uuid,
  origem              text not null default 'manual' check (origem in ('sincronizada', 'manual')),
  externo_id          text check (externo_id is null or length(externo_id) between 1 and 128),
  instituicao         text not null check (length(btrim(instituicao)) between 1 and 80),
  nome                text not null check (length(btrim(nome)) between 1 and 80),
  bandeira            text check (bandeira is null or length(bandeira) <= 30),
  titular             text check (titular is null or length(titular) <= 80),
  tipo_titular        text check (tipo_titular is null or tipo_titular in ('titular', 'adicional')),
  principal_id        uuid,
  numero_final        text check (numero_final is null or numero_final ~ '^[0-9]{4}$'),
  limite_total        numeric(14,2) check (limite_total is null or limite_total >= 0),
  limite_disponivel   numeric(14,2),
  limite_utilizado    numeric(14,2),
  dia_fechamento      smallint check (dia_fechamento is null or dia_fechamento between 1 and 31),
  dia_vencimento      smallint check (dia_vencimento is null or dia_vencimento between 1 and 31),
  saldo_em            timestamptz,
  arquivado_em        timestamptz,
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  constraint mf_cartoes_conexao foreign key (conexao_id, dono) references public.mf_conexoes (id, dono) on delete cascade,
  constraint mf_cartoes_origem check ((origem = 'sincronizada') = (conexao_id is not null and externo_id is not null)),
  constraint mf_cartoes_arquivar check (arquivado_em is null or origem = 'manual'),
  constraint mf_cartoes_principal check (principal_id is null or principal_id <> id),
  unique (dono, conexao_id, externo_id),
  unique (id, dono)
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'mf_cartoes_principal_fk') then
    alter table public.mf_cartoes add constraint mf_cartoes_principal_fk foreign key (principal_id, dono) references public.mf_cartoes (id, dono) on delete set null (principal_id);
  end if;
end $$;

-- 5) Faturas (uma por cartão e mês de vencimento). O que está "em aberto" e "paga" é calculado (NUCLEO.mfFatura), nunca gravado.
create table if not exists public.mf_faturas (
  id                  uuid primary key default gen_random_uuid(),
  dono                uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cartao_id           uuid not null,
  origem              text not null default 'manual' check (origem in ('sincronizada', 'manual')),
  externo_id          text check (externo_id is null or length(externo_id) between 1 and 128),
  referencia          date not null check (extract(day from referencia) = 1),   -- mês do vencimento (dia 1)
  fechamento          date,
  vencimento          date not null,
  valor_total         numeric(14,2) not null check (valor_total >= 0),
  valor_minimo        numeric(14,2) check (valor_minimo is null or valor_minimo >= 0),
  encargos            numeric(14,2) check (encargos is null or encargos >= 0),
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  constraint mf_faturas_cartao foreign key (cartao_id, dono) references public.mf_cartoes (id, dono) on delete cascade,
  constraint mf_faturas_datas check (fechamento is null or fechamento <= vencimento),
  constraint mf_faturas_referencia check (referencia = date_trunc('month', vencimento)::date),
  unique (cartao_id, referencia),
  unique (id, dono)
);
create unique index if not exists mf_faturas_externo on public.mf_faturas (dono, cartao_id, externo_id) where externo_id is not null;

-- 6) Transações (extrato unificado de contas e cartões; sincronizadas, manuais ou importadas de arquivo OFX/CSV)
create table if not exists public.mf_transacoes (
  id                    uuid primary key default gen_random_uuid(),
  dono                  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conta_id              uuid,
  cartao_id             uuid,
  fatura_id             uuid,
  origem                text not null default 'manual' check (origem in ('sincronizada', 'manual', 'importada')),
  externo_id            text check (externo_id is null or length(externo_id) between 1 and 128),
  provedor_ref          text check (provedor_ref is null or length(provedor_ref) <= 128),   -- id da instituição (Open Finance): reconcilia ao reconectar
  chave_natural         text check (chave_natural is null or length(chave_natural) <= 300),  -- data|centavos|sentido|descrição|ordem: dedup de importação e de troca de item
  data                  date not null,
  data_compra           date,
  descricao             text not null check (length(btrim(descricao)) between 1 and 200),
  descricao_original    text check (descricao_original is null or length(descricao_original) <= 300),
  valor                 numeric(14,2) not null check (valor > 0),
  sentido               text not null check (sentido in ('entrada', 'saida')),
  situacao              text not null default 'efetivada' check (situacao in ('pendente', 'efetivada')),
  categoria             text not null default 'outros' check (categoria in ('alimentacao', 'mercado', 'moradia', 'transporte', 'saude', 'educacao', 'lazer',
                          'assinaturas', 'compras', 'servicos', 'impostos', 'transferencias', 'salario', 'rendimentos', 'adiantamentos', 'reembolsos', 'receitas_extras', 'outros')),
  categoria_manual      boolean not null default false,   -- eu escolhi: a sincronização nunca sobrescreve
  provedor_categoria    text check (provedor_categoria is null or length(provedor_categoria) <= 80),
  natureza              text check (natureza is null or natureza in ('normal', 'transferencia', 'pagamento_fatura', 'estorno')),   -- null = automático (NUCLEO.mfClassificar)
  transferencia_par     uuid,
  parcela_numero        smallint check (parcela_numero is null or parcela_numero between 1 and 99),
  parcela_total         smallint check (parcela_total is null or parcela_total between 1 and 99),
  tipo_despesa          text check (tipo_despesa is null or tipo_despesa in ('fixa', 'variavel')),
  recorrente            boolean not null default false,
  marcada               boolean not null default false,
  observacao            text check (observacao is null or length(observacao) <= 500),
  apagada_em            timestamptz,   -- exclusão lógica (pendente que a instituição substituiu, ou eu apaguei)
  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now(),
  constraint mf_transacoes_conta foreign key (conta_id, dono) references public.mf_contas (id, dono) on delete cascade,
  constraint mf_transacoes_cartao foreign key (cartao_id, dono) references public.mf_cartoes (id, dono) on delete cascade,
  constraint mf_transacoes_fatura foreign key (fatura_id, dono) references public.mf_faturas (id, dono) on delete set null (fatura_id),
  constraint mf_transacoes_par foreign key (transferencia_par, dono) references public.mf_transacoes (id, dono) on delete set null (transferencia_par),
  constraint mf_transacoes_onde check (num_nonnulls(conta_id, cartao_id) <= 1),
  constraint mf_transacoes_fatura_cartao check (fatura_id is null or cartao_id is not null),
  constraint mf_transacoes_parcela check ((parcela_numero is null) = (parcela_total is null) and (parcela_numero is null or parcela_numero <= parcela_total)),
  constraint mf_transacoes_sincronizada check (origem <> 'sincronizada' or externo_id is not null),
  unique (id, dono)
);
create unique index if not exists mf_transacoes_externo on public.mf_transacoes (dono, origem, externo_id) where externo_id is not null;
create unique index if not exists mf_transacoes_importacao on public.mf_transacoes (dono, coalesce(conta_id, cartao_id), chave_natural) where origem = 'importada';
create index if not exists mf_transacoes_data on public.mf_transacoes (dono, data desc) where apagada_em is null;
create index if not exists mf_transacoes_conta on public.mf_transacoes (conta_id, data desc) where conta_id is not null;
create index if not exists mf_transacoes_cartao on public.mf_transacoes (cartao_id, data desc) where cartao_id is not null;
create index if not exists mf_transacoes_fatura on public.mf_transacoes (fatura_id) where fatura_id is not null;

-- 7) Pagamentos de fatura registrados por mim (os sincronizados são as transações de pagamento do cartão; NUCLEO.mfFatura não soma os dois)
create table if not exists public.mf_pagamentos_fatura (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fatura_id     uuid not null,
  valor         numeric(14,2) not null check (valor > 0),
  data          date not null,
  conta_id      uuid,
  observacao    text check (observacao is null or length(observacao) <= 300),
  criado_em     timestamptz not null default now(),
  constraint mf_pag_fatura foreign key (fatura_id, dono) references public.mf_faturas (id, dono) on delete cascade,
  constraint mf_pag_conta foreign key (conta_id, dono) references public.mf_contas (id, dono) on delete set null (conta_id),
  unique (fatura_id, data, valor),   -- o mesmo pagamento não entra duas vezes
  unique (id, dono)
);

-- 8) Histórico de saldo (um ponto por conta e dia; a sincronização e a edição do saldo manual gravam)
create table if not exists public.mf_saldos (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conta_id    uuid not null,
  data        date not null,
  saldo       numeric(14,2) not null,
  constraint mf_saldos_conta foreign key (conta_id, dono) references public.mf_contas (id, dono) on delete cascade,
  unique (conta_id, data)
);

-- 9) Orçamento mensal por categoria (mes null = vale para todos os meses; um mês específico prevalece)
create table if not exists public.mf_orcamentos (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  categoria   text not null check (categoria ~ '^[a-z_]{2,30}$'),
  mes         date check (mes is null or extract(day from mes) = 1),
  limite      numeric(14,2) not null check (limite > 0),
  criado_em   timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique nulls not distinct (dono, categoria, mes)
);

-- 10) Compromissos (contas a pagar e a receber, assinaturas, recorrências). Faturas de cartão NÃO entram aqui: aparecem sozinhas.
create table if not exists public.mf_compromissos (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo          text not null check (tipo in ('pagar', 'receber')),
  descricao     text not null check (length(btrim(descricao)) between 1 and 120),
  categoria     text not null default 'outros' check (categoria ~ '^[a-z_]{2,30}$'),
  valor         numeric(14,2) not null check (valor > 0),
  estimado      boolean not null default false,
  vencimento    date not null,                    -- primeira ocorrência
  recorrencia   text not null default 'unica' check (recorrencia in ('unica', 'semanal', 'mensal', 'anual')),
  termina_em    date,
  assinatura    boolean not null default false,
  conta_id      uuid,
  ativo         boolean not null default true,
  observacao    text check (observacao is null or length(observacao) <= 300),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint mf_comp_conta foreign key (conta_id, dono) references public.mf_contas (id, dono) on delete set null (conta_id),
  constraint mf_comp_fim check (termina_em is null or termina_em >= vencimento),
  unique (id, dono)
);
-- baixa de uma ocorrência (paga ou recebida); com transacao_id, a ocorrência é a própria transação do extrato (não conta duas vezes)
create table if not exists public.mf_compromisso_baixas (
  id              uuid primary key default gen_random_uuid(),
  dono            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  compromisso_id  uuid not null,
  competencia     date not null,
  baixado_em      date not null,
  valor           numeric(14,2) not null check (valor > 0),
  transacao_id    uuid,
  constraint mf_baixa_comp foreign key (compromisso_id, dono) references public.mf_compromissos (id, dono) on delete cascade,
  constraint mf_baixa_trans foreign key (transacao_id, dono) references public.mf_transacoes (id, dono) on delete set null (transacao_id),
  unique (compromisso_id, competencia)
);

-- 11) Metas de economia
create table if not exists public.mf_metas (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome          text not null check (length(btrim(nome)) between 1 and 80),
  valor_alvo    numeric(14,2) not null check (valor_alvo > 0),
  valor_atual   numeric(14,2) not null default 0 check (valor_atual >= 0),
  prazo         date,
  conta_id      uuid,                              -- com conta, o progresso é o saldo dela
  concluida_em  timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint mf_meta_conta foreign key (conta_id, dono) references public.mf_contas (id, dono) on delete set null (conta_id)
);

-- 12) Regras de categoria (texto da descrição → categoria), criadas quando eu corrijo uma categoria e peço "sempre assim"
create table if not exists public.mf_regras (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  padrao      text not null check (padrao = lower(padrao) and length(btrim(padrao)) between 3 and 80),
  categoria   text not null check (categoria ~ '^[a-z_]{2,30}$'),
  criado_em   timestamptz not null default now(),
  unique (dono, padrao)
);

-- 13) Histórico de sincronizações. Uma só "rodando" por conexão (controle de concorrência no banco); sem dado bancário: só contagens e código de erro.
create table if not exists public.mf_sincronizacoes (
  id                      uuid primary key default gen_random_uuid(),
  dono                    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conexao_id              uuid not null,
  gatilho                 text not null default 'manual' check (gatilho in ('manual', 'conexao', 'automatica')),
  situacao                text not null default 'rodando' check (situacao in ('rodando', 'ok', 'parcial', 'erro')),
  iniciada_em             timestamptz not null default now(),
  terminada_em            timestamptz,
  contas                  integer not null default 0 check (contas >= 0),
  cartoes                 integer not null default 0 check (cartoes >= 0),
  faturas                 integer not null default 0 check (faturas >= 0),
  transacoes_novas        integer not null default 0 check (transacoes_novas >= 0),
  transacoes_atualizadas  integer not null default 0 check (transacoes_atualizadas >= 0),
  transacoes_removidas    integer not null default 0 check (transacoes_removidas >= 0),
  erro                    text check (erro is null or erro ~ '^[a-z][a-z0-9_]{1,40}$'),
  constraint mf_sinc_conexao foreign key (conexao_id, dono) references public.mf_conexoes (id, dono) on delete cascade,
  constraint mf_sinc_fim check ((situacao = 'rodando') = (terminada_em is null))
);
create unique index if not exists mf_sinc_uma_rodando on public.mf_sincronizacoes (conexao_id) where situacao = 'rodando';
create index if not exists mf_sinc_recentes on public.mf_sincronizacoes (dono, iniciada_em desc);

-- 14) Histórico de alterações relevantes (gatilho; só leitura e limpeza pelo dono, nunca gravação direta)
create table if not exists public.mf_alteracoes (
  id          uuid primary key default gen_random_uuid(),
  dono        uuid not null references auth.users(id) on delete cascade,
  tabela      text not null check (tabela ~ '^mf_[a-z_]{2,40}$'),
  registro_id uuid not null,
  acao        text not null check (acao in ('update', 'delete')),
  campos      jsonb not null default '{}'::jsonb,
  em          timestamptz not null default now()
);
create index if not exists mf_alteracoes_registro on public.mf_alteracoes (dono, registro_id, em desc);

-- carimbo de atualização e campos que não mudam depois de criados (dono, origem, identificador externo)
create or replace function public.mf_atualizado() returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now(); new.dono := old.dono; new.criado_em := old.criado_em;
  return new;
end $$;
revoke all on function public.mf_atualizado() from public, anon, authenticated;

-- registra o que mudou nos campos que importam (de → para); delete guarda só o fato (sem conteúdo)
create or replace function public.mf_registrar_alteracao() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  vigiados text[] := array['categoria', 'natureza', 'valor', 'data', 'descricao', 'observacao', 'situacao', 'saldo', 'limite_total', 'limite', 'valor_total',
                           'vencimento', 'dia_fechamento', 'dia_vencimento', 'arquivada_em', 'arquivado_em', 'ativo', 'apagada_em', 'nome', 'valor_alvo'];
  v_old jsonb; v_new jsonb; mud jsonb := '{}'::jsonb; c text;
begin
  v_old := to_jsonb(old);
  if tg_op = 'DELETE' then
    -- apagar é apagar: o histórico guarda só que o registro saiu, sem o conteúdo; o que veio da sincronização (desconectar e apagar) nem isso
    if coalesce(v_old->>'origem', '') <> 'sincronizada' then
      insert into public.mf_alteracoes (dono, tabela, registro_id, acao, campos) values (old.dono, tg_table_name, old.id, 'delete', '{}'::jsonb);
    end if;
    return old;
  end if;
  v_new := to_jsonb(new);
  foreach c in array vigiados loop
    if v_old ? c and (v_old->c) is distinct from (v_new->c) then mud := mud || jsonb_build_object(c, jsonb_build_object('de', v_old->c, 'para', v_new->c)); end if;
  end loop;
  if mud <> '{}'::jsonb then
    insert into public.mf_alteracoes (dono, tabela, registro_id, acao, campos) values (new.dono, tg_table_name, new.id, 'update', mud);
  end if;
  return new;
end $$;
revoke all on function public.mf_registrar_alteracao() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['mf_config', 'mf_conexoes', 'mf_contas', 'mf_cartoes', 'mf_faturas', 'mf_transacoes', 'mf_orcamentos', 'mf_compromissos', 'mf_metas'] loop
    execute format('drop trigger if exists mf_atualizado on public.%I', t);
    execute format('create trigger mf_atualizado before update on public.%I for each row execute function public.mf_atualizado()', t);
  end loop;
  foreach t in array array['mf_contas', 'mf_cartoes', 'mf_faturas', 'mf_transacoes', 'mf_pagamentos_fatura', 'mf_orcamentos', 'mf_compromissos', 'mf_metas'] loop
    execute format('drop trigger if exists mf_alteracao on public.%I', t);
    execute format('create trigger mf_alteracao after update or delete on public.%I for each row execute function public.mf_registrar_alteracao()', t);
  end loop;
end $$;

-- RLS: só o dono (fora quem é membro da casa) + 2ª etapa; nada para anon nem para service_role
do $$
declare t text;
begin
  foreach t in array array['mf_config', 'mf_conexoes', 'mf_contas', 'mf_cartoes', 'mf_faturas', 'mf_transacoes', 'mf_pagamentos_fatura', 'mf_saldos', 'mf_orcamentos', 'mf_compromissos', 'mf_compromisso_baixas', 'mf_metas', 'mf_regras', 'mf_sincronizacoes', 'mf_alteracoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "so o dono" on public.%I', t);
    execute format($p$create policy "so o dono" on public.%I for all to authenticated
      using (dono = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))
      with check (dono = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))$p$, t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
  end loop;
end $$;
grant select, insert, update, delete on public.mf_config, public.mf_conexoes, public.mf_contas, public.mf_cartoes, public.mf_faturas, public.mf_transacoes,
  public.mf_pagamentos_fatura, public.mf_saldos, public.mf_orcamentos, public.mf_compromissos, public.mf_compromisso_baixas, public.mf_metas, public.mf_regras,
  public.mf_sincronizacoes to authenticated;
grant select, delete on public.mf_alteracoes to authenticated;   -- o histórico só nasce pelo gatilho

-- Catálogo da auditoria (050)
insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('mf_config', true, true, '091', 'Minhas Finanças: preferências do módulo; só o dono (membro da casa fora); trava "mfa"; sem service_role'),
  ('mf_conexoes', true, true, '091', 'Minhas Finanças: conexões de Open Finance (só o id do item; nenhuma credencial); só o dono; sem service_role'),
  ('mf_contas', true, true, '091', 'Minhas Finanças: contas e saldos; só o dono; sem service_role'),
  ('mf_cartoes', true, true, '091', 'Minhas Finanças: cartões e limites; só o dono; sem service_role'),
  ('mf_faturas', true, true, '091', 'Minhas Finanças: faturas de cartão; só o dono; sem service_role'),
  ('mf_transacoes', true, true, '091', 'Minhas Finanças: extrato unificado; só o dono; sem service_role'),
  ('mf_pagamentos_fatura', true, true, '091', 'Minhas Finanças: pagamentos de fatura registrados à mão; só o dono'),
  ('mf_saldos', true, true, '091', 'Minhas Finanças: histórico de saldo por conta; só o dono'),
  ('mf_orcamentos', true, true, '091', 'Minhas Finanças: orçamento mensal por categoria; só o dono'),
  ('mf_compromissos', true, true, '091', 'Minhas Finanças: contas a pagar e a receber, assinaturas; só o dono'),
  ('mf_compromisso_baixas', true, true, '091', 'Minhas Finanças: baixas de compromissos; só o dono'),
  ('mf_metas', true, true, '091', 'Minhas Finanças: metas de economia; só o dono'),
  ('mf_regras', true, true, '091', 'Minhas Finanças: regras de categoria; só o dono'),
  ('mf_sincronizacoes', true, true, '091', 'Minhas Finanças: histórico de sincronização (contagens e código de erro, sem dado bancário); só o dono'),
  ('mf_alteracoes', true, true, '091', 'Minhas Finanças: histórico de alterações (gatilho security definer); só o dono lê e apaga')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';

-- Conferência depois de aplicar (leitura):
--   select tablename, policyname, permissive from pg_policies where tablename like 'mf\_%' order by 1, 2;   -- 30 linhas: "so o dono" e "mfa" (RESTRICTIVE) em cada uma das 15
--   select table_name, grantee from information_schema.role_table_grants where table_name like 'mf\_%' and grantee in ('anon', 'service_role');   -- nenhuma
