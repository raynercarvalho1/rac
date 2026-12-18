-- 097 · Pedidos ao RAC (18/12/2026; docs/pedidos.md): o dono escreve no site o que quer mudar e os agentes (Claude Code) atendem a fila e respondem ali.
-- APLICADA EM PRODUÇÃO em 18/12/2026 (apply_migration 20261218115032), conferida por leitura: RLS, políticas "so o dono" e "mfa" (restritiva), anon sem acesso, colunas liberadas ao site, catálogo e gatilho. Pode rodar de novo sem erro. Depende da 002 (membros), da 022 (rac_aal_ok) e da 050 (seguranca_catalogo).
-- Decisões (18/12/2026):
--  1. A fila mora no banco, privada do dono (RLS + "mfa"), e não em issue do GitHub: o repositório é público e o texto de um pedido pode trazer detalhe pessoal.
--     Os agentes leem e respondem pelo conector do Supabase (procedimento em docs/pedidos.md); nada do texto vai para commit, PR ou issue.
--  2. O dono cria, edita (só enquanto está na fila), cancela, pede de novo e apaga. Quem muda para "em andamento", "feito" ou "não feito" e escreve a
--     resposta e o link é o agente (papel postgres ou service_role): as colunas resposta, pr_url e atendido_em nem têm permissão para o site.
--  3. A casa (Fernanda) não tem pedidos: a página Ajustes é só do dono e o banco recusa qualquer membro.
begin;

create table if not exists public.pedidos_rac (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criado_em    timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  texto        text not null check (length(btrim(texto)) between 3 and 4000),
  tipo         text not null default 'mudanca' check (tipo in ('mudanca', 'erro', 'ideia')),
  pagina       text check (pagina is null or pagina ~ '^[a-z0-9-]{1,40}$'),
  urgente      boolean not null default false,
  estado       text not null default 'novo' check (estado in ('novo', 'em_andamento', 'feito', 'recusado', 'cancelado')),
  resposta     text check (resposta is null or length(resposta) <= 4000),
  pr_url       text check (pr_url is null or (length(pr_url) <= 300 and pr_url ~ '^https://github\.com/')),
  atendido_em  timestamptz,
  visto        boolean not null default true
);
create index if not exists pedidos_rac_dono on public.pedidos_rac (user_id, criado_em desc);

alter table public.pedidos_rac enable row level security;
drop policy if exists "so o dono" on public.pedidos_rac;
create policy "so o dono" on public.pedidos_rac for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and not exists (select 1 from public.membros m where m.membro = auth.uid()));
drop policy if exists "mfa" on public.pedidos_rac;
create policy "mfa" on public.pedidos_rac as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));
revoke all on public.pedidos_rac from public, anon, authenticated, service_role;
grant select, delete on public.pedidos_rac to authenticated;
grant insert (texto, tipo, pagina, urgente) on public.pedidos_rac to authenticated;
grant update (texto, tipo, pagina, urgente, estado, visto) on public.pedidos_rac to authenticated;
grant select, update on public.pedidos_rac to service_role;   -- para uma rotina futura de atendimento; hoje o agente usa o conector (postgres)

-- as regras de quem muda o quê: o site (papel authenticated) só edita na fila, cancela e pede de novo; o agente marca andamento, feito ou não feito
create or replace function public.pedidos_rac_regra() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  if coalesce(auth.jwt()->>'role', '') <> 'authenticated' then
    if new.estado is distinct from old.estado and new.estado in ('feito', 'recusado') then
      new.atendido_em := coalesce(new.atendido_em, now()); new.visto := false;
    end if;
    return new;
  end if;
  if (new.texto, new.tipo, new.pagina, new.urgente) is distinct from (old.texto, old.tipo, old.pagina, old.urgente) and old.estado <> 'novo' then
    raise exception 'só dá para editar um pedido que ainda está na fila';
  end if;
  if new.estado is distinct from old.estado and not (
       (old.estado = 'novo' and new.estado = 'cancelado')
    or (old.estado in ('cancelado', 'feito', 'recusado') and new.estado = 'novo')) then
    raise exception 'mudança de estado não permitida pelo site';
  end if;
  if new.estado = 'novo' and old.estado <> 'novo' then new.atendido_em := null; new.visto := true; end if;
  return new;
end $$;
revoke all on function public.pedidos_rac_regra() from public, anon, authenticated;
drop trigger if exists pedidos_rac_regra on public.pedidos_rac;
create trigger pedidos_rac_regra before update on public.pedidos_rac for each row execute function public.pedidos_rac_regra();

insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
  ('pedidos_rac', true, true, '097', 'Pedidos ao RAC: o que o dono pede para mudar no site; só o dono lê e escreve (a casa não); o agente responde pelo conector; entra no backup')
on conflict (tabela) do nothing;

commit;
notify pgrst, 'reload schema';

-- Conferência depois de aplicar:
--   select relrowsecurity from pg_class where relname = 'pedidos_rac';                                     -- true
--   select polname from pg_policy where polrelid = 'public.pedidos_rac'::regclass order by 1;              -- mfa, so o dono
--   select grantee, privilege_type, column_name from information_schema.column_privileges where table_name = 'pedidos_rac' and grantee = 'authenticated' order by 2, 3;
--   select tabela, trava_mfa, backup from seguranca_catalogo where tabela = 'pedidos_rac';                  -- true, true
