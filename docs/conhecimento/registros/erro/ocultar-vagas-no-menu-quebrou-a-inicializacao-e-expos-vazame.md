---
titulo: Ocultar Vagas no menu quebrou a inicialização e expôs vazamento do helper de Chromium
tipo: erro
categoria: ci
tags: ci, playwright, rotas, vagas
estado: ativo
origem: Entrega 1, PR #166, 03/12/2026
data: 2026-12-03
---

O item Vagas saiu do menu, mas js/app.js continuou escrevendo no contador ausente #cnt-vagas. O erro de JavaScript acontecia antes do login, todo teste que usava abrirApp falhava no waitForFunction e o helper devolvia apenas depois do login: como o servidor HTTP e o Chromium já tinham sido criados, eles ficavam abertos e o worker do node --test não encerrava. As três partes do Grupo 1 consumiam o timeout inteiro.

## Causa

Referência obrigatória a um elemento removido por metadado de menu, somada à ausência de teardown no caminho de falha de abrirApp.

## Solução

Guardar a escrita em #cnt-vagas com verificação de existência e fazer abrirApp fechar contexto, browser e servidor em sucesso, falha ou timeout; a falha de inicialização agora inclui a pilha da página.

## Prevenção

Metadados que escondem controles não podem deixar referências DOM obrigatórias. Helpers que criam processos e servidores precisam de try/catch com teardown idempotente. Teste de rota cobre o contador ausente e o arquivo de navegador cobre a inicialização real.

## Complemento (04/12/2026)
A correção do PR #166 guardou só a linha da inicialização; `vgDraw` e `vgLoad` ainda escreviam em `#cnt-vagas` sem guarda, o que faria a lista de Vagas aberta por endereço direto mostrar "Não consegui carregar as vagas agora". Todas as escritas passam por `vgCont()` (teste em tests/rotas.test.mjs proíbe escrita direta). Regra geral: ao tirar um controle do menu por metadado, procurar todas as referências ao id dele, não só a primeira que falhou.
