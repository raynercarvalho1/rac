-- Reversão da 092 (proposta, não aplicada): a leitura do abastecimento volta a responder em demonstração (o site esconde o botão).
-- Os registros de abastecimento e o uso já contado em ia_uso não mudam.
begin;
update public.ia_config set acoes_reais_casa = array_remove(acoes_reais_casa, 'abastecimento.interpretar'), atualizado_em = now();
update public.ia_config set acoes_reais = array_remove(acoes_reais, 'abastecimento.interpretar'), atualizado_em = now();
commit;
