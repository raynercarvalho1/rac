# Minhas Finanças (`#minhas-financas`)

Centro financeiro pessoal **do dono**: contas, cartões, faturas, extrato unificado, orçamento, metas, compromissos e relatórios, com Open Finance onde a instituição permite. Criado em 13/12/2026 (migration 091, função `minhas-financas`, `js/minhas-financas.js`).

## 1. Decisões de arquitetura (dono, 13/12/2026)

- **Independência total.** Nada é lido, importado ou compartilhado com a Central de Compras, a Central Fiscal, Minha Casa ou as Finanças antigas (`#financas`, `js/financas.js`, chave `contas` da `pessoal`). Tudo tem o prefixo `mf_` (tabelas) ou `mfi` / `NUCLEO.mf*` (código). As Finanças antigas continuam como estão: **nenhum dado antigo foi apagado nem migrado**.
- **Privacidade: só o dono.** A proteção está no banco, não no menu:
  - a política "so o dono" exige `dono = auth.uid()` **e** que quem está logado não seja membro da casa (`membros`);
  - a trava restritiva "mfa" exige a 2ª etapa a quem tem fator confirmado;
  - não há grant para `anon` **nem para `service_role`**. Por isso nenhuma função de servidor do RAC (resumo da manhã, Monitor, backup semanal, IA) consegue ler estes dados, nem por engano.
- **Não há ponte com o resto do site.** Nenhum provedor (`js/prov.js`), widget, busca global, Timeline, RAC Hoje, resumo, notificação, Inbox ou IA lê `mf_*` (há teste estático: `tests/minhas_financas.test.mjs`, "não-vazamento").
- **A rota não tem `casa:true`.** Para a Fernanda o item não aparece, a seção fica oculta e `renderMinhasFinancas` nem é carregado. Mesmo uma chamada direta à API devolve 0 linhas.
- **Dinheiro em centavos inteiros** no site (`NUCLEO.mfCent` lê o texto do número, nunca multiplica ponto flutuante) e `numeric(14,2)` no banco. Datas de movimento são `date` (dia de Brasília); carimbos são `timestamptz`.
- **Sem IA nesta versão.** A análise (seção 6) é determinística e roda no aparelho. Se um dia houver IA, ela passa por `racIA()` / `rac-ia` com os dados já consolidados que o dono vê, e só com decisão do dono.

## 2. Modelo de dados (091)

| Tabela | Para quê | Pontos-chave |
|---|---|---|
| `mf_config` | preferências (alerta de limite %, dias até "desatualizado", sincronização automática em horas) | 1 linha por dono |
| `mf_conexoes` | conexão de Open Finance (um item do provedor por instituição) | guarda **só o id do item**, nunca credencial; estado `ativa / sincronizando / atualizar_consentimento / erro / desconectada`; consentimento e expiração; `ultimo_erro` só como código |
| `mf_contas` | contas (sincronizadas ou manuais) | saldo e saldo disponível; `incluir_patrimonio`; arquivar só conta manual |
| `mf_cartoes` | cartões | limite total, disponível e utilizado; fechamento e vencimento; titular ou adicional (`principal_id`); **limite nunca entra no patrimônio** |
| `mf_faturas` | faturas (uma por cartão e mês de vencimento) | valor total, mínimo, encargos; "em aberto" e "pago" são **calculados** (`NUCLEO.mfFaturas`), nunca gravados |
| `mf_transacoes` | extrato unificado de contas e cartões | 18 categorias; `categoria_manual` (a sincronização não sobrescreve); `natureza` (transferência, pagamento de fatura, estorno; vazio = automático); parcelas; pendente × efetivada; marcada; observação; **exclusão lógica** (`apagada_em`) |
| `mf_pagamentos_fatura` | pagamento de fatura registrado à mão | o mesmo (fatura, data, valor) não entra duas vezes |
| `mf_saldos` | histórico de saldo por conta e dia | a sincronização e a edição do saldo manual gravam |
| `mf_orcamentos` | limite mensal por categoria | `mes` vazio vale para todos os meses; um mês específico prevalece |
| `mf_compromissos` / `mf_compromisso_baixas` | contas a pagar e a receber, assinaturas, recorrências (única, semanal, mensal, anual) e baixa de cada ocorrência | fatura de cartão **não** entra aqui (aparece sozinha); a baixa pode apontar para a transação do extrato (não conta duas vezes) |
| `mf_metas` | metas de economia | com conta vinculada, o progresso é o saldo dela |
| `mf_regras` | "sempre assim": texto da descrição → categoria | |
| `mf_sincronizacoes` | histórico de sincronização | **uma só "rodando" por conexão** (índice único); só contagens e código de erro, nenhum dado bancário |
| `mf_alteracoes` | histórico de alterações relevantes (de → para) | gravado só pelo gatilho `mf_registrar_alteracao`; o dono lê e apaga; delete guarda só o fato, sem conteúdo |

- **Isolamento por construção:** toda filha referencia a pai pela chave composta `(id, dono)`, então uma linha nunca aponta para dado de outra pessoa.
- **Deduplicação:**
  - sincronizada: `(dono, origem, externo_id)`;
  - importada: `(dono, conta ou cartão, chave_natural)`, com chave natural = `data|centavos|sentido|descrição|ordem`, para que duas compras iguais no mesmo dia continuem duas;
  - fatura: `(cartão, referência)`.
- **Gatilho `mf_atualizado`:** mantém `atualizado_em` e impede trocar `dono` e `criado_em`.

## 3. Integração bancária

### 3.1 Provedor escolhido: Pluggy, pelo caminho gratuito "Meu Pluggy"

Comparação feita em 13/12/2026 nas fontes oficiais (lista no fim):

| Provedor | Uso pessoal | Preço | Observação |
|---|---|---|---|
| **Pluggy, Meu Pluggy** | **sim, oficialmente** (não comercial, mesmo titular) | **grátis**, até **5 conexões** | item espelho atualizado pela Pluggy a cada 24 h; autorização vale 1 ano |
| Pluggy Data (contrato) | sim | a partir de **R$ 2.500/mês** | teste de 15 dias; sandbox grátis |
| Belvo | **não** ("uso pessoal não é atendido") | Launch **R$ 1.500/mês** | sem Neon; sem faturas na tabela de cobertura |
| Klavi, Quanto, Iniciador, Celcoin, Tecnospeed | não encontrado | sem preço público | voltados a empresas; cobertura não confirmada |

Escolha: **Meu Pluggy**. É o único caminho gratuito e permitido para uso pessoal, cobre as 5 instituições viáveis e dispensa o widget (o pacote `pluggy-connect-sdk` exige build e o site não tem build).

### 3.2 Matriz de compatibilidade (fontes oficiais, 13/12/2026)

"Sim" = o provedor anuncia; **nada foi validado com conexão real ainda** (não há credenciais configuradas). "Confirmar" = depende do teste real.

| Instituição | Via | Contas | Saldos | Extrato | Cartões | Faturas | Limites |
|---|---|---|---|---|---|---|---|
| Santander | Open Finance (Pluggy) | Sim | Sim | Sim | Sim | Sim ¹ | Sim ² |
| Neon | Open Finance (Pluggy) | Sim | Sim | Sim | Sim | Sim ¹ | Sim ² |
| Nubank | Open Finance (Pluggy) | Sim | Sim | Sim | Sim | Sim ¹ | Sim ² |
| **Brasilcard Digital** | **importação de arquivo e cadastro manual** | Não | Não | Não | Não | Não | Não |
| PicPay | Open Finance (Pluggy) | Sim | Sim | Sim | Sim | Sim ¹ | Sim ² |
| Mercado Pago | Open Finance (Pluggy) ³ | Sim | Sim | Sim | Sim | Sim ¹ | Sim ² |

1. **Faturas:** a Pluggy diz que vêm em todas as conexões de Open Finance regulado, mas a fatura **aberta só aparece depois de fechada ou vencida**. **Confirmado na conexão real de 13/12/2026:** `/bills` funciona nos itens do Meu Pluggy nas cinco instituições (de 7 a 12 faturas fechadas por cartão, com mínimo, e as compras ligadas à fatura), mas sem a data de fechamento (`closeDate` vazio). Por isso o RAC **calcula** a fatura do ciclo atual e a do ciclo que acabou de fechar a partir das compras e dos dias de fechamento e vencimento, e marca como "calculada".
2. **Limites:** vêm em `creditData.creditLimit` e `availableCreditLimit`. Não há tabela por banco da qualidade de cada campo, e o fechamento (`balanceCloseDate`) vem sempre vazio no Open Finance, por isso o dono informa o dia de fechamento no cartão (botão "Informar fechamento" no cartão sincronizado; a sincronização só troca esse dia se a instituição mandar um). Limite total, usado e disponível vieram nos cinco cartões em 13/12/2026.
3. **Mercado Pago:** o conector direto não traz cartão; o cartão vem pelo conector de Open Finance.

**Brasilcard Digital:** no Diretório oficial do Open Finance Brasil, a BRASIL CARD INSTITUIÇÃO DE PAGAMENTOS aparece **só com APIs de pagamento** (payments-consents, payments-pix, recorrentes, enrollments) e **nenhuma API de dados** (nem accounts, nem credit-cards-accounts). Nenhum agregador pesquisado tem conector. Conclusão: **não existe integração legítima de dados.** A alternativa implementada:
- cadastro manual do cartão (limite, fechamento, vencimento);
- **importação de OFX ou CSV** exportado pelo próprio app ou site da Brasilcard, com prévia, deduplicação e saldo opcional;
- compras e pagamentos lançados à mão;
- fatura calculada pelo ciclo.

Nenhum scraping, nenhuma senha guardada.

**Frequência e limites:**
- O Meu Pluggy atualiza cada item a cada 24 h e **não permite atualização manual no provedor**. Por isso "Sincronizar" no RAC busca o que a Pluggy já tem, não força o banco.
- Limites mensais do Open Finance: transações recentes 240/mês; contas e transações antigas 4/mês (a cada 7 dias); faturas 30/mês (1 por dia).
- API: 360 requisições/min por IP.
- Histórico de até 12 meses. O endpoint `/transactions` paginado acaba em 31/12/2026; o RAC já usa `/v2/transactions` (cursor).

### 3.3 Camada de abstração

Fica em `supabase/functions/minhas-financas/`:

| Arquivo | Papel |
|---|---|
| `contrato.ts` | formato normalizado (`ItemN`, `ContaN`, `FaturaN`, `TransacaoN`, valores em centavos), interface `Provedor` (configurado, verificar, item, contas, faturas, transacoes, revogar) e os códigos de erro |
| `pluggy.ts` | o único arquivo que conhece a Pluggy: autenticação (`/auth`, chave só na memória por até 100 min), novas tentativas em 429/5xx, renovação em 401, conversão de valores pelo texto e datas para o dia de Brasília |
| `servico.ts` | regras sem Deno e sem rede (testadas em Node): operações, sincronização idempotente e erros |
| `index.ts` | só a ligação: JWT, banco como o dono, Secrets |

Trocar de provedor = escrever outro adaptador com a mesma interface; tela, banco e serviço não mudam.

### 3.4 A função `minhas-financas`

Publicada com `verify_jwt = true`. As operações chegam por POST:

| Operação | O que faz |
|---|---|
| `estado` | versão, provedor, se está configurado |
| `verificar` | autentica no provedor, sem trazer dado |
| `registrar` | cadastra a conexão pelo id do item, lê consentimento e expiração e faz a primeira sincronização |
| `sincronizar` | `gatilho` manual ou automática |
| `renovar` | troca o item ao renovar a autorização; reaproveita contas e cartões pelos 4 últimos dígitos e revoga o item antigo |
| `desconectar` | revoga no provedor (`DELETE /items/{id}`, que apaga os dados lá e revoga o consentimento); com `apagar_dados`, apaga aqui a conexão e tudo o que veio dela; sem isso, marca "desconectada" e mantém o histórico |

**Segurança da função:**
- O JWT é conferido (`auth.getUser`). A 2ª etapa é exigida a quem tem fator confirmado. **Membro da casa recebe 403 antes de qualquer leitura.**
- O banco é acessado **com o JWT do dono**, então tudo passa pela mesma RLS. A função não usa `service_role`.
- Corpo de até 16 KB. Respostas e logs trazem **só códigos e contagens**; o texto do provedor e as exceções são descartados.
- Secrets: `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET`. Sem eles, a resposta é `nao_configurado` e a tela mostra "Integração não configurada", nunca uma conexão de mentira.

**Sincronização (idempotente):**
- A janela é desde a última sincronização boa menos 40 dias (a primeira vez, 365 dias), mais as transações **criadas** desde a última. A transação casa por id externo, depois pelo id da instituição (`providerId`), depois pela chave natural. Repetir ou reconectar não duplica nada.
- A pendente vira efetivada **na mesma linha**, e a categoria e a observação escolhidas pelo dono são preservadas. A pendente que some da janela recebe exclusão lógica e volta se reaparecer.
- Uma por vez por conexão (índice único no banco). Intervalo mínimo de 2 min (manual) e 30 min (automática). Sincronização presa há mais de 10 min é fechada como `tempo_esgotado`.
- Falha: a conexão fica em `erro` ou, quando a autorização expirou ou o login foi recusado, em `atualizar_consentimento`. O contador de falhas sobe e o histórico guarda o código.
- Automática: ao abrir Minhas Finanças, uma vez por visita, se a última passou de `sync_auto_horas` (padrão 12 h; 0 desliga). Não há rotina no servidor (ela precisaria de `service_role`, que estas tabelas recusam).

## 4. Como conectar, renovar e desconectar

**Ativar a integração (uma vez, só o dono):**
1. Criar conta em dashboard.pluggy.ai (o teste gratuito habilita o Meu Pluggy para uso pessoal).
2. Em Supabase → Edge Functions → Secrets, criar `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET` com o client id e o client secret da Pluggy. **Nunca no chat, no repositório ou no site.** O client secret vale 180 dias e depois precisa ser trocado no mesmo lugar.
3. Em Minhas Finanças → Instituições, o botão "Verificar integração" (no aviso "Integração configurada") chama a operação `verificar` da função, que só autentica na Pluggy, sem trazer dado, e mostra "O provedor aceitou as credenciais do servidor." ou o código da recusa. Use-o de novo depois de trocar o client secret.

**Conectar uma instituição:**
1. Em meu.pluggy.ai, conectar o banco (Santander, Neon, Nubank, PicPay ou Mercado Pago) pelo Open Finance, autorizando no app do banco.
2. No Dashboard da Pluggy, usar o conector "MeuPluggy" uma vez para esse banco e copiar o **id do item** (um UUID).
3. Em Minhas Finanças → Instituições → Conectar, escolher a instituição e colar o id do item. A primeira sincronização roda na hora.

**Renovar (a autorização vence em 1 ano):** a conexão aparece como "Renovar autorização". Refazer os passos 1 e 2 e colar o novo id em "Renovar"; o histórico, as categorias e as observações continuam.

**Desconectar:** Instituições → a conexão → Desconectar. Escolha entre manter os dados como histórico ou apagar tudo o que veio dela. Nos dois casos o item é apagado na Pluggy, o que revoga o consentimento.

**Brasilcard e outras sem Open Finance:** cadastrar o cartão (ou a conta) como manual e usar "Importar fatura" ou "Importar extrato" com o OFX ou CSV baixado do app da instituição.

## 5. Funcionalidades (8 abas)

1. **Visão geral:** patrimônio (contas incluídas − faturas em aberto; limite não entra), saldo em contas, disponível, comprometido em 30 dias, receitas, despesas e resultado do mês, faturas abertas, alertas, análise do mês, receitas e despesas por mês, próximos vencimentos, limite dos cartões e última sincronização.
2. **Contas:** sincronizadas × manuais, saldo e disponível, extrato por período, entradas e saídas, histórico de saldo, cadastrar, editar, arquivar e importar.
3. **Cartões:** limite em valor e %, fechamento e vencimento, faturas (atual, a que acabou de fechar e as anteriores), compras, parcelas futuras, adicionais, pagamento manual sem duplicar o sincronizado, importar fatura.
4. **Movimentações:** extrato unificado com filtros por mês, tipo, categoria, conta ou cartão e busca; edição de categoria (com "sempre assim"), observação, marcação e natureza; recorrências.
5. **Planejamento:** orçamento por categoria com % usado e projeção do mês pelo ritmo de gastos, metas de economia, próximos 3 meses (despesa e receita estimadas), gastos que se repetem e regras de categoria.
6. **Compromissos:** calendário do mês (dias com vencimento marcados por situação), contas a pagar e a receber, assinaturas, recorrências, faturas na agenda sem duplicar o que já está no extrato, baixa e desfazer.
7. **Relatórios** (este mês, mês passado, 3, 6 ou 12 meses): receitas × despesas, resultado, comprometimento da renda, despesas e receitas por categoria, comparação com o mês anterior, evolução do saldo em contas (base do patrimônio, 12 meses), evolução das faturas, despesas por instituição, cartão e conta, fixas × variáveis e parcelas a vencer. A projeção e os recorrentes estão em Planejamento. Cada relatório avisa quando os dados estão incompletos: conexão atrasada, conta manual, mês sem saldo registrado ou fatura calculada.
8. **Instituições:** matriz de cobertura, conexões (estado, consentimento, última sincronização, histórico), conectar, renovar, desconectar e preferências.

**Transferências entre contas próprias:** saída e entrada de mesmo valor em contas diferentes com até 2 dias de diferença viram par e não contam como receita nem despesa. Pagamento de fatura e estorno também ficam fora (`NUCLEO.mfClassificar`). Sem par entre as contas do RAC, vale o que a instituição informou pelo Open Finance: a categoria "Same person transfer" (conta minha em banco não conectado, investimento) é transferência, e "Credit card payment" é pagamento de fatura. A natureza escolhida pelo dono na tela vence sempre.

## 6. Análise automática (sem IA)

`NUCLEO.mfInsights` e `NUCLEO.mfRecorrencias` rodam no aparelho, só com os dados do dono:
- aumento de gastos por categoria contra a média dos meses anteriores;
- categorias que mais consomem;
- assinaturas e recorrências;
- cobranças possivelmente duplicadas;
- variações incomuns;
- cartões com uso alto;
- concentração de vencimentos;
- despesas futuras (compromissos e parcelas);
- orçamento × realizado.

Cada aviso traz o número que o justifica. Sem dados suficientes, não aparece. Custo: zero.

## 7. Segurança (resumo; detalhe em `docs/seguranca.md`)

- **Banco real (13/12/2026, numa transação desfeita no fim):**
  - o dono lê e grava, e o gatilho registra a alteração;
  - Fernanda: **0 linhas** em todas as tabelas; insert negado (42501), mesmo informando o id do dono; update e delete afetam 0 linhas;
  - `anon` e `service_role`: negados (42501).
- **Função publicada:**
  - sem token: 401;
  - com a chave pública e sem usuário: 401 `sem_login`;
  - GET: 405.
- **Site:** guarda `isOwner()` na tela; nada em `localStorage`; erros registrados só com o código; nenhum `console`.

## 8. Testes

| Arquivo | O que cobre |
|---|---|
| `tests/minhas_financas.test.mjs` | **núcleo:** valores, datas, transferências, fatura, estorno, categorias, patrimônio, faturas e ciclos, parcelas, compromissos, orçamento, recorrências, estados de conexão, análise, OFX/CSV, validações, matriz, desempenho com 6.000 lançamentos. **Independência e não-vazamento** (estático). **Chromium:** dono, Fernanda, 440 × 956 claro e escuro, 1280 × 800, todas as abas, sem rolagem lateral nem texto cortado, alvos ≥ 44 px |
| `tests/minhas_financas_servidor.test.mjs` | **serviço da função** com banco e provedor falsos: login, 2ª etapa, membro da casa, não configurado, registrar, sincronizar (idempotência, pendente → efetivada, pendente cancelada, categoria manual preservada, renovação sem duplicar), concorrência, intervalo mínimo, erros do provedor, desconectar com e sem apagar, normalização da Pluggy, ausência de segredo no código |
| `tests/minhas_financas_banco.test.mjs` | **091 no PostgreSQL** (PGlite): dono, Fernanda, terceiro, anon, service_role, 2ª etapa, deduplicação, uma sincronização por vez, histórico, cascata, precisão decimal |
| `tests/banco.test.mjs`, `tests/seguranca.test.mjs`, `tests/seguranca_catalogo.test.mjs`, `tests/central.test.mjs` | as 15 tabelas no banco real fechadas sem login, no catálogo da auditoria e com a trava "mfa" |

## 9. Limitações e pendências reais

- **Conexão real validada em 13/12/2026** nas cinco instituições pelo Meu Pluggy: Santander, Neon, Nubank, PicPay e Mercado Pago. Cada uma trouxe 1 conta com saldo, 1 cartão com limite e as faturas fechadas, e a primeira sincronização terminou sem erro. Os dados de 12 meses chegaram sem valor inválido, e as compras de cartão vieram ligadas às faturas.
- O dia de fechamento não vem pelo Open Finance: o dono o informa em cada cartão. Sem ele, a fatura do ciclo atual só aparece quando a instituição a fecha.
- Lançamentos idênticos (mesmo dia, valor e descrição) com ids diferentes na instituição são mantidos como lançamentos distintos: podem ser repetições reais. Se algum for duplicado da instituição, o dono o apaga ou o marca na tela.
- Brasilcard: só manual ou por importação.
- O Meu Pluggy atualiza a cada 24 h (não é tempo real) e permite até 5 conexões.
- Renovação anual da autorização e troca do client secret a cada 180 dias.
- Webhooks da Pluggy não foram ligados, porque exigiriam uma função sem JWT e com `service_role`. A sincronização é puxada pelo site.
- A interface só passou por teste automatizado em Chromium. **A validação no iPhone real ainda precisa ser feita pelo dono.**

## Fontes

- Pluggy: docs.pluggy.ai (guia Meu Pluggy para uso pessoal, cobertura de instituições de Open Finance, cobertura de conectores e cartões, faturas, contas, transações, consentimentos, ciclo de vida do item, limites de requisição, considerações de Open Finance) e pluggy.ai/en/pricing
- Belvo: developers.belvo.com (instituições de agregação no Brasil) e belvo.com/pt-br/planos-precos
- Open Finance Brasil: openfinancebrasil.org.br/quem-participa e o Diretório de participantes (data.directory.openbankingbrasil.org.br/participants)
- Actual Budget (uso do Meu Pluggy): actualbudget.org/docs/advanced/bank-sync/pluggyai
