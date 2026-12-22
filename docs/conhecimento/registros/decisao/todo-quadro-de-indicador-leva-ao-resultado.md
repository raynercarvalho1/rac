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

Extensão às telas antigas (pedido do dono, 22/12/2026): os números em linha (.kgasto, rsKpis, .kpis do Radar) também levam ao resultado. rkIrPara e rkCardTit passaram do kit para o app.js, com kLigar(el, ir) (o número vira link ou botão), racQuadroTit (acha painel antigo, cartão, seção do Resumo ou subtítulo pelo título, só o que está visível), kGrafico (destino "grafico": o primeiro gráfico ou tabela depois da linha de números) e kTodos (mesmo destino para uma lista do rsKpis). rsKpis aceita o destino como terceiro elemento; pnKpi, icKpi e o kpi() do Sistema passam por kLigar. O teste também reprova caixa de números antiga sem destino. Ficam de fora só os indicadores da Central de Compras, que já abriam o detalhe, e os contadores de consultas do Radar (uso, sem detalhe para abrir).

## Motivo

O dono não percebia quais quadros eram clicáveis e queria ir do número ao detalhe em qualquer tela (já acontecia na Central de Compras e no Radar).
