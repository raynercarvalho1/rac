-- 076 · RAC Memórias: localidades estruturadas (país, UF e município).
-- Aditiva e compatível: mantém os campos textuais atuais e todos os registros existentes.
-- Catálogo de países/territórios e localidades brasileiras é versionado em dados/localidades.json,
-- gerado por scripts/atualizar_localidades.py a partir das APIs oficiais.
begin;

alter table public.lugares
  add column if not exists pais_codigo char(2),
  add column if not exists uf_codigo char(2),
  add column if not exists municipio_codigo_ibge char(7),
  add column if not exists cidade text check (cidade is null or length(cidade) <= 80),
  add column if not exists estado text check (estado is null or length(estado) <= 80),
  add column if not exists pais text check (pais is null or length(pais) <= 80);

alter table public.mem_momentos
  add column if not exists pais_codigo char(2),
  add column if not exists uf_codigo char(2),
  add column if not exists municipio_codigo_ibge char(7);

-- Normaliza somente códigos que já possam ser inferidos sem ambiguidade.
-- Não tenta adivinhar país/UF/município a partir de texto livre.
update public.lugares
set pais_codigo = 'BR'
where pais_codigo is null and uf_codigo is not null;

update public.mem_momentos
set pais_codigo = 'BR'
where pais_codigo is null and (uf_codigo is not null or municipio_codigo_ibge is not null);

alter table public.lugares
  drop constraint if exists lugares_pais_codigo_formato,
  add constraint lugares_pais_codigo_formato check (pais_codigo is null or pais_codigo ~ '^[A-Z]{2}$'),
  drop constraint if exists lugares_uf_codigo_formato,
  add constraint lugares_uf_codigo_formato check (uf_codigo is null or uf_codigo ~ '^[A-Z]{2}$'),
  drop constraint if exists lugares_municipio_ibge_formato,
  add constraint lugares_municipio_ibge_formato check (municipio_codigo_ibge is null or municipio_codigo_ibge ~ '^[0-9]{7}$'),
  drop constraint if exists lugares_localidade_coerente,
  add constraint lugares_localidade_coerente check (
    (pais_codigo is distinct from 'BR' and (uf_codigo is null and municipio_codigo_ibge is null))
    or pais_codigo is null
    or pais_codigo = 'BR'
  );

alter table public.mem_momentos
  drop constraint if exists mem_momentos_pais_codigo_formato,
  add constraint mem_momentos_pais_codigo_formato check (pais_codigo is null or pais_codigo ~ '^[A-Z]{2}$'),
  drop constraint if exists mem_momentos_uf_codigo_formato,
  add constraint mem_momentos_uf_codigo_formato check (uf_codigo is null or uf_codigo ~ '^[A-Z]{2}$'),
  drop constraint if exists mem_momentos_municipio_ibge_formato,
  add constraint mem_momentos_municipio_ibge_formato check (municipio_codigo_ibge is null or municipio_codigo_ibge ~ '^[0-9]{7}$'),
  drop constraint if exists mem_momentos_localidade_coerente,
  add constraint mem_momentos_localidade_coerente check (
    (pais_codigo is distinct from 'BR' and (uf_codigo is null and municipio_codigo_ibge is null))
    or pais_codigo is null
    or pais_codigo = 'BR'
  );

create index if not exists lugares_municipio_ibge on public.lugares (municipio_codigo_ibge) where municipio_codigo_ibge is not null;
create index if not exists mem_momentos_municipio_ibge on public.mem_momentos (municipio_codigo_ibge) where municipio_codigo_ibge is not null;

-- Se o momento aponta para um lugar, os códigos estruturados precisam corresponder ao lugar.
create or replace function public.mem_localidade_guarda() returns trigger
  language plpgsql set search_path = '' as $$
declare l record;
begin
  if new.lugar_id is not null then
    select pais_codigo, uf_codigo, municipio_codigo_ibge, cidade, estado, pais
      into l from public.lugares where id = new.lugar_id and espaco_id = new.espaco_id;
    if not found then raise exception 'lugar_invalido' using errcode = '23514'; end if;
    if new.pais_codigo is not null and l.pais_codigo is not null and new.pais_codigo is distinct from l.pais_codigo then
      raise exception 'pais_lugar_incompativel' using errcode = '23514';
    end if;
    if new.uf_codigo is not null and l.uf_codigo is not null and new.uf_codigo is distinct from l.uf_codigo then
      raise exception 'uf_lugar_incompativel' using errcode = '23514';
    end if;
    if new.municipio_codigo_ibge is not null and l.municipio_codigo_ibge is not null and new.municipio_codigo_ibge is distinct from l.municipio_codigo_ibge then
      raise exception 'municipio_lugar_incompativel' using errcode = '23514';
    end if;
    new.pais_codigo := coalesce(new.pais_codigo, l.pais_codigo);
    new.uf_codigo := coalesce(new.uf_codigo, l.uf_codigo);
    new.municipio_codigo_ibge := coalesce(new.municipio_codigo_ibge, l.municipio_codigo_ibge);
    new.cidade := coalesce(new.cidade, l.cidade);
    new.estado := coalesce(new.estado, l.estado);
    new.pais := coalesce(new.pais, l.pais);
  end if;
  return new;
end $$;
revoke all on function public.mem_localidade_guarda() from public, anon;
drop trigger if exists mem_localidade_guarda on public.mem_momentos;
create trigger mem_localidade_guarda before insert or update of lugar_id, pais_codigo, uf_codigo, municipio_codigo_ibge on public.mem_momentos
  for each row execute function public.mem_localidade_guarda();

-- Metadados de catálogo para a auditoria de segurança (tabelas existentes; nenhuma nova exposição).
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo)
    values
      ('lugares', true, true, '076', 'Códigos estruturados de país, UF e município IBGE; RLS existente preservada'),
      ('mem_momentos', true, true, '076', 'Códigos estruturados de país, UF e município IBGE; RLS existente preservada')
    on conflict (tabela) do update set motivo = excluded.motivo;
  end if;
end $$;

commit;
notify pgrst, 'reload schema';
