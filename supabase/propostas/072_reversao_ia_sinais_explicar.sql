-- REVERSÃO da proposta 072 · só roda se a 072 tiver sido aplicada e o dono quiser voltar atrás. Pode rodar de novo sem erro. NÃO está aplicada (a 072 também não).
-- Faz o contrário da 072, nesta ordem, numa transação:
--   1) DESLIGA a ação: tira 'sinais.explicar' de ia_config.acoes_reais (e de acoes_reais_casa e acoes_casa, por garantia);
--   2) remove a trava ia_config_sinais_so_dono;
--   3) devolve a restrição ia_config_acoes_reais_permitidas à lista da 066 (as cinco ações de antes).
-- Não toca em limite, câmbio, teto, margem, preços, ia_uso (o histórico de consumo fica), tabelas, RLS nem grants.
-- Depois de rodar, a função rac-ia (se continuar com a ação no código) responde sem_real para sinais.explicar: nada é cobrado. Para tirar a ação do código, republique a rac-ia da versão 21 (a anterior).
begin;

update public.ia_config
   set acoes_reais = array_remove(acoes_reais, 'sinais.explicar'),
       acoes_reais_casa = array_remove(acoes_reais_casa, 'sinais.explicar'),
       acoes_casa = array_remove(acoes_casa, 'sinais.explicar'),
       atualizado_em = now()
 where 'sinais.explicar' = any (acoes_reais) or 'sinais.explicar' = any (acoes_reais_casa) or 'sinais.explicar' = any (acoes_casa);

alter table public.ia_config drop constraint if exists ia_config_sinais_so_dono;
alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo']::text[]);

commit;

-- conferir depois (só leitura):
--   select modo, acoes_reais, acoes_reais_casa, limite_brl from public.ia_config;
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'ia_config_acoes_reais_permitidas';
