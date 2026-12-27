-- 115 · Memórias: marcar ou tirar pessoas de várias fotos de uma vez (pedido do dono, 27/12/2026). APLICADA em 27/12/2026. Pode rodar de novo sem erro. Requer a 070, a 074 e a 114.
-- O que muda (só uma função: nenhuma tabela e nenhuma linha existente muda ao aplicar):
--   mem_pessoas_marcar: nas fotos escolhidas do espaço, tira os nomes de p_tirar e acrescenta os de p_por, sem repetir e sem mexer nos outros, tudo ou nada. Devolve quantas fotos mudaram.
--   Roda como quem chamou (security invoker): valem o RLS por espaço e a trava "mfa" da 074; o limite de 20 pessoas por foto é o da tabela.
-- Rollback: drop function public.mem_pessoas_marcar(uuid, uuid[], text[], text[]);
begin;

create or replace function public.mem_pessoas_marcar(p_espaco uuid, p_ids uuid[], p_por text[], p_tirar text[]) returns integer
  language plpgsql security invoker set search_path = '' as $$
declare v_por text[] := coalesce(p_por, '{}'); v_tirar text[] := coalesce(p_tirar, '{}'); v_n integer;
begin
  if (select auth.uid()) is null or not public.rac_aal_ok() or p_espaco is null or not public.rac_pode_no_espaco(p_espaco, 'editar') then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 2000 or cardinality(v_por) > 20 or cardinality(v_tirar) > 200 or cardinality(v_por) + cardinality(v_tirar) = 0
     or exists (select 1 from unnest(v_por) x where x is null or x <> btrim(x) or length(x) not between 1 and 40) or array_position(v_tirar, null) is not null then raise exception 'entrada_invalida' using errcode = '22023'; end if;
  -- trava antes, em ordem e em comando separado: o update abaixo lê a versão mais nova de cada foto (duas pessoas marcando ao mesmo tempo não se apagam nem se travam)
  perform 1 from public.mem_midias m where m.espaco_id = p_espaco and m.arquivo_id = any (p_ids) order by m.arquivo_id for update;
  with n as (
    select m.arquivo_id, coalesce((select array_agg(b.x order by b.o) from (select a.x, min(a.o) o from (
        select u.x, u.o from unnest(m.pessoas) with ordinality u(x, o) where not u.x = any (v_tirar)
        union all select v.x, 1000 + v.o from unnest(v_por) with ordinality v(x, o)) a group by a.x) b), '{}') nova
    from public.mem_midias m where m.espaco_id = p_espaco and m.arquivo_id = any (p_ids))
  update public.mem_midias t set pessoas = n.nova from n where t.arquivo_id = n.arquivo_id and t.espaco_id = p_espaco and t.pessoas is distinct from n.nova;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.mem_pessoas_marcar(uuid, uuid[], text[], text[]) from public, anon;
grant execute on function public.mem_pessoas_marcar(uuid, uuid[], text[], text[]) to authenticated;

commit;
notify pgrst, 'reload schema';
