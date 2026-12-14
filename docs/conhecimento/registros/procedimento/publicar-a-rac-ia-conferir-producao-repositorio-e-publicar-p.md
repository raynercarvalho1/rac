---
titulo: Publicar a rac-ia: conferir produção = repositório e publicar pela integração do Supabase
tipo: procedimento
categoria: publicacao
tags: rac-ia, edge-function, deploy
estado: substituido
origem: PR #231
data: 2026-12-07
---

Não há workflow com credencial para a rac-ia (o garmin-publicar falhou em 05/12/2026 por falta do SUPABASE_ACCESS_TOKEN no Environment). Procedimento: (1) get_edge_function rac-ia e comparar cada arquivo com o HEAD do repositório (script python sobre o arquivo salvo); (2) só com tudo igual, deploy_edge_function com os 9 arquivos, verify_jwt false como está; (3) get_edge_function de novo e comparar com o repositório; (4) só então ligar a ação em ia_config.
