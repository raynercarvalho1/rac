---
titulo: Inbox: anexos no envio, até 5 arquivos e 2,5 MB, lidos no aparelho e nunca guardados
tipo: decisao
categoria: inbox
tags: inbox, envio, anexos
estado: ativo
origem: Lote 5 substituir o Spark, 06/12/2026
data: 2026-12-06
relacionados: decisao/inbox-estrela-pelo-mesmo-verbo-organizar-mensagem-e-flagged-no-icloud
---

## Motivo

Sem anexos o dono não consegue substituir o Spark. O limite vem do provedor mais restrito: a Microsoft Graph recusa pedido acima de 4 MB; 2,5 MB em base64 cabem com folga.

## Decisão

O arquivo é lido no navegador (FileReader) e vai em base64 no mesmo enviar_mensagem (esquema fechado validarAnexos na função e inbAnexosValidos no site). Gmail envia o MIME multipart pelo endpoint de upload; Outlook usa fileAttachment (na resposta, um POST por anexo antes do send). iCloud depende do Worker p9.4 (PR separado, revisão do dono); Worker antigo = anexos_indisponiveis, falha confirmada. Nada é guardado no RAC. Arquivos maiores ficam para uma sessão de upload futura.
