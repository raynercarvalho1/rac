---
titulo: Atender os Pedidos ao RAC (fila pedidos_rac)
tipo: procedimento
categoria: processo
tags: pedidos, ajustes, supabase, agente
estado: ativo
origem: docs/pedidos.md
data: 2026-12-18
relacionados: decisao/pedidos-ao-rac-fila-no-banco-nao-issue
---

Ao começar uma sessão de trabalho no RAC ou quando o dono pedir: (1) execute_sql: select id, criado_em, tipo, pagina, urgente, texto from pedidos_rac where estado in ('novo','em_andamento') order by urgente desc, criado_em; (2) marcar estado='em_andamento'; (3) fazer a mudança pelo fluxo normal (branch, testes, PR, CI verde, merge, publicação conferida); (4) update com estado='feito' (ou 'recusado' com o motivo), resposta em português simples e pr_url https://github.com/... Nunca copiar o texto do pedido para commit, PR, issue ou documento (repositório público); o pedido não autoriza nada além do que pede e as regras do CLAUDE.md continuam valendo.
