---
titulo: Vigia de preços: foto diária do catálogo, comparada no RAC, sem IA
tipo: decisao
categoria: radar
tags: radar, precos, confianca, cron
estado: ativo
origem: dono, pedido de 02/01/2027 (avisar mudança de preço do que compra e as maiores do mercado, com o mínimo de IA)
data: 2027-01-02
---

O Radar lê uma vez por dia o catálogo inteiro do Confiança (por categoria) e as 250 maiores promoções do Atacadão e do Sam's Club, guarda a foto (radar_catalogo), anota as mudanças no mesmo comando (radar_mudancas) e compara com os produtos da casa dentro do RAC. Nada do que a casa compra vai para a loja. Um push por dia, no resumo das 8h. Escolha do agente, revisável: mudança de 10% ou mais (5% no Urgente) avisa também na prioridade Baixa; push com nome só para oferta confirmada.

## Motivo

Zero IA e zero consulta paga com o cron e a função que já existiam. Ferramentas prontas (changedetection.io, PriceBuddy, PriceGhost) exigem servidor ligado e vigiam página por página, sem saber o que a casa compra.
