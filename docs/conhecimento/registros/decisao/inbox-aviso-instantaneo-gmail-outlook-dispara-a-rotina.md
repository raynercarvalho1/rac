---
titulo: Inbox: aviso instantâneo do Gmail e do Outlook só dispara a rotina (função rac-inbox-aviso)
tipo: decisao
categoria: inbox
tags: inbox, aviso, push, outlook, gmail
estado: ativo
origem: Lote 10, 06/12/2026
data: 2026-12-06
relacionados: decisao/gmail-e-outlook-no-inbox-oauth-no-servidor-uid-sintetico-e-m
---

O provedor chama a função rac-inbox-aviso (verify_jwt=false, prova de origem própria): Outlook pelo clientState aleatório por assinatura (só o hash SHA-256 fica em inbox_cofre.assinaturas), Gmail pelo token OIDC do Pub/Sub (RS256, emissor, audiência e conta de serviço conferidos). A função não lê e-mail nem credencial: chama inbox_cofre.disparar_rotina() (no máximo 1 disparo a cada 8 s, mesmo pedido do pg_cron). A rotina de 2 min continua como rede de segurança e cria/renova as assinaturas (~1 vez por dia; Outlook vale 2 dias, Gmail 7). Desligar: secret RAC_AVISO_INSTANTANEO=0 na rac-inbox.

## Motivo

Reaproveita o funil único (sincronização, cache e notificação da rotina) em vez de um segundo caminho de leitura: o aviso do provedor vira só um "sincronize agora". O gateway com verify_jwt=true recusaria o provedor, por isso a função separada. Gmail depende do dono criar o tópico do Pub/Sub e a assinatura push no Google Cloud (docs/inbox.md, Lote 10).
