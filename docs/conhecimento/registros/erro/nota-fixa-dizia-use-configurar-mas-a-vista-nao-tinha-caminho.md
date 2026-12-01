---
titulo: Nota fixa dizia 'Use Configurar', mas a vista não tinha caminho para escrever; Capturar não dizia onde guardou
tipo: erro
categoria: Minha Casa
tags: minha-casa, nota-fixa, captura, ux
estado: ativo
origem: pedido do dono, 01/12/2026 (iPhone)
data: 2026-12-01
---

Sintoma: na Minha Casa a nota fixa vazia mandava 'Use Configurar para escrever' e o dono não achou onde escrever; ao guardar 'teste' no + o dono não soube onde o registro ficou, e o número vermelho no + não levava a nada.

## Causa

Nota fixa: o Configurar só existe no modo Personalizar (menu ⋯ do cartão) e o botão Aplicar só altera o layout em memória; a gravação em workspace_paginas só ocorre em Concluir (cinco passos escondidos, nenhum na vista). Capturar: o destino real é captura_itens (estado pendente), visto em #caixa (Caixa de entrada), NÃO na Inbox de e-mail; a confirmação dizia só 'Guardado na caixa', o link 'Abrir a caixa' caía na lista inteira, e o contador do + era aria-hidden, sem nome e sem destino. Cada tentativa após erro gerava um id novo.

## Solução

Nota fixa: botão 'Escrever/Editar nota' no próprio cartão (ctx.editar do workspace) abre a mesma folha de Configurar em modo direto: aplica a MESMA operação configurar e grava a página na hora (wkSalvar), com toast de confirmação e reversão se não gravar. Capturar: confirmação com o trecho, o destino (Caixa de entrada, ainda sem módulo) e a sugestão; botão 'Abrir este item' leva a #caixa/<id> (filtro certo e item destacado); contador com nome (aria-label e dica) e atalho 'N itens aguardam destino' na folha; id estável por tentativa (erro + tentar de novo não duplica; mudar o texto começa captura nova).

## Prevenção

tests/workspace_tela.test.mjs (nota fixa: escrever, editar, reler, falha sem meia alteração, leitor) e tests/captura_tela.test.mjs (destino, #caixa/<id>, contador, toque duplo e id estável); widget que manda 'usar Configurar' precisa oferecer o caminho na vista ou não citar o botão.
