---
titulo: Teste de tela digitava na folha enquanto ela movia o foco (flake só no CI): CI da main ficou vermelho após o PR #150
tipo: erro
categoria: testes
tags: workspace, playwright, flake, foco
estado: ativo
origem: CI da main 3e03cd1, 01/12/2026
data: 2026-12-01
relacionados: erro/nota-fixa-dizia-use-configurar-mas-a-vista-nao-tinha-caminho
---

Sintoma: o PR #150 passou no CI, mas o CI da main reprovou tests/workspace_tela.test.mjs (nota fixa): o campo da folha mostrava o texto antigo e o texto novo caía no campo Título.

## Causa

wkFolha move o foco para o primeiro campo 30 ms depois de abrir. O fill do Playwright seleciona o campo e insere o texto no elemento focado; se o foco é roubado entre uma coisa e outra (máquina carregada), o texto vai para o Título. O mesmo atraso já derrubava, sob carga, o teste antigo 'computador (1280)' (Configurar em Personalizar), também na base sem o PR.

## Solução

Produto: a folha de escrever a nota foca o texto (60 ms), não o título. Testes: esperar o foco chegar à folha (focoNaFolha) ou ao texto (focoNoTexto) antes de digitar; nada foi pulado nem desativado.

## Prevenção

Em teste de tela, depois de abrir uma folha, esperar o foco automático antes de fill; reproduzir flake rodando o teste 6 a 8 vezes em paralelo (bash scripts/nuvem_testes.sh).
