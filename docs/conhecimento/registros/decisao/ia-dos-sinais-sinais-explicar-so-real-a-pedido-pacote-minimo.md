---
titulo: IA dos sinais: sinais.explicar só REAL, a pedido, migration 072 aplicada e ligação da ação como passo separado
tipo: decisao
categoria: ia
tags: rac-intelligence, sinais, ia
estado: ativo
origem: Lote 5, 28/11/2026
data: 2026-11-28
---

A ação sinais.explicar (Haiku 5.5, só dono, só REAL, sem demonstração) está no código da rac-ia. A migration supabase/072_ia_sinais_explicar.sql foi aplicada em 28/11/2026 e a rac-ia v25 está ativa; a ligação da ação em acoes_reais e a primeira chamada paga continuam passos explícitos. O site chama só por racIA depois de confirmação explícita; o pacote leva tipo, área, severidade e números (nunca título, texto da pessoa, data ou link); o servidor descarta número fora dos fatos, id inventado e link; relação é sempre hipótese; a resposta só aparece na tela (não é guardada nem executa nada); DEMO ou falha viram aviso e os sinais por regras seguem. Não é exceção de chamada automática.

## Motivo

a IA só explica o que a regra já achou, com a menor exposição de dado e sem custo nem liberação sem autorização.
