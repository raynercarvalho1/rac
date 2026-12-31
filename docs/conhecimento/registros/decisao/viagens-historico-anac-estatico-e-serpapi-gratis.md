---
titulo: Viagens: o ano vem da ANAC em arquivo estático; o preço de hoje, da SerpApi grátis
tipo: decisao
categoria: arquitetura
tags: viagens, anac, serpapi, integracao
estado: ativo
origem: docs/planejamento/19-registro-de-decisoes.md, seção 44
data: 2026-12-27
---

scripts/voos_anac.py resume os microdados públicos em dados/voos/ (percentis e meses por rota); voos-anac.yml refaz nos dias 5 e 15. O mês da ANAC é o da venda e a tarifa é por adulto e trecho, sem taxa: NUCLEO.viTrecho converte o total do grupo. A série de 60 dias do Google só existe para 1 adulto. NUCLEO.viProxima decide o gasto, não o horário do agendamento.

## Motivo

Dado público de venda real dá os 12 meses de uma vez, sem tabela nem consulta paga. Uber, ônibus, malas e aluguel não têm fonte aberta: entram por link, valor digitado ou print. O dono pediu para não raspar violando termos ou proteção; se surgir API ou fonte aberta, reavaliar.
