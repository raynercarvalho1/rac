---
titulo: Política de testes proporcional ao risco e CI em partes paralelas (01/12/2026)
tipo: decisao
categoria: processo
tags: testes, ci, github-actions
estado: ativo
origem: sessão 01/12/2026
data: 2026-12-01
relacionados: regra/politica-de-testes-proporcional-ao-risco
---

Arquivos: .github/workflows/testes.yml, scripts/nuvem_testes.sh, tests/ci_particao.test.mjs, CLAUDE.md, docs/nuvem.md, docs/validacao-visual.md. Medição 1 (PR #155, cache vazio): parede 11 min 36 s; Grupo 1 por parte 157/172/207 s contra 414 s em série; Grupo 2 49 s; instalação 18 s, com um runner em 470 s (apt do Playwright) que dominou a parede. Ganho de parede ainda não demonstrado; medições seguintes em docs/nuvem.md.

## Motivo

O dono quer menos testes redundantes em Chromium: o iPhone 16 Pro Max real já é a validação visual de referência. Diagnóstico medido nas execuções de 01/12/2026: um job único em série (instalação 55 s, Grupo 1 414 s, Grupo 2 32 s; execuções de 8,5 a 12 min), com Grupo 1 dominando o tempo. Decidido: política por tipo de alteração (CLAUDE.md e docs/nuvem.md), modo --sugerir no scripts/nuvem_testes.sh, e no CI: Grupo 1 em 3 partes paralelas com os mesmos testes, Grupo 2 em paralelo só com PGlite, cache de npm e do navegador do Playwright, job final testes que só passa com tudo verde. Mantidos: PR e push na main (o push valida a integração e alimenta o selo do Sistema), concurrency, regra do Grupo 2, ruleset da main. Sem testes removidos nem pulados (tests/ci_particao.test.mjs protege a partição).
