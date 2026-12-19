-- 099 · IA da Saúde (Lote 3, decisão do dono de 18/12/2026). APLICADA EM PRODUÇÃO em 19/12/2026. Aditiva e pode rodar de novo sem erro.
-- O que muda:
--   1) tabela NOVA public.saude_ia: o resumo do dia (tipo 'dia', ref = AAAA-MM-DD), a análise de cada treino de força (tipo 'treino', ref = garmin_ativ.id)
--      e as perguntas livres (tipo 'pergunta', ref = a chave da chamada; o banco guarda só as 10 últimas). O resumo e a análise são gravados pela função
--      "garmin" (service_role), a pergunta pelo site (o dono). Toda linha precisa de uma chamada REAL concluída em ia_uso, da mesma pessoa, da ação
--      'saude.<tipo>' e com a mesma chave (gatilho saude_ia_conferir): resposta DEMO, inventada ou de outra ação nunca entra. Linhas não se alteram.
--   2) ia_config: o banco passa a aceitar 'saude.dia', 'saude.treino' e 'saude.pergunta' em acoes_reais, nunca para a casa, e liga as três na casa
--      que já está em REAL (decisão do dono: IA automática na Saúde).
--   3) teto do módulo: limites_modulo_usd.saude = 5 (US$ 5/mês para todas as ações saude.*, conferido em ia_reservar desde a 087).
-- Não muda: modo, limite em reais, câmbio, margens e as outras ações; garmin_* ficam como estão. Só o dono lê (a casa fica de fora), com a trava "mfa";
--   nada para anon. Entra no backup do site só para exportar (NUCLEO.SEG_TABELAS, so:"exportar": depende do registro da chamada).
-- Rollback: update public.ia_config set acoes_reais = array_remove(array_remove(array_remove(acoes_reais,'saude.dia'),'saude.treino'),'saude.pergunta'),
--   limites_modulo_usd = limites_modulo_usd - 'saude'; drop table public.saude_ia; (a restrição de ações aceitas pode ficar).
-- Requer a 016 (ia_uso, ia_config), a 087 (limites_modulo_usd), a 002 (membros) e a 022 (rac_aal_ok). Se a 016, 020, 028, 036, 066, 072 ou 083 rodarem de novo, rode esta logo depois.
begin;

create table if not exists public.saude_ia (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo      text not null check (tipo in ('dia', 'treino', 'pergunta')),
  ref       text not null check (ref ~ '^[A-Za-z0-9_:-]{1,80}$'),
  pergunta  text check (pergunta is null or char_length(pergunta) between 3 and 500),
  resultado jsonb not null check (jsonb_typeof(resultado) = 'object'),
  modelo    text not null check (modelo ~ '^[a-z0-9.-]{3,60}$'),
  ia_uso_id uuid not null,
  chave     text not null check (chave ~ '^[A-Za-z0-9_:-]{8,80}$'),
  criado    timestamptz not null default now(),
  primary key (user_id, tipo, ref),
  constraint saude_ia_pergunta_coerente check ((tipo = 'pergunta') = (pergunta is not null))
);
create index if not exists saude_ia_recentes on public.saude_ia (user_id, tipo, criado desc);

/* a linha só entra com a chamada REAL concluída desta pessoa, desta ação e com a mesma chave; nada se altera depois */
create or replace function public.saude_ia_conferir() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'a análise da IA não se altera (apague e peça de novo)' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.ia_uso u
     where u.id = new.ia_uso_id and u.user_id = new.user_id and u.dono = new.user_id
       and u.acao = 'saude.' || new.tipo and u.estado = 'concluido' and u.idempotencia = new.chave) then
    raise exception 'análise da Saúde sem chamada REAL concluída' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.saude_ia_conferir() from public, anon, authenticated;
drop trigger if exists saude_ia_conferir on public.saude_ia;
create trigger saude_ia_conferir before insert or update on public.saude_ia
  for each row execute function public.saude_ia_conferir();

/* perguntas: o banco guarda só as 10 últimas de cada pessoa */
create or replace function public.saude_ia_podar() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo = 'pergunta' then
    delete from public.saude_ia s
     where s.user_id = new.user_id and s.tipo = 'pergunta'
       and s.ref not in (select x.ref from public.saude_ia x where x.user_id = new.user_id and x.tipo = 'pergunta' order by x.criado desc, x.ref desc limit 10);
  end if;
  return null;
end $$;
revoke all on function public.saude_ia_podar() from public, anon, authenticated;
drop trigger if exists saude_ia_podar on public.saude_ia;
create trigger saude_ia_podar after insert on public.saude_ia
  for each row execute function public.saude_ia_podar();

do $$
declare t text;
begin
  foreach t in array array['saude_ia'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "so o dono" on public.%I', t);
    execute format($p$create policy "so o dono" on public.%I for all to authenticated
      using (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))
      with check (user_id = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))$p$, t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon', t);
  end loop;
end $$;
grant select, insert, delete on public.saude_ia to authenticated;      -- o site grava só a pergunta (o gatilho confere a chamada)
grant select, insert, delete on public.saude_ia to service_role;       -- a função garmin grava o resumo do dia e a análise do treino

-- ações aceitas: as sete que a 083 deixou + as três da Saúde; nenhuma delas para a casa
alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar', 'saude.dia', 'saude.treino', 'saude.pergunta']::text[]);
alter table public.ia_config drop constraint if exists ia_config_saude_so_dono;
alter table public.ia_config add constraint ia_config_saude_so_dono
  check (not (acoes_reais_casa && array['saude.resumo', 'saude.dia', 'saude.treino', 'saude.pergunta']::text[]));

update public.ia_config
   set acoes_reais = acoes_reais || array(select a from unnest(array['saude.dia', 'saude.treino', 'saude.pergunta']::text[]) a where not (a = any (acoes_reais))),
       atualizado_em = now()
 where modo = 'REAL' and not (acoes_reais @> array['saude.dia', 'saude.treino', 'saude.pergunta']::text[]);
update public.ia_config set limites_modulo_usd = limites_modulo_usd || '{"saude":5}'::jsonb
 where limites_modulo_usd -> 'saude' is distinct from '5'::jsonb;

-- catálogo da auditoria (050)
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('saude_ia', true, true, '099', 'Resumo do dia, análise dos treinos e perguntas da IA da Saúde (texto gerado a partir de números agregados); só o dono')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_reais_casa, limites_modulo_usd from public.ia_config;
--   select relrowsecurity from pg_class where relname = 'saude_ia';
--   select policyname, permissive from pg_policies where tablename = 'saude_ia';
