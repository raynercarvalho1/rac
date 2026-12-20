---
titulo: Inbox: evolução 2026-12 encerrada; importação de contatos do provedor descartada
tipo: decisao
categoria: inbox
tags: inbox, decisao, contatos, roteiro
estado: ativo
origem: 20/12/2026
data: 2026-12-20
relacionados: decisao/inbox-lote-6-escopo-contexto-de-outros-modulos-por-regras, decisao/inbox-lote-5-escopo-prioridade-por-regras-e-busca-natural
---

Decisão do dono (20/12/2026): a importação de contatos do Gmail, do Outlook e do iCloud não será implementada ("esses contatos não são tão importantes"), e a evolução do Inbox (Lotes 1 a 6, roteiro de 19/12/2026) está concluída. A tela Contatos continua só com quem aparece nos e-mails sincronizados. Não pedir permissões novas (contacts.readonly, Contacts.Read, CardDAV) nem reconexão das contas por causa disso.

## Motivo
O dono avaliou que os contatos do provedor têm pouco valor para ele, diante do custo de ativar permissões novas no Google Cloud e no Microsoft Entra, reconectar as quatro contas e mudar o Worker para o iCloud.
