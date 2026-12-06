---
titulo: Inbox: estrela pelo mesmo verbo organizar_mensagem e \Flagged de um UID no iCloud
tipo: decisao
categoria: inbox
tags: inbox, estrela, worker, icloud
estado: ativo
origem: Lote 4 substituir o Spark, 06/12/2026
data: 2026-12-06
relacionados: decisao/inbox-acoes-em-lote-pelo-navegador-uma-mensagem-por-vez-e-at
---

## Motivo

A estrela é uso diário no Spark. Reaproveitar o fluxo do lida/não lida (identidade conferida, uma chamada, incerto verificado e nunca repetido, cache só depois) evita um caminho paralelo.

## Decisão

Ações sinalizar e remover_sinal em organizar_mensagem. Gmail usa o rótulo STARRED, Outlook a flag (flagged/notFlagged) e o iCloud a operação nova marcar_sinal do Worker (UID STORE +/-FLAGS (\Flagged) de UM UID; política, inspetor e fixture atualizados). A mudança da lista fechada de comandos do Worker vai em PR separado, com revisão humana do dono (regra do próprio inspetor). Worker antigo recusa com operacao_divergente antes de tocar a caixa: a função responde acao_indisponivel (detalhe worker_sem_sinal) e a tela desliga só a estrela da conta, nunca o mover.
