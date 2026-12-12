# Remédios em casa (`#remedios`)

Entrega de 12/12/2026 (versão 2026-12-12.5). O estoque de remédios da casa: cada caixa ou frasco com **validade**, **para quem é** (casa, Rayner, Fernanda, Olivia, Eddie), apresentação, concentração, quantidade, **onde fica**, observação, situação e uma **foto da caixa**.

## Quem vê
- **Dono e casa (Fernanda): veem e cadastram** (decisão do dono, D-02 em `docs/planejamento/07-decisoes-e-pendencias.md`). A rota tem `casa:true` e aparece no menu dos dois.

## Como funciona
- **Tela** `js/remedios.js`: indicadores (em casa, vencidos, vencem em 30 dias), filtros (Todos, Vencendo, por pessoa, Acabou ou descartado), lista ordenada (vencidos primeiro), formulário de cadastro e edição com erro no campo, botões **Acabou**, **Descartei**, **Voltou para casa** e **Apagar** (só para cadastro errado). Estados vazio, carregando, erro e sucesso.
- **Regras** em `nucleo.js` (`MED_*`, `medValidade`, `medLista`, `medContagem`, `medAgenda`, `medRegistro`), testadas em `tests/remedios.test.mjs`.
- **Banco**: tabela `medicamentos` (`supabase/090_medicamentos.sql`). `user_id` é sempre o dono da casa (padrão `dono_da_casa()`; a tela não manda), política "casa", trava "mfa", nada para anon, `service_role` só lê. Está no backup (`NUCLEO.SEG_TABELAS`) e no catálogo da auditoria.
- **Fotos**: cofre privado `familia`, pasta `<dono>/medicamentos/<id>/`, abertas por link assinado de 1 hora. Apagar o remédio apaga a foto.

## Avisos
- Validade nos próximos **30 dias** ou vencida há até 30 dias, só para o que ainda está em casa (guardado ou em uso):
  - **Agenda e RAC Hoje** do dono (`NUCLEO.medAgenda` em `agendaItens`, tipo `remedio`, abre `#remedios`);
  - **Sinais**: tipo `casa.remedio_vence` (`sgRegraRemedios`), urgente se vencido, atenção até 7 dias;
  - **Resumo da manhã** do dono **e da casa** (`agendaServidor` na função `garmin`, texto em `supabase/functions/garmin/remedios.ts`, marca `casa`, abre `./#remedios`). Lá a janela é a do resumo (vencido há até 7 dias, até 3 dias à frente).
- Marcar **Acabou** ou **Descartei** tira o remédio de todos os avisos.

## Fora do escopo
- Dose, horários e lembrete de tomar; receitas; IA. Ficam para outra entrega, se o dono pedir.
