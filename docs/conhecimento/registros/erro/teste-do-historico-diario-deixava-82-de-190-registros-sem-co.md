---
titulo: Teste do histórico diário deixava 82 de 190 registros sem conferência
tipo: erro
categoria: documentacao
tags: historico, testes, planejamento
estado: resolvido
origem: investigação com Graphify (05/12/2026); PR #194
data: 2026-12-05
---

tests/planejamento.test.mjs só reconhecia títulos '## dd/mm/aaaa' ou '## dd/mm/aaaa · assunto'. Os títulos com ordem no dia ('(13)', '(noite, 2)') ou com travessão passavam sem conferir as três partes nem a ordem: 82 de 190. Cinco não tinham as três partes no formato '### 1/2/3' (04/12 (4), (5), (6) em negrito; 15/11 (noite) barra inferior e toque na notificação sem divisão). O tests/medicao.test.mjs exigia o título literal com '(14)'.

## Causa

A expressão regular do teste foi escrita antes de o histórico adotar o número de ordem no dia; título fora do padrão era ignorado em silêncio, sem falhar.

## Solução

PR #194: a regra aceita qualquer texto depois da data e as três partes também em negrito ('**O que fizemos:**'); os dois registros de 15/11 ganharam as três partes; o teste de medição aceita qualquer ordem no dia. Complemento seguinte: o teste reprova qualquer título '## ' que não comece pela data, para nenhum registro escapar em silêncio.

## Prevenção

Teste de formato deve falhar quando um item não casa com o padrão, nunca ignorá-lo; ao mudar o formato do título no histórico, rodar tests/planejamento.test.mjs.
