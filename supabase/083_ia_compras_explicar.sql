-- 083 · RAC Intelligence: permite a ação compras.explicar ("Explicar o mês com IA" no Resumo da Central de Compras). Aplicada em produção em 07/12/2026 (apply_migration, conferida por SELECT); reexecutável.
-- compras.explicar (Haiku 5.5; dono e casa; só REAL, sem demonstração; nunca grava): a IA só lê os números que o RAC já calculou (NUCLEO.ccrPacoteIA).
--   1) o banco passa a aceitar 'compras.explicar' em acoes_reais (continuam as seis que a 072 deixou);
--   2) a casa (Fernanda) pode usar: não há trava "só dono" para esta ação (decisão do dono, 07/12/2026).
-- Ordem de ativação: este arquivo → republicar a rac-ia → ligar a ação (comandos abaixo). Se a 016, 020, 028, 036, 066 ou 072 rodarem de novo, rode este logo depois.
-- Reversão: supabase/propostas/083_reversao_ia_compras_explicar.sql.
begin;

alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar', 'compras.explicar']::text[]);

commit;

-- para LIGAR (com a rac-ia já republicada; não faz parte deste arquivo):
--   update public.ia_config set acoes_reais = array_append(acoes_reais, 'compras.explicar'), atualizado_em = now()
--    where modo = 'REAL' and not ('compras.explicar' = any (acoes_reais));
--   update public.ia_config set acoes_casa = array_append(acoes_casa, 'compras.explicar'), acoes_reais_casa = array_append(acoes_reais_casa, 'compras.explicar'), atualizado_em = now()
--    where not ('compras.explicar' = any (acoes_reais_casa));
-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_reais_casa, acoes_casa, limite_brl from public.ia_config;
