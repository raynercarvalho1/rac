-- 104 · Pergunte ao RAC (Lote 8 da auditoria, decisão do dono em 20/12/2026: teto de US$ 10 por mês). APLICADA em produção em 20/12/2026 (conferida por leitura: rac.pergunta em acoes_reais, fora de acoes_reais_casa, limites_modulo_usd.pergunta = 10, restrição ia_config_pergunta_so_dono). Pode rodar de novo sem erro. Requer a 087 e a 102.
-- O que muda:
--   1) ia_config: 'rac.pergunta' entra na lista de ações aceitas em REAL, fica proibida para a casa (a página é só do dono) e é ligada no modo REAL.
--   2) teto do módulo: limites_modulo_usd.pergunta = 10 (US$ 10/mês para a ação rac.pergunta, conferido em ia_reservar desde a 087).
-- Nada é guardado: a resposta só aparece na tela (a IA nunca grava). Não muda modo, limite em reais, câmbio, margens nem as outras ações.
-- Rollback: update public.ia_config set acoes_reais = array_remove(acoes_reais, 'rac.pergunta'), limites_modulo_usd = limites_modulo_usd - 'pergunta';
begin;

alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar', 'saude.dia', 'saude.treino', 'saude.pergunta', 'inbox.resumo', 'inbox.extrair', 'inbox.resposta', 'inbox.prioridade', 'inbox.busca', 'rac.pergunta']::text[]);
alter table public.ia_config drop constraint if exists ia_config_pergunta_so_dono;
alter table public.ia_config add constraint ia_config_pergunta_so_dono
  check (not (acoes_reais_casa && array['rac.pergunta']::text[]));

update public.ia_config
   set acoes_reais = acoes_reais || array['rac.pergunta']::text[], atualizado_em = now()
 where modo = 'REAL' and not ('rac.pergunta' = any (acoes_reais));
update public.ia_config set limites_modulo_usd = limites_modulo_usd || '{"pergunta":10}'::jsonb
 where limites_modulo_usd -> 'pergunta' is distinct from '10'::jsonb;

commit;

-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_reais_casa, limites_modulo_usd from public.ia_config;   -- com rac.pergunta e {"pergunta":10}
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'ia_config_pergunta_so_dono';
