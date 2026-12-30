---
titulo: Teste de tela travado pela fonte do Google (page.goto Timeout e arquivo preso)
tipo: erro
categoria: testes
tags: ci, playwright, fontes
estado: ativo
origem: CI do PR 370 (30/12/2026); mesmo sintoma na main em 28/12/2026
data: 2026-12-30
---

No CI, um teste de tela qualquer falhava com "page.goto: Timeout 30000ms" e o arquivo ficava preso até o limite de 600 s.

## Causa

O index.html carrega recursos externos; um pedido preso (reproduzido com a folha de fonte do Google) segura o "load" da página. E a abertura que falhava não fechava o navegador nem o servidor, prendendo o arquivo.

## Solução

`semRede` em tests/_timeline_comum.mjs corta tudo o que não é o servidor local, nos dois auxiliares (`abrir` e `abrirApp`); a abertura que falha fecha o que abriu. Só tests/sri_cdn.test.mjs usa a rede (`rede: true`), porque confere as bibliotecas do CDN.

## Prevenção

Teste de tela novo abre o site por `abrir` ou `abrirApp`, não por navegador próprio. Os arquivos antigos que abrem o navegador sozinhos (navegador, workspace_*, minha_casa_construtor, assistente_captura) ainda dependem da rede.
