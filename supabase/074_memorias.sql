-- 074 · APLICADA EM PRODUÇÃO em 02/12/2026 (migration 20261202181041; conferida por leitura: 5 tabelas com RLS e trava "mfa", 14 políticas, 0 grants para anon, o site sem escrita em arquivos, funções de envio só do servidor, 5 linhas no catálogo). RAC Memórias, entrega 1; docs/planejamento/23-rac-memorias.md e 23-rac-memorias-plano.md.
-- Aditiva: 5 tabelas novas e funções novas; NENHUMA tabela, política ou linha existente muda. Pode rodar de novo sem erro.
-- Requer a 002 (membros), a 022 (rac_aal_ok), a 050 (seguranca_catalogo), a 070 (espacos, rac_pode_no_espaco) e a 073 (lugares). Não depende da 061 (reservada, SEFAZ).
--
-- O que cria:
--   1. public.arquivos         camada COMPARTILHADA de arquivos no Cloudflare R2 (hoje só o módulo "memorias"). O objeto fica em <espaco>/<id>/original.<ext> (derivados mini.jpg, leve.jpg ou capa.jpg).
--                              O site só LÊ esta tabela; quem cria, conclui e apaga é a função rac-arquivos, pelas funções arq_* abaixo (só service_role/postgres executam).
--   2. public.mem_momentos     o acontecimento: título, descrição, data, lugar (073, do mesmo espaço e nunca casa/trabalho), cidade/estado/país, pessoas, "mostrar no mapa" (padrão falso).
--   3. public.mem_midias       a foto ou o vídeo na Memórias (1:1 com arquivos): momento, favorito compartilhado, legenda, pessoas. Criada só ao concluir o envio.
--   4. public.mem_albuns e public.mem_album_itens   coleções; um arquivo em vários álbuns sem duplicar objeto.
-- Permissão (o banco decide; a tela só esconde): tudo por espaço (070). Ler = rac_pode_no_espaco(espaço, 'ler'); escrever, excluir e restaurar = 'editar'. A Fernanda é editora do espaço Casa pela regra
--   viva de public.membros, então vê e mexe nas Memórias SEM abrir nenhum outro dado pessoal. Nada para anon; trava restritiva "mfa" (022); catálogo da auditoria (050).
-- Lixeira: arq_lixeira marca/desmarca (os dois editores); a exclusão definitiva só acontece na função (apaga no R2 e depois a linha).
-- Rollback: drop table public.mem_album_itens, public.mem_albuns, public.mem_midias, public.mem_momentos, public.arquivos cascade; drop das funções mem_*/arq_* desta migration; delete do catálogo (origem '074').
begin;

-- 1) arquivos ------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.arquivos (
  id            uuid primary key default gen_random_uuid(),
  espaco_id     uuid not null references public.espacos(id) on delete restrict,
  criado_por    uuid not null references auth.users(id) on delete cascade,
  modulo        text not null check (modulo in ('memorias')),
  ext           text not null check (ext ~ '^[a-z0-9]{1,8}$'),
  tipo          text not null check (tipo ~ '^(image|video)/[a-z0-9.+-]{1,60}$'),
  tamanho       bigint not null check (tamanho > 0 and tamanho <= 21474836480),
  hash          text not null check (hash ~ '^[0-9a-f]{64}$'),
  largura       integer check (largura between 1 and 100000),
  altura        integer check (altura between 1 and 100000),
  duracao       numeric(10, 2) check (duracao between 0 and 86400),
  capturado_em  timestamp,                                            -- hora local da captura (EXIF ou arquivo), sem fuso: é a hora do relógio de quem fotografou
  origem_data   text not null default 'arquivo' check (origem_data in ('exif', 'arquivo', 'manual')),
  estado        text not null default 'enviando' check (estado in ('enviando', 'pronto')),
  upload_id     text check (length(upload_id) <= 1024),
  criado_em     timestamptz not null default now(),
  concluido_em  timestamptz,
  excluido_em   timestamptz,
  excluido_por  uuid references auth.users(id) on delete set null,
  constraint arquivos_id_espaco unique (id, espaco_id),
  constraint arquivos_pronto_coerente check ((estado = 'pronto') = (concluido_em is not null))
);
create index if not exists arquivos_espaco on public.arquivos (espaco_id, estado, capturado_em desc);
create index if not exists arquivos_hash on public.arquivos (espaco_id, hash, tamanho);

-- 2) momentos -------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.mem_momentos (
  id              uuid primary key default gen_random_uuid(),
  espaco_id       uuid not null references public.espacos(id) on delete restrict,
  criado_por      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo          text not null check (length(btrim(titulo)) between 1 and 160),
  descricao       text not null default '' check (length(descricao) <= 4000),
  data            date,
  data_fim        date,
  lugar_id        uuid references public.lugares(id) on delete set null,
  cidade          text check (length(cidade) <= 80),
  estado          text check (length(estado) <= 80),
  pais            text check (length(pais) <= 80),
  mostrar_no_mapa boolean not null default false,
  pessoas         text[] not null default '{}' check (cardinality(pessoas) <= 20),
  capa_arquivo_id uuid,
  favorito        boolean not null default false,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  constraint mem_momentos_id_espaco unique (id, espaco_id),
  constraint mem_momentos_periodo check (data_fim is null or (data is not null and data_fim >= data)),
  constraint mem_momentos_capa foreign key (capa_arquivo_id, espaco_id) references public.arquivos(id, espaco_id) on delete set null (capa_arquivo_id)
);
create index if not exists mem_momentos_espaco on public.mem_momentos (espaco_id, data desc);

-- 3) mídias (1:1 com arquivos) ----------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.mem_midias (
  arquivo_id    uuid primary key,
  espaco_id     uuid not null,
  momento_id    uuid,
  favorito      boolean not null default false,
  legenda       text not null default '' check (length(legenda) <= 2000),
  pessoas       text[] not null default '{}' check (cardinality(pessoas) <= 20),
  atualizado_em timestamptz not null default now(),
  constraint mem_midias_arquivo foreign key (arquivo_id, espaco_id) references public.arquivos(id, espaco_id) on delete cascade,
  constraint mem_midias_momento foreign key (momento_id, espaco_id) references public.mem_momentos(id, espaco_id) on delete set null (momento_id)
);
create index if not exists mem_midias_momento on public.mem_midias (momento_id);

-- 4) álbuns ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.mem_albuns (
  id              uuid primary key default gen_random_uuid(),
  espaco_id       uuid not null references public.espacos(id) on delete restrict,
  criado_por      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome            text not null check (length(btrim(nome)) between 1 and 80),
  descricao       text not null default '' check (length(descricao) <= 1000),
  capa_arquivo_id uuid,
  ordem           integer not null default 0,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  constraint mem_albuns_id_espaco unique (id, espaco_id),
  constraint mem_albuns_capa foreign key (capa_arquivo_id, espaco_id) references public.arquivos(id, espaco_id) on delete set null (capa_arquivo_id)
);
create table if not exists public.mem_album_itens (
  album_id   uuid not null,
  arquivo_id uuid not null,
  espaco_id  uuid not null,
  ordem      integer not null default 0,
  primary key (album_id, arquivo_id),
  constraint mem_album_itens_album foreign key (album_id, espaco_id) references public.mem_albuns(id, espaco_id) on delete cascade,
  constraint mem_album_itens_arquivo foreign key (arquivo_id, espaco_id) references public.arquivos(id, espaco_id) on delete cascade
);
create index if not exists mem_album_itens_arquivo on public.mem_album_itens (arquivo_id);

-- 5) guardas: espaço e autor nunca mudam; atualizado_em é do servidor; o lugar do momento é do mesmo espaço e nunca casa/trabalho (que são privados do autor, 073) --------------
create or replace function public.mem_guarda() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.espaco_id is distinct from old.espaco_id then raise exception 'espaco_imutavel' using errcode = '42501'; end if;
    if tg_table_name in ('mem_momentos', 'mem_albuns') then   -- (aninhado: mem_midias não tem criado_por)
      if new.criado_por is distinct from old.criado_por or new.criado_em is distinct from old.criado_em then raise exception 'autor_imutavel' using errcode = '42501'; end if;
    end if;
  end if;
  if tg_table_name <> 'mem_album_itens' then new.atualizado_em := now(); end if;
  return new;
end $$;
revoke all on function public.mem_guarda() from public, anon;

create or replace function public.mem_lugar_ok() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.lugar_id is not null and not exists (select 1 from public.lugares l where l.id = new.lugar_id and l.espaco_id = new.espaco_id and l.tipo not in ('casa', 'trabalho')) then
    raise exception 'lugar_invalido' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.mem_lugar_ok() from public, anon;

drop trigger if exists mem_guarda on public.mem_momentos;
create trigger mem_guarda before update on public.mem_momentos for each row execute function public.mem_guarda();
drop trigger if exists mem_guarda on public.mem_midias;
create trigger mem_guarda before update on public.mem_midias for each row execute function public.mem_guarda();
drop trigger if exists mem_guarda on public.mem_albuns;
create trigger mem_guarda before update on public.mem_albuns for each row execute function public.mem_guarda();
drop trigger if exists mem_lugar_ok on public.mem_momentos;
create trigger mem_lugar_ok before insert or update of lugar_id, espaco_id on public.mem_momentos for each row execute function public.mem_lugar_ok();

-- 6) RLS, privilégios e a trava "mfa" ------------------------------------------------------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['arquivos', 'mem_momentos', 'mem_midias', 'mem_albuns', 'mem_album_itens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('drop policy if exists "memorias ler" on public.%I', t);
  end loop;
  foreach t in array array['mem_momentos', 'mem_midias', 'mem_albuns', 'mem_album_itens'] loop
    execute format('create policy "memorias ler" on public.%I for select to authenticated using (public.rac_pode_no_espaco(espaco_id, ''ler''))', t);
    execute format('drop policy if exists "memorias editar" on public.%I', t);
    execute format('create policy "memorias editar" on public.%I for all to authenticated using (public.rac_pode_no_espaco(espaco_id, ''editar'')) with check (public.rac_pode_no_espaco(espaco_id, ''editar''))', t);
  end loop;
end $$;
-- arquivos: só leitura; quem envia vê o próprio envio em andamento, os outros só o que está pronto
create policy "memorias ler" on public.arquivos for select to authenticated
  using (public.rac_pode_no_espaco(espaco_id, 'ler') and (estado = 'pronto' or criado_por = (select auth.uid())));

grant select on public.arquivos to authenticated;
grant select, insert, update, delete on public.mem_momentos, public.mem_albuns, public.mem_album_itens to authenticated;
grant select on public.mem_midias to authenticated;
grant update (momento_id, favorito, legenda, pessoas) on public.mem_midias to authenticated;

-- 7) funções -------------------------------------------------------------------------------------------------------------------------------------------------------------------
-- o espaço Casa de quem chama: o do dono ou o da casa a que pertence (membros); null se não há
create or replace function public.mem_espaco_casa() returns uuid
  language sql stable security definer set search_path = '' as $$
  select e.id from public.espacos e
  where e.casa_de is not null and (e.casa_de = (select auth.uid()) or exists (select 1 from public.membros m where m.membro = (select auth.uid()) and m.dono = e.casa_de))
  order by (e.casa_de = (select auth.uid())) desc limit 1
$$;
revoke all on function public.mem_espaco_casa() from public, anon;
grant execute on function public.mem_espaco_casa() to authenticated;

-- conferência comum das funções de arquivo: login, 2ª etapa e o papel no espaço
create or replace function public.arq_exigir(p_espaco uuid, p_nivel text) returns uuid
  language plpgsql stable security definer set search_path = '' as $$
declare u uuid := (select auth.uid());
begin
  if u is null then raise exception 'nao_autenticado' using errcode = '42501'; end if;
  if not public.rac_aal_ok() then raise exception 'mfa_exigida' using errcode = '42501'; end if;
  if p_espaco is null or not public.rac_pode_no_espaco(p_espaco, p_nivel) then raise exception 'sem_permissao' using errcode = '42501'; end if;
  return u;
end $$;

-- inicia um envio. Mesmo hash e tamanho já pronto no espaço = devolve o existente (não sobe de novo). Envio do mesmo usuário ainda em andamento = devolve-o para retomar.
create or replace function public.arq_iniciar(p_espaco uuid, p_modulo text, p_ext text, p_tipo text, p_tamanho bigint, p_hash text, p_capturado timestamp, p_origem text,
  p_largura integer, p_altura integer, p_duracao numeric) returns table (id uuid, existente boolean, upload_id text)
  language plpgsql security definer set search_path = '' as $$
declare u uuid := public.arq_exigir(p_espaco, 'editar'); a record;
begin
  select x.id, x.estado, x.upload_id, x.criado_por into a from public.arquivos x
    where x.espaco_id = p_espaco and x.hash = lower(p_hash) and x.tamanho = p_tamanho and x.excluido_em is null and (x.estado = 'pronto' or x.criado_por = u)
    order by (x.estado = 'pronto') desc, x.criado_em desc limit 1;
  if found then return query select a.id, a.estado = 'pronto', a.upload_id; return; end if;
  return query insert into public.arquivos (espaco_id, criado_por, modulo, ext, tipo, tamanho, hash, capturado_em, origem_data, largura, altura, duracao)
    values (p_espaco, u, p_modulo, lower(p_ext), lower(p_tipo), p_tamanho, lower(p_hash), p_capturado, coalesce(p_origem, 'arquivo'), p_largura, p_altura, p_duracao)
    returning arquivos.id, false, arquivos.upload_id;
end $$;

-- lê o que a função precisa para montar as chaves do R2 (só o que quem chama pode ler)
create or replace function public.arq_obter(p_ids uuid[]) returns table (id uuid, espaco_id uuid, ext text, tipo text, tamanho bigint, estado text, upload_id text, excluido boolean, criado_por uuid)
  language plpgsql stable security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'nao_autenticado' using errcode = '42501'; end if;
  if not public.rac_aal_ok() then raise exception 'mfa_exigida' using errcode = '42501'; end if;
  return query select a.id, a.espaco_id, a.ext, a.tipo, a.tamanho, a.estado, a.upload_id, a.excluido_em is not null, a.criado_por from public.arquivos a
    where a.id = any (p_ids) and public.rac_pode_no_espaco(a.espaco_id, 'ler') and (a.estado = 'pronto' or a.criado_por = (select auth.uid()));
end $$;

create or replace function public.arq_upload(p_id uuid, p_upload_id text) returns void
  language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  select * into a from public.arquivos where id = p_id;
  if not found then raise exception 'nao_encontrado' using errcode = 'P0002'; end if;
  if public.arq_exigir(a.espaco_id, 'editar') <> a.criado_por or a.estado <> 'enviando' then raise exception 'sem_permissao' using errcode = '42501'; end if;
  update public.arquivos set upload_id = p_upload_id where id = p_id;
end $$;

-- conclui: marca pronto e cria a mídia (momento só do mesmo espaço)
create or replace function public.arq_concluir(p_id uuid, p_pessoas text[], p_momento uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  select * into a from public.arquivos where id = p_id;
  if not found then raise exception 'nao_encontrado' using errcode = 'P0002'; end if;
  if public.arq_exigir(a.espaco_id, 'editar') <> a.criado_por and a.estado <> 'pronto' then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if p_momento is not null and not exists (select 1 from public.mem_momentos m where m.id = p_momento and m.espaco_id = a.espaco_id) then raise exception 'momento_invalido' using errcode = '23514'; end if;
  update public.arquivos set estado = 'pronto', concluido_em = coalesce(concluido_em, now()), upload_id = null where id = p_id;
  insert into public.mem_midias (arquivo_id, espaco_id, momento_id, pessoas) values (p_id, a.espaco_id, p_momento, coalesce(p_pessoas[1:20], '{}'))
    on conflict (arquivo_id) do nothing;
end $$;

-- lixeira: mandar (p_sim = true) ou restaurar (false); os dois editores
create or replace function public.arq_lixeira(p_id uuid, p_sim boolean) returns void
  language plpgsql security definer set search_path = '' as $$
declare a record; u uuid;
begin
  select * into a from public.arquivos where id = p_id;
  if not found then raise exception 'nao_encontrado' using errcode = 'P0002'; end if;
  u := public.arq_exigir(a.espaco_id, 'editar');
  update public.arquivos set excluido_em = case when p_sim then coalesce(excluido_em, now()) end, excluido_por = case when p_sim then coalesce(excluido_por, u) end where id = p_id;
end $$;

-- corrigir a data da captura (os dois editores): a data original vira "manual"
create or replace function public.arq_corrigir_data(p_id uuid, p_data timestamp) returns void
  language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  select * into a from public.arquivos where id = p_id;
  if not found then raise exception 'nao_encontrado' using errcode = 'P0002'; end if;
  perform public.arq_exigir(a.espaco_id, 'editar');
  if p_data is null or p_data < '1900-01-01' or p_data > now() + interval '1 day' then raise exception 'data_invalida' using errcode = '23514'; end if;
  update public.arquivos set capturado_em = p_data, origem_data = 'manual' where id = p_id;
end $$;

-- apaga a LINHA (a função já apagou os objetos no R2): só da lixeira ou envio não concluído
create or replace function public.arq_apagar_linha(p_id uuid) returns void
  language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  select * into a from public.arquivos where id = p_id;
  if not found then return; end if;
  perform public.arq_exigir(a.espaco_id, 'editar');
  if a.excluido_em is null and a.estado = 'pronto' then raise exception 'fora_da_lixeira' using errcode = '42501'; end if;
  delete from public.arquivos where id = p_id;
end $$;

-- o que a limpeza apaga: lixeira com 30 dias ou mais e envio abandonado há 7 dias ou mais
create or replace function public.arq_vencidos(p_espaco uuid) returns table (id uuid, ext text, upload_id text, estado text)
  language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.arq_exigir(p_espaco, 'editar');
  return query select a.id, a.ext, a.upload_id, a.estado from public.arquivos a where a.espaco_id = p_espaco
    and ((a.excluido_em is not null and a.excluido_em <= now() - interval '30 days') or (a.estado = 'enviando' and a.criado_em <= now() - interval '7 days'))
    order by a.criado_em limit 50;
end $$;

-- quem executa: as de envio e limpeza, só a função (conexão do servidor); lixeira e espaço, o site
revoke all on function public.arq_exigir(uuid, text) from public, anon, authenticated;
revoke all on function public.arq_iniciar(uuid, text, text, text, bigint, text, timestamp, text, integer, integer, numeric) from public, anon, authenticated;
revoke all on function public.arq_obter(uuid[]) from public, anon, authenticated;
revoke all on function public.arq_upload(uuid, text) from public, anon, authenticated;
revoke all on function public.arq_concluir(uuid, text[], uuid) from public, anon, authenticated;
revoke all on function public.arq_apagar_linha(uuid) from public, anon, authenticated;
revoke all on function public.arq_vencidos(uuid) from public, anon, authenticated;
revoke all on function public.arq_lixeira(uuid, boolean) from public, anon;
revoke all on function public.arq_corrigir_data(uuid, timestamp) from public, anon;
grant execute on function public.arq_exigir(uuid, text), public.arq_iniciar(uuid, text, text, text, bigint, text, timestamp, text, integer, integer, numeric), public.arq_obter(uuid[]),
  public.arq_upload(uuid, text), public.arq_concluir(uuid, text[], uuid), public.arq_apagar_linha(uuid), public.arq_vencidos(uuid) to service_role;
grant execute on function public.arq_lixeira(uuid, boolean), public.arq_corrigir_data(uuid, timestamp) to authenticated;

-- 8) catálogo da auditoria (050) -------------------------------------------------------------------------------------------------------------------------------------------------
insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('arquivos', true, true, '074', 'Memórias: camada de arquivos no Cloudflare R2 (só metadados; os objetos ficam no R2, fora do backup do site); por espaço; só a função escreve; trava "mfa"'),
  ('mem_momentos', true, true, '074', 'Memórias: momentos da família; por espaço (Casa: Rayner e Fernanda); trava "mfa"; só exporta no backup'),
  ('mem_midias', true, true, '074', 'Memórias: foto ou vídeo na Memórias (favorito, legenda, pessoas); por espaço; trava "mfa"; só exporta no backup'),
  ('mem_albuns', true, true, '074', 'Memórias: álbuns; por espaço; trava "mfa"; só exporta no backup'),
  ('mem_album_itens', true, true, '074', 'Memórias: itens dos álbuns (referência, sem cópia); por espaço; trava "mfa"; só exporta no backup')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';
