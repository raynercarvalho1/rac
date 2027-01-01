---
titulo: O /revoke do Google derruba todas as autorizações da conta no projeto, não só a do token
tipo: erro
categoria: seguranca
tags: oauth, google, inbox, gmail, google-drive
estado: ativo
origem: revisão de segurança do backup no Drive, 01/01/2027
data: 2027-01-01
relacionados: decisao/backup-no-google-drive-cifrado-a-cada-3-dias
---

Achado antes de acontecer em produção: desconectar o Gmail no Inbox, ou escolher a conta errada ao reconectar, chamava o /revoke.

## Causa

A documentação do Google diz que a revogação remove todos os escopos já concedidos ao projeto naquela conta; include_granted_scopes=false não isola.

## Solução

Conta errada ou sem refresh token: o token é só descartado. Desconectar o Gmail não revoga se drive_backup usa a mesma conta (driveUsa). Desligar o Drive apaga só o segredo do cofre.

## Prevenção

Autorização nova do Google no mesmo projeto: nunca chamar /revoke sem conferir o que mais a conta autorizou (testes em inbox_oauth e copia_drive).
