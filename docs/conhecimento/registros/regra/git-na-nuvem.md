---
titulo: Git na nuvem: padrão branch claude/* e PR, mas tudo permitido (autorização total, 06/12/2026)
tipo: regra
categoria: git
tags: git, branch, push
estado: ativo
origem: CLAUDE.md (Git pelo Claude Code Cloud)
data: 2026-11-23
---

Decisão do dono (06/12/2026), que revoga as proibições antigas: tudo é permitido (push direto para `main`/`master`, `--force`, `git add -A`/`.`, reescrita de histórico, criar e mesclar PR sem pedir); `deny` e `ask` vazios em `.claude/settings.json`. O padrão preferido continua sendo branch `claude/*`, PR, CI verde e merge, mas como preferência e não proibição. Contrapartida: ao final de cada ação, informar o que foi feito. Segredos nunca vão a código, log ou commit.
