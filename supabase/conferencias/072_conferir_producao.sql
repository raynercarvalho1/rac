-- Conferência da 072 em produção (SÓ LEITURA; rode no SQL Editor ou peça ao agente com o conector). Não altera nada.
-- ANTES de aplicar a 072 (estado esperado em 28/11/2026): modo REAL; acoes_reais sem 'sinais.explicar'; a restrição lista as cinco ações da 066; limite_brl 50.
-- DEPOIS de aplicar a 072: a restrição lista também 'sinais.explicar'; existe ia_config_sinais_so_dono; acoes_reais AINDA sem a ação (a ligação é um passo à parte); limite_brl 50.
-- DEPOIS de ligar: acoes_reais com 'sinais.explicar'; acoes_reais_casa e acoes_casa SEM ela.
select modo, acoes_reais, acoes_reais_casa, acoes_casa, limite_brl, cambio_brl_usd from public.ia_config;
select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.ia_config'::regclass and conname in ('ia_config_acoes_reais_permitidas', 'ia_config_sinais_so_dono') order by 1;
select count(*) as usos_sinais from public.ia_uso where acao = 'sinais.explicar';   -- 0 até a primeira chamada autorizada
