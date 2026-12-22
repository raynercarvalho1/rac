-- 107 · Lembrete com hora e confirmação do arquivo do Napper (decisões do dono, 22/12/2026). APLICADA em produção em 22/12/2026. Pode rodar de novo sem erro. Requer a 106. O agendamento fica na 108, que só entra depois da função garmin com o tipo "lembretes".
-- O que muda:
--   1) o catálogo de avisos ganha agenda.lembrete e casa.napper, os dois só do dono (a casa segue com um único aviso, o da 106);
--   2) lembretes_devidos(): os lembretes com hora que venceram na última hora e ainda não foram avisados (só leitura, só o servidor).
-- Sem tabela nova: o lembrete é o mesmo de pessoal.lembretes, com o campo opcional "hora"; a marca do que já foi avisado fica em pessoal.lembretesAvisados.
-- Rollback: a 108 primeiro; depois drop function public.lembretes_devidos(uuid); e o bloco 1 da 106 de novo.
begin;

create or replace function public.notif_tipo_valido(p_cat text, p_tipo text) returns boolean
  language sql immutable set search_path = '' as $$
  select (p_cat, p_tipo) in (
    ('resumos', 'manha'), ('resumos', 'noite'),
    ('agenda', 'lembrete'), ('casa', 'napper'),
    ('compras', 'precos'), ('compras', 'semana_casa'),
    ('radar', 'alertas'), ('radar', 'oportunidades'),
    ('ia', 'newsletter'),
    ('inbox', 'email'),
    ('sistema', 'monitor'), ('sistema', 'teste'))
$$;
revoke all on function public.notif_tipo_valido(text, text) from public, anon;

-- os devidos agora, no horário de Brasília. Um lembrete estragado (data que não existe) é pulado, sem derrubar os outros.
create or replace function public.lembretes_devidos(p_uid uuid default null) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare r record; l jsonb; q timestamptz; k text; saida jsonb := '[]'::jsonb;
begin
  for r in select p.user_id, p.valor, coalesce(a.valor->'feitos', '{}'::jsonb) as feitos
             from public.pessoal p left join public.pessoal a on a.user_id = p.user_id and a.chave = 'lembretesAvisados'
            where p.chave = 'lembretes' and jsonb_typeof(p.valor) = 'array' and (p_uid is null or p.user_id = p_uid)
              and not exists (select 1 from public.membros m where m.membro = p.user_id) loop
    for l in select e from jsonb_array_elements(r.valor) e loop
      continue when jsonb_typeof(l) <> 'object' or coalesce(l->>'feito', '') not in ('', 'false') or coalesce(btrim(l->>'t'), '') = '' or coalesce(l->>'id', '') = '';
      continue when coalesce(l->>'data', '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(l->>'hora', '') !~ '^([01]\d|2[0-3]):[0-5]\d$';
      begin
        q := ((l->>'data') || ' ' || (l->>'hora'))::timestamp at time zone 'America/Sao_Paulo';
      exception when others then continue;
      end;
      continue when q > now() or q <= now() - interval '1 hour';
      k := (l->>'id') || '|' || (l->>'data') || 'T' || (l->>'hora');
      continue when jsonb_typeof(r.feitos) = 'object' and r.feitos ? k;
      saida := saida || jsonb_build_object('user_id', r.user_id, 'chave', k, 'id', l->>'id', 't', left(l->>'t', 200), 'data', l->>'data', 'hora', l->>'hora');
    end loop;
  end loop;
  return saida;
end $$;
revoke all on function public.lembretes_devidos(uuid) from public, anon, authenticated;
grant execute on function public.lembretes_devidos(uuid) to service_role;

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select public.notif_tipo_valido('agenda', 'lembrete'), public.lembretes_devidos();
--   select has_function_privilege('anon', 'public.lembretes_devidos(uuid)', 'execute'), has_function_privilege('authenticated', 'public.lembretes_devidos(uuid)', 'execute');   -- false, false
