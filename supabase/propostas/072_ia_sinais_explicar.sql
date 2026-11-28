-- PROPOSTA 072 · NÃO APLICADA EM PRODUÇÃO (RAC Intelligence, Lote 5). Só roda depois de o dono decidir usar a IA para explicar sinais. Pode rodar de novo sem erro.
-- Permite a ação sinais.explicar (Haiku 5.5; explica os sinais que as REGRAS já detectaram; só dono; nunca grava) em REAL, só para o dono.
--   1) o banco passa a aceitar 'sinais.explicar' em acoes_reais (continuam as cinco que a 066 deixou);
--   2) sinais.explicar nunca vale para quem é da casa (acoes_reais_casa): a Fernanda não vê nem usa os sinais;
--   3) NÃO liga a ação: acoes_reais fica como está. Para ligar, o dono roda o update do fim (comentado), com a casa já em REAL e a rac-ia republicada.
-- Não cria tabela, não muda RLS, não altera limite, câmbio, teto nem margem. O consumo entra em ia_uso (modulo 'sinais') dentro do mesmo limite mensal da IA.
-- Cada chamada é paga (Haiku) e só acontece quando o dono toca em "Explicar com IA" depois de confirmar; nunca sozinha, sem repetição automática.
-- Sem esta proposta aplicada, o site continua inteiro: os sinais, o "por que estou vendo isto", as relações e os avisos são por regras, sem IA.
-- Ordem: este arquivo → republicar a rac-ia → (opcional) ligar a ação. Se a 016, a 020, a 028, a 036 ou a 066 rodarem de novo, rode este logo depois.
begin;

alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar']::text[]);
alter table public.ia_config drop constraint if exists ia_config_sinais_so_dono;
alter table public.ia_config add constraint ia_config_sinais_so_dono
  check (not ('sinais.explicar' = any (acoes_reais_casa)));

commit;

-- para LIGAR (só com a casa em REAL e a rac-ia republicada; não faz parte deste arquivo):
--   update public.ia_config set acoes_reais = array_append(acoes_reais, 'sinais.explicar'), atualizado_em = now()
--    where modo = 'REAL' and not ('sinais.explicar' = any (acoes_reais));
-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_reais_casa, limite_brl from public.ia_config;
