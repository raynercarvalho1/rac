---
titulo: Regras de e-mail: no RAC, agindo de verdade na conta
tipo: decisao
categoria: inbox
tags: inbox, regras, filtro, notificacao, pasta
estado: ativo
origem: dono, pedido de 02/01/2027
data: 2027-01-02
relacionados: decisao/inbox-rascunhos-na-propria-conta-append-so-na-pasta-rascunhos
---

Decisão do dono: a regra mora no RAC (inbox_regras) e a rotina do servidor age na conta de verdade em até 2 minutos, sem filtro nativo do provedor. Reconhece remetente ou domínio e, opcional, palavra do assunto; lida, estrela, categoria e um destino (pasta, arquivadas ou Lixeira). A primeira regra da lista decide o destino. Não notifica o que foi lido ou saiu da entrada, salvo avisar mesmo assim. Regra com erro nunca silencia o aviso. E-mail devolvido à entrada pelo dono não é movido de novo (inbox_regras_feitas, por Message-ID).

## Motivo

O iCloud não permite criar filtro de fora e o dono queria uma lista só, valendo igual no Gmail, no Outlook e no iCloud, com efeito também no Mail do iPhone.
