---
titulo: Saúde Lote 3: IA automática da Saúde pela rotina da garmin, com teto de US$ 5/mês
tipo: decisao
categoria: saude
tags: saude, ia, garmin, notificacoes
estado: ativo
origem: Saúde Lote 3 (19/12/2026)
data: 2026-12-19
relacionados: decisao/redesenho-da-saude-4-abas-sem-alertas-cada-informacao-uma-ve, decisao/saude-lote-2-series-de-forca-em-garmin-series-com-ajustes-do
---

Resumo do dia (saude.dia) e análise de cada treino de força (saude.treino) são pedidos pela função garmin na rotina horária dos resumos (resumo do dia 1x entre 6h e 12h, assim que o sono chega, com linha na notificação da manhã; treinos dos últimos 3 dias, no máximo 2 por rodada e 4 por dia). Perguntas (saude.pergunta) no clique, 10 últimas guardadas. Resultados em saude_ia (migration 099): o banco só aceita linha com chamada concluída da mesma ação e chave em ia_uso e recusa alteração. Teto rígido US$ 5/mês em ia_config.limites_modulo_usd.saude. Resposta só pode citar números presentes nos fatos.

## Motivo

A linha precisa estar pronta antes da notificação da manhã, que sai da mesma rodada; o site não está aberto às 6h. Mesmo padrão de conferência da edição ia da Newsletter. Teto decidido pelo dono.
