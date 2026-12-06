---
titulo: Inbox: HTML do e-mail limpo e isolado em iframe sem scripts, imagens remotas bloqueadas
tipo: decisao
categoria: inbox
tags: inbox, seguranca, html
estado: ativo
origem: Lote 12, 06/12/2026
data: 2026-12-06
relacionados: decisao/inbox-categorias-so-no-rac-por-conta-e-message-id
---

A leitura mostra o HTML original (até 200 mil caracteres) em duas camadas: limpeza no núcleo (NUCLEO.inbHtmlLimpo: tira scripts, formulários, iframes, atributos on*, URLs javascript/data não imagem, estilos perigosos) e iframe com sandbox SEM allow-scripts e srcdoc com CSP default-src 'none'. Imagens da internet só com "Mostrar imagens" (por mensagem). Links em nova aba com noopener noreferrer. O HTML não é gravado em lugar nenhum.

## Motivo

A limpeza por regex sozinha não é garantia; o sandbox sem scripts e a CSP impedem execução e acesso à página mesmo se algo escapar. Bloquear imagens evita rastreio de leitura (pixel espião).
