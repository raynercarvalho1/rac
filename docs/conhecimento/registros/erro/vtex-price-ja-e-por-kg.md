---
titulo: VTEX: o Price do anúncio vendido por kg já é o preço do quilo
tipo: erro
categoria: radar
tags: radar, vtex, preco, kg, unitmultiplier, catalogo
estado: ativo
origem: 1ª rodada real da Entrega 2 do Radar, 15/12/2026
data: 2026-12-15
relacionados: decisao/radar-entrega2-catalogo-e-alertas
---

## Causa

A 1ª versão de catalogo.ts tratava o Price da API de catálogo VTEX como o preço de unitMultiplier kg e dividia um pelo outro. No VTEX, Price vale por measurementUnit: por kg, é o preço do quilo; FullSellingPrice = Price × unitMultiplier é o preço da fração ou peça. Resultado em produção: limão a R$ 79/kg (era R$ 7,90/kg com fração de 0,1 kg) e um falso "−81%" numa mussarela (peça de 4 kg a R$ 37,98/kg casada com mussarela fatiada). Também se supôs que a região do CEP mudaria o preço da API; não muda (só o vendedor padrão é devolvido, mesmo com regionId).

## Solução

Por kg, o preço comparável é o Price do anúncio por kg; por unidade, o SKU custa Price × unitMultiplier. O casamento exige a mesma forma do produto (fatiado, ralado, moído, cubos, pó). O servidor deixou de ler o CEP (095). Os registros errados da rodada foram apagados e os produtos voltaram a ficar devidos.

## Prevenção

Antes de usar um campo de API externa em comparação de preço, conferir com um caso real (JSON público) e registrar o caso no teste (tests/radar_entrega2.test.mjs tem o limão e a peça de mussarela). Toda entrega com coleta só é dada como pronta depois de ler os preços gravados na 1ª rodada real.
