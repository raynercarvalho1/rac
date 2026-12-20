---
titulo: A mesma foto de cupom entrou duas vezes na Central (SHA-256 diferente, sem chave nem CNPJ, data lida diferente)
tipo: erro
categoria: dados
tags: central-fiscal, central-compras, duplicidade, foto, iphone
estado: ativo
origem: 20/12/2026, auditoria de integridade (Raia Drogasil, nota 69655)
data: 2026-12-20
relacionados: decisao/central-de-compras-a-mesma-nota-e-numero-valor-e-emitente-dupl
---

## Causa

O iPhone entrega bytes diferentes a cada escolha da mesma foto da galeria (SHA-256 muda); a leitura por IA não trouxe chave nem CNPJ e, na segunda vez, leu outra data. A regra pelo número exigia CNPJ, o índice notas_numero_unico inclui a data, e fxExistentes nunca lia notas_fiscais sem chave ou CNPJ. Resultado: R$ 47,78 contados duas vezes em dezembro.

## Solução

Migration 103: nf_existente_numero em nota_fiscal_confirmar (trava por casa + número, tentativa registrada como duplicada); nfMesmoNumero no site; revisão #mercado/integridade com arquivo restaurável (compras_revisoes). A duplicata foi arquivada pela própria função e a nota fiscal repetida da Tauste (08/11) ligada à mesma compra.

## Prevenção

Nunca confiar no hash de foto escolhida no iPhone nem na data lida por IA como identidade da nota; identidade é número + valor + emitente. Ao mexer na gravação de notas, rodar tests/banco_compras_integridade.test.mjs (PGlite) e tests/central_integridade.test.mjs.
