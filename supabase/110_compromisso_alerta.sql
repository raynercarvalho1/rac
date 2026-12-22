-- 110 · Alerta do compromisso (pedido do dono, 22/12/2026). Ordem: depois do merge, antes da função e do site. Pode rodar de novo sem erro. Requer a 107.
-- O lembrete ganhou campos opcionais: dur (minutos), obs e alerta. "alerta" = minutos ANTES do início; no dia inteiro conta da meia-noite, então -540 é às 9h do próprio dia. "sem" = não avisar.
-- Sem "alerta": com hora, avisa na hora (como antes); sem hora, não avisa (como antes). A chave do que já foi avisado só muda quando o alerta não é na hora: nada antigo repete.
-- Só leitura, só o servidor. Rollback: rodar de novo a função da 107.
begin;

create or replace function public.lembretes_devidos(p_uid uuid default null) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare r record; l jsonb; q timestamptz; k text; h text; a text; saida jsonb := '[]'::jsonb;
begin
  for r in select p.user_id, p.valor, coalesce(a.valor->'feitos', '{}'::jsonb) as feitos
             from public.pessoal p left join public.pessoal a on a.user_id = p.user_id and a.chave = 'lembretesAvisados'
            where p.chave = 'lembretes' and jsonb_typeof(p.valor) = 'array' and (p_uid is null or p.user_id = p_uid)
              and not exists (select 1 from public.membros m where m.membro = p.user_id) loop
    for l in select e from jsonb_array_elements(r.valor) e loop
      continue when jsonb_typeof(l) <> 'object' or coalesce(l->>'feito', '') not in ('', 'false') or coalesce(btrim(l->>'t'), '') = '' or coalesce(l->>'id', '') = '';
      h := coalesce(l->>'hora', ''); a := coalesce(l->>'alerta', case when h <> '' then '0' else 'sem' end);
      continue when coalesce(l->>'data', '') !~ '^\d{4}-\d{2}-\d{2}$' or h !~ '^(([01]\d|2[0-3]):[0-5]\d)?$' or a !~ '^-?\d{1,5}$';
      begin
        q := (((l->>'data') || ' ' || coalesce(nullif(h, ''), '00:00'))::timestamp - make_interval(mins => a::int)) at time zone 'America/Sao_Paulo';
      exception when others then continue;
      end;
      continue when q > now() or q <= now() - interval '1 hour';
      k := (l->>'id') || '|' || (l->>'data') || 'T' || h || case when a::int = 0 then '' else '|' || a end;
      continue when jsonb_typeof(r.feitos) = 'object' and r.feitos ? k;
      saida := saida || jsonb_build_object('user_id', r.user_id, 'chave', k, 'id', l->>'id', 't', left(l->>'t', 200), 'data', l->>'data', 'hora', h);
    end loop;
  end loop;
  return saida;
end $$;
revoke all on function public.lembretes_devidos(uuid) from public, anon, authenticated;
grant execute on function public.lembretes_devidos(uuid) to service_role;

commit;
notify pgrst, 'reload schema';
