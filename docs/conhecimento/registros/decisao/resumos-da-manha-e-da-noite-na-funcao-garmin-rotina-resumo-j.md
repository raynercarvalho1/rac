---
titulo: Resumos da manhã e da noite na função garmin (rotina resumo, job de hora em hora) e captura por voz por função SQL estreita
tipo: decisao
categoria: notificacoes
tags: assistente, resumos, push, captura, atalho, garmin
estado: ativo
origem: Assistente, Entrega 1, 11/12/2026
data: 2026-12-11
---

Regras puras em supabase/functions/garmin/resumos.ts (tests/resumos.test.mjs); plano das oito frentes em docs/planejamento/26-assistente-pessoal-e-familiar.md.

## Motivo

Pedido do dono (11/12/2026): resumos configuráveis sem segundo sistema de notificações. A garmin já tinha push, agenda do servidor, acabando, chuva e semana; o push da manhã saiu da rotina das 6h para o resumo (um aviso só). Job rac-resumos no minuto 20 de cada hora decide pela preferência pessoal.resumos (padrão 6h e 21h), marca diária em pessoal.resumosEnviados, nada a dizer = nada enviado. Toque abre o conteúdo que gerou o aviso (D-05 decidido). Captura do atalho por cap_atalho_criar (SECURITY DEFINER, só service_role) em vez de abrir captura_itens ao service_role. Ordem de produção: 085 (funções) a qualquer momento; função antes da 086 (jobs), pois a função antiga trataria tipo resumo como a rotina inteira). Fernanda fica para decisão do dono.
