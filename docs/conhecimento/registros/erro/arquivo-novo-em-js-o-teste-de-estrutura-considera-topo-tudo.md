---
titulo: Arquivo novo em js/: o teste de estrutura considera topo tudo que tem 2 espaços de recuo
tipo: erro
categoria: estrutura
tags: estrutura, globais, js
estado: ativo
origem: RAC Memórias 02/12/2026
data: 2026-12-02
---

## Causa

tests/estrutura.test.mjs acha funções e var de topo por ^  function / ^  var (exatamente 2 espaços). Um arquivo escrito com o topo na coluna 0 e o corpo com 2 espaços faz as variáveis locais parecerem globais repetidas (e o IIFE com corpo em 2 espaços expõe nomes como pendentes, que colidiu com app.js).

## Solução

Topo do arquivo com 2 espaços de recuo e corpo das funções com 4 ou mais; dentro de IIFE, o corpo com 4.

## Prevenção

Seguir o recuo dos arquivos vizinhos (2 espaços no topo) e rodar tests/estrutura.test.mjs logo depois de criar o arquivo.
