-- 119 · Viagens: o depois da compra (reserva, check-in e lista), hospedagem e calendário de preços (29/12/2026; docs/viagens.md).
-- A APLICAR. Pode rodar de novo sem erro. Depende da 116 e da 118 (reexecutou uma delas? rode esta logo depois).
-- bilhete = {loc: localizador, feito: {item: true}}: escrito pelo dono e pela casa, na mesma RLS e trava "mfa" da viagem. O localizador abre a reserva no site da companhia: não vai a aviso, log nem fonte externa,
-- e a função viagens não lê esta coluna inteira (só bilhete->feito). O formato é fechado para não virar lugar de guardar documento.
-- Rollback: alter table public.viagens drop column bilhete; apagar as linhas hotel/calendario de viagens_precos e hospedagem de viagens_custos e refazer os dois checks da 118 e da 116; rodar de novo a notif_tipo_valido da 116.
begin;
alter table public.viagens add column if not exists bilhete jsonb not null default '{}'::jsonb;
alter table public.viagens drop constraint if exists viagens_bilhete;
alter table public.viagens add constraint viagens_bilhete check (
  jsonb_typeof(bilhete) = 'object' and length(bilhete::text) <= 1000 and bilhete - array['loc', 'feito'] = '{}'::jsonb
  and jsonb_typeof(coalesce(bilhete->'loc', '""'::jsonb)) = 'string' and coalesce(bilhete->>'loc', '') ~ '^[A-Z0-9]{0,8}$'
  and jsonb_typeof(coalesce(bilhete->'feito', '{}'::jsonb)) = 'object');
grant update (bilhete) on public.viagens to authenticated;

alter table public.viagens_custos drop constraint if exists viagens_custos_tipo_check;
alter table public.viagens_custos add constraint viagens_custos_tipo_check check (tipo in ('estacionamento', 'combustivel', 'pedagio', 'onibus', 'uber', 'malas', 'aluguel', 'hospedagem', 'outro'));

-- 'vizinha' saiu da tela (o calendário faz melhor com 1 consulta em vez de 4), mas as leituras antigas ficam
alter table public.viagens_precos drop constraint if exists viagens_precos_tipo_check;
alter table public.viagens_precos add constraint viagens_precos_tipo_check check (tipo in ('grupo', 'historico', 'detalhe', 'vizinha', 'previa', 'calendario', 'hotel'));

-- igual à 116, mais viagens.checkin (check-in aberto e véspera). notif_permitido não muda: a categoria viagens já vale para o dono (Central) e para a casa (o silêncio dela)
create or replace function public.notif_tipo_valido(p_cat text, p_tipo text) returns boolean
  language sql immutable set search_path = '' as $$
  select (p_cat, p_tipo) in (
    ('resumos', 'manha'), ('resumos', 'noite'),
    ('agenda', 'lembrete'), ('casa', 'napper'), ('casa', 'guarda'),
    ('compras', 'precos'), ('compras', 'semana_casa'),
    ('radar', 'alertas'), ('radar', 'oportunidades'),
    ('viagens', 'alvo'), ('viagens', 'preco'), ('viagens', 'checkin'),
    ('ia', 'newsletter'),
    ('inbox', 'email'),
    ('sistema', 'monitor'), ('sistema', 'teste'))
$$;
revoke all on function public.notif_tipo_valido(text, text) from public, anon;
notify pgrst, 'reload schema';
commit;

-- Conferência (só leitura): select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid in ('public.viagens'::regclass, 'public.viagens_precos'::regclass, 'public.viagens_custos'::regclass) and contype = 'c';
--   select public.notif_tipo_valido('viagens', 'checkin'); select grantee, privilege_type from information_schema.column_privileges where table_name = 'viagens' and column_name = 'bilhete';
