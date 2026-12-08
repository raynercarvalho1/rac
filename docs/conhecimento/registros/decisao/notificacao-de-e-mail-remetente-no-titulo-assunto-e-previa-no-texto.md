---
titulo: Notificação de e-mail: remetente no título, assunto e prévia no texto (formato do Spark)
tipo: decisao
categoria: inbox
tags: inbox, notificacao, web-push, previa
estado: ativo
origem: docs/inbox.md (Lote 13, 07/12/2026)
data: 2026-12-07
relacionados: decisao/notificacao-de-e-mail-caixa-a-vista-no-cartao-de-cada-conta, decisao/inbox-aviso-instantaneo-gmail-outlook-dispara-a-rotina
---

## Motivo

Pedido do dono (07/12/2026): notificações de e-mail novo como as do Spark, ou melhores. Decidido pelo dono, revendo a decisão de 15/11 ("assunto e remetente; nunca o corpo"): título = remetente (nome; sem nome, o endereço), porque a tela bloqueada mostra o título numa linha só e o assunto ficava cortado; texto = assunto inteiro + prévia (até 180 caracteres); sem a conta. A prévia é lida no provedor só na hora de avisar (ler_mensagem, que não marca como lida; pasta e uidvalidity da própria mensagem; no máximo 8 s cada, dentro do orçamento da rodada), vai só na notificação e nunca entra no banco nem no registro: a regra da 053 continua. Falha ou demora = aviso sem prévia. Opção previas de rodarRotina, ligada só em index.ts, para os testes antigos da sequência de chamadas ao Worker continuarem valendo. O "from RAC" é do iOS (Web Push) e não sai.
