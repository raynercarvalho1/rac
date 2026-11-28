---
titulo: Lote 5.1: prazo calculado tem id estável e teto atenção; trava da 072 cobre acoes_casa; ativação em 5 passos com reversão (N-59 a N-62)
tipo: decisao
categoria: ia
tags: rac-intelligence, sinais, ia
estado: ativo
origem: Lote 5.1, 28/11/2026
data: 2026-11-28
---

Validação com dados reais por leitura do Supabase (sem sessão do app; títulos em hash; nada pessoal em log, teste ou documento). Achados: item de prazo calculado sem id (aviso de backup) levava a data no id e o sinal dispensado voltava no dia seguinte, agora o id usa tipo e título; prazo calculado nunca passa de atenção; a trava ia_config_sinais_so_dono da 072 passou a cobrir também acoes_casa. Resultado por área: agenda, documentos, saúde sem sinal e corretos; finanças com 1 sinal informativo correto; Caixa e Monitor sem dados para provar. A IA dos sinais segue desligada: ativação em 5 passos (conferir, aplicar 072, publicar rac-ia v22, ligar, uma chamada de teste), reversão em 072_reversao_ia_sinais_explicar.sql, tudo só com a confirmação final do dono. Detalhe: docs/planejamento/19, seção 11, e docs/rac-intelligence.md.

## Motivo

Pedido do dono (Lote 5.1): deixar a ativação tecnicamente pronta e segura sem liberar nada.
