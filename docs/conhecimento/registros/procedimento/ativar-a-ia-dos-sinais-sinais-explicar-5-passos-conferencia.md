---
titulo: Ativar a IA dos sinais (sinais.explicar): conferir 072, rac-ia v25, ligar a ação e reverter
tipo: procedimento
categoria: ia
tags: rac-intelligence, ia, producao
estado: ativo
origem: Lote 5.1, 28/11/2026
data: 2026-11-28
---

Só com a confirmação final do dono. 1) Conferir o ponto de partida com supabase/conferencias/072_conferir_producao.sql. 2) Conferir que supabase/072_ia_sinais_explicar.sql consta em list_migrations; a migration já está aplicada e não liga a ação. 3) Conferir a rac-ia v25 ativa. 4) Se ainda não estiver ligada, incluir sinais.explicar em acoes_reais com o update comentado no fim da 072. 5) Se o dono autorizar a validação paga, fazer uma chamada de teste em #sinais e conferir a linha em Custos de IA. Reversão: supabase/propostas/072_reversao_ia_sinais_explicar.sql. Detalhe em docs/rac-intelligence.md.
