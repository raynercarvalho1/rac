---
titulo: Radar Entrega 2: catálogo VTEX com preço padrão do site, push só para oferta confirmada, alertas escritos só pelo servidor
tipo: decisao
categoria: radar
tags: radar, alertas, push, vtex, catalogo, decisao
estado: ativo
origem: Entrega 2, 15/12/2026 (docs/planejamento/19-registro-de-decisoes.md, seção 24)
data: 2026-12-15
relacionados: decisao/radar-retomada-em-3-entregas, estado/radar-teste-tecnico-das-lojas
---

Fontes: Atacadão e Sam's Club pela API pública de catálogo VTEX (hosts fixos em catalogo.ts). O preço é o padrão do site (vendedor padrão): a API pública de catálogo não traz o preço da loja da região, mesmo com regionId (conferido na 1ª rodada real); por isso o servidor não lê o CEP (095) e a tela avisa. Por kg, o preço é o Price do anúncio por kg (nunca dividido pelo unitMultiplier).
Casamento só por regras: EAN = confirmada; medida, embalagem, palavras e a mesma forma (fatiado, ralado, moído, cubos, pó) = provável. Push só para oferta confirmada (EAN ou o dono); provável fica na tela. radar_alertas é escrita só pelo servidor (uma linha por preço) e a casa só lê; o servidor nunca muda a equivalência (grant de coluna).
Rodada a cada 3 horas, no máximo 15 produtos e 80 s; resumo das 8h em cron próprio (radar-resumo). As ofertas das lojas de catálogo ficam fora do aviso antigo (avisosRadar) para não avisar duas vezes.

## Motivo

A região não muda o preço lido pela API pública (conferido), então ler o CEP seria acesso sem uso; nenhum produto vindo da Central tem EAN, e um push de produto errado custa mais do que um aviso a menos; a equivalência é decisão do dono; o tempo da Edge Function e a educação com as lojas limitam a rodada.
