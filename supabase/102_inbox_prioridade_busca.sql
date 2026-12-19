-- 102 · RAC Inbox, Evolução Lote 5 (escopo decidido pelo dono em 19/12/2026): IA da prioridade e da busca em linguagem natural.
-- APLICADA em produção em 19/12/2026 (conferida por leitura: ações reais com inbox.prioridade e inbox.busca, restrições novas). Pode rodar de novo sem erro. Requer a 100.
-- O que muda:
--   inbox_ia.tipo aceita 'prioridade' (a análise de prioridade pedida no clique fica guardada como as do Lote 3: abrir de novo não paga de novo; o gatilho da 100 confere a chamada REAL 'inbox.prioridade').
--   ia_config: 'inbox.prioridade' e 'inbox.busca' entram na lista permitida, ficam proibidas para a casa (o Inbox é só do dono) e são ligadas no modo REAL (teto do módulo inbox, US$ 5/mês, inalterado).
-- A busca não é guardada (cada frase só vai à IA quando o dono confirma).
-- Rollback: refazer as restrições da 100 e tirar as duas ações de ia_config.acoes_reais.
begin;

alter table public.inbox_ia drop constraint if exists inbox_ia_tipo_check;
alter table public.inbox_ia add constraint inbox_ia_tipo_check check (tipo in ('resumo', 'extrair', 'resposta', 'prioridade'));

alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar', 'saude.dia', 'saude.treino', 'saude.pergunta', 'inbox.resumo', 'inbox.extrair', 'inbox.resposta', 'inbox.prioridade', 'inbox.busca']::text[]);
alter table public.ia_config drop constraint if exists ia_config_inbox_so_dono;
alter table public.ia_config add constraint ia_config_inbox_so_dono
  check (not (acoes_reais_casa && array['inbox.resumo', 'inbox.extrair', 'inbox.resposta', 'inbox.prioridade', 'inbox.busca']::text[]));

update public.ia_config
   set acoes_reais = acoes_reais || array(select a from unnest(array['inbox.prioridade', 'inbox.busca']::text[]) a where not (a = any (acoes_reais))),
       atualizado_em = now()
 where modo = 'REAL' and not (acoes_reais @> array['inbox.prioridade', 'inbox.busca']::text[]);

commit;

-- conferir depois (só leitura):
--   select acoes_reais from public.ia_config;                                                    -- com inbox.prioridade e inbox.busca
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'inbox_ia_tipo_check';    -- com 'prioridade'
