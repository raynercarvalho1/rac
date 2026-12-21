---
titulo: Todo quadro de indicador leva ao resultado
tipo: decisao
categoria: design-system
tags: kpi, navegacao, ux
estado: ativo
origem: pedido do dono 21/12/2026
data: 2026-12-21
---

Pedido do dono (21/12/2026): todos os quadros de indicador do site são clicáveis e levam aonde o resultado é apresentado. No kit, rkKpi aceita href (outra tela), alvo (lugar da mesma tela: elemento, seletor, função ou lista, o primeiro que existir; rkCardTit acha o cartão pelo título) e acao (troca filtro antes de rolar). rkIrPara rola até o alvo e o destaca por 2,2 s (.rac-alvo-brilho). Quadro com destino ganha .rac-kpi--link: seta no canto superior direito, teclado (Enter/Espaço) e role=button. Os números do Painel (pnKpi) aceitam rota ou título do quadro (.klink). tests/kpi_destino.test.mjs reprova rkKpi sem destino nas telas (fora kit e componentes).

## Motivo

O dono não percebia quais quadros eram clicáveis e queria ir do número ao detalhe em qualquer tela (já acontecia na Central de Compras e no Radar).
