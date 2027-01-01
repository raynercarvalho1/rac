---
titulo: Backup de domingo segue o catálogo, sem Minhas Finanças nem Inbox
tipo: decisao
categoria: seguranca
tags: backup, catalogo, minhas-financas, inbox, garmin
estado: ativo
origem: plano de excelência, 22/12/2026
data: 2026-12-22
relacionados: erro/lista-fixa-do-backup-do-servidor-envelheceu, decisao/copia-no-drive-leva-tudo
---

105: rac_backup_tabelas e rac_backup_ler (service_role com a senha das rotinas) leem as tabelas com backup = true em seguranca_catalogo, exceto mf_*, inbox_* e localidades_*. O que falhar vai em falhas e aparece na prévia da restauração; um backup incompleto não substitui o do mesmo dia. mf_* e inbox_* saem no backup baixado no site e, desde 01/01/2027 (122, decisão do dono), na cópia cifrada do Google Drive.

## Motivo

Copiar mf_* para o cofre de arquivos daria à service_role o que a 091 fechou de propósito.
