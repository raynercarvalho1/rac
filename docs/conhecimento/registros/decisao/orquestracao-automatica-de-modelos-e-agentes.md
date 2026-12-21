---
titulo: Orquestração automática: Opus coordena, agentes do projeto por especialidade e modelo, sem o dono escolher
tipo: decisao
categoria: governanca
tags: agentes, subagentes, modelos, opus, sonnet, haiku, delegacao, grill-me, harness
estado: ativo
origem: pedido do dono, 21/12/2026
data: 2026-12-21
relacionados: decisao/harness-do-agente-modernizado, regra/autorizacoes-do-dono, regra/politica-de-testes-proporcional-ao-risco
---

A sessão principal (Opus, por `"model": "opus"` no .claude/settings.json) decide agentes, modelo e paralelismo pela seção "Orquestração" do CLAUDE.md e pelas descrições em .claude/agents/: Explore (Haiku, localizar), rac-investigador, rac-dev, rac-ux e rac-revisor (Sonnet) e rac-seguranca (Opus). `model: opus` na chamada promove um Sonnet. Commit, publicação, versão, histórico e RAC Knowledge são só do coordenador. Grill Me virou grill interno, com o rac-revisor questionando plano estrutural. Limite: o Claude Code não troca sozinho o modelo da sessão principal por tarefa. Agentes só carregam em sessão aberta no repositório. Depois de mexer neles ou de atualizar o Claude Code: `node scripts/agentes_conferir.mjs`. Detalhe: docs/nuvem.md ("Equipe de agentes e modelos") e docs/planejamento/19-registro-de-decisoes.md §38.

## Motivo

O dono não quer gerenciar agentes: descreve o resultado e o Opus organiza. O custo do erro decide o modelo. Completa a modernização de 09/12/2026, que deixava a delegação numa frase só e nenhum agente no repositório.
