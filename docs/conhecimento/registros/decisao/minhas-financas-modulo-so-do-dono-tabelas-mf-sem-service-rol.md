---
titulo: Minhas Finanças: módulo só do dono, tabelas mf_ sem service_role, Pluggy pelo Meu Pluggy
tipo: decisao
categoria: financas
tags: minhas-financas, open-finance, pluggy, privacidade, rls
estado: ativo
origem: 13/12/2026, pedido do dono (migration 091)
data: 2026-12-13
relacionados: decisao/financas-contas-da-casa-na-chave-contas-da-pessoal-avisos-pe
---

Pedido do dono: Minhas Finanças (#minhas-financas), exclusivo dele e independente de Compras, Fiscal, Minha Casa e #financas (que continua igual). Supera a decisão de 11/12/2026 que adiava a Central Financeira. Detalhes: 15 tabelas mf_* (091) com 'so o dono' (fora de membros) + 'mfa' e SEM grant a service_role, para que nenhuma rotina do servidor leia; a função minhas-financas grava com o JWT do dono. Pluggy pelo Meu Pluggy (gratuito, uso pessoal, até 5 conexões); o dono cola o id do item; adaptador atrás da interface Provedor (contrato.ts). Brasilcard só por OFX/CSV e manual (sem API de dados no Open Finance). Sem IA, sem provedor, widget, busca, Timeline ou resumo (teste de não-vazamento).

## Motivo

Privacidade absoluta e independência pedidas pelo dono; Meu Pluggy é o único caminho gratuito e permitido para uso pessoal; sem service_role, nada automático vaza.
