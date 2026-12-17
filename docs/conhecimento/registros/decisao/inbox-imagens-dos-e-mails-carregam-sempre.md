---
titulo: Inbox: imagens dos e-mails carregam sempre, sem "Mostrar imagens"
tipo: decisao
categoria: inbox
tags: inbox, html, imagens
estado: ativo
origem: pedido do dono, 17/12/2026, site 2026-12-17.1
data: 2026-12-17
relacionados: decisao/inbox-html-seguro-iframe-sem-scripts-e-imagens-bloqueadas
---

Decisão do dono: todo e-mail formatado abre com as imagens da internet já carregadas; o botão "Mostrar imagens" e o aviso de bloqueio saíram. inboxCorpoHtml chama NUCLEO.inbHtmlDocumento(html,true) (CSP img-src data: https: http:). O resto do isolamento do Lote 12 continua igual: limpeza NUCLEO.inbHtmlLimpo, iframe sandbox sem allow-scripts, CSP default-src 'none', links em nova aba, HTML não gravado.

## Motivo

Conveniência pedida pelo dono (abrir cada e-mail exigia um toque a mais). Troca aceita: o remetente pode saber quando o e-mail foi aberto (pixel de rastreio) e ver o IP aproximado; scripts continuam impossíveis. Se um dia quiser de volta, basta passar a condição de volta para inbHtmlDocumento (a função NUCLEO.inbHtmlTemImagensRemotas continua no núcleo).
