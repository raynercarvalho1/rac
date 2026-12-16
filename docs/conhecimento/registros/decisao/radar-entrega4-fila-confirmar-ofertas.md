---
titulo: Radar Entrega 4: fila "Confirmar ofertas" com Desfazer e título do anúncio tirado do link
tipo: decisao
categoria: radar
tags: radar, ofertas, equivalencia, push, decisao
estado: ativo
origem: Entrega 4, 16/12/2026 (docs/planejamento/19-registro-de-decisoes.md, seção 26)
data: 2026-12-16
relacionados: decisao/radar-entrega2-catalogo-e-alertas, decisao/radar-entrega3-semana-e-busca-sob-demanda
---

Rota #radar/confirmar (rpzConfirmar): uma oferta não confirmada por vez, seu produto × anúncio, com É este, Não é, Pular e Desfazer (devolve equivalência, origem, data e evidências de antes). Ordem por NUCLEO.rdiFilaConfirmar: as disponíveis mais baratas que o último preço pago primeiro (maior queda antes), depois os produtos com mais compras; pausados e fora do Radar ficam fora. O título do anúncio vem de NUCLEO.rdiTituloDoLink (último trecho do link, sem /p e sem código numérico), sem coluna nova. A aba Hoje mostra "N ofertas para confirmar". Dono e casa usam igual.

## Motivo
Um dia depois da Entrega 2 havia 101 ofertas prováveis, 1 confirmada e nenhum push, porque o push só sai para oferta confirmada e os produtos das notas não têm EAN. Confirmar ficha por ficha era lento; a fila com Desfazer acelera sem perder a correção. O link das lojas VTEX já descreve o produto, então não precisou de migration nem de mudança na função.
