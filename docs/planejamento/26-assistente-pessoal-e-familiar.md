# 26 · RAC como assistente pessoal e familiar — avaliação das oito frentes e entregas

**Início:** 11/12/2026 (pedido do dono: "RAC — Evolução do assistente pessoal e familiar").
**Princípio:** nada de projeto novo nem de segundo sistema. Cada frente parte do que já existe (rotina das 6h e push da função `garmin`, atalhos da Siri, Captura e Caixa de entrada, Sinais, RAC Hoje, Central de Compras, Monitor, repescagem Garmin).
**Legenda de estado:** planejado · implementado (código no repositório) · testado (testes automáticos) · integrado (mesclado na `main`) · publicado (no ar, conferido por leitura) · validado (dono no iPhone).

## 1. Avaliação das frentes (estado real em 11/12/2026)

| # | Frente | O que já existe (fato, com onde) | O que falta | Riscos e dependências | Complexidade |
|---|---|---|---|---|---|
| 2.1 | Resumos da manhã e da noite | Push das 6h na rotina da `garmin` (chuva, agenda do servidor `agendaServidor`, "acabando" no dia de mercado, semana no domingo); inscrições em `push_inscricoes`; `sw.js` abre o destino; preferências por aparelho em Sistema | Hora configurável, liga/desliga, prévia de amanhã à noite, pendências do RAC (Caixa, Monitor, Garmin atrasada), nada enviado quando não há o que dizer | Push só para o dono (Fernanda não tem onde ativar: Sistema é só do dono) | Baixa/média · **Entrega 1** |
| 2.2 | Captura universal | Botão `+`, Caixa de entrada (`captura_itens`, 071), fila offline, `share_target` GET (texto/link) no manifest; atalho da Siri só para a Lista (`x-rac-atalho`) | Captura por voz para a Caixa; arquivos pelo compartilhar; e-mail encaminhado → Caixa/Central Fiscal | **iOS não oferece Web Share Target** (Safari e PWA instalada não aparecem na folha de compartilhar): arquivos e fotos do iPhone só pelo Atalhos ("Compartilhar com atalho" → enviar à função). E-mail: o RAC Inbox já lê Gmail/Outlook/iCloud; falta a regra "encaminhado para o RAC" | Voz: baixa (**Entrega 1**). Arquivos por Atalho: média. E-mail: média |
| 2.3 | IA dos Sinais | Sinais por regras puras (`NUCLEO.sg*`, 9 tipos; 12 desde a Entrega 3, seção 6), `sinais.explicar` só REAL e a pedido (072), orçamento e preços em `ia_config`/`ia_precos`, custos em `ia_custos`, reserva e limite na `rac-ia` (`orcamento.ts`) | Tendências de vários meses (mercado, sono, treino, recorrentes) como regras determinísticas; IA só para redigir a explicação sobre os fatos calculados | **Custo**: medição, limite rígido, cache e desligamento já existem na `rac-ia`; falta só o orçamento mensal aprovado pelo dono para esta ação. Regra do produto: IA nunca grava | Média |
| 2.4 | Central Financeira | Central de Compras (4 abas), Central Fiscal, orçamentos, boletos do MBA na agenda; exploração do Financeiro Inteligente (Documento 25) com regra de custo líquido confirmada | Tela operacional do mês | **Não existem dados de entradas, saldo bancário nem cartões** (Documento 25, §1 e §16.3: "não simular"). Sem essa fonte, saldo e fluxo seriam inventados. O dono decidiu adiar a integração de salário, cartões e dados bancários para uma etapa futura; até lá, não exibir saldo ou fluxo financeiro como se fossem conhecidos. | Média a alta, depende da decisão |
| 2.5 | Rotinas da casa e família | "Acabando" (`previsaoCompras`, no site e na `garmin`), atalho "acabando"; Olivia (`js/bebe.js`, vacinas e consultas em `registros`); Fernanda com Central de Compras e Lista | Sugestão "possivelmente acabando" visível na Lista com confirmar/adiar (hoje só no push e no atalho); painel único da rotina da Olivia; prazos compartilhados | Não presumir datas médicas: só o que está registrado | Média |
| 2.6 | Retrospectiva semanal | Resumo da semana no push de domingo (treinos, sono, passos, mercado); Timeline e Memórias com provedores | Cartão visual no RAC Hoje com links ao original (memórias, treinos, gastos, eventos, pendências) | Usar provedores (`js/prov.js`), nunca cópia | Média |
| 2.7 | Garmin resiliente | Token pelo Worker com 4 tentativas e backoff no pedido direto; repescagem às 13h15 e 18h15 só quando o dia não sincronizou (084); falhas em `erros`; Monitor da rotina | Mais tentativas no dia, aviso visível de atraso | Limite da API: cada repescagem só age se o dia ainda não gravou | Baixa · **parte na Entrega 1** |
| 2.8 | Atalhos do iPhone | Manifest com `shortcuts` (ignorado pelo iOS), atalhos da Lista (Siri, nota compartilhada) | Guia para abrir Hoje e Captura e para capturar por voz | **Limite do iOS**: "Abrir URL" do Atalhos abre no Safari, não na PWA instalada; widgets nativos não existem para PWA | Baixa · **Entrega 1** (guia) |

## 2. Ordem das entregas (reorganizada pela auditoria)

1. **Entrega 1:** resumos da manhã e da noite + captura por voz pelo atalho + repescagem Garmin em 4 horários com aviso de atraso no resumo + guia de Atalhos. Motivo: tudo usa a mesma função (`garmin`: rotina, push e atalho) e a mesma migration, então sai num lote só; é a base das integrações das outras frentes (vencimentos, sinais, retrospectiva entram no resumo).
2. **Entrega 2 (seção 5):** Rotinas da casa (sugestões "possivelmente acabando" na Lista com confirmação) e Retrospectiva semanal no RAC Hoje. Motivo: dados prontos, sem decisão pendente.
3. **Entrega 3 (seção 6):** IA dos Sinais (tendências determinísticas; explicação por IA dentro do orçamento aprovado de US$ 5/mês).
4. **Entrega 4:** Central Financeira, conforme a decisão do dono sobre a fonte de entradas e saldo.
5. **Entrega 5 (seção 7):** e-mail para a Caixa de entrada e arquivos pelo Atalhos; push e resumos da Fernanda. Saiu antes da 4, que segue adiada pelo dono.

A Central Financeira saiu do 2º lugar porque depende de uma decisão de produto (seção 3); começar antes significaria inventar saldo.

## 3. Decisões que dependem do dono

1. **Central Financeira — adiada.** O dono decidiu não integrar salário, cartões nem dados bancários agora. A integração fica para uma etapa futura. Até lá, o RAC não deve inventar entradas, saldos ou fluxo financeiro; funcionalidades baseadas apenas nas despesas já disponíveis podem continuar normalmente. **12/12/2026:** a primeira dessas, as contas da casa (`#financas`, só despesas registradas pelo dono, com avisos de vencimento), está em `docs/financas.md`. **Atualização 13/12/2026:** o dono pediu o módulo Minhas Finanças, com Open Finance real e só dele (`docs/minhas-financas.md`; `19-registro-de-decisoes.md`, seção 21); esta decisão está superada.
2. **IA dos Sinais — orçamento mensal aprovado.** Limite rígido de **US$ 5/mês** para as ações `sinais.*`. A `rac-ia` deve continuar medindo por execução em `ia_custos`, reservando antes de chamar e recusando ao atingir o teto. Manter cache de 7 dias por pacote de fatos e no máximo 1 análise automática por semana. Nada automático deve ser ligado fora desse escopo aprovado.
3. **Fernanda nos resumos e no espaço familiar — escopo aprovado.** Fernanda pode receber e consultar informações da família e itens compartilhados: Olivia/família, Eddie, carro, moto e compras/lista de compras. Não incluir salário, cartões, saldos, dados bancários nem outras informações financeiras pessoais do dono. A implementação de ativação e entrega dos resumos para o aparelho dela continua na Entrega 5.

## 4. Entrega 1 · Resumos, captura por voz e Garmin (11/12/2026)

**O que faz**
- **Resumo da manhã** (padrão 6h, de 5h a 11h): chuva de hoje, agenda de hoje e atrasados, "possivelmente acabando" no dia de mercado, último treino quando passa de 3 dias (caminhada não conta), Garmin sem sincronizar há mais de 30 h, alertas abertos do Monitor, itens na Caixa de entrada; no domingo, a semana. Toque abre o conteúdo que gerou o aviso: Resumo (domingo), Agenda, Lista, Caixa ou RAC Hoje (D-05 decidido).
- **Prévia de amanhã** (padrão 21h, de 17h a 23h): agenda de amanhã, chuva de amanhã, mercado de amanhã, o que segue em aberto, Caixa e Monitor.
- **Sem aviso vazio:** nada a dizer = nada enviado. **Sem duplicar:** no máximo um de cada por dia (`pessoal.resumosEnviados`), tag própria (`resumo-manha`, `resumo-noite`) que substitui a do dia anterior; o push da manhã **saiu** da rotina das 6h (que continua sincronizando, avisando preço e fazendo backup).
- **Configuração:** Ajustes → Notificações → categoria "Resumos do dia" (antes em Sistema → Notificações) (liga/desliga e hora; `PESSOAL.resumos`). A Saúde do RAC mostra o último envio de cada um.
- **Captura por voz:** atalho "RAC anota" (Ditar Texto → função `garmin` com `tipo: captura`) grava na Caixa de entrada de quem criou a chave (`cap_atalho_criar`, só `service_role`, sem duplicar o mesmo texto em 2 min) e responde "Anotado na Caixa de entrada do RAC."
- **Garmin:** repescagem em 4 horários (8h15, 10h15, 13h15, 18h15), cada um só age se o dia não sincronizou; atraso aparece no resumo da manhã.

**Onde:** `supabase/functions/garmin/resumos.ts` (regras puras), `supabase/functions/garmin/index.ts` (rotina `resumo`, atalho `captura`), `supabase/086_assistente_agendamentos.sql` (jobs), `supabase/085_assistente_resumos_captura.sql`, `js/sistema.js` (`resumosPrefs`), `js/lista.js` (Atalho 3), `nucleo.js` (`rsm*`), `docs/atalhos-iphone.md`, teste `tests/resumos.test.mjs`.

**Ordem de produção:** função `garmin` publicada **antes** da 086 (jobs); a 085 (funções) pode ir antes (a função antiga trataria `{tipo:"resumo"}` como a rotina inteira).

**Estado (11/12/2026):** implementado, testado, integrado (PR #254) e publicado: função `garmin` v35, migrations 085 e 086 aplicadas e conferidas, site 2026-12-11.3 pelo Pages. Validação do dono encerrada (declarada por ele ao pedir a Entrega 2). Detalhes em `historico-diario.md` (11/12/2026 (3)).

## 5. Entrega 2 · Rotinas da casa e retrospectiva semanal (11/12/2026)

**Auditoria (o que já existia e foi reaproveitado):** a previsão "acabando" (`NUCLEO.previsaoCompras`: 3 compras ou mais do produto, mediana do intervalo esticada pela última quantidade, some quando passa muito do normal), o botão "+ Lista", o "Ainda tem" (adiamento em `pessoal.acabandoAdiado`, chave só do dono: não está em `PESSOAL_CASA`), o filtro do que já está aberto na Lista (`itemBate`/`chaveProduto`); os provedores da Timeline (`js/prov.js`: sessão de quem vê, tempo-limite, falha isolada, corte do privado para quem não é o dono) para Família e casa, Saúde, Mercado, Pedidos online, Lembretes e Agenda. O RAC Hoje é só da conta do dono (`renderHoje`). **Lacunas encontradas:** título "Deve estar acabando" em `panel()` antigo; nada aparecia sem histórico; erro só no log; a sugestão não sumia quando a outra pessoa adicionava o item (tempo real redesenhava só a Lista); as Memórias **não tinham provedor**; não havia retrospectiva visual.

**Parte A — Possivelmente acabando (Lista, `#lista`):**
- Mesma regra (nenhum segundo motor): `NUCLEO.acabandoSugestoes` chama `previsaoCompras`, tira o que está aberto na Lista e devolve o motivo quando não há sugestão (`sem_historico`, `insuficiente` = nenhum produto com 3 compras, `nada`) e quantas sugestões já estão na Lista.
- Cartão do Design System (`rkCard`, `rkBtn`, `rkEstado`), título "Possivelmente acabando", aviso "Não é estoque: confira em casa antes de comprar"; carregando, vazio (com o motivo) e erro visíveis.
- "+ Lista" só por clique (nada é adicionado nem comprado sozinho). "Ainda tem" usa a regra de antes (`NUCLEO.acabandoAdiar`: metade do intervalo, mínimo 3 dias, limpa datas vencidas) e **continua só do dono**; a Fernanda vê as sugestões e adiciona à Lista (permissões e escopo de privacidade inalterados).
- Tempo real: o que a outra pessoa adiciona tira a sugestão na hora.

**Parte B — Sua semana (RAC Hoje, dono):**
- Cartão "Sua semana" depois de "Gastos do mês": últimos 7 dias pelos provedores (`provJanela`) e próximos 7 dias da Agenda e dos Lembretes (`provProximos`); regras puras em `NUCLEO.retroSemana` (agrupar, contar, estado). **Sem IA, sem tabela de cópia, sem índice, sem armazenamento novo.**
- Destaques por contagem (treinos, idas ao mercado, pedidos online, momentos e dias com fotos novas nas Memórias, registros da família e da casa, pendências em aberto, lembretes cumpridos, compromissos próximos); seções Memórias, Treinos, Compras, Família e casa, Pendências e Próximos 7 dias, até 4 itens cada com "e mais N na Timeline". Cada item mostra a origem e abre o registro original (treino, momento, Mercado, página do integrante, Agenda).
- **Sem valores inventados:** nenhum total, saldo ou fluxo; o único valor exibido é o do próprio registro (nota do Mercado, pedido).
- **Provedor novo `memorias`** (`js/prov-memorias.js`): momentos pela data (link `#memorias/momento/<id>`) e fotos e vídeos **adicionados** por dia de Brasília (fora da lixeira e só os que são das Memórias; link `#memorias/linha`); espaço casa, compartilhável, só lê, nenhuma URL de imagem. Por ora só a retrospectiva o usa (a Timeline segue com os provedores de antes).
- Estados: carregando, vazio, parcial (com o nome da fonte que falhou; o resto aparece), erro (todas falharam); um erro do cartão não derruba o RAC Hoje.
- **Privacidade:** o RAC Hoje é só do dono; mesmo assim a montagem passa pelo corte do orquestrador: para quem não é o dono, relógio, Agenda e Lembretes nem são consultados (teste com a Fernanda).

**Onde:** `js/lista.js` (`listaPrevisao`), `js/hoje.js` (`hjCardRetro`, `hjRetroPintar`), `js/prov-memorias.js`, `nucleo.js` (`acabandoSugestoes`, `acabandoAdiar`, `retroSemana`), `css/rac.css` (`.rh-retro-*`, `.acab-*`), `js/app.js` (`MOD_DEPS`: `lista` → `kit`, `prov-memorias`), testes `tests/assistente_semana.test.mjs` e `tests/assistente_visual.test.mjs`.

**Estado (11/12/2026):** implementado e testado (unitários, provedores sobre banco simulado e Chromium em 1280 e 440 × 956, claro e escuro, dono e Fernanda na Lista). Sem banco novo, sem função nova, sem IA e sem custo. Integrado (PR #256, CI completo verde, merge `8c3896c`) e publicado pelo Pages (deploy da `main` com sucesso; versão servida não lida desta sessão). Detalhes em `historico-diario.md` (11/12/2026 (4)). **Falta a validação física do dono no iPhone** (Chromium não substitui).

## 6. Entrega 3 · IA dos Sinais (11/12/2026)

**Auditoria (o que já existia e foi reaproveitado):** os sinais por regras puras (`NUCLEO.sg*`, 9 tipos), o pacote mínimo para a IA (`sgPacoteIA`: só tipo, área, severidade e números), a ação `sinais.explicar` (só REAL, só dono, ligada em `acoes_reais`), a medição por execução em `ia_uso`/`ia_custos`, a reserva antes de chamar e o teto global em `ia_reservar`, e o padrão da análise automática do RAC Hoje (marca antes, contagem no servidor, sem repetir). Lacunas: nenhum teto por módulo (só o global, ~US$ 6,70), nenhuma tendência de vários meses, nenhum cache e nenhuma automática nos Sinais.

**Teto rígido de US$ 5/mês (banco, migration 087, aplicada em 11/12/2026):** `ia_config.limites_modulo_usd = {"sinais":5}`; `ia_reservar` confere o teto do módulo depois do teto global e antes de gravar, com a mesma régua de `ia_comprometido_usd` (concluída × fator, aberta e incerta pela reserva cheia, reconciliada pelo valor cobrado) e recusa `orcamento_esgotado` (escopo `modulo`) ao atingir. Valor inválido recusa. A `rac-ia` não mudou.

**Tendências (regras determinísticas, desligadas por padrão, em Ajustes):**
- Mercado acima da média: último mês fechado mais de 20% e mais de R$ 150 acima da média dos 3 meses fechados anteriores (cada um com R$ 100 ou mais); atenção a partir de 40%. Link `#mercado`; sugestão opcional na Caixa.
- Sono caindo (privado): média dos últimos 30 dias pelo menos 30 min abaixo da dos 60 anteriores (20 e 40 noites no mínimo); atenção a partir de 1 h.
- Menos treinos (privado): treinos dos últimos 28 dias pelo menos 40% abaixo da média por 28 dias dos 56 anteriores (base de 6 treinos ou mais; caminhada não conta); atenção a partir de 60%.
- Hipótese conhecida "sono × treino" quando as duas aparecem juntas (sempre "pode haver relação").
- O coletor só lê mais tempo quando a tendência está ligada (compras desde o 4º mês fechado; saúde 95/90 dias).
- **Recorrentes:** não entrou. Depende de identificar contas e assinaturas (Central Financeira, adiada pelo dono).

**IA (só explica os fatos calculados; nunca grava):**
- Cache de 7 dias por pacote de fatos neste aparelho (até 5 pacotes): o mesmo pacote aparece com a data, sem chamada; "Explicar de novo (nova cobrança)" pede confirmação.
- Análise automática **desligada por padrão**; ligada em Ajustes com confirmação, roda no máximo 1 vez por semana, só com a página aberta, com sinal visível, sem cache para os mesmos fatos, com a marca da semana gravada antes e com o servidor dizendo 0 chamadas dos Sinais nos últimos 7 dias (qualquer origem); sem contagem, não chama; sem repetir depois de erro.
- O cartão da IA e os Ajustes mostram o gasto do mês dos Sinais contra US$ 5 (estimativa pelas linhas de `ia_custos`; quem decide é o banco). A recusa por orçamento mostra uma mensagem própria.

**Onde:** `supabase/087_ia_limite_sinais.sql`, `nucleo.js` (`sgRegraTendMercado`, `sgRegraTendSaude`, `sgMesesFechados`, `sgTendDesde`, `sgIaChave`, `sgIaCacheLer`, `sgIaCacheGuardar`, `sgIaAutoPode`, `sgIaGastoMes`; `sgPrefs.iaAuto`), `js/sinais.js` (coletor, `sgxIA`, `sgxIaAuto`, `sgxIaAjuste`), `css/rac.css` (`.sg-ia-rodape`). Testes: `tests/assistente_sinais_ia.test.mjs` (núcleo e Chromium), `tests/ia_limite_modulo_sql.test.mjs` (PGlite).

**Estado (11/12/2026):** migration 087 aplicada e conferida em produção; site implementado e testado (unitários, PGlite e Chromium em 440 × 956 e 1280, claro e escuro). Validação no iPhone: **feita pelo dono em 12/12/2026** ("Validado"). PR #258, merge `ca2a0a2`, versão 2026-12-11.5.

## 7. Entrega 5 · Fernanda nos avisos, arquivos pelo Atalhos e e-mail para a Caixa (12/12/2026)

**Auditoria (o que já existia e foi reaproveitado):** a inscrição de push (`push_inscricoes`, RLS por `auth.uid()`: a Fernanda já podia se inscrever; produção tinha 0 inscrições dela e 2 do dono), o painel "Notificações neste aparelho" (`pushPainel`, js/sistema.js, que ela não abre: Sistema não é rota da casa), os resumos da manhã e da noite (`resumos.ts`, Entrega 1), a política "casa compartilha" da 064 (a casa lê e grava só chaves listadas da linha do dono), os registros compartilhados com a casa (Olivia, Eddie, veículos, documentos), a Lista e as compras da casa, a Captura (`captura_itens`, bucket privado `captura`, 071) e a captura por voz (`cap_atalho_criar`, 085). Lacunas: nada separava o que é da casa no resumo, a Fernanda não tinha onde ligar os avisos, o atalho só mandava texto e o Inbox não guardava nada na Caixa.

**Resumos da Fernanda (escopo aprovado pelo dono, seção 3, item 3):**
- **Substituído em 17/12/2026 (decisão do dono):** a Fernanda não recebe nenhuma notificação; migration `096` e `docs/notificacoes.md`. Texto anterior: Ela liga os avisos em **Segurança → Notificações neste aparelho** (rota que já é dela), com "Resumo da manhã (a casa hoje)" e "Prévia de amanhã", hora a escolher. A preferência fica na linha do dono, na chave nova **`resumos-casa`** (migration 088 inclui a chave na política "casa compartilha"; nenhuma outra chave pessoal fica visível). A marca do que já saiu (`resumosEnviados-casa`) só a função grava.
- Conteúdo só da casa: registros da família (Olivia, Eddie, Civic/Moto/C3, documentos) marcados `casa` na agenda do servidor, a chuva e, no dia de mercado, o que pode estar acabando na Lista. **Fora:** MBA, lembretes e candidaturas do dono, aniversários, Caixa de entrada, Sinais, treino, Garmin e qualquer valor financeiro. Sem nada da casa, nada é enviado.
- O toque abre uma tela que ela tem (`#olivia`, `#eddie`, `#veiculos`, `#documentos`, `#lista` ou `#mercado`). O "Mandar um teste" dela abre `#seguranca`.
- Um aviso por membro da casa em `membros`; o resumo do dono não mudou.

**Arquivos pelo Atalhos ("RAC guarda"):** o iOS não deixa um site receber a folha de compartilhar; o atalho codifica a foto ou o arquivo em Base64 e manda para a função `garmin` (mesma chave `x-rac-atalho`, `tipo = captura` com `arquivo`). A função confere tipo (fotos, PDF, texto, CSV, Word, Excel, MP4, MOV), tamanho (10 MB) e nome seguro (`captura.ts`), grava no bucket privado `captura` em `<espaço pessoal>/<autor>/<id>/` e cria o item pendente pela função estreita `cap_atalho_arquivo` (088, só `service_role`, caminho só dentro da própria pasta, mesmo id não duplica). Falhou ao criar o item: o arquivo enviado é apagado. Guia em `docs/atalhos-iphone.md`.

**E-mail para a Caixa:** na leitura do Inbox (só dono), "Guardar na Caixa de entrada" cria uma referência na Captura com assunto, remetente, data e o caminho de volta `#inbox/<conta>/<pasta>/<mensagem>` (`NUCLEO.inbTextoCaptura`). O corpo não é copiado (sem cópia de dados: a fonte continua sendo a caixa de e-mail). **Encaminhamento automático** (regra de e-mail → Caixa sem abrir o RAC): não entrou; mexe no `rac-inbox` e fica para um lote próprio do Inbox.

**Onde:** `supabase/088_assistente_casa_e_arquivos.sql`; `supabase/functions/garmin/resumos.ts` (`dadosDaCasa`, `montarCasa`, `rotaDoRegistro`, `CASA_ROTAS`), `captura.ts` (`arquivoAtalho`, `nomeSeguro`), `index.ts` (`agendaServidor` com `casa`, laço da casa em `resumosAgendados`, ramo do arquivo em `atalho`, `push_teste`); `js/app.js` (`PESSOAL_CASA`), `js/sistema.js` (`pushPainel({casa})`, `resumosPrefs(chave)`), `js/seguranca.js`, `js/inbox.js` (`inboxGuardarCaixa`), `nucleo.js` (`inbTextoCaptura`). Testes: `tests/assistente_captura.test.mjs` (regras, ligações, PGlite da 088 e Chromium da Segurança da Fernanda).

**Estado (12/12/2026):** migration 088 aplicada e conferida em produção (política com `resumos-casa`; funções só do `service_role`); implementado e testado (unitários, PGlite e Chromium em 440 × 956 e 1280, claro e escuro). Publicação (088 → função `garmin` → site) registrada no relatório do lote e no histórico. Validação no iPhone: pendente, com o dono (atalho "RAC guarda", botão do Inbox) e com a Fernanda (ativar os avisos em Segurança).
