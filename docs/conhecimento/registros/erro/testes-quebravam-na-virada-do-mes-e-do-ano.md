---
titulo: Testes quebravam na virada do mês e do ano
tipo: erro
categoria: testes
tags: testes, datas, virada, versao, consumo, comparar
estado: ativo
origem: CI do PR 377
data: 2027-01-01
---

Sintoma: em 01/01/2027, quatro testes falharam sem relação com a mudança do PR; três falhavam igual na main.

## Causa

Dados de teste "há 2 dias" ou "há 9 dias" conferidos contra totais do mês corrente; a versão do site presa a 2026 por regex; e Consumo e Comparar (mercado.js) usavam o dia em UTC, ignorando a data fixada no teste e errando o dia depois das 21h.

## Solução

Dados do mês corrente nos testes de mês corrente, regex de versão sem ano fixo e hojeLocal() em Consumo e Comparar.

## Prevenção

Teste de "este mês" usa dado de hoje, não de dias atrás. Tela pega o dia por hojeLocal() ou hojeISO(), nunca por new Date().toISOString(). A versão troca junta em sw.js, js/app.js, index.html e nos testes que a citam (grep pela versão antiga).
