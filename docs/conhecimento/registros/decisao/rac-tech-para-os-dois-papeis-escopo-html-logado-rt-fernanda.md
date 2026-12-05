---
titulo: RAC Tech para os dois papéis: escopo html.logado.rt, Fernanda com o mesmo visual
tipo: decisao
categoria: visual
tags: rac-tech, fernanda, casa, escopo
estado: ativo
origem: decisão do dono, 05/12/2026
data: 2026-12-05
relacionados: decisao/rac-tech-substitui-o-metis-como-identidade-visual-do-dono-em, regra/fernanda-papel-casa
---

Escopo html.logado:not(.casa) virou html.logado.rt em css/rac.css e css/rac-tech.css, com a mesma especificidade (dono idêntico pixel a pixel, 72/72). A classe rt vem no <html> do index.html (não depende do login: testes que simulam o login só com 'logado' continuam valendo). html.logado.rt.casa esconde o que a Fernanda não acessa: busca e sino do topo, itens de menu e títulos de área do dono, barra inferior; avatar 'F'. Shell novo (shellMetis(true)), ícones SVG e texto recolhido da Central Fiscal valem para os dois papéis. Sai a foto de fundo antiga dela. Supera a decisão de 04/12/2026 de manter a Fernanda intacta. Teste de Chromium que abre o app precisa de try/finally com fechar(): uma assertiva que falha antes do fechar deixa o navegador aberto e a suíte inteira trava (lote7_visual, 05/12/2026).

## Motivo

O dono pediu o visual RAC Tech em todas as telas, inclusive as da Fernanda, e confirmou que ela também vê o visual novo.
