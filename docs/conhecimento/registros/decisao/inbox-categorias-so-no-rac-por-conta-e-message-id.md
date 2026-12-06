---
titulo: Inbox: categorias só no RAC, por conta + Message-ID; sem agendar envio nem adiar
tipo: decisao
categoria: inbox
tags: inbox, categorias
estado: ativo
origem: Lote 11, decisão do dono, 06/12/2026
data: 2026-12-06
relacionados: decisao/inbox-assinatura-unica-e-desfazer-envio-de-5-segundos
---

O dono dispensou agendar envio e adiar mensagem e pediu só categorias. Elas ficam em PESSOAL.inboxCategorias ({defs, m}), nunca no provedor; padrão = as 8 do Documento 10; até 20; chave = conta + Message-ID (sem Message-ID, o id da linha), no máximo 3000 mensagens marcadas. Filtro pelo botão de etiqueta ao lado da busca: o menu lateral segue o protótipo aprovado, sem seção Categorias.

## Motivo

Guardar no RAC não exige migration nem escrita no provedor e funciona igual nas três contas; o Message-ID mantém a categoria quando a mensagem muda de pasta (o id do cache muda). O agendamento exigiria guardar o texto no servidor, o que o dono não quis.
