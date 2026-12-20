---
titulo: Paleta de comandos (⌘K) só navega e abre telas; a única escrita é "Pôr na Lista", pela fila
tipo: decisao
categoria: produto
tags: paleta, comandos, busca, lista, experiencia
estado: ativo
origem: Lote 6 da auditoria
data: 2026-12-20
relacionados: decisao/roteiro-10-lotes-auditoria-2026-12-20, decisao/estoque-da-casa-poe-na-lista-com-regra-exata
---

A paleta (js/comandos.js) abre por ⌘K/Ctrl+K e "/" no computador e pela lupa do topo no celular, para o dono e para a casa. Mostra as páginas do menu que a pessoa vê (NUCLEO.cmdFiltrar: sem acento, cada palavra é começo de palavra do título ou dos extras), ações rápidas e, só para o dono, a busca no conteúdo pelos provedores (precisa(["busca"]) sob demanda, a partir de 2 letras). A única gravação é "Pôr na Lista de compras" com o texto digitado, por bancoOuFila. Sem IA. O número no ícone do app reaproveita a contagem da barra do Inbox (appSelo); o aviso de sem internet (redeAviso) e a entrada da página (rotaEntrar, só opacidade) ficam no app.js.

## Motivo

Um ponto de entrada rápido para tudo, sem abrir caminho novo de gravação nem de IA (o roteiro aprovado só deixa automação gravar com regra exata e desfazer, e a Lista já tem fila e desfazer próprios). A entrada da página usa só opacidade porque transform cria bloco de contenção e desloca os elementos fixos da página durante a animação.
