-- 090 · Remédios em casa (12/12/2026; docs/remedios.md): o estoque de remédios da casa (cada caixa ou frasco), com validade, foto e situação.
-- APLICADA em produção em 12/12/2026 (conferida por leitura: RLS, políticas casa e mfa, grants, catálogo). Pode rodar de novo sem erro. Depende da 002 (dono_da_casa), da 022 (rac_aal_ok) e da 050 (seguranca_catalogo).
-- Acesso (decisão do dono, 12/12/2026, questão D-02 = "vê e cadastra"): dono e casa (Fernanda) leem e gravam, como a Lista (009): user_id = dono_da_casa().
-- Fotos: no cofre privado "familia", pasta <dono>/medicamentos/<id>/ (a política "familia da casa" já cobre o dono e a casa). Nada para anon; trava "mfa".
-- O resumo da manhã (função garmin, service_role) só LÊ a validade: select concedido ao service_role, nada de escrita.
begin;

create table if not exists public.medicamentos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default public.dono_da_casa() references auth.users(id) on delete cascade,
  nome          text not null check (length(btrim(nome)) between 1 and 120),
  quem          text not null default 'casa' check (quem in ('casa', 'rayner', 'fernanda', 'olivia', 'eddie')),
  apresentacao  text check (apresentacao is null or apresentacao in ('comprimido', 'capsula', 'gotas', 'xarope', 'spray', 'pomada', 'injetavel', 'sache', 'outro')),
  concentracao  text check (concentracao is null or length(concentracao) <= 60),
  validade      date,
  quantidade    text check (quantidade is null or length(quantidade) <= 40),
  local         text check (local is null or length(local) <= 80),
  observacao    text check (observacao is null or length(observacao) <= 500),
  situacao      text not null default 'guardado' check (situacao in ('guardado', 'em_uso', 'acabou', 'descartado')),
  aberto_em     date,
  descartado_em timestamptz,
  arquivos      jsonb not null default '[]'::jsonb check (jsonb_typeof(arquivos) = 'array' and jsonb_array_length(arquivos) <= 6),
  criado_por    uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint medicamentos_descarte_coerente check ((situacao = 'descartado') = (descartado_em is not null))
);
create index if not exists medicamentos_casa on public.medicamentos (user_id, situacao, validade);

create or replace function public.medicamentos_atualizado() returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); new.user_id := old.user_id; new.criado_por := old.criado_por; new.criado_em := old.criado_em; return new; end $$;
revoke all on function public.medicamentos_atualizado() from public, anon;
drop trigger if exists medicamentos_atualizado on public.medicamentos;
create trigger medicamentos_atualizado before update on public.medicamentos for each row execute function public.medicamentos_atualizado();

alter table public.medicamentos enable row level security;
drop policy if exists "casa" on public.medicamentos;
create policy "casa" on public.medicamentos for all to authenticated
  using (user_id = public.dono_da_casa()) with check (user_id = public.dono_da_casa());
drop policy if exists "mfa" on public.medicamentos;
create policy "mfa" on public.medicamentos as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));
revoke all on public.medicamentos from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.medicamentos to authenticated;
grant select on public.medicamentos to service_role;   -- o resumo da manhã lê a validade

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('medicamentos', true, true, '090', 'Remédios em casa: estoque da casa com validade e foto (cofre familia); dono e casa leem e gravam (dono_da_casa); trava "mfa"; o servidor só lê')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';
