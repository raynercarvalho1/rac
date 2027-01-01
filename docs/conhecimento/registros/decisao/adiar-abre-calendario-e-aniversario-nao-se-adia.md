---
titulo: Adiar abre um calendário e aniversário não se adia
tipo: decisao
categoria: ux
tags: hoje, agenda, sinais, adiar, calendario, aniversario
estado: ativo
origem: dono, pedido de 01/01/2027
data: 2027-01-01
relacionados: decisao/personalizar-vive-dentro-do-rac-hoje-e-reaproveita-o-catalog
---

Decisão do dono: adiar qualquer coisa abre um calendário para escolher o dia, e aniversário não tem Adiar. O calendário é um só (pendAdiar e pendCal, js/pendencia.js), usado no RAC Hoje, na folha do item, no follow-up da Agenda e nos Sinais. Tela nova com Adiar usa pendAdiar, nunca prazos fixos.

## Motivo

O Hoje adiava direto para amanhã e a Agenda sempre 3 dias, sem deixar escolher; e adiar um aniversário não faz sentido, porque a data não muda.

## Como funciona

Um toque no dia já escolhe; fechar não muda nada; só de amanhã em diante. No Hoje o prazo não muda (o item só some até o dia); no follow-up muda "fazer follow-up em"; nos Sinais vale o teto de 60 dias que já existia. Aniversário: NUCLEO.hojePodeAdiar no Hoje e semAdiar no sinal.
