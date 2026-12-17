---
titulo: Rota nova e mudança de versão quebram testes de antes e depois que a suíte local interrompida não mostra
tipo: erro
categoria: testes
tags: testes, ci, rotas, menu, versao, suite
estado: ativo
origem: PR #286, 17/12/2026
data: 2026-12-17
---

## Causa

A suíte completa local em segundo plano passou do limite de 30 minutos do ambiente e foi interrompida sem resultado; o lote só rodou os testes dos módulos tocados. O CI então reprovou 26 testes antigos que fixam o estado anterior: rotas.test (lista NOVAS, contagem de abas, HTML do menu), design_system (contagem do menu, ?v= do CSS), testes com a versão escrita (inbox_notificacao_abrir, timeline_tela), central.test (trava mfa por migration), banco_lote3 (última migration), um só ouvinte visibilitychange (voltar_aba) e textos de outras telas.

## Solução

Atualizar cada teste antigo com o motivo no comentário (rota nova em NOVAS, contagens, versão, cobertas96) e reaproveitar o ouvinte voltaOlhar em vez de criar outro.

## Prevenção

Antes do push, rode grep nos testes pelos nomes que o lote muda (id da rota, versão anterior, chave removida, número da última migration) e rode esses arquivos; para a suíte inteira use o CI ou rode por partes com run_in_background e timeout maior.
