---
titulo: Resposta de uma pendência fica no registro e vale para aquela data
tipo: decisao
categoria: produto
tags: hoje, agenda, pendencia, familia
estado: ativo
origem: Pedido do dono 30/12/2026
data: 2026-12-30
---

Tocar num item do Hoje, da Agenda ou da Próxima melhor ação abre a folha js/pendencia.js, que pergunta se foi feito. Registro da Família: registros.dados.pend[p|v|g] = {estado, data, em}, lido por NUCLEO.regPendFeita; data nova volta a avisar. Quem ler registros.proxima para avisar precisa usar regPendFeita (na tela, famProx). Item novo de Agenda que dê para responder: ponha o id em NUCLEO.pendIds e as opções em NUCLEO.pendOpcoes.

## Motivo

O dono pediu para dizer se a pendência foi resolvida, senão ela aparece para sempre. O ciclo de vida do registro inteiro esconderia uma próxima data marcada depois.
