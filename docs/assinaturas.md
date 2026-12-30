# Assinaturas (`#assinaturas`, só do dono)

Página criada em 30/12/2026. Mostra o que o dono assina, quanto já gastou e quando renova. Código: `js/minhas-assinaturas.js`, `js/assinaturas.js` e as regras `ass*` de `nucleo.js`. Testes: `tests/assinaturas_pagina.test.mjs`.

## Termos

- **Sugestão:** o RAC achou recibos com cara de assinatura no Inbox. Não conta em nada até o dono tocar em "É assinatura".
- **Assinatura:** serviço recorrente que o dono confirmou ou cadastrou à mão. Está **ativa** ou **encerrada**.
- **Recibo:** e-mail que prova uma cobrança. Aviso de falha, de vencimento ou de cancelamento não é recibo.
- **Pagamento:** valor que entra na conta: veio de um recibo com valor lido ou foi informado pelo dono.
- **Renovação:** a próxima cobrança, calculada pelo último recibo e pelo ritmo (mensal, trimestral, semestral, anual).
- **Gasto** é a soma dos pagamentos. **Previsão** é o valor de hoje das ativas, por mês e por ano. Um nunca entra no outro.

## Regras

- **O e-mail sugere, o dono confirma.** Depois de confirmada, recibo novo do mesmo serviço soma sozinho; recibo mais antigo que o primeiro somado espera a conferência.
- **Lojas que cobram por vários serviços** (Google, Apple, PayPal): o nome do serviço sai do texto do recibo e cada um vira uma assinatura.
- **Moedas diferentes não se somam.**
- **Buscar recibos antigos:** últimos 12 meses, direto na conta de e-mail (Gmail e Outlook). O iCloud não tem busca pelo RAC: vale só o que já está no Inbox. Nada entra na conta sem conferir.
- **Encerrada** mantém o gasto e sai da previsão. Recibo novo depois disso gera aviso ("cobrou depois de encerrada") e não soma sozinho.
- **Aviso 3 dias antes:** a renovação é um evento calculado da Agenda e do resumo da manhã, desligável em cada assinatura. É dado financeiro: fica fora do briefing da Siri e do calendário do iPhone.
- **Fora daqui:** cartão, banco, Minhas Finanças e IA. Toda mudança tem Desfazer.

## Dados

`pessoal.assinaturas` (`itens`, `aceitos`, `fora`) e `pessoal.assinaturasEmail` (valores lidos). Sem tabela nova; pelas regras de acesso do banco, só o dono lê essas chaves.
