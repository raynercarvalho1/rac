---
titulo: Teste que procura palavra curta em bytes cifrados falha ao acaso
tipo: erro
categoria: testes
tags: testes, cifra, ci, intermitente
estado: ativo
origem: CI do PR #388, 02/01/2027
data: 2027-01-02
---

tests/copia_drive_tudo.test.mjs procurava FOTO sem caixa em 32 MB cifrados: cifra é byte ao acaso, e 4 letras sem caixa aparecem por sorteio em cerca de 1 a cada 8 rodadas do CI.

## Causa

Marcador curto e sem caixa para o tamanho do dado sorteado.

## Solução

Marcadores de 6 caracteres ou mais, com a caixa exata (chance abaixo de 1 em 1 milhão).

## Prevenção

Ao conferir que um conteúdo não vaza dentro de bytes cifrados, usar marcador longo e com caixa exata, ou dado pequeno.
