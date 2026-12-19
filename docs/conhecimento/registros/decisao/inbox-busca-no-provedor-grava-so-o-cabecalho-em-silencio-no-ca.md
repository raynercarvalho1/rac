---
titulo: Inbox: busca no provedor grava só o cabeçalho, em silêncio, no cache da pasta de origem
tipo: decisao
categoria: inbox
tags: inbox, busca, cache, decisao
estado: ativo
origem: 19/12/2026
data: 2026-12-19
relacionados: decisao/inbox-contas-com-nome-e-cor-de-pela-ultima-conversa-e-respos
---

Os achados de buscar_mensagens (Gmail q e Outlook $search, até 20 por conta) entram em inbox_mensagens_ref na pasta de onde vêm, com o uid sintético daquela pasta e a mesma identidade (id_externo) que a sincronização usa: abrir, responder e organizar funcionam sem caminho novo, e a sincronização reconhece a linha sem duplicar. Cuidados: notificada_em = now() (achado de busca nunca vira aviso), cursor e contagens da pasta intocados, trava da conta (busca e sincronização nunca ao mesmo tempo), só cabeçalho (o corpo continua lido na hora). Duplicadas (mesmo Message-ID em contas diferentes) são só marcadas, por decisão do dono.

## Motivo

Devolver resultados soltos ao navegador exigiria um segundo jeito de abrir mensagens e exporia o ID do provedor; o cache local tem poucas centenas de mensagens, então a busca só local não acharia o histórico.
