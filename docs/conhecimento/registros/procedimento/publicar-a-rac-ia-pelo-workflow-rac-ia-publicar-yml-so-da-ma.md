---
titulo: Publicar a rac-ia pelo workflow rac-ia-publicar.yml (só da main) e conferir a versão ativa
tipo: procedimento
categoria: publicacao
tags: rac-ia, edge-function, deploy, workflow
estado: ativo
origem: 14/12/2026, lote de Veículos
data: 2026-12-14
relacionados: procedimento/publicar-a-rac-ia-conferir-producao-repositorio-e-publicar-p
---

Supera procedimento/publicar-a-rac-ia-conferir-producao-repositorio-e-publicar-p. A rac-ia tem 9 arquivos (~120 KB): transcrever pelo deploy_edge_function arrisca erro de cópia. Procedimento: (1) get_edge_function rac-ia e comparar com o repositório antes; (2) merge na main; (3) gh api -X POST repos/raynercarvalho1/rac/actions/workflows/rac-ia-publicar.yml/dispatches -f ref=main -f inputs[versao_cli]=<versão exata, ex. 3.6.0>; o workflow roda tests/ia e tests/veiculos e publica com --no-verify-jwt pelo Environment supabase-producao; (4) list_edge_functions: versão ativa nova; get_edge_function e comparar arquivo por arquivo com o HEAD; (5) só então a migration que liga a ação em ia_config.
