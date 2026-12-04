---
titulo: Lote 4 da auditoria visual: telas antigas do dono sem mexer no que a Fernanda vê
tipo: decisao
categoria: design
tags: visual, fiscal, mercado
estado: ativo
origem: auditoria visual, Lote 4 (04/12/2026)
data: 2026-12-04
relacionados: decisao/lote-3-da-auditoria-visual-escala-tipografica-do-dono-titulo
---

## Motivo

As telas antigas já seguiam o Metis; o lote ajustou só o que a medição apontou: título de painel 16 px, abas que rolam, texto longo da Central Fiscal recolhido e topo da Central de Compras. Tudo em html.logado:not(.casa). Em fiscal.js o recolhimento decide pela classe casa do documento (só apresentação), porque o teste fiscal_ia proíbe isOwner na tela fiscal (o acesso é do banco e da função). Fora do lote: formulários longos (MBA) e conteúdo de Memórias, Lista e Sistema.
