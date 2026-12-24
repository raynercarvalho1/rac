-- 112 · Caixa de entrada inteligente e ponto exato das fotos (decisões do dono, 24/12/2026). APLICADA em 24/12/2026. Pode rodar de novo sem erro. Requer a 073, a 074, a 071, a 088, a 104 e a 107.
-- O que muda (aditiva: nenhuma linha existente muda, fora a lista de ações de IA ligadas):
--   1) mem_midias ganha lat, lon (o ponto exato da foto) e local_texto (região e cidade). Autorização expressa do dono: o RAC passa a guardar o GPS das fotos. Quem lê é quem já lê a Memórias (espaço Casa).
--   2) mem_pontos(espaço): os pontos que PODEM ir ao mapa. Foto tirada perto da casa ou do trabalho de alguém da casa fica de fora, e sem nenhuma casa cadastrada nenhum ponto sai.
--   3) captura_itens.leitura: o que o RAC leu do arquivo (data, ponto, se parece documento e a identificação pela IA). Privada do autor, como o resto do item.
--   4) cap_atalho_arquivo devolve também quantas fotos chegaram pelo atalho nos últimos 5 minutos (para o aviso dizer "3 fotos recebidas"); aviso novo casa.guarda no catálogo.
--   5) limpeza da cópia: a foto que virou memória sai da Caixa depois de 30 dias (cap_memorias_vencidas e cap_memorias_apagar, só service_role; rotina das 6h da garmin), e só com a memória intacta.
--   6) ia_config: 'caixa.identificar' entra na lista permitida, proibida para a casa, e é ligada no modo REAL (dentro do limite mensal que já existe).
-- Rollback: drop function public.mem_pontos(uuid); drop function public.cap_memorias_vencidas(uuid); drop function public.cap_memorias_apagar(uuid, uuid[]); alter table public.mem_midias drop column lat, drop column lon, drop column local_texto; alter table public.captura_itens drop column leitura;
--   update public.ia_config set acoes_reais = array_remove(acoes_reais, 'caixa.identificar'); rodar de novo a 088 (cap_atalho_arquivo), o bloco 1 da 107 e as restrições da 104.
begin;

-- 1) o ponto exato -------------------------------------------------------------------------------------------------------
alter table public.mem_midias add column if not exists lat numeric(9, 6);
alter table public.mem_midias add column if not exists lon numeric(9, 6);
alter table public.mem_midias add column if not exists local_texto text;
alter table public.mem_midias drop constraint if exists mem_midias_ponto;
alter table public.mem_midias add constraint mem_midias_ponto
  check ((lat is null) = (lon is null) and (lat is null or (lat between -90 and 90 and lon between -180 and 180 and not (lat = 0 and lon = 0))));
alter table public.mem_midias drop constraint if exists mem_midias_local_texto;
alter table public.mem_midias add constraint mem_midias_local_texto check (length(local_texto) <= 240);
grant update (lat, lon, local_texto) on public.mem_midias to authenticated;

-- 2) os pontos do mapa ---------------------------------------------------------------------------------------------------
-- {casa: há casa cadastrada?, ocultas: quantas fotos têm ponto e não saem, pontos: [{id, lat, lon}]}. Raio de 200 m; 1 km quando a posição da casa é aproximada.
create or replace function public.mem_pontos(p_espaco uuid) returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare v_dono uuid; v_pessoas uuid[]; v_casa boolean; v_pontos jsonb; v_total integer;
begin
  if (select auth.uid()) is null or not public.rac_aal_ok() or not public.rac_pode_no_espaco(p_espaco, 'ler') then raise exception 'sem_permissao' using errcode = '42501'; end if;
  select e.casa_de into v_dono from public.espacos e where e.id = p_espaco;
  select array_agg(m.membro) into v_pessoas from public.membros m where m.dono = v_dono;
  v_pessoas := coalesce(v_pessoas, '{}') || v_dono;
  v_casa := exists (select 1 from public.lugares l where l.tipo = 'casa' and l.criado_por = any (v_pessoas));
  select count(*) into v_total from public.mem_midias x join public.arquivos a on a.id = x.arquivo_id
   where x.espaco_id = p_espaco and x.lat is not null and a.estado = 'pronto' and a.excluido_em is null;
  if not v_casa then return jsonb_build_object('casa', false, 'ocultas', v_total, 'pontos', '[]'::jsonb); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.arquivo_id, 'lat', x.lat, 'lon', x.lon) order by x.arquivo_id), '[]'::jsonb) into v_pontos
    from public.mem_midias x join public.arquivos a on a.id = x.arquivo_id
   where x.espaco_id = p_espaco and x.lat is not null and a.estado = 'pronto' and a.excluido_em is null
     and not exists (
       select 1 from public.lugares l
        where l.tipo in ('casa', 'trabalho') and l.criado_por = any (v_pessoas)
          and sqrt(power((x.lat - l.lat)::float8 * 111320, 2) + power((x.lon - l.lon)::float8 * 111320 * cos(radians(l.lat::float8)), 2)) <= case when l.precisao = 'exata' then 200 else 1000 end);
  return jsonb_build_object('casa', true, 'ocultas', v_total - jsonb_array_length(v_pontos), 'pontos', v_pontos);
end $$;
revoke all on function public.mem_pontos(uuid) from public, anon;
grant execute on function public.mem_pontos(uuid) to authenticated;

-- 3) a leitura do item da Caixa ------------------------------------------------------------------------------------------
alter table public.captura_itens add column if not exists leitura jsonb;
alter table public.captura_itens drop constraint if exists captura_leitura_forma;
alter table public.captura_itens add constraint captura_leitura_forma check (leitura is null or (jsonb_typeof(leitura) = 'object' and pg_column_size(leitura) <= 16384));

-- 4) atalho e aviso ------------------------------------------------------------------------------------------------------
create or replace function public.cap_atalho_arquivo(p_user uuid, p_id uuid, p_texto text, p_anexo jsonb) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_texto text := left(btrim(regexp_replace(coalesce(p_texto, ''), '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]', '', 'g')), 2000);
  v_espaco uuid;
  v_path text := coalesce(p_anexo ->> 'path', '');
  v_tipo text := coalesce(p_anexo ->> 'tipo', '');
begin
  if p_id is null or jsonb_typeof(p_anexo) is distinct from 'object' then return jsonb_build_object('ok', false, 'erro', 'entrada_invalida'); end if;
  select id into v_espaco from public.espacos where dono = p_user and tipo = 'pessoal';
  if v_espaco is null then return jsonb_build_object('ok', false, 'erro', 'sem_espaco'); end if;
  if v_path not like v_espaco::text || '/' || p_user::text || '/' || p_id::text || '/%' or v_path like '%..%' then
    return jsonb_build_object('ok', false, 'erro', 'caminho_invalido');
  end if;
  if exists (select 1 from public.captura_itens where id = p_id) then return jsonb_build_object('ok', true, 'id', p_id, 'repetido', true); end if;
  insert into public.captura_itens (id, espaco_id, criado_por, tipo, conteudo, anexos, origem, leitura)
  values (p_id, v_espaco, p_user, case when v_tipo like 'image/%' then 'foto' else 'arquivo' end, v_texto,
          jsonb_build_array(jsonb_build_object('path', v_path, 'nome', left(coalesce(p_anexo ->> 'nome', 'arquivo'), 120), 'tipo', left(v_tipo, 100),
            'tamanho', coalesce((p_anexo ->> 'tamanho')::bigint, 0))), 'atalho',
          case when jsonb_typeof(p_anexo -> 'leitura') = 'object' then p_anexo -> 'leitura' end);
  return jsonb_build_object('ok', true, 'id', p_id, 'repetido', false,
    'recentes', (select count(*) from public.captura_itens c where c.criado_por = p_user and c.origem = 'atalho' and c.tipo = 'foto' and c.estado = 'pendente' and c.criado_em > now() - interval '5 minutes'));
end $$;
revoke all on function public.cap_atalho_arquivo(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.cap_atalho_arquivo(uuid, uuid, text, jsonb) to service_role;

create or replace function public.notif_tipo_valido(p_cat text, p_tipo text) returns boolean
  language sql immutable set search_path = '' as $$
  select (p_cat, p_tipo) in (
    ('resumos', 'manha'), ('resumos', 'noite'),
    ('agenda', 'lembrete'), ('casa', 'napper'), ('casa', 'guarda'),
    ('compras', 'precos'), ('compras', 'semana_casa'),
    ('radar', 'alertas'), ('radar', 'oportunidades'),
    ('ia', 'newsletter'),
    ('inbox', 'email'),
    ('sistema', 'monitor'), ('sistema', 'teste'))
$$;
revoke all on function public.notif_tipo_valido(text, text) from public, anon;

-- 5) a cópia da Caixa sai 30 dias depois de a foto virar memória -----------------------------------------------------------
-- só com a memória pronta e fora da lixeira, um anexo no caminho do próprio item, a observação escrita já copiada para a legenda, e se a Biblioteca não aponta para o arquivo. As duas funções repetem a mesma condição (apagar confere de novo).
create or replace function public.cap_memorias_vencidas(p_user uuid) returns table (id uuid, caminhos text[])
  language sql stable security definer set search_path = '' as $$
  select c.id, array(select x ->> 'path' from jsonb_array_elements(c.anexos) x where x ->> 'path' is not null)
    from public.captura_itens c
   where c.criado_por = p_user and c.estado = 'classificado' and c.destino ->> 'modulo' = 'memorias' and c.classificado_em < now() - interval '30 days'
     and jsonb_array_length(c.anexos) = 1 and starts_with(c.anexos -> 0 ->> 'path', c.espaco_id::text || '/' || c.criado_por::text || '/' || c.id::text || '/')
     and (btrim(c.conteudo) = '' or c.destino ->> 'legenda' = 'true')
     and exists (select 1 from public.arquivos a where a.id::text = c.destino ->> 'arquivo_id' and a.estado = 'pronto' and a.excluido_em is null)
     and not exists (select 1 from public.biblioteca_itens b, jsonb_array_elements(c.anexos) x where b.ref ->> 'bucket' = 'captura' and b.ref ->> 'path' = x ->> 'path')
   order by c.classificado_em limit 50
$$;
revoke all on function public.cap_memorias_vencidas(uuid) from public, anon, authenticated;
grant execute on function public.cap_memorias_vencidas(uuid) to service_role;
create or replace function public.cap_memorias_apagar(p_user uuid, p_ids uuid[]) returns integer
  language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from public.captura_itens c where c.criado_por = p_user and c.id = any (p_ids) and c.id in (select v.id from public.cap_memorias_vencidas(p_user) v);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.cap_memorias_apagar(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.cap_memorias_apagar(uuid, uuid[]) to service_role;

-- 6) IA ------------------------------------------------------------------------------------------------------------------
alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar', 'saude.dia', 'saude.treino', 'saude.pergunta', 'inbox.resumo', 'inbox.extrair', 'inbox.resposta', 'inbox.prioridade', 'inbox.busca', 'rac.pergunta', 'caixa.identificar']::text[]);
alter table public.ia_config drop constraint if exists ia_config_caixa_so_dono;
alter table public.ia_config add constraint ia_config_caixa_so_dono check (not (acoes_reais_casa && array['caixa.identificar']::text[]));
update public.ia_config set acoes_reais = array_append(acoes_reais, 'caixa.identificar'), atualizado_em = now()
 where modo = 'REAL' and not ('caixa.identificar' = any (acoes_reais));

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select column_name from information_schema.columns where table_schema = 'public' and (table_name, column_name) in (('mem_midias', 'lat'), ('mem_midias', 'lon'), ('mem_midias', 'local_texto'), ('captura_itens', 'leitura'));   -- 4 linhas
--   select has_function_privilege('anon', 'public.mem_pontos(uuid)', 'execute'), has_function_privilege('authenticated', 'public.cap_atalho_arquivo(uuid,uuid,text,jsonb)', 'execute');   -- false, false
--   select public.notif_tipo_valido('casa', 'guarda'), (select 'caixa.identificar' = any (acoes_reais) from public.ia_config);   -- true, true
