---
titulo: Central de Ações do botão +: catálogo único, ações por tela e registro aberto como alvo, dono e casa
tipo: decisao
categoria: codigo
tags: captura, botao-mais, acoes, contexto, fernanda
estado: ativo
origem: pedido do dono e grill de 21/12/2026
data: 2026-12-21
relacionados: decisao/hoje-lote-3-o-do-dono-abre-as-acoes-da-tela-sem-acao-sem-bot
---

## Motivo

Substitui decisao/hoje-lote-3-o-do-dono-abre-as-acoes-da-tela-sem-acao-sem-bot. Decisões do dono no grill: na tela, até 4 ações em destaque, depois "Mais nesta tela", o campo da Caixa (só o dono) e "Todas as ações"; fora de contexto, 6 ações fixas reordenadas pelo uso contado no aparelho; a Fernanda recebe ações da tela só nas páginas da casa e nunca de finanças; só fluxos que já existem viram ação (lacunas ficam listadas em docs/captura-acoes.md); o registro aberto é o alvo e o nome dele vai no rótulo; contexto ambíguo segue o fluxo normal; sem IA na escolha. Código: catálogo em js/acoes.js (acaoDeclarar), regra pura em nucleo.js (acEscolher), folha em abrirCaptura (js/app.js), contexto por capContexto e pedido ao módulo por capPedir/capTomar. O campo acoes de js/rotas.js deixou de existir.
