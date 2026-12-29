---
titulo: Viagens: o link de compra passa por comprar.html, sem mexer na CSP do site
tipo: decisao
categoria: seguranca
tags: viagens, csp, compra
estado: ativo
origem: docs/viagens.md
data: 2026-12-29
---

O link da fonte é um formulário POST do Google que redireciona ao vendedor; a CSP do index.html (form-action 'self') o bloqueia. Em vez de liberar formulários no site inteiro, comprar.html tem CSP própria, destino fixo no HTML e nenhum acesso a login ou dado guardado.

## Motivo

Liberar form-action para qualquer site no index.html abriria a página onde ficam os dados da família.
