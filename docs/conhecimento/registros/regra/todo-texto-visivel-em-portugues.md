---
titulo: Todo texto visível em português
tipo: regra
categoria: interface
tags: texto, portugues, traducao, garmin
estado: ativo
origem: Lote RAC Knowledge preventivo, 30/11/2026; tests/textos_portugues.test.mjs
data: 2026-11-30
relacionados: decisao/tipos-de-atividade-da-garmin-em-portugues-em-todas-as-telas
---

Todo texto que o usuário vê (rótulos, títulos, avisos, legendas, tipos de atividade, nomes de jogadas) está em português, em qualquer módulo. Valor cru da API (walking, strength training, save, Field Error) nunca vai direto à tela: passa por um mapa de tradução (ex.: NUCLEO.sauNomeTipo). Tipo ou termo desconhecido segue com o texto de origem só como último recurso. Nome próprio, sigla oficial e glossário que cita o original de propósito entram em EXCECOES de tests/textos_portugues.test.mjs, com o motivo. Supera decisao/tipos-de-atividade-da-garmin-em-portugues-em-todas-as-telas (que valia só para a Garmin). O teste varre os textos entre aspas de js/*.js e nucleo.js; ao nascer achou um 'Save' na tela de jogos de beisebol (agora 'Salvamento').
