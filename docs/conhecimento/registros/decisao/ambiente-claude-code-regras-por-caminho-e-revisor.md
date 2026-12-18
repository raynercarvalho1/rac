---
titulo: Ambiente do Claude Code: regras por caminho, revisor-rac só leitura, skill publicar-rac e Auto Mode no escopo do usuário
tipo: decisao
categoria: agente
tags: claude-code, harness, revisao, auto-mode
estado: ativo
origem: docs/planejamento/19-registro-de-decisoes.md seção 32
data: 2026-12-18
---

O detalhe de código saiu do CLAUDE.md para .claude/rules/site.md e .claude/rules/banco-e-funcoes.md (paths:). Lotes de banco, RLS, autenticação, funções, Minhas Finanças e o que a Fernanda vê passam pelo subagente revisor-rac (só leitura) antes do merge. Publicação pela skill publicar-rac, conferida por scripts/publicacao_conferir.sh. autoMode.environment (com $defaults) e o feedback desligado são gravados no ~/.claude/settings.json por scripts/agente_preparar.sh. Sem hook de projeto; CI sem mudança.

## Motivo

Pedido do dono (18/12/2026) de modernizar pelas práticas atuais: contexto só quando a área é tocada, revisão por quem não escreveu o código (a primeira rodada achou 3 problemas reais), conferência de publicação automática e Auto Mode ciente do que a política de autonomia autoriza.
