---
titulo: CSP do index.html: biblioteca ou script embutido novo exige atualizar a política
tipo: procedimento
categoria: seguranca
tags: csp, seguranca, cdn
estado: ativo
origem: Lote 1, 20/12/2026
data: 2026-12-20
---

A meta Content-Security-Policy do index.html libera script só do site, de cdn.jsdelivr.net, cdnjs.cloudflare.com, unpkg.com e do Google (login e mapa). O único script embutido (tema) entra pela hash sha256. Biblioteca de outro host, mudança no script do tema ou atributo on* em HTML quebram a tela. tests/csp.test.mjs reprova e abre as telas do dono e da casa no Chromium sem violações. Conferido manualmente: pdf.js, sql.js (wasm), Leaflet, Tesseract e o login do Google funcionam, e um <img onerror> injetado é bloqueado.
