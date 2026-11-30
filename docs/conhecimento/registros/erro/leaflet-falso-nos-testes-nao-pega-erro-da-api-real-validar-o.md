---
titulo: Leaflet falso nos testes não pega erro da API real: validar o mapa com o Leaflet de verdade
tipo: erro
categoria: mapa
tags: leaflet, testes, mapa
estado: ativo
origem: Lote 6
data: 2026-11-28
guarda: nenhuma: exige o Leaflet real (CDN) na captura visual, rodada manual do lote (RAC_LEAFLET)
---

## Causa

circle.getBounds() do Leaflet real exige o mapa já com vista (usa layerPointToLatLng); o enquadramento chamava antes de setView, e o Leaflet falso dos testes de tela não reproduz isso, então os testes passaram com o mapa quebrado.

## Solução

Enquadramento dos círculos de casa e trabalho com caixa própria (L.latLngBounds); a rodada de capturas do Lote 6 usa o Leaflet real (RAC_LEAFLET=<dist do pacote leaflet@1.9.4 baixado por npm pack fora do repositório>, tiles trocados por quadro neutro).

## Prevenção

Todo lote que desenha mapa roda a validação visual com o Leaflet real (RAC_CAPTURAS=1 RAC_LEAFLET=...); o Leaflet falso só serve para provar o que é desenhado (privacidade), não a compatibilidade com a API.
