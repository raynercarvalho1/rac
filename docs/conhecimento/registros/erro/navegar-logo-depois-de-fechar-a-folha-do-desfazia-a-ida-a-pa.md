---
titulo: Navegar logo depois de fechar a folha do + desfazia a ida à página
tipo: erro
categoria: Interface
tags: camera, historico, captura, camadas
estado: ativo
origem: js/app.js
data: 2026-12-22
---

## Causa

fecharCaptura() agenda um history.back() para tirar a camada da folha. Um location.hash trocado por um evento que chega nesse intervalo (a foto da câmera) é desfeito, e o dado levado por capPedir se perde. Aparecia em cerca de 1 a cada 12 tentativas.

## Solução

capCamera (js/app.js) espera CAMADA_IGN zerar antes de ir à página, com limite de 3 s; a foto entra no campo da câmera e no rascunho fiscal:notas (RACrascunho.juntar).

## Prevenção

Navegação disparada por evento assíncrono depois de fechar uma camada espera CAMADA_IGN; trocar o hash no mesmo toque continua seguro. Teste: tests/limpeza_telas.test.mjs.
