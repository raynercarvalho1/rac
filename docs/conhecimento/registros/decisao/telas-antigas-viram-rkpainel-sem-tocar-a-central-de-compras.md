---
titulo: Telas antigas viram rkPainel e rac-btn; a Central de Compras da casa fica como está
tipo: decisao
categoria: decisao
tags: design-system, casa, visual, consolidacao
estado: ativo
origem: Lote 10 da auditoria
data: 2026-12-21
relacionados: decisao/roteiro-10-lotes-auditoria-2026-12-20
---

Para levar uma tela antiga ao Design System sem reescrevê-la: panel() vira rkPainel (js/kit.js, mesmo uso: título, subtítulo e appendChild), o cartão literal .panel vira "rac-card rac-card--legado" (em bloco, porque o conteúdo antigo já traz margens; o flex do rac-card abria buracos), ghostbtn vira "rac-btn rac-btn--sec" e o botão sem classe vira "rac-btn rac-btn--pri". O módulo convertido declara "kit" no MOD_DEPS, e os testes que simulam panel() ganham o rkPainel. A Central de Compras (#mercado) da casa e o Radar, que aparece dentro dela, não entram (decisão de 29/11/2026: só o dono a moderniza).

## Motivo
O dono aprovou o lote 10 (telas antigas no Design System, inclusive a casa). A troca mecânica preserva o conteúdo e o comportamento, e cada tela fica conferida no iPhone (440 × 956) em claro e escuro.
