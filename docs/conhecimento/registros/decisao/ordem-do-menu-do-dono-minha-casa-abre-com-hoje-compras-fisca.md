---
titulo: Ordem do menu do dono: Minha Casa abre com Hoje, Compras, Fiscal, Casa e Saúde
tipo: decisao
tags: menu, rotas
estado: substituido
origem: 30/11/2026
data: 2026-11-30
relacionados: decisao/hoje-e-a-tela-inicial-do-dono-o-inicio-sai-do-menu-e-a-ferna
---

Pedido do dono: Contas = Central de Compras, Notas = Central Fiscal (confirmado por ele). Saude, Compras e Fiscal passaram ao grupo Minha Casa (RAC_AMBIENTE_DE) e a ordem do grupo vem de RAC_MENU_ORDEM em js/rotas.js, que só muda o --o; o DOM e o menu da Fernanda seguem o registro.

## Motivo

Priorizar o uso cotidiano do dono sem mexer em rotas, nomes, permissões nem na Fernanda.
