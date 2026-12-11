# 26 · RAC como assistente pessoal e familiar — avaliação das oito frentes e entregas

**Início:** 11/12/2026 (pedido do dono: "RAC — Evolução do assistente pessoal e familiar").
**Princípio:** nada de projeto novo nem de segundo sistema. Cada frente parte do que já existe (rotina das 6h e push da função `garmin`, atalhos da Siri, Captura e Caixa de entrada, Sinais, RAC Hoje, Central de Compras, Monitor, repescagem Garmin).
**Legenda de estado:** planejado · implementado (código no repositório) · testado (testes automáticos) · integrado (mesclado na `main`) · publicado (no ar, conferido por leitura) · validado (dono no iPhone).

## 1. Avaliação das frentes (estado real em 11/12/2026)

| # | Frente | O que já existe (fato, com onde) | O que falta | Riscos e dependências | Complexidade |
|---|---|---|---|---|---|
| 2.1 | Resumos da manhã e da noite | Push das 6h na rotina da `garmin` (chuva, agenda do servidor `agendaServidor`, "acabando" no dia de mercado, semana no domingo); inscrições em `push_inscricoes`; `sw.js` abre o destino; preferências por aparelho em Sistema | Hora configurável, liga/desliga, prévia de amanhã à noite, pendências do RAC (Caixa, Monitor, Garmin atrasada), nada enviado quando não há o que dizer | Push só para o dono (Fernanda não tem onde ativar: Sistema é só do dono) | Baixa/média · **Entrega 1** |
| 2.2 | Captura universal | Botão `+`, Caixa de entrada (`captura_itens`, 071), fila offline, `share_target` GET (texto/link) no manifest; atalho da Siri só para a Lista (`x-rac-atalho`) | Captura por voz para a Caixa; arquivos pelo compartilhar; e-mail encaminhado → Caixa/Central Fiscal | **iOS não oferece Web Share Target** (Safari e PWA instalada não aparecem na folha de compartilhar): arquivos e fotos do iPhone só pelo Atalhos ("Compartilhar com atalho" → enviar à função). E-mail: o RAC Inbox já lê Gmail/Outlook/iCloud; falta a regra "encaminhado para o RAC" | Voz: baixa (**Entrega 1**). Arquivos por Atalho: média. E-mail: média |
| 2.3 | IA dos Sinais | Sinais por regras puras (`NUCLEO.sg*`, 9 tipos), `sinais.explicar` só REAL e a pedido (072), orçamento e preços em `ia_config`/`ia_precos`, custos em `ia_custos`, reserva e limite na `rac-ia` (`orcamento.ts`) | Tendências de vários meses (mercado, sono, treino, recorrentes) como regras determinísticas; IA só para redigir a explicação sobre os fatos calculados | **Custo**: medição, limite rígido, cache e desligamento já existem na `rac-ia`; falta só o orçamento mensal aprovado pelo dono para esta ação. Regra do produto: IA nunca grava | Média |
| 2.4 | Central Financeira | Central de Compras (4 abas), Central Fiscal, orçamentos, boletos do MBA na agenda; exploração do Financeiro Inteligente (Documento 25) com regra de custo líquido confirmada | Tela operacional do mês | **Não existem dados de entradas, saldo bancário nem cartões** (Documento 25, §1 e §16.3: "não simular"). Sem essa fonte, saldo e fluxo seriam inventados. **Decisão do dono necessária** (seção 3) | Média a alta, depende da decisão |
| 2.5 | Rotinas da casa e família | "Acabando" (`previsaoCompras`, no site e na `garmin`), atalho "acabando"; Olivia (`js/bebe.js`, vacinas e consultas em `registros`); Fernanda com Central de Compras e Lista | Sugestão "possivelmente acabando" visível na Lista com confirmar/adiar (hoje só no push e no atalho); painel único da rotina da Olivia; prazos compartilhados | Não presumir datas médicas: só o que está registrado | Média |
| 2.6 | Retrospectiva semanal | Resumo da semana no push de domingo (treinos, sono, passos, mercado); Timeline e Memórias com provedores | Cartão visual no RAC Hoje com links ao original (memórias, treinos, gastos, eventos, pendências) | Usar provedores (`js/prov.js`), nunca cópia | Média |
| 2.7 | Garmin resiliente | Token pelo Worker com 4 tentativas e backoff no pedido direto; repescagem às 13h15 e 18h15 só quando o dia não sincronizou (084); falhas em `erros`; Monitor da rotina | Mais tentativas no dia, aviso visível de atraso | Limite da API: cada repescagem só age se o dia ainda não gravou | Baixa · **parte na Entrega 1** |
| 2.8 | Atalhos do iPhone | Manifest com `shortcuts` (ignorado pelo iOS), atalhos da Lista (Siri, nota compartilhada) | Guia para abrir Hoje e Captura e para capturar por voz | **Limite do iOS**: "Abrir URL" do Atalhos abre no Safari, não na PWA instalada; widgets nativos não existem para PWA | Baixa · **Entrega 1** (guia) |

## 2. Ordem das entregas (reorganizada pela auditoria)

1. **Entrega 1 (esta):** resumos da manhã e da noite + captura por voz pelo atalho + repescagem Garmin em 4 horários com aviso de atraso no resumo + guia de Atalhos. Motivo: tudo usa a mesma função (`garmin`: rotina, push e atalho) e a mesma migration, então sai num lote só; é a base das integrações das outras frentes (vencimentos, sinais, retrospectiva entram no resumo).
2. **Entrega 2:** Rotinas da casa (sugestões "possivelmente acabando" na Lista com confirmação) e Retrospectiva semanal no RAC Hoje. Motivo: dados prontos, sem decisão pendente.
3. **Entrega 3:** IA dos Sinais (tendências determinísticas primeiro; explicação por IA depois do orçamento aprovado).
4. **Entrega 4:** Central Financeira, conforme a decisão do dono sobre a fonte de entradas e saldo.
5. **Entrega 5:** Captura por e-mail encaminhado e arquivos pelo Atalhos; push e resumos da Fernanda.

A Central Financeira saiu do 2º lugar porque depende de uma decisão de produto (seção 3); começar antes significaria inventar saldo.

## 3. Decisões que dependem do dono

1. **Central Financeira — fonte de entradas e saldo.** Hoje o RAC só tem saídas de compras (notas, pedidos) e boletos do MBA. Opções: (a) cadastro manual de contas recorrentes, salário e saldo informado (simples, confiável, trabalho manual); (b) importar extrato/fatura (OFX/CSV) do banco e do cartão (automático por arquivo, sem senha bancária); (c) só despesas, sem saldo. Recomendação: (a) + (b) por arquivo, nunca credencial bancária.
2. **IA dos Sinais — orçamento mensal.** Estimativa com os preços de `ia_precos` (conferidos em 30/10/2026): uma análise com ~6 mil tokens de entrada e ~800 de saída custa cerca de **US$ 0,02 no Sonnet 5.5** (2 e 10 US$/Mtok) ou **US$ 0,001 no Haiku 5.5**. Volume esperado: 1 análise semanal + até 1 por dia a pedido ≈ 35/mês ≈ **US$ 0,70/mês no Sonnet**. Proposta: limite rígido de **US$ 2/mês** para as ações `sinais.*` (a `rac-ia` já mede por execução em `ia_custos`, reserva antes de chamar e recusa ao atingir), cache de 7 dias por pacote de fatos, no máximo 1 automática por semana. Nada automático é ligado sem o "de acordo" do dono; sem orçamento, os sinais por regra seguem funcionando.
3. **Fernanda nos resumos.** Ela não tem a tela de Sistema; para receber, precisa ativar as notificações no aparelho dela (proposta: o mesmo painel em Segurança, que é da casa) e decidir o conteúdo (Lista, mercado, compromissos da família).

## 4. Entrega 1 · Resumos, captura por voz e Garmin (11/12/2026)

**O que faz**
- **Resumo da manhã** (padrão 6h, de 5h a 11h): chuva de hoje, agenda de hoje e atrasados, "possivelmente acabando" no dia de mercado, último treino quando passa de 3 dias (caminhada não conta), Garmin sem sincronizar há mais de 30 h, alertas abertos do Monitor, itens na Caixa de entrada; no domingo, a semana. Toque abre o conteúdo que gerou o aviso: Resumo (domingo), Agenda, Lista, Caixa ou RAC Hoje (D-05 decidido).
- **Prévia de amanhã** (padrão 21h, de 17h a 23h): agenda de amanhã, chuva de amanhã, mercado de amanhã, o que segue em aberto, Caixa e Monitor.
- **Sem aviso vazio:** nada a dizer = nada enviado. **Sem duplicar:** no máximo um de cada por dia (`pessoal.resumosEnviados`), tag própria (`resumo-manha`, `resumo-noite`) que substitui a do dia anterior; o push da manhã **saiu** da rotina das 6h (que continua sincronizando, avisando preço e fazendo backup).
- **Configuração:** Sistema → Notificações → "Resumos diários" (liga/desliga e hora; `PESSOAL.resumos`). A Saúde do RAC mostra o último envio de cada um.
- **Captura por voz:** atalho "RAC anota" (Ditar Texto → função `garmin` com `tipo: captura`) grava na Caixa de entrada de quem criou a chave (`cap_atalho_criar`, só `service_role`, sem duplicar o mesmo texto em 2 min) e responde "Anotado na Caixa de entrada do RAC."
- **Garmin:** repescagem em 4 horários (8h15, 10h15, 13h15, 18h15), cada um só age se o dia não sincronizou; atraso aparece no resumo da manhã.

**Onde:** `supabase/functions/garmin/resumos.ts` (regras puras), `supabase/functions/garmin/index.ts` (rotina `resumo`, atalho `captura`), `supabase/086_assistente_agendamentos.sql` (jobs), `supabase/085_assistente_resumos_captura.sql`, `js/sistema.js` (`resumosPrefs`), `js/lista.js` (Atalho 3), `nucleo.js` (`rsm*`), `docs/atalhos-iphone.md`, teste `tests/resumos.test.mjs`.

**Ordem de produção:** função `garmin` publicada **antes** da 086 (jobs); a 085 (funções) pode ir antes (a função antiga trataria `{tipo:"resumo"}` como a rotina inteira).

**Estado (11/12/2026):** implementado, testado, integrado (PR #254) e publicado: função `garmin` v35, migrations 085 e 086 aplicadas e conferidas, site 2026-12-11.3 pelo Pages. Falta a validação do dono no iPhone (resumos, toque, preferência e atalho "RAC anota"). Detalhes em `historico-diario.md` (11/12/2026 (3)).
