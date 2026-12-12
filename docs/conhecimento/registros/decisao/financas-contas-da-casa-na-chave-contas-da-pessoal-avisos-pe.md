---
titulo: Finanças: contas da casa na chave contas da pessoal, avisos pela Agenda, só despesas e só do dono
tipo: decisao
categoria: financas
tags: financas, contas, agenda, garmin
estado: ativo
origem: 12/12/2026, pedido do dono
data: 2026-12-12
relacionados: decisao/financas-rac-tech-mora-na-aba-central-da-central-de-compras
---

Rota #financas (js/financas.js, NUCLEO.ct*). Contas recorrentes e pagamentos na chave contas da pessoal ({contas, pag por id|mês}); previsto calculado do valor estimado e nunca gravado. Vencimentos não pagos e sem débito automático entram na Agenda (ctAgenda em agendaItens), e por ela no RAC Hoje e nos Sinais; no resumo da manhã pela mesma regra em garmin/contas.ts (teste de paridade). Sem saldo nem entradas; Fernanda não vê.

## Motivo

Pouco dado e só do dono: a pessoal já tem RLS, mfa, backup e conflito entre aparelhos (como os boletos do MBA); reusar a Agenda evita motor de aviso novo; tabelas do Doc 08 só quando houver anexos ou consumo.
