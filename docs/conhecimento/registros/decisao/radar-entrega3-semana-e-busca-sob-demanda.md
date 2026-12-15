---
titulo: Radar Entrega 3: lista da semana só leitura e busca SerpApi só sob demanda pelo dono
tipo: decisao
categoria: radar
tags: radar, serpapi, lista-da-semana, mercado-livre, decisao
estado: ativo
origem: Entrega 3, 15/12/2026 (docs/planejamento/19-registro-de-decisoes.md, seção 25)
data: 2026-12-15
relacionados: decisao/radar-entrega2-catalogo-e-alertas, decisao/radar-retomada-em-3-entregas
---

Lista da semana por mercado: calculada na tela por NUCLEO.rdiSemana, sem tabela nova; só produtos perto da recompra, oferta disponível lida nos últimos 14 dias (RDI_SEMANA_DIAS) e mais barata que o último preço pago; economia por unidade ou por kg; oferta provável pede conferência. Só leitura: sem carrinho, sem checkout, sem compra.
SerpApi (Google Shopping): só sob demanda, na ficha do produto, só o dono (a cota gratuita é da conta dele), reaproveitando rtMontarOfertas (js/radar.js) e o orçamento atômico da 048 (200/mês, 20/dia internos). A descoberta automática da rotina continua desligada: 93% de anúncios de outro produto em supermercado.
Mercado Livre: só depois que o dono criar o aplicativo e guardar RADAR_ML_CLIENT_ID e RADAR_ML_CLIENT_SECRET nos Secrets da função.

## Motivo
A lista usa dados que já existem (sem tabela de cópia) e só conta economia com oferta recente e comparável, para não mostrar economia falsa; o dono decidiu que nada é comprado. A busca geral na rotina traria quase só anúncios de outro produto e gastaria a cota gratuita do dono; sob demanda, ele escolhe quando vale a pena.
