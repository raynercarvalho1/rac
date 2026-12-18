---
titulo: Cartões do RAC Hoje e do Início: catálogo no núcleo e só a diferença do dono em pessoal.cartoes
tipo: decisao
categoria: interface
tags: ajustes, hoje, inicio, cartoes
estado: ativo
origem: docs/planejamento/19-registro-de-decisoes.md (seção 31)
data: 2026-12-18
relacionados: decisao/menu-personalizavel-camada-sobre-o-menu
---

A ordem que estava fixa no código virou o padrão dos catálogos NUCLEO.CRT_HOJE e CRT_INICIO; o dono guarda só a diferença em pessoal.cartoes ({} = de fábrica) e a tela de abertura em pessoal.abertura (só páginas não pausadas; pausada depois, volta ao RAC Hoje). O RAC Hoje monta pela lista (HJ_LARGOS e HJ_BLOCOS em js/hoje.js; cartões bloco vizinhos formam a grade de duas colunas por crtTrechos); o Início por INI_CARTOES. Cartão oculto não é montado; Análise da IA oculta desliga a análise automática (hjAutoTentar). Teste de ordem do Hoje confere o catálogo, não a posição no código.

## Motivo

Mesma camada da Etapa B: lista conferida por cima do comportamento de sempre, cartão novo entra sozinho no lugar padrão, e o que o dono não vê não busca dado nem gera custo de IA.
