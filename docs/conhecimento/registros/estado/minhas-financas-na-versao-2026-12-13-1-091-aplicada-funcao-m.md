---
titulo: Minhas Finanças na versão 2026-12-13.1: 091 aplicada, função minhas-financas v1, sem conexão real
tipo: estado
categoria: financas
tags: minhas-financas, versao, estado
estado: ativo
origem: 13/12/2026, pedido do dono (migration 091)
data: 2026-12-13
relacionados: estado/remedios-em-casa-na-versao-2026-12-12-5
---

Supera estado/remedios-em-casa-na-versao-2026-12-12-5. Versão 2026-12-13.1: rota #minhas-financas (só o dono). Migration 091 APLICADA e conferida (15 tabelas, RLS, 0 grants a anon e service_role; Fernanda 0 linhas no banco real). Função minhas-financas v1 ATIVA (verify_jwt). Secrets PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET configurados pelo dono em 13/12/2026 e aceitos pela Pluggy (POST /auth 200; conector MeuPluggy id 200 visível), conferidos por uma função de diagnóstico de uso único (mf-diagnostico, já desativada: responde 410). Versão 2026-12-13.2: botão "Verificar integração" em Instituições (operação verificar da função), para o dono testar as credenciais sozinho, por exemplo depois de trocar o client secret. Conexão real validada em 13/12/2026 nas cinco instituições pelo Meu Pluggy (Santander, Neon, Nubank, PicPay, Mercado Pago): contas, saldos, cartões, limites, faturas fechadas e 12 meses de extrato, com sincronização sem erro. O dia de fechamento não vem pelo Open Finance: o dono o informa no cartão (versão 2026-12-13.3). Função minhas-financas na versão 4: as versões 2 e 3 foram publicadas fora desta sessão, sem mudança no repositório, e a 4 é o código do repositório. Mf_* vão só no backup baixado (so: exportar), sem restauração automática. Falta validação do dono no iPhone.
