---
titulo: Harness do agente modernizado: autonomia num lugar só, sem rituais, permissões amplas e conector Supabase completo (09/12/2026)
tipo: decisao
categoria: governanca
tags: autonomia, permissoes, claude-md, skills, hooks, plugins, supabase, harness
estado: ativo
origem: pedido do dono, 09/12/2026 (auditoria do harness segundo "Unhobbling agent harnesses")
data: 2026-12-09
relacionados: regra/autorizacoes-do-dono, regra/git-na-nuvem, procedimento/usar-o-rac-knowledge-como-agente
---

CLAUDE.md reescrito: a política de autonomia numa seção só, sem trechos datados; saem "Antes de qualquer trabalho", a linha obrigatória "RAC Knowledge: registrado", a cadência feito/em andamento/bloqueado/próximo e a rodada obrigatória de Brainstorm e Grill Me (o conteúdo útil virou "Antes de codificar"); o fim do lote é um critério objetivo ("Um lote está concluído quando"). `.claude/settings.json`: allow com `Bash`, `Edit`, `Write`, `WebFetch`, `WebSearch`, `mcp__Supabase` e `mcp__github`; deny e ask vazios; `enabledPlugins` desliga o `superpowers@synced` no projeto. `.mcp.json` retirado: vale o conector Supabase completo do claude.ai. Skill global `rac-otimizado` versionada em `scripts/agente-rac-otimizado.md` e instalada por `scripts/agente_preparar.sh`, sem hook de início. Hooks do `impeccable` mantidos. Detalhe: `docs/nuvem.md` e `docs/planejamento/19-registro-de-decisoes.md` §14.

supera regra/brainstorm-e-grill-me-em-toda-implementacao
supera decisao/script-do-rac-knowledge-liberado-em-settings
supera decisao/politica-permanente-de-autonomia-operacional-implementada-em

## Motivo

O dono quer autonomia total para desenvolvimento e configuração e menos consumo de contexto. A auditoria achou instruções repetidas e contraditórias, rituais de verificação e de relatório, um plugin que obrigava skill antes de qualquer resposta e trazia portão de aprovação, ≈ 130 permissões redundantes e um servidor Supabase duplicado e limitado. O que protege de verdade (segurança do repositório público, RLS, regras de IA do produto, testes proporcionais, CI verde antes do merge, conferência por leitura em produção) ficou igual.
