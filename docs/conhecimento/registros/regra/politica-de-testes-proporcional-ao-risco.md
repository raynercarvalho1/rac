---
titulo: Política de testes proporcional ao risco
tipo: regra
categoria: processo
tags: testes, ci, validacao-visual
estado: ativo
origem: sessão 01/12/2026 (decisão do dono)
data: 2026-12-01
relacionados: regra/qualidade-visual-e-ux-e-criterio-de-conclusao-de-todo-lote, regra/aparelho-de-referencia-do-dono-iphone-16-pro-max-440-956-pon
---

A intensidade dos testes é proporcional ao risco e ao escopo; a suíte completa é o portão do CI, não o ritmo de trabalho. Ajuste pontual de CSS, ícone, espaçamento, dimensão ou tipografia: testes do componente, teste novo que reprove o erro e uma medição Chromium pertinente (440x956; desktop só se a mudança for de desktop); sem bateria visual completa nem capturas repetidas em várias resoluções. JavaScript de módulo: testes do módulo (scripts/nuvem_testes.sh --sugerir). Banco, segurança, migrations e Edge Functions: testes específicos sempre mantidos. Transversal, estrutural ou de alto risco: suíte completa local e validação visual ampla. Em todos os casos o CI completo do PR é exigido antes do merge. O iPhone 16 Pro Max real do dono é a validação visual principal. Nunca excluir teste útil nem reduzir cobertura de segurança ou regressão por velocidade. Texto completo: CLAUDE.md e docs/nuvem.md (Política de testes).
