-- 092 · RAC Intelligence: liga a leitura real das fotos do abastecimento (abastecimento.interpretar) para o dono e para a casa. Aplicada em 14/12/2026 (apply_migration, conferida por leitura de ia_config); reexecutável.
-- Decisão do dono (14/12/2026, docs/veiculos.md): sem modo demonstração no abastecimento; a leitura por IA é opcional, real, e a Fernanda (casa) também usa.
--   1) o banco já aceita a ação em acoes_reais desde a 016 (a restrição da 083 continua igual: nada muda na estrutura);
--   2) acrescenta 'abastecimento.interpretar' em acoes_reais, acoes_casa e acoes_reais_casa, só se ainda não estiver (rodar de novo não duplica);
--   3) só vale com a casa em REAL; o consumo entra em ia_uso (módulo 'abastecimento'), dentro do mesmo limite mensal (limite_brl).
-- Não cria tabela, não muda RLS, não toca em registros. A IA nunca grava: o resultado só preenche o formulário, e só o Salvar grava.
-- Ordem: republicar a rac-ia (combustível "gasolina aditivada" e hora no contrato) → este arquivo → o site (o botão só aparece com a ação real).
-- Reversão: supabase/propostas/092_reversao_ia_abastecimento_real.sql.
begin;

update public.ia_config set acoes_reais = array_append(acoes_reais, 'abastecimento.interpretar'), atualizado_em = now()
 where modo = 'REAL' and not ('abastecimento.interpretar' = any (acoes_reais));
update public.ia_config set acoes_casa = array_append(acoes_casa, 'abastecimento.interpretar'), atualizado_em = now()
 where not ('abastecimento.interpretar' = any (acoes_casa));
update public.ia_config set acoes_reais_casa = array_append(acoes_reais_casa, 'abastecimento.interpretar'), atualizado_em = now()
 where 'abastecimento.interpretar' = any (acoes_reais) and not ('abastecimento.interpretar' = any (acoes_reais_casa));

commit;

-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_casa, acoes_reais_casa, limite_brl from public.ia_config;
