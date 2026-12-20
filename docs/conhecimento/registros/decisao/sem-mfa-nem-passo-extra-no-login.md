---
titulo: Sem segunda etapa (MFA) e sem passo extra no login ou em ações
tipo: decisao
categoria: seguranca
tags: seguranca, mfa, login
estado: ativo
origem: Grill com o dono, 20/12/2026
data: 2026-12-20
---

O dono decidiu não usar 2ª etapa (TOTP ou passkey) nem nenhuma etapa extra no login ou em ações sensíveis. A trava aal2 (022) continua no banco, mas só age para quem cadastra fator. A proteção contra senha vazada exige o plano Pro (o projeto está no Free). Compensações sem passo extra: CSP no index.html, função garmin fechada para a casa e actions fixadas por SHA. O dono também recusou apagar dados do aparelho no logout e filtrar links.

## Motivo

Preferência do dono por uso sem fricção. Não propor MFA nem reautenticação de novo sem pedido dele.
