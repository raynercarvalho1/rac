-- REVERSÃO da migration 083 · só roda se o dono quiser voltar atrás. Pode rodar de novo sem erro. NÃO está aplicada.
-- Faz o contrário da 083, numa transação: DESLIGA a ação (tira 'compras.explicar' de acoes_reais, acoes_reais_casa e acoes_casa)
-- e devolve a restrição ia_config_acoes_reais_permitidas à lista da 072 (as seis ações de antes).
-- Não toca em limite, câmbio, preços, ia_uso (o histórico fica), tabelas, RLS nem grants. Depois, a rac-ia responde sem_real para compras.explicar.
begin;

update public.ia_config
   set acoes_reais = array_remove(acoes_reais, 'compras.explicar'),
       acoes_reais_casa = array_remove(acoes_reais_casa, 'compras.explicar'),
       acoes_casa = array_remove(acoes_casa, 'compras.explicar'),
       atualizado_em = now()
 where 'compras.explicar' = any (acoes_reais) or 'compras.explicar' = any (acoes_reais_casa) or 'compras.explicar' = any (acoes_casa);

alter table public.ia_config drop constraint if exists ia_config_acoes_reais_permitidas;
alter table public.ia_config add constraint ia_config_acoes_reais_permitidas
  check (acoes_reais <@ array['abastecimento.interpretar', 'newsletter.resumo', 'hoje.analise', 'fiscal.nota', 'saude.resumo', 'sinais.explicar']::text[]);

commit;
