---
titulo: Inbox: rotina do servidor (inbox-sync) a cada 2 minutos
tipo: decisao
categoria: inbox
tags: inbox, cron, sincronizacao
estado: ativo
origem: migration 080, 05/12/2026
data: 2026-12-05
---

## Motivo

Pedido do dono de atualização mais rápida para substituir o Spark; revê a decisão de 21/11 (10 min). cron.alter_job troca só o horário (o comando segue o da 055). Seguro: a rodada termina em até 100 s, abaixo dos 120 s entre rodadas, e cada conta tem trava. 720 chamadas por dia.
