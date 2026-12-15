---
titulo: Busca do Radar sem estilo: o CSS do Radar clássico só valia dentro de #mercado
tipo: erro
categoria: radar
tags: radar, css, reaproveitamento, serpapi, visual
estado: ativo
origem: pedido do dono, 15/12/2026 (captura da ficha do produto no Radar)
data: 2026-12-15
relacionados: decisao/radar-entrega3-semana-e-busca-sob-demanda
---

A Entrega 3 reaproveitou rtMontarOfertas (js/radar.js) dentro de #radar-view. Os cartões de oferta apareceram sem estilo: preços colados, botões e links desalinhados, sem moldura nem imagem.

## Causa
As regras .rt*, .rtc-* e .rtd-* do Radar clássico ficam no style do index.html com seletores #mercado ... e #mercado-view ... (e uma em css/rac.css com html.logado.rt #mercado .rtcard). Fora da Central nenhuma delas vale. O teste de tela só conferia textos, e a captura da Entrega 3 foi feita sem anúncios na lista.

## Solução
Cada seletor do Radar clássico preso a #mercado ou #mercado-view ganhou o par em #radar-view, na mesma regra (93 no index.html, 1 em css/rac.css). Assim a ordem da cascata fica igual. O teste de tela da Entrega 2 passou a ter anúncios simulados (radar_candidatos) e confere o estilo calculado dos cartões dentro de #radar-view.

## Prevenção
Ao montar um componente antigo em outra tela, procure o escopo do CSS dele (grep pelas classes no index.html e em css/). A captura e o teste precisam ter dados que desenhem o componente, não só o estado vazio. Ao reescrever seletores por script, separe os comentários antes: uma vírgula dentro de um comentário virou seletor inválido na 1ª tentativa, e isso derrubaria a regra .rtop da Central. Confira contando as regras e os seletores que o Chromium aceita antes e depois (mesmo número de regras; só os seletores novos a mais).
