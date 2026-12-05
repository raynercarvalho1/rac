---
titulo: Inbox: conta sem autorização é falha visível no Monitor e no Inbox
tipo: decisao
categoria: inbox
tags: inbox, monitor, oauth, alerta
estado: ativo
origem: Lote 3 substituir o Spark, 05/12/2026
data: 2026-12-05
relacionados: erro/gmail-no-inbox-parou-em-27-11-refresh-token-do-app-oauth-em
---

## Motivo

As duas contas Gmail ficaram 8 dias fora da rotina sem aviso: a rotina só sincroniza contas com credencial ativa e o Monitor olhava só a rodada mais recente das outras contas.

## Decisão

Conta em erro_autenticacao com a sincronização automática ligada deixa o processo Inbox em "falhou" no banco (081, CTE inb_aut em monitor_processos_em; o service_role lê só a coluna estado) e no site (NUCLEO.monDeInbox, mesmo motivo; monAvaliar aceita falha com evidência sem execução). No Inbox, aviso de erro no topo da lista com um Reconectar por conta (OAuth direto; iCloud abre o formulário). Conta desconectada de propósito ou com a automática desligada não acusa. O aviso nunca grava nada.
