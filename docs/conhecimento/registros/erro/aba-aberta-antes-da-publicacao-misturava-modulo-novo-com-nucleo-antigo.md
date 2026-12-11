---
titulo: Aba aberta antes da publicação misturava módulo novo com núcleo antigo
tipo: erro
categoria: site
tags: service-worker, versao, modulos, cache
estado: ativo
origem: Faxina, 11/12/2026
data: 2026-12-11
---

## Causa

Uma aba aberta antes de uma publicação guarda o nucleo.js antigo na memória. Ao abrir uma seção pela primeira vez, o modulo() baixava o js/<seção>.js novo (o service worker vai à rede primeiro), que chamava uma função que o núcleo antigo não tinha: "NUCLEO.inbComAssinatura is not a function" (erros, 06/12/2026, Edge no Windows).

## Solução

NUCLEO.atuVersaoSw lê a VERSAO do sw.js e NUCLEO.atuVersaoNova decide; o versaoChecar de js/app.js confere antes de baixar uma seção nova (no máximo a cada 10 min) e ao voltar ao site depois de 5 min, e recarrega a página no mesmo endereço só sem formulário não salvo, sem campo com foco e sem a captura aberta. Versão 2026-12-11.1; teste em tests/atualizar.test.mjs.

## Prevenção

Não carregar código de versões diferentes na mesma página: toda carga preguiçosa passa pelo modulo(), que confere a versão. Erro "X is not a function" vindo do NUCLEO logo depois de uma publicação aponta para essa mistura, não para código faltando.
