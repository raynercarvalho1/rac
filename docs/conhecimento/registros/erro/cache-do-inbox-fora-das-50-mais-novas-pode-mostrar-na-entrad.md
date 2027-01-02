---
titulo: Cache do Inbox fora das 50 mais novas pode mostrar na entrada e-mail que já saiu dela
tipo: erro
categoria: inbox
tags: inbox, cache, gmail, outlook, sincronizacao, automacao
estado: ativo
origem: revisão do lote de regras, 02/01/2027
data: 2027-01-02
relacionados: decisao/regras-de-e-mail-no-rac-agindo-de-verdade-na-conta
---

A sincronização só tira do cache o que some dentro da janela das 50 mais novas (sync.ts, JANELA). Um e-mail antigo arquivado no celular continua como se estivesse na entrada, e Gmail e Outlook movem pelo ID onde quer que ele esteja.

## Causa

A primeira versão das regras confiava no cache: mandaria para a Lixeira e-mail já arquivado e, no iCloud, tentaria para sempre o que não existe mais.

## Solução

organizarPuro ganhou conferirPasta (verifica a pasta real antes de agir) e a linha que o provedor nega sai do cache (esquecerMensagem).

## Prevenção

Automação que age sozinha sobre o cache do Inbox sempre confere a pasta real antes e relê o pedido do dono antes de cada mensagem.
