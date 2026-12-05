---
titulo: Graphify: consultar e atualizar o grafo do RAC sem reconstruir
tipo: procedimento
categoria: ferramentas
tags: graphify, grafo, tokens
estado: ativo
origem: 05/12/2026, teste controlado em cópia isolada
data: 2026-12-05
---

O grafo (graphify-out/ na raiz do repositório, fora do Git por .git/info/exclude, assim como o .graphifyignore) é local ao contêiner e se perde quando ele é reciclado; o script do ambiente só instala o Graphify (com SQL). Consultas sem IA: graphify query/path/explain/def/callers/callees/chain/importers/tests/outline (≈0,3 s). Código alterado: graphify update . (sem IA; só os arquivos mudados são relidos; ~5-15 s com reagrupamento). Documento alterado: fluxo /graphify --update da skill (só os documentos marcados pelo manifesto vão à IA; ~90 mil tokens por lote de até ~20 documentos, estimado pelo menor lote medido). Geração completa (código + 290 documentos) custou ~2 milhões de tokens em 05/12/2026: nunca refazer sem autorização do dono. Sem graphify-out/manifest.json o Graphify trata tudo como novo (detect.py, detect_incremental). O .graphifyignore exclui imagens, index.html e docs/inbox.md (grandes demais para um agente). Cada atualização reagrupa o grafo e renomeia comunidades pelo nó central; graphify label pede chave de IA própria.

## Prevenção

Antes de atualizar documentos, conferir os pendentes com detect_incremental e pedir autorização se o custo estimado for alto; tirar docs/planejamento/historico-diario.md do grafo (atalho falso entre módulos e ~230 mil tokens por releitura) se o dono decidir.
