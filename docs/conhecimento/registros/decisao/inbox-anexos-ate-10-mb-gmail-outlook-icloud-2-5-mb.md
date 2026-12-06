---
titulo: Inbox: anexos até 10 MB no Gmail e no Outlook; iCloud em 2,5 MB pelo plano gratuito da Cloudflare
tipo: decisao
categoria: inbox
tags: inbox, envio, anexos
estado: ativo
origem: Lote 9, decisão do dono, 06/12/2026
data: 2026-12-06
relacionados: decisao/inbox-anexos-no-envio-ate-5-arquivos-e-2-5-mb-lidos-no-aparelho
---

Limite por conta: Gmail e Outlook 10 MB e 10 arquivos; iCloud 2,5 MB e 5 (subir exige Workers Paid e nova versão do Worker). Contrato aceita o maior, anexosForaDoLimite confere o da conta antes do cofre. Gmail acima de 5 MB usa envio em etapas (resumable) com sessão validada no host do Google; Outlook acima de 3 MB usa rascunho e sessão de upload (pedaços de 320 KiB, sem token, host da Microsoft). Encaminhar baixa e anexa os anexos da original (até 3 MB cada, inline fica de fora).

## Motivo

O dono quer anexos maiores sem custo novo; o Worker do iCloud roda no Workers Free, com pouca CPU por pedido, e um e-mail de 10 MB provavelmente estouraria.
