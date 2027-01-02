---
titulo: Folha que cresce quando o módulo chega tira o Fechar do lugar
tipo: erro
categoria: interface
tags: folha, compromisso, celular, carregamento
estado: ativo
origem: js/app.js
data: 2027-01-01
---

## Causa

A folha do celular é presa embaixo. Com o formulário carregado sob demanda (precisa), ela abria baixa e crescia quando os campos chegavam: o Fechar subia cerca de 400 px e o toque errava o botão. Apareceu como falha intermitente em tests/agenda_iphone.test.mjs.

## Solução

Os mesmos campos, invisíveis, guardam o lugar até o formulário chegar ou falhar (.comp-espera). Altura fixa em pixels não serve: muda com a fonte e o sistema (passou aqui e andou 9 px no CI).

## Prevenção

Folha com conteúdo sob demanda guarda o lugar com a mesma estrutura, não com número; campo novo em compFormulario entra também no molde de js/app.js. O teste segura o módulo e mede a posição do botão antes e depois, com três letras (tests/compromisso_tela.test.mjs).
