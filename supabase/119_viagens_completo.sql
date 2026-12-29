-- 119 · Viagens: o depois da compra (reserva, check-in e lista), hospedagem e calendário de preços (29/12/2026; docs/viagens.md).
-- APLICADA em 29/12/2026 (conferida por leitura). Pode rodar de novo sem erro enquanto não houver leitura 'feriado' (tipo da 120, que passou a valer). Depende da 116 e da 118 (reexecutou uma delas? rode esta logo depois).
-- bilhete = {loc: localizador, feito: {item: true}}: escrito pelo dono e pela casa, na mesma RLS e trava "mfa" da viagem. O localizador abre a reserva no site da companhia: não vai a aviso, IA, fonte externa nem às cópias de segurança (a rac_backup_ler abaixo tira),
-- e a função viagens não lê esta coluna inteira (só bilhete->feito). O formato é fechado para não virar lugar de guardar documento.
-- Rollback: alter table public.viagens drop column bilhete; apagar as linhas hotel/calendario de viagens_precos e hospedagem de viagens_custos e refazer os dois checks da 118 e da 116; rodar de novo a viagens_guarda e a notif_tipo_valido da 116 e a rac_backup_ler da 109; drop function public.viagens_bilhete(uuid, text, text, boolean).
begin;
alter table public.viagens add column if not exists bilhete jsonb not null default '{}'::jsonb;
alter table public.viagens drop constraint if exists viagens_bilhete;
alter table public.viagens add constraint viagens_bilhete check (
  jsonb_typeof(bilhete) = 'object' and length(bilhete::text) <= 1000 and bilhete - array['loc', 'feito'] = '{}'::jsonb
  and jsonb_typeof(coalesce(bilhete->'loc', '""'::jsonb)) = 'string' and coalesce(bilhete->>'loc', '') ~ '^[A-Z0-9]{0,8}$'
  and coalesce((bilhete->'feito')::text, '{}') ~ '^\{("[a-z_]{1,20}": true(, )?){0,20}\}$');   -- só itens marcados: nome curto e true, nunca texto livre
grant update (bilhete) on public.viagens to authenticated;

-- muda um pedaço de cada vez: dois aparelhos abertos não apagam o que o outro guardou. Roda com a permissão de quem chama (RLS e "mfa" da viagem)
create or replace function public.viagens_bilhete(p_id uuid, p_loc text default null, p_item text default null, p_sim boolean default null) returns jsonb
  language sql volatile security invoker set search_path = '' as $$
  update public.viagens v set bilhete = case
      when p_loc is not null then v.bilhete || jsonb_build_object('loc', p_loc)
      when p_item is null then v.bilhete
      when p_sim then v.bilhete || jsonb_build_object('feito', coalesce(v.bilhete->'feito', '{}'::jsonb) || jsonb_build_object(p_item, true))
      else v.bilhete #- array['feito', p_item] end
   where v.id = p_id returning v.bilhete
$$;
revoke all on function public.viagens_bilhete(uuid, text, text, boolean) from public, anon, service_role;
grant execute on function public.viagens_bilhete(uuid, text, text, boolean) to authenticated;

-- igual à 116, mais: data ou trajeto novo, o check-in marcado era de outro voo (o localizador costuma continuar valendo)
create or replace function public.viagens_guarda() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  if (new.origem, new.destino, new.ida, new.volta, new.adultos, new.criancas, new.bebes) is distinct from (old.origem, old.destino, old.ida, old.volta, old.adultos, old.criancas, old.bebes) then
    new.menor_visto := null; new.avisado := '{}'::jsonb; new.pendente := null; new.parecer := null; new.detalhe := null;
    new.bilhete := new.bilhete #- '{feito,ck_ida}' #- '{feito,ck_volta}';
  end if;
  return new;
end $$;
revoke all on function public.viagens_guarda() from public, anon, authenticated;

-- igual à 109, mais: o localizador fica fora das cópias (domingo, no balde privado e na cópia externa)
create or replace function public.rac_backup_ler(p_segredo text, p_uid uuid, p_tabela text) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare v_rel regclass; v_onde text; v_ordem text; v_out jsonb; v_colunas text[];
begin
  if public.rac_rotina_ok(p_segredo) is not true then raise exception 'rotina não autorizada' using errcode = '42501'; end if;
  if p_uid is null or exists (select 1 from public.membros m where m.membro = p_uid) then raise exception 'conta sem backup próprio' using errcode = '42501'; end if;
  if not exists (select 1 from public.seguranca_catalogo c where c.tabela = p_tabela and c.backup and c.tabela !~ '^(localidades|mf|inbox)_') then raise exception 'tabela fora do catálogo de backup' using errcode = '42501'; end if;
  v_rel := to_regclass('public.' || quote_ident(p_tabela));
  if v_rel is null then raise exception 'tabela inexistente'; end if;
  select array_agg(a.attname::text) into v_colunas from pg_catalog.pg_attribute a where a.attrelid = v_rel and a.attnum > 0 and not a.attisdropped;
  v_onde := case
    when 'espaco_id' = any (v_colunas) then
      't.espaco_id in (select e.id from public.espacos e where e.dono = $1)' || case p_tabela
        when 'captura_itens' then ' and t.criado_por = $1'
        when 'lugares' then ' and (t.tipo not in (''casa'', ''trabalho'') or t.criado_por = $1)'
        when 'arquivos' then ' and (t.estado = ''pronto'' or t.criado_por = $1)'
        else '' end
    when 'user_id' = any (v_colunas) then 't.user_id = $1'
    when 'dono' = any (v_colunas) then 't.dono = $1' end;
  if v_onde is null then raise exception 'tabela sem coluna de dono conhecida'; end if;
  if p_tabela = 'pessoal' then v_onde := v_onde || ' and t.chave not in (''atalho'', ''googleMaps'', ''calendario'')'; end if;
  select string_agg(format('t.%I', a.attname), ', ' order by k.n) into v_ordem
    from pg_catalog.pg_index i cross join lateral unnest(i.indkey) with ordinality k(att, n)
    join pg_catalog.pg_attribute a on a.attrelid = i.indrelid and a.attnum = k.att
   where i.indrelid = v_rel and i.indisprimary;
  if v_ordem is null then raise exception 'tabela sem chave primária'; end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''page_token'' #- ''{bilhete,loc}''), ''[]''::jsonb) from (select t.* from %s t where %s order by %s) x', v_rel, v_onde, v_ordem)
    into v_out using p_uid;
  return v_out;
end $$;
revoke all on function public.rac_backup_ler(text, uuid, text) from public, anon, authenticated;
grant execute on function public.rac_backup_ler(text, uuid, text) to service_role;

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
