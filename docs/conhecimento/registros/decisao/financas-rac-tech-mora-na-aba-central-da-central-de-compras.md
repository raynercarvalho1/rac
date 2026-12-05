---
titulo: Finanças RAC Tech mora na aba Central da Central de Compras; rtp-* é o kit de composição
tipo: decisao
categoria: visual
tags: rac-tech, financas, central-compras, etapa-d
estado: ativo
origem: decisão do dono, 05/12/2026
data: 2026-12-05
relacionados: decisao/rac-tech-para-os-dois-papeis-escopo-html-logado-rt-fernanda
---

painelFinancas (mercado.js) no topo da aba Central, só com mês escolhido: mês com ‹ › entre os meses com compras, gasto do mês (cuResumo, com frete e taxas) com a comparação (cuComparar) e o acumulado diário (NUCLEO.finAcumulado, até hoje no mês corrente; no máximo uns 8 pontos de 44 px com racDica), Compras e Itens no lugar de receitas e saldo (que não existem), Por categoria (NUCLEO.finCategorias: 4 maiores + Outros). Reaproveita as classes rtp-* dos protótipos (css/rac-tech.css) como kit de composição. Do protótipo Compras: abas internas .seg.famseg em pílula em todas as telas e itens da Lista como linhas-cartão. Diferença conhecida: o indicador Gasto em <mês> continua logo abaixo.

## Motivo

O dono escolheu a opção 2 (sem tela Finanças nova; o protótipo vai para telas existentes, inclusive as da Fernanda).
