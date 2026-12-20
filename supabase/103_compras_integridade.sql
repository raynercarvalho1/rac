-- 103 · Integridade da Central de Compras (auditoria de 20/12/2026). APLICADA EM PRODUÇÃO em 20/12/2026 (apply_migration 103_compras_integridade, conferida por leitura); aditiva e pode rodar de novo sem erro.
-- Motivo (caso real): a mesma foto de cupom (Raia Drogasil, nota 69655, R$ 47,78) foi confirmada duas vezes com 36 minutos de intervalo. As defesas
--   existentes não pegaram: o iPhone entrega bytes diferentes a cada escolha da mesma foto (SHA-256 diferente), a leitura por IA não trouxe chave nem CNPJ,
--   e na segunda leitura a data saiu 19/12 em vez de 16/12, então o índice notas_numero_unico (mercado, número, DATA) também não barrou.
-- O que muda:
--   1) nf_emit_parecido / nf_existente_numero: a mesma nota reconhecida por NÚMERO + MODELO + VALOR + EMITENTE (CNPJ quando os dois têm; senão o nome),
--      com série compatível e sem chaves diferentes. Data e arquivo NÃO entram (é justamente o que a leitura erra). Estabelecimento + data + valor sozinhos
--      nunca são chave de duplicidade.
--   2) nota_fiscal_confirmar (a única gravação da tela): foto/PDF com número passa por (1) ANTES de gravar, sob trava por casa + número (dois cliques ou
--      duas abas ao mesmo tempo esperam um pelo outro). Achou: nada é gravado, a tentativa fica registrada como "duplicada" (observabilidade) e a tela
--      recebe a nota que já existe. A repetição do mesmo clique (mesmo idem) continua idempotente como antes.
--   3) Tabela NOVA public.compras_revisoes: a decisão sobre cada caso suspeito (arquivada como repetida, legítima, nota fiscal repetida, restaurada), com a
--      cópia integral do que saiu (nota do Mercado + itens + entradas) para restaurar com os MESMOS ids. Só leitura para o site; escrita só pelas funções.
--   4) compras_repetida_arquivar / compras_repetida_legitima / compras_nf_repetida / compras_revisao_desfazer: o dono ou a casa decide; nada é automático.
--      Arquivar tira a compra repetida das tabelas vivas (todo total, gráfico, Radar e resumo deixam de contá-la na origem) e liga a entrada fiscal dela
--      à compra mantida (ja_no_mercado). Desfazer devolve tudo como era.
-- Não muda: nenhuma linha existente; nenhuma regra de gravação de XML (a chave de acesso já é única).
-- Rollback: drop function public.compras_revisao_desfazer(uuid), public.compras_nf_repetida(uuid, uuid), public.compras_repetida_legitima(uuid, uuid),
--   public.compras_repetida_arquivar(uuid, uuid, text), public.nf_existente_numero(uuid, uuid, jsonb), public.nf_emit_parecido(text, text);
--   drop table public.compras_revisoes; e recriar nota_fiscal_confirmar pela 060 (só depois de restaurar o que foi arquivado).
-- Requer a 002 (casa), a 022 (rac_aal_ok), a 037 (foto/PDF), a 050 (catálogo), a 059 e a 060 (confirmação única).
begin;

-- 1) a mesma nota pelo número ---------------------------------------------------------------------------------------------------------------
/* nomes de emitente lidos de jeitos diferentes ("RAIADROGASIL SA", "Raia Drogasil S/A"): só letras e dígitos, e um contém o começo do outro */
create or replace function public.nf_emit_parecido(a text, b text) returns boolean
  language sql immutable set search_path = '' as $$
  select case when length(x) < 4 or length(y) < 4 then false
              else position(left(x, 6) in y) > 0 or position(left(y, 6) in x) > 0 end
    from (select upper(regexp_replace(coalesce(a, ''), '[^A-Za-z0-9]', '', 'g')) as x, upper(regexp_replace(coalesce(b, ''), '[^A-Za-z0-9]', '', 'g')) as y) t
$$;
revoke all on function public.nf_emit_parecido(text, text) from public, anon;
grant execute on function public.nf_emit_parecido(text, text) to authenticated;

/* a nota desta casa (outra que não p_id) com o mesmo número, modelo e valor, do mesmo emitente; série e chave não podem divergir. Null = nenhuma. */
create or replace function public.nf_existente_numero(p_casa uuid, p_id uuid, p_nota jsonb) returns jsonb
  language plpgsql stable security invoker set search_path = '' as $$
declare v uuid; v_num text := ltrim(coalesce(p_nota->>'numero', ''), '0'); v_tot numeric; v_ser text := nullif(p_nota->>'serie', '');
begin
  if v_num = '' or v_num !~ '^\d{1,9}$' or (p_nota->>'valor_total') is null or (p_nota->>'valor_total') !~ '^-?[0-9]*\.?[0-9]+$' then return null; end if;
  v_tot := (p_nota->>'valor_total')::numeric;
  select n.id into v from public.notas_fiscais n
   where n.user_id = p_casa and n.id is distinct from p_id and n.numero is not null and ltrim(n.numero, '0') = v_num
     and n.modelo = coalesce(p_nota->>'modelo', n.modelo)
     and abs(n.valor_total - v_tot) <= 0.01
     and (n.serie is null or v_ser is null or v_ser !~ '^\d{1,3}$' or n.serie::integer = v_ser::integer)
     and not (n.chave is not null and nullif(p_nota->>'chave', '') is not null and n.chave <> p_nota->>'chave')
     and case when n.emitente_cnpj is not null and nullif(p_nota->>'emitente_cnpj', '') is not null then n.emitente_cnpj = p_nota->>'emitente_cnpj'
              else public.nf_emit_parecido(n.emitente_nome, p_nota->>'emitente_nome') end
   order by n.criado_em limit 1;
  if v is null then return null; end if;
  return jsonb_build_object('id', v, 'motivo', 'numero');
end $$;
revoke all on function public.nf_existente_numero(uuid, uuid, jsonb) from public, anon, authenticated;

-- 2) a confirmação única passa pela conferência do número antes de gravar foto/PDF -------------------------------------------------------------
create or replace function public.nota_fiscal_confirmar(p_formato text, p_nota jsonb, p_itens jsonb, p_docs jsonb, p_proc jsonb, p_conferir boolean, p_decisoes jsonb)
  returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_casa uuid := public.dono_da_casa(); v_r jsonb; v_id uuid; v_sit text; v_ok boolean := false; v_ent public.notas_fiscais_entradas%rowtype; v_e jsonb; v_conf boolean;
  v_dup jsonb; v_tid uuid; v_uuid constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if (select auth.uid()) is null or v_casa is null then raise exception 'nota_fiscal_confirmar: faça login' using errcode = '42501'; end if;
  if not (select public.rac_aal_ok()) then raise exception 'nota_fiscal_confirmar: confirme o código do app de segurança (MFA)' using errcode = '42501'; end if;
  if p_formato is null or p_formato not in ('xml', 'doc') then raise exception 'nota_fiscal_confirmar: formato inválido' using errcode = '22023'; end if;
  if jsonb_typeof(p_decisoes) is distinct from 'object' or jsonb_typeof(p_decisoes->'itens') is distinct from 'array' or jsonb_array_length(p_decisoes->'itens') > 990
     or pg_column_size(p_decisoes) > 200000 then raise exception 'nota_fiscal_confirmar: decisões inválidas' using errcode = '22023'; end if;
  if jsonb_typeof(p_nota) is distinct from 'object' then raise exception 'nota_fiscal_confirmar: nota inválida' using errcode = '22023'; end if;
  v_sit := p_nota->>'situacao';
  /* 060: foto/PDF abaixo de 60% de confiança não se confirma (regra do dono, 20/11/2026; a tela já bloqueia, o banco repete a regra) */
  if p_formato = 'doc' and (p_proc is null or (p_proc->>'confianca') is null or (p_proc->>'confianca') !~ '^[0-9]*\.?[0-9]+$' or (p_proc->>'confianca')::numeric < 0.6) then
    raise exception 'nota_fiscal_confirmar: confiança da leitura abaixo do mínimo de 60%%; leia de novo com outra foto' using errcode = '22023'; end if;
  if v_sit in ('cancelada', 'rejeitada') then raise exception 'nota_fiscal_confirmar: nota % não vale como compra; nada foi gravado', v_sit using errcode = '22023'; end if;

  /* 103: foto/PDF com número: a mesma nota (número + modelo + valor + emitente) não entra de novo, mesmo com outra data lida ou outro arquivo.
     A trava por casa + número faz duas confirmações simultâneas da mesma nota esperarem uma pela outra; o mesmo clique repetido (idem) segue o caminho de antes. */
  if p_formato = 'doc' and coalesce(p_nota->>'numero', '') ~ '^\d{1,9}$' and coalesce(p_nota->>'id', '') ~ v_uuid and coalesce(p_proc->>'idem', '') ~ v_uuid then
    perform pg_advisory_xact_lock(public.nf_trava(v_casa::text || ':numero:' || ltrim(p_nota->>'numero', '0')));
    if not exists (select 1 from public.notas_fiscais_tentativas t where t.user_id = v_casa and t.idem = (p_proc->>'idem')::uuid) then
      v_dup := public.nf_existente_numero(v_casa, (p_nota->>'id')::uuid, p_nota);
      if v_dup is not null then
        v_tid := gen_random_uuid();
        perform public.nf_tentativa_gravar(v_tid, v_casa, (p_proc->>'idem')::uuid, (v_dup->>'id')::uuid, case when p_nota->>'formato_origem' = 'pdf' then 'pdf' else 'foto' end,
          'duplicada', case when p_proc->>'classe' in ('consistente', 'divergente', 'baixa_confianca') then p_proc->>'classe' else 'consistente' end,
          case when v_sit in ('autorizada', 'contingencia', 'pendente') then v_sit end, least(1, (p_proc->>'confianca')::numeric), coalesce(p_proc->>'revisada', '') = 'true',
          null, null, jsonb_build_array('Mesmo número, valor e emitente de uma nota já gravada: nada foi gravado de novo.'), '[]'::jsonb,
          left(p_proc->>'modelo_ia', 60), null, '[]'::jsonb);
        v_r := jsonb_build_object('id', v_dup->>'id', 'criado', false, 'ja_existia', false, 'duplicada', true, 'motivo', 'numero', 'resultado', 'duplicada', 'tentativa_id', v_tid,
          'docs_para_apagar', coalesce((select jsonb_agg(e->>'path') from jsonb_array_elements(case when jsonb_typeof(p_docs) = 'array' then p_docs else '[]'::jsonb end) e
                                         where e->>'path' is not null and not public.nf_path_registrado(e->>'path')), '[]'::jsonb));
        select * into v_ent from public.notas_fiscais_entradas where nota_id = (v_dup->>'id')::uuid and user_id = v_casa;
        return jsonb_build_object('gravada', false, 'fiscal', v_r, 'nota_id', (v_dup->>'id')::uuid,
          'entrada', case when v_ent.id is null then null else jsonb_build_object('estado', v_ent.estado, 'mercado_nota_id', v_ent.mercado_nota_id, 'confirmado_em', v_ent.confirmado_em, 'erro', v_ent.erro, 'revisar', v_ent.revisar) end);
      end if;
    end if;
  end if;

  /* a gravação fiscal é a das migrations 034 (XML) e 037/039 (foto, PDF), sem nenhuma mudança. A conferência só vale para XML autorizado (decisão do dono). */
  if p_formato = 'xml' then
    v_conf := coalesce(p_conferir, false) and v_sit = 'autorizada';
    v_r := public.nota_fiscal_salvar(p_nota, p_itens, p_docs, v_conf);
    v_ok := coalesce((v_r->>'criado')::boolean, false) or coalesce((v_r->>'ja_existia')::boolean, false);
  else
    v_r := public.nota_fiscal_salvar_doc(p_nota, p_itens, p_docs, p_proc);
    v_ok := (v_r->>'resultado') in ('validada', 'pendente_fiscal') and (coalesce((v_r->>'criado')::boolean, false) or coalesce((v_r->>'ja_existia')::boolean, false));
  end if;
  v_id := nullif(v_r->>'id', '')::uuid;

  if not v_ok or v_id is null then      -- bloqueada ou duplicada: nada de confirmação; se a nota que já existe tem entrada, a tela é informada
    select * into v_ent from public.notas_fiscais_entradas where nota_id = v_id and user_id = v_casa;
    return jsonb_build_object('gravada', false, 'fiscal', v_r, 'nota_id', v_id,
      'entrada', case when v_ent.id is null then null else jsonb_build_object('estado', v_ent.estado, 'mercado_nota_id', v_ent.mercado_nota_id, 'confirmado_em', v_ent.confirmado_em, 'erro', v_ent.erro, 'revisar', v_ent.revisar) end);
  end if;

  perform pg_advisory_xact_lock(public.nf_trava(v_casa::text || ':entrada:' || v_id::text));
  insert into public.notas_fiscais_entradas (user_id, nota_id, confirmado_por, estado, decisoes) values (v_casa, v_id, (select auth.uid()), 'pendente', p_decisoes) on conflict (nota_id) do nothing;
  select * into v_ent from public.notas_fiscais_entradas where nota_id = v_id and user_id = v_casa;
  v_e := public.nf_entrada_processar(v_ent.id);     -- já concluída: devolve como está (idempotente); pendente ou falhou: tenta de novo com as decisões guardadas
  return jsonb_build_object('gravada', true, 'fiscal', v_r, 'nota_id', v_id, 'entrada', v_e);
end $$;
revoke all on function public.nota_fiscal_confirmar(text, jsonb, jsonb, jsonb, jsonb, boolean, jsonb) from public, anon;
grant execute on function public.nota_fiscal_confirmar(text, jsonb, jsonb, jsonb, jsonb, boolean, jsonb) to authenticated;

-- 3) as decisões de revisão, com a cópia do que saiu ------------------------------------------------------------------------------------------
create table if not exists public.compras_revisoes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  par           text not null check (par ~ '^[0-9a-f-]{36}:[0-9a-f-]{36}$'),            -- os dois ids em ordem (o caso), para não decidir o mesmo par duas vezes
  tipo          text not null check (tipo in ('compra_repetida', 'nf_repetida')),
  decisao       text not null check (decisao in ('arquivada', 'legitima', 'ligada', 'desfeita')),
  repetida_id   uuid,                                                                   -- a compra (notas.id) ou nota fiscal (notas_fiscais.id) que saiu da conta
  mantida_id    uuid,                                                                   -- a que ficou
  motivo        text check (motivo is null or length(motivo) <= 300),
  copia         jsonb not null default '{}'::jsonb check (jsonb_typeof(copia) = 'object' and pg_column_size(copia) <= 500000),
  decidido_por  uuid references auth.users(id) on delete set null,
  decidido_em   timestamptz not null default now(),
  desfeito_em   timestamptz
);
create unique index if not exists compras_revisoes_par on public.compras_revisoes (user_id, par) where decisao <> 'desfeita';

alter table public.compras_revisoes enable row level security;
drop policy if exists "casa" on public.compras_revisoes;
create policy "casa" on public.compras_revisoes for select to authenticated using (user_id = (select public.dono_da_casa()));
drop policy if exists "mfa" on public.compras_revisoes;
create policy "mfa" on public.compras_revisoes as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));
revoke all on public.compras_revisoes from public, anon, authenticated;
grant select on public.compras_revisoes to authenticated;

-- 4) as ações de revisão (dono ou casa; nunca automáticas) ------------------------------------------------------------------------------------
create or replace function public.compras_par(a uuid, b uuid) returns text language sql immutable set search_path = '' as $$
  select case when a::text < b::text then a::text || ':' || b::text else b::text || ':' || a::text end $$;
revoke all on function public.compras_par(uuid, uuid) from public, anon;
grant execute on function public.compras_par(uuid, uuid) to authenticated;

/* tira das tabelas vivas a compra repetida do Mercado, guardando a cópia integral; a entrada fiscal dela passa a apontar para a mantida */
create or replace function public.compras_repetida_arquivar(p_repetida uuid, p_mantida uuid, p_motivo text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare v_casa uuid := public.dono_da_casa(); v_n public.notas%rowtype; v_m public.notas%rowtype; v_copia jsonb; v_id uuid;
begin
  if (select auth.uid()) is null or v_casa is null then raise exception 'compras_repetida_arquivar: faça login' using errcode = '42501'; end if;
  if not (select public.rac_aal_ok()) then raise exception 'compras_repetida_arquivar: confirme o código do app de segurança (MFA)' using errcode = '42501'; end if;
  if p_repetida is null or p_mantida is null or p_repetida = p_mantida then raise exception 'compras_repetida_arquivar: escolha duas compras diferentes' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(public.nf_trava(v_casa::text || ':revisao:' || public.compras_par(p_repetida, p_mantida)));
  select * into v_n from public.notas where id = p_repetida and user_id = v_casa for update;
  if not found then raise exception 'compras_repetida_arquivar: a compra repetida não existe (já arquivada?)' using errcode = 'P0002'; end if;
  select * into v_m from public.notas where id = p_mantida and user_id = v_casa;
  if not found then raise exception 'compras_repetida_arquivar: a compra que fica não existe' using errcode = 'P0002'; end if;
  if v_n.mercado_id <> v_m.mercado_id or abs(v_n.total - v_m.total) > 0.01 then
    raise exception 'compras_repetida_arquivar: só arquiva compra do mesmo estabelecimento e do mesmo valor' using errcode = '22023'; end if;
  v_copia := jsonb_build_object('nota', to_jsonb(v_n),
    'itens', coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at, i.id) from public.itens i where i.nota_id = p_repetida), '[]'::jsonb),
    'entradas', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'estado', e.estado, 'mercado_nota_id', e.mercado_nota_id)) from public.notas_fiscais_entradas e
                          where e.user_id = v_casa and e.mercado_nota_id = p_repetida), '[]'::jsonb));
  update public.notas_fiscais_entradas set estado = 'ja_no_mercado', mercado_nota_id = p_mantida, atualizado_em = now()
   where user_id = v_casa and mercado_nota_id = p_repetida;
  insert into public.compras_revisoes (user_id, par, tipo, decisao, repetida_id, mantida_id, motivo, copia, decidido_por)
    values (v_casa, public.compras_par(p_repetida, p_mantida), 'compra_repetida', 'arquivada', p_repetida, p_mantida, left(p_motivo, 300), v_copia, (select auth.uid()))
    returning id into v_id;
  delete from public.notas where id = p_repetida and user_id = v_casa;     -- os itens saem junto (cascade); a cópia está em compras_revisoes
  return jsonb_build_object('ok', true, 'revisao_id', v_id, 'itens', jsonb_array_length(v_copia->'itens'));
end $$;
revoke all on function public.compras_repetida_arquivar(uuid, uuid, text) from public, anon;
grant execute on function public.compras_repetida_arquivar(uuid, uuid, text) to authenticated;

/* o dono conferiu e as duas são compras de verdade: o par sai da lista de suspeitos (sem mexer em nada) */
create or replace function public.compras_repetida_legitima(p_a uuid, p_b uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare v_casa uuid := public.dono_da_casa(); v_id uuid; v_tipo text;
begin
  if (select auth.uid()) is null or v_casa is null then raise exception 'compras_repetida_legitima: faça login' using errcode = '42501'; end if;
  if not (select public.rac_aal_ok()) then raise exception 'compras_repetida_legitima: confirme o código do app de segurança (MFA)' using errcode = '42501'; end if;
  if p_a is null or p_b is null or p_a = p_b then raise exception 'compras_repetida_legitima: escolha dois registros diferentes' using errcode = '22023'; end if;
  v_tipo := case when (select count(*) from public.notas where user_id = v_casa and id in (p_a, p_b)) = 2 then 'compra_repetida'
                 when (select count(*) from public.notas_fiscais where user_id = v_casa and id in (p_a, p_b)) = 2 then 'nf_repetida' end;
  if v_tipo is null then raise exception 'compras_repetida_legitima: os dois registros precisam existir' using errcode = 'P0002'; end if;
  insert into public.compras_revisoes (user_id, par, tipo, decisao, decidido_por) values (v_casa, public.compras_par(p_a, p_b), v_tipo, 'legitima', (select auth.uid()))
    on conflict (user_id, par) where decisao <> 'desfeita' do nothing returning id into v_id;
  return jsonb_build_object('ok', true, 'revisao_id', v_id);
end $$;
revoke all on function public.compras_repetida_legitima(uuid, uuid) from public, anon;
grant execute on function public.compras_repetida_legitima(uuid, uuid) to authenticated;

/* a mesma nota fiscal gravada duas vezes na Central Fiscal (só uma foi para o Mercado): a repetida passa a apontar para a compra da mantida, sem criar compra */
create or replace function public.compras_nf_repetida(p_repetida uuid, p_mantida uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare v_casa uuid := public.dono_da_casa(); v_alvo uuid; v_ant jsonb; v_id uuid;
begin
  if (select auth.uid()) is null or v_casa is null then raise exception 'compras_nf_repetida: faça login' using errcode = '42501'; end if;
  if not (select public.rac_aal_ok()) then raise exception 'compras_nf_repetida: confirme o código do app de segurança (MFA)' using errcode = '42501'; end if;
  if p_repetida is null or p_mantida is null or p_repetida = p_mantida then raise exception 'compras_nf_repetida: escolha duas notas diferentes' using errcode = '22023'; end if;
  if (select count(*) from public.notas_fiscais where user_id = v_casa and id in (p_repetida, p_mantida)) <> 2 then raise exception 'compras_nf_repetida: as duas notas precisam existir' using errcode = 'P0002'; end if;
  perform pg_advisory_xact_lock(public.nf_trava(v_casa::text || ':revisao:' || public.compras_par(p_repetida, p_mantida)));
  select e.mercado_nota_id into v_alvo from public.notas_fiscais_entradas e where e.user_id = v_casa and e.nota_id = p_mantida and e.mercado_nota_id is not null;
  if v_alvo is null then raise exception 'compras_nf_repetida: a nota que fica ainda não está no Mercado' using errcode = '22023'; end if;
  select to_jsonb(e) into v_ant from public.notas_fiscais_entradas e where e.user_id = v_casa and e.nota_id = p_repetida;
  if v_ant is not null and (v_ant->>'mercado_nota_id') is not null and (v_ant->>'mercado_nota_id')::uuid <> v_alvo then
    raise exception 'compras_nf_repetida: a nota repetida já tem compra própria no Mercado; arquive a compra repetida' using errcode = '22023'; end if;
  insert into public.notas_fiscais_entradas (user_id, nota_id, estado, mercado_nota_id, origem, decisoes) values (v_casa, p_repetida, 'ja_no_mercado', v_alvo, 'reconciliacao', '{}'::jsonb)
    on conflict (nota_id) do update set estado = 'ja_no_mercado', mercado_nota_id = v_alvo, atualizado_em = now();
  insert into public.compras_revisoes (user_id, par, tipo, decisao, repetida_id, mantida_id, copia, decidido_por)
    values (v_casa, public.compras_par(p_repetida, p_mantida), 'nf_repetida', 'ligada', p_repetida, p_mantida, jsonb_build_object('entrada_antes', v_ant), (select auth.uid()))
    returning id into v_id;
  return jsonb_build_object('ok', true, 'revisao_id', v_id, 'mercado_nota_id', v_alvo);
end $$;
revoke all on function public.compras_nf_repetida(uuid, uuid) from public, anon;
grant execute on function public.compras_nf_repetida(uuid, uuid) to authenticated;

/* desfaz uma decisão: a compra arquivada volta com os mesmos ids (itens e entradas incluídos); "legítima" e "ligada" voltam a ser casos em aberto */
create or replace function public.compras_revisao_desfazer(p_id uuid) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare v_casa uuid := public.dono_da_casa(); v public.compras_revisoes%rowtype; v_e jsonb; v_ant jsonb;
begin
  if (select auth.uid()) is null or v_casa is null then raise exception 'compras_revisao_desfazer: faça login' using errcode = '42501'; end if;
  if not (select public.rac_aal_ok()) then raise exception 'compras_revisao_desfazer: confirme o código do app de segurança (MFA)' using errcode = '42501'; end if;
  select * into v from public.compras_revisoes where id = p_id and user_id = v_casa and decisao <> 'desfeita' for update;
  if not found then raise exception 'compras_revisao_desfazer: decisão não encontrada (já desfeita?)' using errcode = 'P0002'; end if;
  if v.decisao = 'arquivada' then
    insert into public.notas select * from jsonb_populate_record(null::public.notas, v.copia->'nota');
    insert into public.itens select r.* from jsonb_populate_recordset(null::public.itens, v.copia->'itens') r;
    update public.itens i set produto_id = null where i.nota_id = v.repetida_id and i.produto_id is not null and not exists (select 1 from public.produtos p where p.id = i.produto_id);
    for v_e in select e from jsonb_array_elements(v.copia->'entradas') e loop
      update public.notas_fiscais_entradas set estado = v_e->>'estado', mercado_nota_id = v.repetida_id, atualizado_em = now() where id = (v_e->>'id')::uuid and user_id = v_casa;
    end loop;
  elsif v.decisao = 'ligada' then
    v_ant := v.copia->'entrada_antes';
    if v_ant is null or jsonb_typeof(v_ant) = 'null' then delete from public.notas_fiscais_entradas where user_id = v_casa and nota_id = v.repetida_id and origem = 'reconciliacao';
    else update public.notas_fiscais_entradas set estado = v_ant->>'estado', mercado_nota_id = nullif(v_ant->>'mercado_nota_id', '')::uuid, atualizado_em = now()
          where user_id = v_casa and nota_id = v.repetida_id; end if;
  end if;
  update public.compras_revisoes set decisao = 'desfeita', desfeito_em = now() where id = p_id;
  return jsonb_build_object('ok', true, 'decisao', v.decisao);
end $$;
revoke all on function public.compras_revisao_desfazer(uuid) from public, anon;
grant execute on function public.compras_revisao_desfazer(uuid) to authenticated;

-- catálogo da auditoria (050)
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('compras_revisoes', true, true, '103', 'dado pessoal da conta: decisões sobre compras repetidas e a cópia do que foi arquivado; trava "mfa" e backup do site (NUCLEO.SEG_TABELAS)')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select proname from pg_proc where proname in ('nf_existente_numero','nf_emit_parecido','compras_par','compras_repetida_arquivar','compras_repetida_legitima','compras_nf_repetida','compras_revisao_desfazer');  -- 7
--   select relrowsecurity from pg_class where relname = 'compras_revisoes';                                                       -- true
--   select position('nf_existente_numero' in pg_get_functiondef('public.nota_fiscal_confirmar'::regproc)) > 0;                   -- true
