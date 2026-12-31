---
titulo: Restrição criada pelo agente virou regra permanente do produto
tipo: erro
categoria: processo
tags: governanca, regras, testes
estado: resolvido
origem: auditoria das sessões, 31/12/2026
data: 2026-12-31
relacionados: regra/governanca-o-que-e-do-agente-e-o-que-e-do-dono
---

## Causa

O agente escreveu no CLAUDE.md um veto ao LinkedIn que o dono não pediu; os planos seguintes o citaram como regra do CLAUDE.md e um teste (claude-linhas.json) reprovava quem apagasse a linha. O mesmo ocorreu com endereço em hotéis (recomendação de um subagente de segurança), conselho médico nos prompts e manuais.

## Solução

Regras retiradas ou refeitas no código, nos prompts, nos testes e nos documentos.

## Prevenção

Seção GOVERNANÇA no CLAUDE.md; origem obrigatória (dono ou agente) em regra e decisão de produto, conferida no CI; agentes de revisão e de segurança tratam bloqueio de função como recomendação.
