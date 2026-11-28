-- 073 · APLICADA EM PRODUÇÃO em 28/11/2026 (migration 20261128174407; conferida por leitura: 6 lugares migrados com as coordenadas idênticas à origem, 6 mercados vinculados, 5 linhas de cache, origem em pessoal intacta, RLS e trava mfa nas 2 tabelas, 0 grants para anon, 2 linhas no catálogo). (Lote 6 do novo RAC · Mapa e Lugares; docs/planejamento/15-arquitetura-de-integracao.md seção 6, 18 e 19 (N-22)).
-- LUGARES COMO ENTIDADE PRÓPRIA. Aditiva: 2 tabelas novas, 1 coluna opcional nova (mercados.lugar_id) e funções novas; nenhuma linha, política ou coluna existente muda. Pode rodar de novo sem erro.
-- Requer a 002 (membros), a 022 (rac_aal_ok), a 050 (seguranca_catalogo) e a 070 (espacos, rac_pode_no_espaco).
--
-- O que cria:
--   1. public.lugares            um lugar por linha, de um espaço: nome, tipo (estabelecimento, casa, trabalho, viagem, outro), lat/lon com 5 casas, precisão (exata, aproximada, area),
--                                endereço de referência, origem (manual, geocodificado, importado) e origem_ref (de onde veio, para a migração não duplicar). As colunas lat_borrada/lon_borrada
--                                são GERADAS pelo banco: o centro da célula de 0,01 grau (cerca de 1 km) onde o ponto está; a mesma conta existe em NUCLEO.lugBorrar (um teste compara as duas).
--   2. public.lugares_geocache   cache persistente da geocodificação (resultado e FALHA), só do dono: a mesma consulta nunca é paga duas vezes ao serviço (Nominatim: 1 consulta por segundo).
--   3. public.mercados.lugar_id  vínculo OPCIONAL de um mercado a um lugar. Marcar um lugar nunca altera compra nem nota: só este vínculo (e só quem já edita o mercado).
--   4. public.lug_publicos(espaço) a ÚNICA leitura para widgets e para quem não é o autor: casa e trabalho voltam SEMPRE borrados (centro da célula, precisão "area", sem endereço).
-- PRIVACIDADE (o banco decide; a tela só esconde): casa e trabalho só são lidos, alterados ou apagados PELO AUTOR da linha, mesmo num espaço compartilhado e mesmo pelo proprietário do espaço.
--   Os demais tipos seguem o papel no espaço (ler = qualquer papel; editar = proprietário, administrador, editor). Nada para anon; trava restritiva "mfa"; catálogo da auditoria (050).
-- MIGRAÇÃO de PESSOAL.saudeLugares (a tabela "pessoal" NUNCA é alterada nem apagada, para o cartão Lugares da Saúde seguir funcionando e para reverter com segurança):
--   · cada marcação em saudeLugares.mercados vira UM lugar (tipo estabelecimento, precisão exata, origem importado, origem_ref 'saudeLugares:mercados:<nome>') no espaço PESSOAL do dono da marcação,
--     preservando as coordenadas exatamente como estão (arredondadas às 5 casas do banco); marcação inválida (não numérica ou fora dos limites) é ignorada, nunca corrigida nem inventada;
--   · o mercado de mesmo nome do mesmo dono ganha o vínculo lugar_id (só se ainda estiver vazio);
--   · cada entrada de saudeLugares.enderecos (resultado ou falha do endereço por CNPJ/nome) vira uma linha do cache ('mercado:<nome>').
--   Idempotência: índice único (espaço, origem_ref) + on conflict do nothing; rodar de novo não duplica nem sobrescreve edição feita depois no Mapa.
--   Prévia (somente leitura, sem coordenadas): supabase/conferencias/073_previa_migracao.sql. Conferência depois: supabase/conferencias/073_conferir_producao.sql.
-- Rollback: supabase/propostas/073_reversao_lugares.sql (desfaz só o que a 073 criou; a origem em "pessoal" continua intacta).
begin;

-- 1) lugares ------------------------------------------------------------------------------------------------------------------------------------------------------------
create table if not exists public.lugares (
  id           uuid primary key default gen_random_uuid(),
  espaco_id    uuid not null references public.espacos(id) on delete restrict,
  criado_por   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome         text not null check (length(btrim(nome)) between 1 and 120),
  tipo         text not null default 'estabelecimento' check (tipo in ('estabelecimento', 'casa', 'trabalho', 'viagem', 'outro')),
  lat          numeric(8,5) not null check (lat between -90 and 90),
  lon          numeric(8,5) not null check (lon between -180 and 180),
  precisao     text not null default 'exata' check (precisao in ('exata', 'aproximada', 'area')),
  endereco     text check (endereco is null or length(endereco) <= 240),
  origem       text not null default 'manual' check (origem in ('manual', 'geocodificado', 'importado')),
  origem_ref   text check (origem_ref is null or length(origem_ref) <= 200),
  criado_em    timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  lat_borrada  numeric(8,5) generated always as ((floor(lat * 100) + 0.5) / 100) stored,
  lon_borrada  numeric(8,5) generated always as ((floor(lon * 100) + 0.5) / 100) stored,
  constraint lugares_fora_do_zero check (not (lat = 0 and lon = 0))
);
create unique index if not exists lugares_origem_ref_unica on public.lugares (espaco_id, origem_ref) where origem_ref is not null;
create index if not exists lugares_espaco on public.lugares (espaco_id, tipo);

-- espaço, autor, criação e origem_ref nunca mudam; a data de atualização é do servidor
create or replace function public.lug_guarda() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if new.id is distinct from old.id or new.espaco_id is distinct from old.espaco_id or new.criado_por is distinct from old.criado_por
     or new.criado_em is distinct from old.criado_em or new.origem_ref is distinct from old.origem_ref then
    raise exception 'espaco_autor_origem_imutaveis' using errcode = '42501';
  end if;
  new.atualizado_em := now();
  return new;
end $$;
revoke all on function public.lug_guarda() from public, anon;
drop trigger if exists lug_guarda on public.lugares;
create trigger lug_guarda before update on public.lugares for each row execute function public.lug_guarda();

-- 2) cache da geocodificação (resultado e falha), só do dono ---------------------------------------------------------------------------------------------------------------
create table if not exists public.lugares_geocache (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave     text not null check (length(chave) between 1 and 200),
  texto     text check (texto is null or length(texto) <= 240),
  lat       numeric(8,5) check (lat is null or lat between -90 and 90),
  lon       numeric(8,5) check (lon is null or lon between -180 and 180),
  fonte     text not null default 'nominatim' check (fonte in ('viacep', 'nominatim', 'cnpj', 'nome')),
  falhou    boolean not null default false,
  criado_em timestamptz not null default now(),
  primary key (user_id, chave),
  constraint geocache_resultado_ou_falha check (falhou or (lat is not null and lon is not null))
);

-- 3) vínculo opcional do mercado com um lugar ------------------------------------------------------------------------------------------------------------------------------
alter table public.mercados add column if not exists lugar_id uuid references public.lugares(id) on delete set null;
create index if not exists mercados_lugar on public.mercados (lugar_id) where lugar_id is not null;
-- o lugar vinculado precisa ser visível a quem vincula (a leitura da tabela lugares passa pela política): ninguém aponta para lugar alheio nem inexistente
create or replace function public.lug_mercado_guarda() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if new.lugar_id is not null and (tg_op = 'INSERT' or new.lugar_id is distinct from old.lugar_id)
     and not exists (select 1 from public.lugares l where l.id = new.lugar_id) then
    raise exception 'lugar_invisivel' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.lug_mercado_guarda() from public, anon;
drop trigger if exists lug_mercado_guarda on public.mercados;
create trigger lug_mercado_guarda before insert or update of lugar_id on public.mercados for each row execute function public.lug_mercado_guarda();

-- 4) a leitura pública (widgets e outras pessoas): casa e trabalho SEMPRE borrados --------------------------------------------------------------------------------------------
create or replace function public.lug_publicos(p_espaco uuid default null)
  returns table (id uuid, espaco_id uuid, nome text, tipo text, lat numeric, lon numeric, precisao text, origem text, borrado boolean, atualizado_em timestamptz)
  language sql stable security definer set search_path = '' as $$
  select l.id, l.espaco_id, l.nome, l.tipo,
         case when l.tipo in ('casa', 'trabalho') then l.lat_borrada else l.lat end,
         case when l.tipo in ('casa', 'trabalho') then l.lon_borrada else l.lon end,
         case when l.tipo in ('casa', 'trabalho') then 'area' else l.precisao end,
         l.origem, l.tipo in ('casa', 'trabalho'), l.atualizado_em
  from public.lugares l
  where (select public.rac_aal_ok()) and public.rac_pode_no_espaco(l.espaco_id, 'ler') and (p_espaco is null or l.espaco_id = p_espaco)
$$;
revoke all on function public.lug_publicos(uuid) from public, anon;
grant execute on function public.lug_publicos(uuid) to authenticated;

-- 5) RLS, privilégios e a trava "mfa" ---------------------------------------------------------------------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['lugares', 'lugares_geocache'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;

drop policy if exists "ler lugares" on public.lugares;
create policy "ler lugares" on public.lugares for select to authenticated
  using (public.rac_pode_no_espaco(espaco_id, 'ler') and (tipo not in ('casa', 'trabalho') or criado_por = (select auth.uid())));
drop policy if exists "criar lugares" on public.lugares;
create policy "criar lugares" on public.lugares for insert to authenticated
  with check (public.rac_pode_no_espaco(espaco_id, 'editar') and criado_por = (select auth.uid()));
drop policy if exists "editar lugares" on public.lugares;
create policy "editar lugares" on public.lugares for update to authenticated
  using (public.rac_pode_no_espaco(espaco_id, 'editar') and (tipo not in ('casa', 'trabalho') or criado_por = (select auth.uid())))
  with check (public.rac_pode_no_espaco(espaco_id, 'editar') and (tipo not in ('casa', 'trabalho') or criado_por = (select auth.uid())));
drop policy if exists "apagar lugares" on public.lugares;
create policy "apagar lugares" on public.lugares for delete to authenticated
  using (public.rac_pode_no_espaco(espaco_id, 'editar') and (tipo not in ('casa', 'trabalho') or criado_por = (select auth.uid())));

drop policy if exists "so o dono" on public.lugares_geocache;
create policy "so o dono" on public.lugares_geocache for all to authenticated
  using (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))
  with check (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())));

grant select, insert, update, delete on public.lugares, public.lugares_geocache to authenticated;

-- 6) migração de PESSOAL.saudeLugares (só leitura da origem; idempotente) ------------------------------------------------------------------------------------------------------
-- as marcações dos mercados: espaço pessoal do dono da marcação; coordenada só se numérica e dentro dos limites (nada é corrigido nem inventado)
insert into public.lugares (espaco_id, criado_por, nome, tipo, lat, lon, precisao, origem, origem_ref)
select q.espaco_id, q.user_id, left(btrim(q.chave), 120), 'estabelecimento', q.lat, q.lon, 'exata', 'importado', 'saudeLugares:mercados:' || q.chave
from (
  select e.id as espaco_id, p.user_id, k.key as chave,
         case when (k.value ->> 'lat') ~ '^-?[0-9]{1,3}(\.[0-9]+)?$' then round((k.value ->> 'lat')::numeric, 5) end as lat,
         case when (k.value ->> 'lon') ~ '^-?[0-9]{1,3}(\.[0-9]+)?$' then round((k.value ->> 'lon')::numeric, 5) end as lon
  from public.pessoal p
  join public.espacos e on e.dono = p.user_id and e.tipo = 'pessoal'
  cross join lateral jsonb_each(case when jsonb_typeof(p.valor -> 'mercados') = 'object' then p.valor -> 'mercados' else '{}'::jsonb end) k
  where p.chave = 'saudeLugares' and jsonb_typeof(k.value) = 'object'
) q
where q.lat between -90 and 90 and q.lon between -180 and 180 and not (q.lat = 0 and q.lon = 0) and length(btrim(q.chave)) between 1 and 120
on conflict (espaco_id, origem_ref) where origem_ref is not null do nothing;

-- o vínculo dos mercados de mesmo nome (só onde ainda está vazio)
update public.mercados m set lugar_id = l.id
from public.lugares l
where m.lugar_id is null and l.origem_ref = 'saudeLugares:mercados:' || m.nome and l.criado_por = m.user_id;

-- o cache de endereços (resultado ou falha) que o cartão da Saúde já guardava
insert into public.lugares_geocache (user_id, chave, texto, lat, lon, fonte, falhou)
select q.user_id, 'mercado:' || q.chave, q.texto, q.lat, q.lon, q.fonte, q.falhou
from (
  select p.user_id, k.key as chave, left(k.value ->> 'texto', 240) as texto,
         case when (k.value ->> 'lat') ~ '^-?[0-9]{1,3}(\.[0-9]+)?$' then round((k.value ->> 'lat')::numeric, 5) end as lat,
         case when (k.value ->> 'lon') ~ '^-?[0-9]{1,3}(\.[0-9]+)?$' then round((k.value ->> 'lon')::numeric, 5) end as lon,
         case when k.value ->> 'fonte' in ('cnpj', 'nome') then k.value ->> 'fonte' else 'nominatim' end as fonte,
         coalesce((k.value ->> 'falhou') = 'true', false) as falhou
  from public.pessoal p
  cross join lateral jsonb_each(case when jsonb_typeof(p.valor -> 'enderecos') = 'object' then p.valor -> 'enderecos' else '{}'::jsonb end) k
  where p.chave = 'saudeLugares' and jsonb_typeof(k.value) = 'object' and length(k.key) between 1 and 190
) q
where q.falhou or (q.lat between -90 and 90 and q.lon between -180 and 180)
on conflict (user_id, chave) do nothing;

-- 7) catálogo da auditoria (050) ----------------------------------------------------------------------------------------------------------------------------------------------
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('lugares', true, true, '073', 'Lugares do Mapa (nome, tipo, coordenadas); casa e trabalho só do autor, os demais pelo papel no espaço'),
      ('lugares_geocache', true, true, '073', 'Cache da geocodificação sob demanda (resultado e falha); só do dono')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';
