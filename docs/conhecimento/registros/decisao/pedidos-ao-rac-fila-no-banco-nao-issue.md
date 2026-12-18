---
titulo: Pedidos ao RAC: fila no banco (pedidos_rac), não issue do GitHub
tipo: decisao
categoria: banco
tags: ajustes, pedidos, privacidade, supabase
estado: ativo
origem: docs/planejamento/19-registro-de-decisoes.md (seção 30)
data: 2026-12-18
relacionados: procedimento/atender-pedidos-do-rac
---

Os pedidos de mudança que o dono escreve em Ajustes → Pedidos ficam em pedidos_rac (migration 097: RLS só do dono, casa recusada no with check, trava mfa, catálogo, backup só exportar). O gatilho pedidos_rac_regra só deixa o agente (papel não authenticated, pelo conector Supabase) escrever resposta, pr_url e atendido_em; o dono edita o conteúdo só enquanto novo e muda o estado só de novo para cancelado e de atendido ou cancelado para novo. Feito ou recusado marca visto=false (aviso no site).

## Motivo

O repositório é público e o texto de um pedido pode trazer dado privado do dono; numa issue ficaria público. A sessão de perguntas tinha esboçado issue do GitHub; a troca foi decisão técnica do agente pela regra de segurança do projeto.
