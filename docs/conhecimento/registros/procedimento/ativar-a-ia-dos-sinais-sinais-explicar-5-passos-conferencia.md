---
titulo: Ativar a IA dos sinais (sinais.explicar): 5 passos, conferência e reversão
tipo: procedimento
categoria: ia
tags: rac-intelligence, ia, producao
estado: ativo
origem: Lote 5.1, 28/11/2026
data: 2026-11-28
---

Só com a confirmação final do dono. 1) Conferir o ponto de partida com supabase/conferencias/072_conferir_producao.sql. 2) Aplicar supabase/propostas/072_ia_sinais_explicar.sql e conferir (não liga a ação). 3) Publicar a rac-ia com todos os arquivos da pasta (v22) e conferir a versão ativa; a ação ainda é inerte. 4) Ligar com o update comentado no fim da 072. 5) Uma chamada de teste do dono em #sinais e conferir a linha em Custos de IA. Reversão: supabase/propostas/072_reversao_ia_sinais_explicar.sql; para tirar do código, republicar a v21. Detalhe em docs/rac-intelligence.md.
