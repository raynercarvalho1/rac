-- 114 · Memórias: renomear, juntar e tirar uma pessoa das fotos e dos momentos (pedido do dono, 26/12/2026). APLICADA em 26/12/2026. Pode rodar de novo sem erro. Requer a 070 e a 074.
-- O que muda (só uma função: nenhuma tabela e nenhuma linha existente muda ao aplicar):
--   mem_pessoa_trocar: troca as grafias de um nome por outro (ou tira, com p_para nulo) em mem_midias.pessoas e mem_momentos.pessoas do espaço, tudo ou nada, inclusive o que está na lixeira.
--   Roda como quem chamou (security invoker): valem o RLS por espaço e a trava "mfa" da 074. Os quatro nomes da casa não são renomeados nem retirados (o Crescimento da Olivia depende do nome).
-- Rollback: drop function public.mem_pessoa_trocar(uuid, text[], text);
begin;

create or replace function public.mem_pessoa_trocar(p_espaco uuid, p_de text[], p_para text) returns jsonb
  language plpgsql security invoker set search_path = '' as $$
declare v_para text := nullif(btrim(regexp_replace(coalesce(p_para, ''), '\s+', ' ', 'g')), ''); v_mid integer; v_mom integer;
begin
  if (select auth.uid()) is null or not public.rac_aal_ok() or p_espaco is null or not public.rac_pode_no_espaco(p_espaco, 'editar') then raise exception 'sem_permissao' using errcode = '42501'; end if;
  if coalesce(cardinality(p_de), 0) not between 1 and 50 or array_position(p_de, null) is not null or length(v_para) > 40 or (p_para is not null and v_para is null) then raise exception 'nome_invalido' using errcode = '23514'; end if;
  if exists (select 1 from unnest(p_de) x where translate(lower(btrim(x)), 'áàâãéêíóôõúç', 'aaaaeeiooouc') in ('olivia', 'fernanda', 'rayner', 'eddie')) then raise exception 'pessoa_da_casa' using errcode = '23514'; end if;
  update public.mem_midias t set pessoas = coalesce((select array_agg(b.n order by b.o) from (select a.n, min(a.o) o from (select case when u.x = any (p_de) then v_para else u.x end n, u.o from unnest(t.pessoas) with ordinality u(x, o)) a where a.n is not null group by a.n) b), '{}')
    where t.espaco_id = p_espaco and t.pessoas && p_de;
  get diagnostics v_mid = row_count;
  update public.mem_momentos t set pessoas = coalesce((select array_agg(b.n order by b.o) from (select a.n, min(a.o) o from (select case when u.x = any (p_de) then v_para else u.x end n, u.o from unnest(t.pessoas) with ordinality u(x, o)) a where a.n is not null group by a.n) b), '{}')
    where t.espaco_id = p_espaco and t.pessoas && p_de;
  get diagnostics v_mom = row_count;
  return jsonb_build_object('midias', v_mid, 'momentos', v_mom);
end $$;
revoke all on function public.mem_pessoa_trocar(uuid, text[], text) from public, anon;
grant execute on function public.mem_pessoa_trocar(uuid, text[], text) to authenticated;

commit;
notify pgrst, 'reload schema';
