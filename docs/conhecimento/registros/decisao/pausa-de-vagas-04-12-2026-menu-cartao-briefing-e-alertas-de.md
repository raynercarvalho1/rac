---
titulo: Pausa de Vagas (04/12/2026): menu, cartão, briefing e alertas de e-mail suspensos; rota, dados e robô mantidos
tipo: decisao
categoria: produto
tags: vagas, emprego, pausa
estado: ativo
origem: Consolidação 04/12/2026 (PR #166 integrado)
data: 2026-12-04
---

## Motivo

O dono pediu pausa por tempo indeterminado da seção de emprego, sem excluir nada. O robô vagas.yml continua porque também faz o ping que mantém o banco acordado e mantém vagas.json atualizado para a retomada. Reverter: RAC_EMPREGOS_PAUSADOS=false em js/rotas.js, tirar menu:false da rota vagas e recolocar wVagas() no Início.
