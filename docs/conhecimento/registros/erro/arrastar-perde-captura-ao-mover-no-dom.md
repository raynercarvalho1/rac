---
titulo: Arrastar: mover a linha no DOM solta a captura do ponteiro
tipo: erro
categoria: interface
tags: ajustes, arrastar, pointer-events
estado: ativo
origem: js/ajustes.js
data: 2026-12-18
---

## Causa

Com setPointerCapture na alça e os ouvintes na alça, mover a linha (insertBefore) tira o elemento do documento por um instante e o navegador solta a captura; o pointerup ia para outro elemento e a soltura nunca era tratada.

## Solução

Ouvintes de pointermove, pointerup e pointercancel no document, filtrando pelo pointerId do toque inicial; sem setPointerCapture.

## Prevenção

Em arrastar que reordena o DOM, ouvir no document. O teste ajustes_menu cobre mouse e toque (CDP touch).
