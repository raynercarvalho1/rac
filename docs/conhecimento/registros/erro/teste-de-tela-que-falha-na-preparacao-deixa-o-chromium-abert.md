---
titulo: Teste de tela que falha na preparação deixa o Chromium aberto e o node --test não termina
tipo: erro
categoria: testes
tags: playwright, testes
estado: ativo
origem: Lote 5, 28/11/2026
data: 2026-11-28
guarda: nenhuma: cada tests/*_tela tem seu próprio ambiente(); precisa corrigir um a um, sem varredura confiável
---

## Causa

Em tests/*_tela.test.mjs, a função que abre o navegador e prepara o banco (abrir + evaluate) roda antes do try/finally do teste: se a preparação lança, fechar() nunca é chamado, o processo do Chromium fica vivo e node --test pendura até o timeout, sem mostrar o erro (a saída só sai no fim).

## Solução

Envolver a preparação em try/catch que chama fechar() e relança (ambiente() de tests/intelligence_tela.test.mjs), e rodar um teste isolado com --test-name-pattern para ver o erro.

## Prevenção

Todo helper ambiente() que abre navegador fecha o navegador se a própria preparação falhar; ao depurar, rodar um teste por vez e conferir a primeira falha em segundos.
