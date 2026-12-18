---
name: publicar-rac
description: Leva um lote do RAC da branch ao ar e confere: PR, CI verde, merge, GitHub Pages e a versão servida. Use quando o lote está pronto para publicar ou para conferir se o site já serve a versão nova.
---
# Publicar um lote do RAC

Pré-requisitos do lote (CLAUDE.md, "Um lote está concluído quando"): testes pertinentes verdes, `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas, documentos e RAC Knowledge no mesmo commit. Banco e funções vão antes do site (ordem SQL → função → site, `.claude/rules/banco-e-funcoes.md`).

1. `git push -u origin <branch>`.
2. PR pela API REST (o `gh pr` não funciona na nuvem): `gh api repos/raynercarvalho1/rac/pulls -f title=... -f head=<branch> -f base=main -f body=...`. Depois, `subscribe_pr_activity` para receber o CI sem ficar consultando.
3. CI: o check final se chama `testes`. Falhou: leia o log (`gh api repos/raynercarvalho1/rac/actions/runs/<id>/jobs`), corrija e envie de novo. Nunca pule nem desligue teste.
4. Merge com CI verde: `gh api -X PUT repos/raynercarvalho1/rac/pulls/<n>/merge -f merge_method=squash`.
5. Conferência: `bash scripts/publicacao_conferir.sh` espera o GitHub Pages servir a `VERSAO` do sw.js local (até 10 min) e confere os arquivos citados: `bash scripts/publicacao_conferir.sh js/ajustes.js nucleo.js`.
6. Registre no `docs/planejamento/historico-diario.md` e no estado do RAC Knowledge o que foi conferido (commit de documentação na `main` ou na branch seguinte).

Só diga "publicado" depois do passo 5 passar.
