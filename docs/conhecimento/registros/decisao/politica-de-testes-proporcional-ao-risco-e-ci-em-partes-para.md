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

Arquivos: .github/workflows/testes.yml, scripts/nuvem_testes.sh, tests/ci_particao.test.mjs, CLAUDE.md, docs/nuvem.md, docs/validacao-visual.md. Medição 1 (PR #155, cache vazio): parede 11 min 36 s; Grupo 1 por parte 157/172/207 s contra 414 s em série; Grupo 2 49 s; instalação 18 s, com um runner em 470 s (apt do Playwright) que dominou a parede. Execução 2: instalação do Chromium falhou numa parte (apt do runner); agora há 3 tentativas de 240 s. Execução 3: parede 3 min 18 s (partes 144/147/164 s), contra mediana de 9 min 25 s das 8 execuções anteriores do dia (8:33 a 12:01). Poucas amostras: confirmar nas próximas; o ganho vem do paralelismo, o cache pesa pouco. Detalhe em docs/nuvem.md.

## Motivo

O dono quer menos testes redundantes em Chromium: o iPhone 16 Pro Max real já é a validação visual de referência. Diagnóstico medido nas execuções de 01/12/2026: um job único em série (instalação 55 s, Grupo 1 414 s, Grupo 2 32 s; execuções de 8,5 a 12 min), com Grupo 1 dominando o tempo. Decidido: política por tipo de alteração (CLAUDE.md e docs/nuvem.md), modo --sugerir no scripts/nuvem_testes.sh, e no CI: Grupo 1 em 3 partes paralelas com os mesmos testes, Grupo 2 em paralelo só com PGlite, cache de npm e do navegador do Playwright, job final testes que só passa com tudo verde. Mantidos: PR e push na main (o push valida a integração e alimenta o selo do Sistema), concurrency, regra do Grupo 2, ruleset da main. Sem testes removidos nem pulados (tests/ci_particao.test.mjs protege a partição).

Correção de 01/12/2026 (ação corretiva do dono): a causa raiz da lentidão e da falha de instalação era o apt do `playwright install --with-deps chromium` em cada runner (ubuntu-latest = 26.04): as bibliotecas do Chromium já existem; o comando só baixava 9 pacotes de fontes dos espelhos da Ubuntu, que oscilaram (7 min 28 s numa execução, conexão recusada em outra). O cache do navegador funciona (178 MB restaurados). Decidido: instalar sem apt (`playwright install chromium` + checagem ldd, install-deps uma vez só se faltar biblioteca), sem laço de tentativas (o laço de 3 tentativas foi removido), manter 3 partes do Grupo 1 (o paralelismo não soma tempo de parede) e manter o push na main (não é caminho crítico; eliminar exigiria provar que a árvore é a mesma testada no PR). Um erro desse tipo (resolver com repetição em vez de achar a causa, e rodar ciclos de medição sucessivos) não deve se repetir: ler o log do job antes de mexer. Medições e logs resumidos: docs/medicoes/2026-12-01-ci-playwright.md.

Medição pós-correção (execução controlada única, 01/12/2026): parede 3 min 08 s contra a mediana de 9 min 25 s; instalação 2 a 3 s; cache do navegador restaurado (178 MB); apt e install-deps não rodaram; Grupo 1 em 142/149/160 s por parte; Grupo 2 51 s; todos os testes passaram. Uma execução saudável apenas.
