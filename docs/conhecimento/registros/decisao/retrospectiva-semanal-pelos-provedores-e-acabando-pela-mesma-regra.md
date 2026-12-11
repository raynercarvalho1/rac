---
titulo: Retrospectiva semanal do RAC Hoje pelos provedores da Timeline (provedor novo das Memórias) e "possivelmente acabando" pela mesma regra de previsão
tipo: decisao
categoria: arquitetura
tags: assistente, retrospectiva, provedores, memorias, lista, acabando, rac-hoje
estado: ativo
origem: Assistente, Entrega 2, 11/12/2026
data: 2026-12-11
---

Plano e estado em docs/planejamento/26-assistente-pessoal-e-familiar.md (seção 5). Testes: tests/assistente_semana.test.mjs e tests/assistente_visual.test.mjs.

## Motivo

Pedido do dono (Entrega 2): retrospectiva determinística, sem IA, sem cópia e com link ao original. O cartão "Sua semana" (js/hoje.js, hjCardRetro) lê só por provJanela e provProximos, e as regras de agrupar e contar ficam em NUCLEO.retroSemana; nenhum total em dinheiro é calculado (só o valor do próprio registro aparece). As Memórias não tinham provedor: js/prov-memorias.js (espaço casa, compartilhável, só lê, sem URL de imagem) dá momentos pela data e fotos adicionadas por dia de Brasília; por ora só a retrospectiva o usa. Na Lista, NUCLEO.acabandoSugestoes envolve previsaoCompras (nenhum segundo motor) e explica a falta de sugestão; "Ainda tem" (NUCLEO.acabandoAdiar) continua só do dono porque acabandoAdiado não é chave da casa.
