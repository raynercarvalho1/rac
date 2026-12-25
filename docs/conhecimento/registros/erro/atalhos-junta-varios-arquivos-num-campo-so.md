---
titulo: Atalhos do iPhone junta vários arquivos num campo só e o nome perde a extensão
tipo: erro
categoria: integracao
tags: atalhos, captura, garmin
estado: ativo
origem: Teste do dono no iPhone 24/12/2026
data: 2026-12-24
---

## Causa

Sem Repetir com Cada, Base64, nome e extensão de cada foto chegam concatenados; o servidor decidia o tipo pela extensão do nome e recusava.

## Solução

lerPedido e tipoPeloConteudo (garmin/captura.ts; até 25/12/2026, separarArquivos): separa pelos arquivos reconhecidos e decide o tipo pelos primeiros bytes.

## Prevenção

Entrada do Atalhos é lida pelo conteúdo, não pelo nome; testar com um e com vários arquivos.
