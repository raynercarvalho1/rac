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

Reservar desde o início a altura do formulário pronto (.comp-espera em css/rac.css) e soltar a reserva quando ele chega ou falha.

## Prevenção

Folha com conteúdo sob demanda reserva a altura final; o teste segura o módulo e mede a posição do botão antes e depois (tests/compromisso_tela.test.mjs).
