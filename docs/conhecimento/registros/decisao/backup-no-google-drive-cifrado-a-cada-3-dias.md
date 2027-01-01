---
titulo: Backup no Google Drive a cada 3 dias, cifrado e com permissão só dos arquivos do RAC
tipo: decisao
categoria: seguranca
tags: backup, google-drive, oauth, cifra
estado: ativo
origem: dono, pedido de 01/01/2027 (destino e intervalo); cifra, escopo e retenção são do agente, recomendação
data: 2027-01-01
relacionados: decisao/copia-externa-do-backup-cifrada-com-chave-publica-do-dono-no, decisao/backup-do-servidor-pelo-catalogo-sem-financas-e-inbox
---

O dono pediu o backup automático a cada 3 dias na conta dele do Google Drive. Por recomendação do agente: o mesmo .racbkp da cópia do R2, escopo drive.file, autorização separada da do Gmail, 30 cópias, agendamento próprio (rac-backup-drive) que não mexe nas 8 cópias de domingo. Ver docs/seguranca.md.

## Motivo

O backup tem saúde da família; cifrado, quem entrar na conta do Google não lê nada, e o dono já tem a chave. O escopo drive.file não vê o resto do Drive e não exige verificação do Google.
