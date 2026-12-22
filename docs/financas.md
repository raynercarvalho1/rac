# Finanças · Contas da casa (12/12/2026, versão 2026-12-12.4)

Rota `#financas` (menu do dono em Minha Casa, logo depois da Central Fiscal; `#financas/AAAA-MM` abre um mês). **Só o dono**: a rota não tem `casa:true` e a chave `contas` não está em `PESSOAL_CASA` (escopo da Fernanda: Doc 26, seção 3).
Código: `js/financas.js` (tela), `nucleo.js` (`NUCLEO.ct*`, regras puras), `js/fonte-agenda.js` (vencimentos na Agenda), `NUCLEO.agendaAviso` (cópia gerada `supabase/functions/garmin/nucleo_agenda.js`) (a mesma regra no resumo da manhã). Teste: `tests/financas.test.mjs`.

## O que a tela faz
- **Mês com ‹ ›** e quatro indicadores: **Contas do mês** (pago + estimado das que faltam), **Pago**, **Em aberto** (vermelho quando há atrasada) e **Compras do mês**, que é só um atalho para a Central de Compras.
- **Contas do mês:** cada conta ativa com o vencimento, a situação (Atrasada, Vence hoje, Em N dias, Em aberto, Débito automático, Paga), o valor (`≈` quando é o estimado) e a ação **Paguei** (valor e data, com erro no campo) ou **Desfazer**.
- **Suas contas:** cadastro com nome, tipo, dia do vencimento (31 vence no último dia dos meses curtos), valor estimado opcional e débito automático. Editar oferece **Encerrar** (guarda os meses pagos) e, só para conta sem pagamento, **Apagar**.
- Estados: vazio (primeira conta), mês sem contas, aviso de conta atrasada, sucesso e falha de gravação (mensagem de `pessoalGravar`, que guarda no aparelho e sobe depois).

## Dados (sem migration)
`pessoal`, chave `contas` (linha do dono, RLS e trava "mfa" de sempre, entra no backup como toda a `pessoal`):
`{contas:[{id, nome, tipo, dia, valor, auto, ativa, desde}], pag:{"<id>|<AAAA-MM>": {v, em}}}`.
- A fatura **prevista** não é gravada: sai do valor estimado até você registrar o pagamento.
- `desde` é o mês do cadastro: a conta não aparece (nem atrasa) antes dele.
- Débito automático nunca vira "atrasada" nem aviso; você confirma com Paguei quando sair.
- **Sem saldo e sem entradas:** o RAC só mostra despesas que você registra (decisão do dono de 11/12/2026, Doc 26, seção 3).

## Avisos de vencimento (sem código novo de aviso)
`NUCLEO.ctAgenda` põe na Agenda as contas **não pagas e sem débito automático** do mês passado, deste e do próximo (`tipo:"financas"`, `#financas`, id `conta|<id>|<mês>`). Por ela, a conta aparece:
- na **Agenda** e no **RAC Hoje**;
- nos **Sinais** (`agenda.vencendo`: em até 3 dias; atrasada = urgente);
- no **resumo da manhã** (função `garmin`, `agendaServidor` + `nucleo_agenda.js`: janela de 7 dias atrás a 3 à frente), como "Conta: Energia (cerca de R$ 189,90)". Nunca no resumo da casa (o evento não leva a marca `casa`).

## Por que não somar as compras aqui
A Central de Compras calcula o gasto com a sua regra (`NUCLEO.cuResumo`: descontos, frete, cancelados, duplicidade, pedidos online). A view `compras` soma os itens brutos das notas e não traz os pedidos; somar por ela daria outro número para a mesma coisa. Por isso o quadro é um atalho.

## Próximos passos possíveis
Anexar a fatura e o comprovante (cofre), consumo (kWh, m³) com o sinal "30% acima da média", leitura da fatura por IA (DEMO primeiro, só com autorização) e um gráfico de contas pagas por mês. Saldo e entradas continuam fora até o dono decidir integrar.
