-- 111 · A Lista de compras é o espelho da nota "Lista de compras" do iPhone (decisão do dono, 22/12/2026). Ordem: antes da função garmin e do site. Pode rodar de novo sem erro. Requer a 009.
-- A nota manda: o que entra, o que está marcado, a seção e a ordem. O que foi posto pelo site, pela Siri ou pelo RAC (nota_chave nula) nunca é apagado por aqui; o mesmo item em aberto nos dois lugares vira um só.
alter table public.lista add column if not exists nota_chave text, add column if not exists nota_feito boolean, add column if not exists secao text, add column if not exists ordem integer;
comment on column public.lista.nota_chave is 'Item que veio da nota do iPhone (nome normalizado); nula = posto pelo RAC.';
comment on column public.lista.nota_feito is 'A marca na última leitura da nota: só uma mudança NA NOTA troca "feito", para não desfazer o que foi marcado no site.';

create or replace function public.lista_nota_sincronizar(p_user uuid, p_itens jsonb) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare i jsonb; a uuid; r public.lista%rowtype; k text; f boolean; s text; n integer; novos integer := 0; mudaram integer := 0; sairam integer := 0; chaves text[] := '{}';
begin
  if p_user is null or jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) > 500 then raise exception 'pedido inválido'; end if;
  perform pg_advisory_xact_lock(hashtextextended('lista_nota:' || p_user::text, 0));   -- os dois celulares podem ler a nota ao mesmo tempo
  -- um backup restaurado pode trazer o mesmo item duas vezes: fica o mais antigo
  delete from public.lista a using public.lista b where a.user_id = p_user and b.user_id = p_user and a.tipo = 'compra' and b.tipo = 'compra' and a.nota_chave = b.nota_chave and (b.criado, b.id) < (a.criado, a.id);
  for i in select e from jsonb_array_elements(p_itens) e loop
    k := left(i->>'chave', 200); f := coalesce((i->>'feito')::boolean, false); s := nullif(left(i->>'secao', 60), ''); n := (i->>'ordem')::integer;
    continue when coalesce(k, '') = '' or coalesce(i->>'item', '') = '' or k = any (chaves);
    chaves := chaves || k; a := nullif(i->>'adota', '')::uuid;
    select * into r from public.lista l where l.user_id = p_user and l.tipo = 'compra' and l.nota_chave = k for update;
    if found then   -- já estava na nota: o repetido em aberto, posto pelo RAC, se une a ele quando a nota também pede o item
      if a is not null and not f then
        delete from public.lista l where l.id = a and l.user_id = p_user and l.tipo = 'compra' and l.nota_chave is null and not l.feito;
        -- pedido de novo no RAC depois de marcado só no site: volta a faltar
        if found and r.feito then update public.lista l set feito = false, feito_em = null where l.id = r.id; r.feito := false; r.feito_em := null; end if;
      end if;
    elsif a is not null then
      select * into r from public.lista l where l.id = a and l.user_id = p_user and l.tipo = 'compra' and l.nota_chave is null and not l.feito for update;
    end if;
    if r.id is null then
      insert into public.lista (user_id, criado_por, tipo, item, feito, nota_chave, nota_feito, secao, ordem) values (p_user, p_user, 'compra', left(i->>'item', 200), f, k, f, s, n);
      if not f then novos := novos + 1; end if;
    else
      if r.nota_feito is distinct from f and r.feito <> f then mudaram := mudaram + 1; end if;
      -- só escreve o que mudou: cada escrita acorda as telas abertas (tempo real)
      update public.lista l set item = left(i->>'item', 200), secao = s, ordem = n, nota_chave = k, nota_feito = f, qtd = case when (i->>'sem_qtd')::boolean then null else l.qtd end,
             feito = case when r.nota_feito is distinct from f then f else r.feito end,
             feito_em = case when r.nota_feito is distinct from f and r.feito <> f then case when f then now() end else r.feito_em end
       where l.id = r.id and (l.item, l.secao, l.ordem, l.nota_chave, l.nota_feito) is distinct from (left(i->>'item', 200), s, n, k, f);
    end if;
  end loop;
  delete from public.lista l where l.user_id = p_user and l.tipo = 'compra' and l.nota_chave is not null and l.nota_chave <> all (chaves);
  get diagnostics sairam = row_count;
  return jsonb_build_object('novos', novos, 'mudaram', mudaram, 'sairam', sairam,
    'abertos', (select count(*) from public.lista l where l.user_id = p_user and l.tipo = 'compra' and l.nota_chave is not null and not l.feito));
end $$;
revoke all on function public.lista_nota_sincronizar(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.lista_nota_sincronizar(uuid, jsonb) to service_role;
notify pgrst, 'reload schema';
