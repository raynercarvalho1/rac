---
titulo: Cópia externa do backup cifrada com chave pública do dono, no R2
tipo: decisao
categoria: seguranca
tags: backup, r2, cloudflare, cifra
estado: ativo
origem: Escolha do dono e Lote 8, 22/12/2026
data: 2026-12-22
relacionados: decisao/backup-do-servidor-pelo-catalogo-sem-financas-e-inbox
---

A função garmin cifra o backup de domingo (AES-256-GCM, chave embrulhada em RSA-OAEP) com a chave pública de pessoal.backupChave e envia ao balde rac-backup; a privada só existe no arquivo que o dono baixou. Segredos COPIA_R2_*; nunca R2_*, que são das Memórias. Ver docs/seguranca.md.

## Motivo

Nem o Supabase nem a Cloudflare conseguem abrir uma cópia pronta, e a rotina continua automática porque só precisa da chave pública.
