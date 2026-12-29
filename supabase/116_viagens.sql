-- 116 · Viagens (27/12/2026; docs/viagens.md): radar do preço das passagens das viagens da casa, com o histórico, os custos em volta do voo, os avisos e a IA.
-- APLICADA em 27/12/2026 (conferida por leitura). Pode rodar de novo sem erro, mas rode a 118, a 119 e a 120 logo depois (esta desfaz a permissão e a viagens_reservar da 118 e o aviso viagens.checkin da 119). Depende da 002 (dono_da_casa), da 022 (rac_aal_ok), da 050 (seguranca_catalogo), da 087 (limites_modulo_usd), da 106 (notif_permitido) e da 112
-- (notif_tipo_valido e a lista de ações REAIS da IA). O agendamento fica na 117, aplicada só DEPOIS da função viagens publicada (erro registrado: job que chama rotina nova).
-- DECISÕES DO DONO (Grill Me de 27/12/2026): a Fernanda usa o módulo inteiro e recebe os avisos (cada um silencia os seus); preço-alvo avisa a qualquer hora; IA com teto de US$ 5/mês.
-- ACESSO: dono e casa leem e editam viagens e custos; o PREÇO coletado (viagens_precos) e as colunas do servidor em viagens só o service_role escreve; trava "mfa"; nada para anon.
-- O histórico de 12 meses da ANAC é dado público e fica em arquivo no site (dados/voos/), não aqui.
-- Rollback: drop function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer); drop table public.viagens_uso, public.viagens_silencio, public.viagens_custos, public.viagens_precos, public.viagens; drop function public.viagens_guarda(); rodar de novo os blocos de notif_* da 106 e 112 e a lista da 112;
--   update public.ia_config set acoes_reais_casa = ..., acoes_casa = ..., acoes_reais = ... sem viagens.*, limites_modulo_usd = limites_modulo_usd - 'viagens'.
begin;

-- 1) viagens ---------------------------------------------------------------------------------------------------------------
create table if not exists public.viagens (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  criado_por    uuid default auth.uid(),
  titulo        text not null check (length(btrim(titulo)) between 1 and 80),
  origem        text[] not null check (array_to_string(origem, ',', '?') ~ '^[A-Z]{3}(,[A-Z]{3}){0,2}$' and array_ndims(origem) = 1 and cardinality(origem) = length(array_to_string(origem, ',', '?')) / 4 + 1),     -- aeroportos (IATA), até 3: a busca olha todos de uma vez
  destino       text[] not null check (array_to_string(destino, ',', '?') ~ '^[A-Z]{3}(,[A-Z]{3}){0,2}$' and array_ndims(destino) = 1 and cardinality(destino) = length(array_to_string(destino, ',', '?')) / 4 + 1),
  ida           date not null,
  volta         date,
  adultos       smallint not null default 1 check (adultos between 1 and 9),
  criancas      smallint not null default 0 check (criancas between 0 and 8),
  bebes         smallint not null default 0 check (bebes between 0 and 4),          -- no colo
  malas         smallint not null default 1 check (malas between 0 and 10),         -- despachadas
  alvo          numeric(10,2) check (alvo is null or (alvo > 0 and alvo <= 999999)),
  pref          jsonb not null default '{}'::jsonb check (jsonb_typeof(pref) = 'object' and length(pref::text) <= 2000 and jsonb_typeof(coalesce(pref->'cias', '[]'::jsonb)) = 'array'),
  estado        text not null default 'ativa' check (estado in ('ativa', 'pausada', 'comprada', 'arquivada')),
  comprada_em   date,
  preco_pago    numeric(10,2) check (preco_pago is null or (preco_pago > 0 and preco_pago <= 999999)),
  compra_obs    text check (compra_obs is null or length(compra_obs) <= 300),
  -- daqui para baixo só o servidor escreve (sem grant para o site)
  menor_visto   numeric(10,2),
  avisado       jsonb not null default '{}'::jsonb,
  pendente      jsonb,
  parecer       jsonb,
  detalhe       jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint viagens_datas check (volta is null or volta >= ida),
  constraint viagens_colo check (bebes <= adultos),
  constraint viagens_compra check (estado <> 'comprada' or preco_pago is not null),
  unique (id, dono)
);
create index if not exists viagens_dono on public.viagens (dono, estado, ida);

-- mudou o trajeto, a data ou quem viaja: o que o servidor sabia era de outra busca, então recomeça
create or replace function public.viagens_guarda() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  if (new.origem, new.destino, new.ida, new.volta, new.adultos, new.criancas, new.bebes) is distinct from (old.origem, old.destino, old.ida, old.volta, old.adultos, old.criancas, old.bebes) then
    new.menor_visto := null; new.avisado := '{}'::jsonb; new.pendente := null; new.parecer := null; new.detalhe := null;
  end if;
  return new;
end $$;
revoke all on function public.viagens_guarda() from public, anon, authenticated;
drop trigger if exists viagens_guarda on public.viagens;
create trigger viagens_guarda before update on public.viagens for each row execute function public.viagens_guarda();

-- 2) cada consulta de preço, para sempre (o histórico próprio do RAC) ------------------------------------------------------
create table if not exists public.viagens_precos (
  id         uuid primary key default gen_random_uuid(),
  dono       uuid not null references auth.users(id) on delete cascade,
  viagem_id  uuid not null,
  em         timestamptz not null default now(),
  chave      text not null check (length(chave) between 5 and 120),                  -- trajeto, datas e passageiros: mudou, a série é outra
  tipo       text not null check (tipo in ('grupo', 'historico', 'detalhe', 'vizinha')),
  origem     text not null default 'rotina' check (origem in ('rotina', 'manual')),
  ida        date not null,
  volta      date,
  consultas  smallint not null default 1 check (consultas between 0 and 10),          -- quantas buscas do plano gastou (ou pode ter gasto)
  estado     text not null default 'andamento' check (estado in ('andamento', 'ok', 'vazio', 'erro')),
  menor      numeric(10,2) check (menor is null or menor > 0),
  jeito      numeric(10,2) check (jeito is null or jeito > 0),
  aero_de    text check (aero_de is null or aero_de ~ '^[A-Z]{3}$'),                 -- o par do voo mais barato: é ele que se compara com o ano
  aero_para  text check (aero_para is null or aero_para ~ '^[A-Z]{3}$'),
  opcoes     jsonb,
  serie      jsonb,
  erro       text check (erro is null or length(erro) <= 200),
  foreign key (viagem_id, dono) references public.viagens (id, dono) on delete cascade,
  constraint viagens_precos_vazio check (estado = 'ok' or (menor is null and jeito is null))   -- falta de resultado nunca vira preço
);
create index if not exists viagens_precos_serie on public.viagens_precos (viagem_id, em desc);
create index if not exists viagens_precos_dia on public.viagens_precos (dono, em desc);

-- quantas buscas cada dia já gastou: fica fora de viagens_precos porque apagar a viagem apaga as leituras, e o gasto não pode sumir junto
create table if not exists public.viagens_uso (
  dono      uuid not null references auth.users(id) on delete cascade,
  dia       date not null,
  consultas integer not null default 0 check (consultas >= 0),
  primary key (dono, dia)
);
-- a porta única do gasto: confere o teto do dia e a reserva do Radar e já abre a linha, um pedido por vez por dono (dois toques juntos não passam os dois).
-- p_restam = o que a SerpApi disse que resta em p_lida; o que foi aberto depois disso, ou ainda está em andamento, é descontado
create or replace function public.viagens_reservar(p_linha jsonb, p_restam integer, p_lida timestamptz, p_reserva integer, p_teto integer) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare v_dono uuid := (p_linha->>'dono')::uuid; v_dia date := (now() at time zone 'America/Sao_Paulo')::date; v_uso integer; v_abertas integer; v_id uuid;
begin
  if v_dono is null or p_restam is null or p_lida is null or p_reserva is null or p_teto is null then raise exception 'entrada_invalida'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('viagens_reservar', 0));   -- a cota é uma só: a trava vale para todos os donos
  select consultas into v_uso from public.viagens_uso where dono = v_dono and dia = v_dia;
  if coalesce(v_uso, 0) >= p_teto then return jsonb_build_object('erro', 'limite_dia'); end if;
  select count(*) into v_abertas from public.viagens_precos where em >= p_lida or (estado = 'andamento' and em > now() - interval '5 minutes');
  if p_restam - v_abertas - 1 < p_reserva then return jsonb_build_object('erro', 'sem_cota'); end if;
  insert into public.viagens_uso (dono, dia, consultas) values (v_dono, v_dia, 1) on conflict (dono, dia) do update set consultas = public.viagens_uso.consultas + 1;
  insert into public.viagens_precos (dono, viagem_id, chave, tipo, origem, ida, volta, em)
    values (v_dono, (p_linha->>'viagem_id')::uuid, p_linha->>'chave', p_linha->>'tipo', p_linha->>'origem', (p_linha->>'ida')::date, (p_linha->>'volta')::date, clock_timestamp()) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;
revoke all on function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer) from public, anon, authenticated;
grant execute on function public.viagens_reservar(jsonb, integer, timestamptz, integer, integer) to service_role;

-- 3) os custos em volta do voo (estacionamento, ônibus, malas, carro…) -----------------------------------------------------
create table if not exists public.viagens_custos (
  id         uuid primary key default gen_random_uuid(),
  dono       uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  viagem_id  uuid not null,
  criado_por uuid default auth.uid(),
  tipo       text not null check (tipo in ('estacionamento', 'combustivel', 'pedagio', 'onibus', 'uber', 'malas', 'aluguel', 'outro')),
  aero       text check (aero is null or aero ~ '^[A-Z]{3}$'),                        -- vale só para este aeroporto; vazio = para qualquer um
  titulo     text not null check (length(btrim(titulo)) between 1 and 120),
  valor      numeric(10,2) not null check (valor >= 0 and valor <= 99999),            -- total da viagem, já multiplicado
  situacao   text not null default 'informado' check (situacao in ('confirmado', 'cotado', 'informado')),
  escolhido  boolean not null default true,
  url        text check (url is null or (url ~ '^https://' and length(url) <= 500)),
  obs        text check (obs is null or length(obs) <= 300),
  visto_em   date not null default current_date,
  criado_em  timestamptz not null default now(),
  foreign key (viagem_id, dono) references public.viagens (id, dono) on delete cascade
);
create index if not exists viagens_custos_viagem on public.viagens_custos (viagem_id, tipo);

-- 4) quem não quer os avisos de Viagens no próprio celular (linha = silenciado); o dono também tem a Central de Notificações -
create table if not exists public.viagens_silencio (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  desde   timestamptz not null default now()
);

-- 5) RLS, trava "mfa" e grants ---------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['viagens', 'viagens_precos', 'viagens_custos', 'viagens_silencio', 'viagens_uso'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
  end loop;
end $$;
drop policy if exists "casa" on public.viagens;
create policy "casa" on public.viagens for all to authenticated using (dono = (select public.dono_da_casa())) with check (dono = (select public.dono_da_casa()));
drop policy if exists "casa" on public.viagens_precos;
create policy "casa" on public.viagens_precos for select to authenticated using (dono = (select public.dono_da_casa()));
drop policy if exists "casa" on public.viagens_custos;
create policy "casa" on public.viagens_custos for all to authenticated using (dono = (select public.dono_da_casa())) with check (dono = (select public.dono_da_casa()));
drop policy if exists "proprio" on public.viagens_silencio;
create policy "proprio" on public.viagens_silencio for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.viagens, public.viagens_precos, public.viagens_custos, public.viagens_silencio, public.viagens_uso from public, anon, authenticated, service_role;
grant select, delete on public.viagens to authenticated;
grant insert (id, titulo, origem, destino, ida, volta, adultos, criancas, bebes, malas, alvo, pref, estado) on public.viagens to authenticated;
grant update (titulo, origem, destino, ida, volta, adultos, criancas, bebes, malas, alvo, pref, estado, comprada_em, preco_pago, compra_obs) on public.viagens to authenticated;
grant select on public.viagens_precos to authenticated;
grant select, delete on public.viagens_custos to authenticated;
grant insert (id, viagem_id, tipo, aero, titulo, valor, situacao, escolhido, url, obs, visto_em) on public.viagens_custos to authenticated;
grant update (tipo, aero, titulo, valor, situacao, escolhido, url, obs, visto_em) on public.viagens_custos to authenticated;
grant select, insert, delete on public.viagens_silencio to authenticated;
grant select on public.viagens to service_role;
grant update (menor_visto, avisado, pendente, parecer, detalhe) on public.viagens to service_role;
grant select on public.viagens_precos, public.viagens_uso to service_role;   -- abrir uma leitura, só por viagens_reservar
grant update (estado, menor, jeito, aero_de, aero_para, opcoes, serie, erro, consultas) on public.viagens_precos to service_role;

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('viagens', true, true, '116', 'Viagens da casa: trajeto, datas, preferências, alvo e compra; dono e casa editam; menor preço, avisos, parecer e detalhe só o servidor escreve; trava "mfa"'),
  ('viagens_precos', true, true, '116', 'Viagens: cada consulta de preço de passagem, escrita só pelo servidor; dono e casa só leem; trava "mfa"'),
  ('viagens_custos', true, true, '116', 'Viagens: custos em volta do voo informados pelo dono ou pela casa; trava "mfa"'),
  ('viagens_silencio', true, false, '116', 'Viagens: quem silenciou os próprios avisos; cada um só vê e muda a própria linha; trava "mfa"'),
  ('viagens_uso', true, false, '116', 'Viagens: quantas buscas pagas do plano cada dia gastou; só o servidor lê e escreve; trava "mfa"')
on conflict (tabela) do nothing;

-- 6) avisos: a categoria viagens vale para o dono (Central) e para a casa (só o silêncio dela) ------------------------------
create or replace function public.notif_tipo_valido(p_cat text, p_tipo text) returns boolean
  language sql immutable set search_path = '' as $$
  select (p_cat, p_tipo) in (
    ('resumos', 'manha'), ('resumos', 'noite'),
    ('agenda', 'lembrete'), ('casa', 'napper'), ('casa', 'guarda'),
    ('compras', 'precos'), ('compras', 'semana_casa'),
    ('radar', 'alertas'), ('radar', 'oportunidades'),
    ('viagens', 'alvo'), ('viagens', 'preco'),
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
  if p_cat = 'viagens' and exists (select 1 from public.viagens_silencio s where s.user_id = p_uid) then
    return jsonb_build_object('push', false, 'interno', false, 'motivo', 'avisos de Viagens silenciados'); end if;
  select m.dono into v_dono from public.membros m where m.membro = p_uid;
  if found then
    if p_cat = 'viagens' then return jsonb_build_object('push', true, 'interno', false, 'motivo', null); end if;   -- 116: a casa recebe e silencia por conta própria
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

-- 7) IA: três ações novas, dentro de US$ 5 por mês (o parecer é pedido só pela rotina, em nome do dono) ---------------------
alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar', 'saude.dia', 'saude.treino', 'saude.pergunta', 'inbox.resumo', 'inbox.extrair', 'inbox.resposta', 'inbox.prioridade', 'inbox.busca', 'rac.pergunta', 'caixa.identificar', 'viagens.parecer', 'viagens.cotacao', 'viagens.frase']::text[]);
alter table public.ia_config drop constraint if exists ia_config_viagens_parecer_so_dono;
alter table public.ia_config add constraint ia_config_viagens_parecer_so_dono check (not (acoes_reais_casa && array['viagens.parecer']::text[]));
-- só na primeira vez (enquanto não há teto de viagens): rodar de novo não religa o que o dono desligou nem volta o teto
do $$
begin
  if not exists (select 1 from public.ia_config where not limites_modulo_usd ? 'viagens') then return; end if;
  update public.ia_config set acoes_reais = acoes_reais || array(select x from unnest(array['viagens.parecer', 'viagens.cotacao', 'viagens.frase']) x where not x = any (acoes_reais)), atualizado_em = now()
    where modo = 'REAL' and not limites_modulo_usd ? 'viagens';
  update public.ia_config set acoes_reais_casa = acoes_reais_casa || array(select x from unnest(array['viagens.cotacao', 'viagens.frase']) x where not x = any (acoes_reais_casa)),
      acoes_casa = acoes_casa || array(select x from unnest(array['viagens.cotacao', 'viagens.frase']) x where not x = any (acoes_casa)), atualizado_em = now()
    where acoes_reais @> array['viagens.cotacao', 'viagens.frase']::text[] and not limites_modulo_usd ? 'viagens';
  update public.ia_config set limites_modulo_usd = limites_modulo_usd || '{"viagens":5}'::jsonb where not limites_modulo_usd ? 'viagens';
end $$;

commit;
notify pgrst, 'reload schema';

-- Conferência (só leitura), depois de aplicar:
--   select tablename, policyname, permissive, cmd from pg_policies where tablename like 'viagens%' order by 1, 2;
--   select public.notif_tipo_valido('viagens', 'alvo'), (select limites_modulo_usd->'viagens' from public.ia_config), (select acoes_reais_casa from public.ia_config);
