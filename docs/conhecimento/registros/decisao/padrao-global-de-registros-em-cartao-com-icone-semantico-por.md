---
titulo: Padrão global de registros em cartão com ícone semântico por categoria (todo o site, inclui a Fernanda)
tipo: decisao
categoria: visual
tags: registros, icones, categorias, fernanda
estado: ativo
origem: Decisão do dono, 29/11/2026
data: 2026-11-29
relacionados: regra/fernanda-papel-casa
---

Cada registro independente é um cartão (fundo próprio, borda de 1 px, raio de 8 px, 10 px entre cartões) com ícone da categoria antes do título; atividade/histórico em cartão compacto; dados em linha em lista densa; status com o próprio ✓/⚠; tabelas e menus não viram cartão. A regra vale para TODOS os perfis, inclusive a Fernanda (substitui, só para listas, cartões e ícones, a preservação do visual dela). Categoria por NUCLEO.catDe, a partir de metadados reais, nunca do título; neutro quando não há categoria. Desenho em js/categorias.js, cores em tokens --rac-cat-*.

## Motivo

Pedido do dono: separação clara entre registros e identidade por categoria em todo o RAC.
