---
titulo: Qualidade visual e UX é critério de conclusão de todo lote
tipo: regra
categoria: produto
tags: ux, design-system, validacao-visual
estado: ativo
origem: Adendo do dono ao Lote 1, 27/11/2026
data: 2026-11-27
---

Toda funcionalidade relevante exige três qualidades: funcional, técnica e visual/UX. Tela nova usa o Design System (faixa, rkBtn, rkCard, rkEstado, rkSelo, tokens), não panel()/ghostbtn. O lote só conclui com validação visual: capturas em computador, tablet e celular, tema claro e escuro, modo normal e de edição; medição (rolagem lateral, sobreposição, alvos de 44 px, contraste WCAG) e correção; o relatório tem uma seção Qualidade visual e UX com capturas e problemas resolvidos. Sem reformulação indiscriminada das telas antigas: consolidação por tela, com antes e depois. Referência: docs/planejamento/20-auditoria-visual-e-ux.md; teste de exemplo: tests/workspace_visual.test.mjs.

Atualização de 01/12/2026: a validação visual é proporcional ao escopo (ver regra/politica-de-testes-proporcional-ao-risco): iPhone 16 Pro Max real como validação principal; Chromium só com captura e medição pertinentes; bateria ampla só em mudança transversal.
