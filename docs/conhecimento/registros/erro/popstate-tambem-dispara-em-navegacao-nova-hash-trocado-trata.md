---
titulo: popstate também dispara em navegação nova (hash trocado): tratada como voltar, fechava camadas e voltava de página
tipo: erro
categoria: interface
tags: mobile, historico, popstate
estado: ativo
origem: RAC Mobile Lote 2, 08/12/2026 (antes do merge)
data: 2026-12-08
relacionados: procedimento/folha-gaveta-ou-passo-interno-novo-no-celular-usar-camadaabr
---

## Causa

Pelo padrão HTML, trocar location.hash (tocar num item da barra, num link) dispara popstate com state null antes do hashchange. O primeiro rascunho das camadas tratava todo popstate como voltar: fechava as camadas e, com a guarda de formulário limpa, chamava history.back(), voltando à página anterior (tests/navegador.test.mjs, Veículos, mostrou a NMax no lugar do Civic).

## Solução

No popstate, entrada sem marca racS é navegação nova: return; quem solta as camadas é o route(). Teste: tests/mobile_navegacao.test.mjs, 'com texto digitado, tocar em outro módulo'.

## Prevenção

Ao mexer com history: distinguir entrada nova (state null) de volta (state com marca); rodar navegador.test.mjs e mobile_navegacao.test.mjs.
