# RAC · 06 · Roadmap

Visão integrada de evolução, proposta em 13/11/2026 a partir da auditoria. É uma **proposta**: a ordem final e cada início de
fase dependem do dono. Nenhum item abaixo foi implementado, exceto a Fase 0 (esta documentação), que só conta como concluída
depois do merge. Convenções: ver o [Documento 1](01-visao-e-mapa-mestre.md#como-ler-este-conjunto).

## 1. Por que esta ordem

A orientação inicial do dono era: fundação (arquitetura e documentação) → Design System → Família e Casa → inteligência
proativa → monitoramento → Garmin → notícias → estudos → RAC Hoje → Compras. A auditoria sugere quatro ajustes:

1. **Monitor e o "requisito anterior" (notificação das 6h e atualizar ao voltar) sobem para o começo.** São prioridade alta, de
   baixo risco, sem migration, e dão confiança para o resto (saber quando algo parou antes de criar mais coisas que rodam sozinhas).
2. **Uma fundação técnica mínima vem antes da Central da Casa.** A Casa cria cerca de 7 tabelas e um módulo novo; sem a camada
   de dados, o contrato de fontes e a auditoria sem lista fixa (passos A1, A4 e A6 do [Documento 02](02-auditoria-arquitetural.md#9-plano-gradual-de-melhoria)),
   ela repetiria os problemas P-04, P-06 e P-11.
3. **Os tokens e componentes do Design System entram em paralelo com a fundação**, sem mudar o que se vê, para que as telas da
   Casa já nasçam no padrão novo (em vez de serem refeitas depois).
4. **O RAC Hoje como painel central vem antes da inteligência proativa**, porque é onde os sinais aparecem; a IA (camada 2) só
   entra quando já houver sinais determinísticos (camada 1) para interpretar.

Atalho possível: se o dono quiser **medicamentos** antes, eles podem entrar logo depois de A1 e A6, com as outras partes da
fundação em seguida.

**Decisão de prioridade (13/11/2026):** a DS-4.3 — Saúde S1–S5 — foi integrada à `main` pela PR #13 (commit `e77c5e8`), com CI aprovado no head. O GitHub Pages pós-merge concluiu com sucesso (execução `43451156616`); site versão `2026-11-13.7`. A próxima grande frente, com prioridade máxima, será o **RAC Inbox**, um cliente de e-mail multicon­ta e inteligente para Gmail, Outlook e iCloud, com gestão real das caixas e objetivo de substituir o Spark após validação no uso diário. Especificação: [Documento 10 · RAC Inbox](10-rac-inbox.md).

```mermaid
graph LR
  F0[F0 Documentação] --> F1[F1 Confiabilidade]
  F0 --> F2[F2 Fundação técnica]
  F0 --> F3[F3 Design System base]
  F2 --> F4[F4 Família e Casa]
  F3 --> F4
  F4 --> F5[F5 RAC Hoje central + sinais]
  F1 --> F5
  F5 --> F6[F6 IA proativa + Garmin sinais + alertas]
  F5 --> F7[F7 Acontecimentos + Estudos + DS por área]
  F6 --> F8[F8 Garmin trajetos + Compras + telas da casa]
```

## 2. Fases

| Fase | Conteúdo | Por que agora | Pronto quando |
|---|---|---|---|
| **F0 · Documentação** | Documento 1 (`docs/planejamento/`), mapa, regra do histórico diário | Base de todas as sessões | PR mesclado pelo dono |
| **F1 · Confiabilidade** | Monitor M1 e M2; o clique na notificação abre o destino que ela traz (qual destino é a questão D-05, em aberto); atualizar ao voltar; correção da busca (P-19); comprovar os robôs de Notícias e Vagas depois da proteção da `main`; reconciliar o estado dos documentos (conferência só leitura com o dono) | Prioridade alta, risco baixo, sem migration | Ver critérios na seção 3 |
| **F2 · Fundação técnica** | A1 camada de dados · A2 kit de UI e gráficos · A3 registro de rotas e menu · A4 contrato de fontes · A5 regras das telas para o núcleo · A6 auditoria sem lista fixa | Evita multiplicar o acoplamento com as frentes novas | Telas iguais; testes de contrato; `js/hoje.js` sem variáveis de outros módulos |
| **F3 · Design System base** | DS-0 tokens e catraca de cores · DS-1 componentes `rac-` e página interna de componentes | Telas novas nascem no padrão | Página de componentes aprovada pelo dono no celular |
| **F4 · Família e Casa** | Integrantes → medicamentos → encomendas → contas (Naturgy e outras) → condomínio. O que a casa vê é a questão D-02 e o que se guarda do condomínio é a D-13, ambas em aberto | Nova frente oficial; pedido explícito (medicamentos) | Cada parte com SQL aplicado pelo dono, backup, trava "mfa", testes e uso real |
| **F5 · RAC Hoje central** | Painel central do dono (substituir ou não o Início é a questão D-12); sinais determinísticos (etapa A, no navegador); DS-2 (menu agrupado; o tema é a questão D-01) e DS-3 (piloto no RAC Hoje e no Monitor) | Consome as fontes da Casa e do Monitor | Painel lendo só fontes; sinais com "por que estou vendo isto"; dono aprova |
| **F6 · Inteligência proativa** | Sinais no servidor (etapa B, views e pg_cron; o canal de push é a questão D-06); resumo diário; `sinais.explicar` a pedido (automático só com autorização expressa, regra vigente); Monitor M3 e M4; Garmin G1–G3 | Já há sinais para interpretar | Sinal sem repetição, com histórico e preferências; custo dentro do orçamento |
| **F7 · Contexto e progresso** | Acontecimentos; Trilhas de estudo; DS-4 (migração por área) | Evolução contextual sobre a base pronta | Acontecimento com linha do tempo e "o que mudou"; trilhas com sessões e evidências |
| **F8 · Etapas próprias** | Garmin G4–G5 (D-08 e autorização); Central de Compras (kits, patrimônio, garantias; propostas 041 e 044 na questão D-04); DS-5 (telas da casa, com autorização); divisão do núcleo (A8) | Dependem de decisões do dono | Cada uma com critério próprio, definido quando começar |

## 3. Iniciativas: classificação, benefício, risco e critério

Classificação pedida: **Funciona** (já existe e funciona) · **Parcial** (existe parcialmente) · **Corrigir** · **Refatorar** ·
**Novo** · **Agora não** (não vale a pena implementar agora).

| Iniciativa | Classificação | Benefício | Complexidade | Risco | Depende de | Prioridade | Critério objetivo de conclusão |
|---|---|---|---|---|---|---|---|
| Documentação oficial (Documento 1) | Parcial → feito nesta etapa | Alto | Baixa | Baixo | — | Alta | Documentos mesclados; teste `tests/planejamento.test.mjs` passando |
| Reconciliar estado dos documentos | Corrigir | Médio | Baixa | Baixo | Conferência só leitura pelo dono | Alta | Nenhuma divergência da lista do [Documento 07](07-decisoes-e-pendencias.md#inconsistências-de-estado-encontradas) |
| Monitor de integrações M1–M2 | Concluído, publicado e validado no iPhone em 26/11/2026 (PR #105) | Alto | Média | Baixo | — | **Alta** | Todo processo agendado aparece com estado, última execução, sucesso, falhas e próxima prevista; teste de divergência de horários |
| Monitor M3–M4 (view e alerta) | Concluído, publicado e validado no iPhone em 26/11/2026 | Alto | Média | Médio (SQL) | M1, sinais | Média | Processo parado vira sinal e aparece uma vez no resumo diário |
| Clique na notificação das 6h abre o destino que ela traz | Corrigir | Alto | Baixa | Baixo | Teste no iPhone | **Alta** | Tocar no push abre a página indicada pelo aviso (hoje Agenda, Resumo ou Lista) com o app aberto, fechado e recém-atualizado (3 cenários no aparelho). Trocar o destino é a questão D-05 |
| Comprovar os robôs depois da proteção da `main` | Funciona (a comprovar) | Alto | Baixa | Baixo | Próximas execuções dos robôs | **Alta** | Um push bem-sucedido de cada robô (Notícias e Vagas) na `main` depois da criação da ruleset, registrado no histórico diário |
| Atualizar ao voltar à aba | Novo | Alto | Baixa | Baixo | — | **Alta** | Volta depois de 5 min atualiza; com campo alterado ou foco em campo, nada muda; testes do núcleo |
| Busca chama Esportes sem carregar (P-19) | Corrigir | Baixo | Baixa | Baixo | — | Média | Focar a busca sem Esportes carregado não gera erro e inclui os times |
| Camada de dados (A1) | Refatorar | Médio | Média | Médio | — | Alta | Cliente fora de `mercado.js`; login, Mercado e Lista iguais |
| Kit de UI e gráficos (A2) | Refatorar | Médio | Baixa | Baixo | — | Média | Compras não carrega Resumo, Saúde, MBA e Família |
| Registro de rotas e menu (A3) | Refatorar | Médio | Média | Médio | — | Média | Menu e rotas gerados de uma tabela; iguais para dono e casa |
| Contrato de fontes (A4) | Refatorar | Alto | Média | Médio | A1 | **Alta** | RAC Hoje sem `NLS`, `FAM`, `mbaFin`, `AGENDA_ICO`; teste de contrato por fonte |
| Regras das telas para o núcleo (A5) | Refatorar | Médio | Baixa | Baixo | — | Média | `saudeInsights` e `famMeds` no núcleo, com testes |
| Auditoria sem lista fixa (A6) | Refatorar | Alto (para F4) | Média | Médio (SQL) | — | **Alta antes de F4** | Tabela nova aparece na auditoria sem recriar `seguranca_estado()` |
| Design System DS-0/DS-1 | Parcial | Alto | Média | Baixo | — | Alta | Tokens com apelidos; catraca de cores; página de componentes |
| Tema e menu agrupado (DS-2) | Refatorar | Alto | Média | Médio | A3; tema na questão D-01 (em aberto) | Média | Dono aprova no celular |
| Integrantes (pessoas e animais) | Refatorar (`FAM` fixo) | Médio | Média | Médio | A6 | Alta (base da Casa) | Família montada pela tabela, com reserva; nada muda para a casa |
| Medicamentos | Novo | Alto | Média | Baixo | Integrantes, A6; acesso da casa na questão D-02 | **Alta** | Cadastro com foto e validade; histórico; alerta de vencimento; backup e "mfa" |
| Encomendas | Novo | Médio | Baixa | Baixo | A6 | Média | Registro, situação, retirada e histórico; bloco no RAC Hoje |
| Contas domésticas | Novo | Alto | Média | Baixo | A6 | Alta | Conta recorrente, fatura, pagamento, anexo, vencimento na Agenda, sinal de atraso |
| Condomínio (ocorrências) | Novo | Baixo | Baixa | Baixo | A6 | Baixa | Ocorrências com situação e anexos |
| RAC Hoje como painel central | Parcial | Alto | Alta | Médio | A4, F4; papel do Início na questão D-12 | Alta | Painel do dono lendo só fontes |
| Sinais etapa A (navegador) | Novo (sobre regras que já existem) | Alto | Média | Baixo | A4 | Alta | Sinais com chave, estado e "por quê"; dono adia e descarta |
| Sinais etapa B (servidor) | Novo | Alto | Alta | Médio | etapa A; canal de push na questão D-06 | Média | Sinal criado sem a tela aberta, sem repetição |
| Interpretação `sinais.explicar` | Novo | Médio | Média | Médio (custo) | Sinais; automático só com autorização expressa | Média | Explicação válida (números só dos fatos), guardada no servidor, dentro do orçamento |
| Garmin G1–G3 | Refatorar + Novo | Alto | Média | Baixo | A5 | Média | Sinais de saúde e "Recuperação da semana" sem tocar na `garmin` |
| Garmin G4–G5 (dados extras, trajetos) | Novo | Médio | Alta | Alto (privacidade) | Questão D-08 e autorização para a `garmin` | Baixa | Ativação voluntária, zonas de privacidade, retenção e "apagar tudo" funcionando |
| Acontecimentos | Parcial | Médio | Média | Baixo | — | Média | Id estável entre edições; linha do tempo; "o que mudou" |
| Trilhas de estudo | Parcial | Médio | Baixa | Baixo | — | Baixa | Trilhas, sessões e competências com evidência; bloco no RAC Hoje |
| **RAC Inbox — cliente de e-mail multicon­ta e inteligente** | Novo | **Muito alto** | Alta | Alto (credenciais, provedores, ações sobre caixas) | Conclusão e merge da Saúde S1–S5; prova I0 Gmail, Graph e iCloud | **Top 1 após Saúde** | Contas conectadas; receber/enviar/responder; filtros e ações reais; IA com confirmação; uso diário confiável e checklist de substituição do Spark validado |
| Central de Compras (kits, patrimônio, garantias) | Funciona (base) · Agora não (evolução) | Médio | Alta | Médio | Etapa própria; questão D-04 | Baixa agora | Definido no início da etapa |
| Dividir `nucleo.js` (A8) | Refatorar | Médio | Média | Médio | A1–A4 | Baixa | Carga inicial menor, medida antes × depois |
| n8n | Agora não | — | — | — | — | — | Reavaliar nos gatilhos do [Documento 05](05-integracoes-e-automacoes.md#6-n8n-avaliar-depois-não-agora) |
| Framework, TypeScript, bundler, reescrita | Agora não | — | — | — | — | — | — |

**Central Fiscal (decisão do dono, 16/11/2026, supera a de 13/11/2026):** volta a evoluir só com a confirmação única ("Estou de acordo": nota + compra no Mercado; migration `059`, proposta; substitui a `040`). OCR local, consulta automática à SEFAZ e emissão continuam fora do roadmap.
Registro completo no [Documento 07](07-decisoes-e-pendencias.md#decisões-tomadas).

**Proteção da `main`**: a ruleset já está ativa (13/11/2026) e não é item do roadmap; só a comprovação dos robôs está na F1.

## 3.1 Andamento da Fase 1 (13/11/2026)

Execução da Fase 1 na branch `claude/fase-1-confiabilidade-rac-dhwm7a`, no PR da Fase 1. **A Fase 1 não está concluída**: nada foi
mesclado nem publicado, e dois critérios dependem de evidência de fora (o iPhone e as próximas execuções dos robôs).

| Item | Situação | O que falta para concluir |
|---|---|---|
| Monitor M1 e M2 | **Concluído e publicado em 26/11/2026** (PR #105, site `2026-11-26.1`; 8 processos, subpágina `#monitor`, cartões e alertas; [Documento 05](05-integracoes-e-automacoes.md#44-conclusão-de-m1-e-m2-26112026)) | Nada pendente; M3 e M4 na F6 |
| Monitor M3 e M4 | **Aplicado em produção em 26/11/2026** (migrations 067, 068 e 069; tabela `sinais`; função `monitor-alerta` v1 a cada 30 min; [Documento 05](05-integracoes-e-automacoes.md#45-m3-e-m4-tabela-sinais-visão-no-servidor-e-o-vigia-26112026)); PR #108, site `2026-11-26.2` publicado e verificado; validado no iPhone pelo dono | Nada pendente no Monitor; os robôs do GitHub seguem parados e os 2 incidentes abertos até voltarem |
| Clique na notificação abre o destino | **Implementado na branch**; testes automáticos do service worker e da página | Merge e publicação; os 3 cenários no iPhone (aberto, fechado, recém-atualizado). O destino não mudou (D-05 em aberto) |
| Atualizar ao voltar à aba | **Implementado na branch**, só para o dono; testes dos cenários pedidos | Merge e publicação; uso real. Se vale para a casa é a questão D-15 |
| Busca lateral (P-19) | **Corrigido na branch**; teste com Esportes carregado e não carregado | Merge e publicação |
| Robôs de Notícias e Vagas depois da ruleset | **Pendente**: investigação feita, sem evidência de push ainda | Um push bem-sucedido de cada robô na `main` depois da ruleset, registrado no histórico |
| Reconciliar o estado dos documentos (I-01 a I-10) | **Não iniciado** nesta execução | Conferência só leitura do dono (D-14) |

## 3.2 Andamento da Fase 2 (13/11/2026)

A Fase 1 foi encerrada para fins de planejamento pelo dono em 13/11/2026 (PR #7 mesclado na `main`, commit `95940e4`); as validações de fora
que restavam (iPhone e robôs depois da ruleset) não bloqueiam a Fase 2 e serão registradas à parte. A Fase 2 é executada na branch
`claude/fase-2-fundacao-tecnica-rnfabm`, no PR #8 para a `main`. **A Fase 2 não está concluída**: falta o merge (do dono) e a A6 depende de
SQL em produção, que só o dono aplica, com autorização própria.

| Item | Situação | O que falta para concluir |
|---|---|---|
| A1 · Camada de dados | **Implementado na branch** (`js/dados.js`), teste de cliente único | Merge e publicação; conferir login, Mercado e Lista no celular |
| A2 · Kit de UI e gráficos | **Implementado na branch** (`js/graficos.js`), teste de dependências | Merge e publicação |
| A3 · Registro de rotas e menu | **Implementado na branch** (`js/rotas.js`), teste antes × depois | Merge e publicação; conferir o menu do dono e o da casa |
| A4 · Contrato de fontes | **Implementado na branch** (Newsletter, Família, MBA e Agenda), testes de contrato | Merge e publicação |
| A5 · Regras das telas no núcleo | **Implementado na branch** (`saudeInsights`, `famMeds`, Agenda, MBA), testes de equivalência | Merge e publicação |
| A6 · Auditoria sem lista fixa | **Migration 050 preparada e testada (PGlite), não aplicada** | Merge; o dono aplicar a `supabase/050_seguranca_catalogo.sql` no SQL Editor e rodar a conferência `supabase/conferencias/050_conferir_producao.sql` (autorização própria) |

Ordem de publicação depois do merge: o site funciona com ou sem a 050 (a linha nova da Auditoria só aparece com ela), então o merge pode
vir antes; a 050 é aplicada quando o dono autorizar. Detalhes e achados no [Documento 02](02-auditoria-arquitetural.md#9-plano-gradual-de-melhoria)
e no [histórico diário](historico-diario.md).

## 3.3 Andamento da Fase 3 (13/11/2026)

A Fase 2 foi mesclada (PR #8, `1654395`; testes e Pages da `main` com sucesso em 13/11/2026). A Fase 3 é executada na branch `claude/rac-fase-3-design-system-0msm91`, no **PR #9**.
**Direção redefinida pelo dono em 13/11/2026: RAC Modern Workspace** (tema claro padrão; fundo e azul Dodger preservados; escuro funcional). A F3 passa a incluir o **piloto no RAC Hoje**
(antes DS-3) e o menu por área (antes DS-2), porque a primeira versão do DS-1 não entregava transformação perceptível. Guia: [`docs/design-system.md`](../design-system.md).
**Atualização (13/11/2026, informada pelo dono): a Fase 3 está concluída**: PR #9 mesclado na `main` (`f75a1f1`) e o piloto RAC Hoje validado no iPhone pelo dono; a direção RAC Modern Workspace está aprovada. (O texto e a tabela abaixo são o registro de como a fase foi entregue.)

| Item | Situação | O que falta para concluir |
|---|---|---|
| DS-0 · Tokens `--rac-*` e catraca de cores | **Feito na branch** (commit `385b327`) e depois **redefinido** (papel 1/2/3, tintas, degradê) em `css/rac.css` | Merge e publicação |
| DS-1 · Componentes `rac-*`, kit `js/kit.js` e página `#componentes` | **Redefinidos na branch**: cartões por função, gráficos (medidor, comparação, colunas, barras), estados, campos | Merge; o dono conferir no iPhone |
| DS-2 · Menu por área e barra inferior no celular | **Feito na branch** (só dono; casa idêntica, comprovado em 20 telas) | Merge e publicação |
| DS-3 · Piloto RAC Hoje | **Feito na branch**: painel com indicadores, gráficos, prioridades, contexto, saúde, IA e fontes recolhidas; lógica de IA intacta | Merge; uso real e aprovação do dono |
| DS-4 · Demais módulos por área | **Em andamento**: DS-4.1 Agenda feita na branch (seção 3.4); **Saúde é a próxima**; depois Finanças, Carreira e Informação | Um módulo por vez, baixando a catraca quando o CSS antigo sair de uso |
| DS-5 · Telas da casa | **Não iniciado** | **Autorização expressa do dono** |

Próximos passos técnicos: DS-4 pelo que o dono mais usa (Agenda e Saúde são os candidatos, por já alimentarem o painel); D-12 (Início × RAC Hoje); quando a Fase 4 criar medicamentos, encomendas e contas, o painel ganha esses blocos sem novo desenho.

## 3.4 Andamento da DS-4 · Agenda (13/11/2026)

A DS-4 migra os módulos para o Design System um por vez. O primeiro é a **Agenda** (DS-4.1), na branch `claude/agenda-modernizacao-ds4-xuijw0` (commit `01eee35`, **PR #10** para a `main`; **merge e publicação são do dono**).
Descrição da página, regras preservadas e testes: [`docs/agenda.md`](../agenda.md). **A DS-4.1 só conta como concluída quando o dono a vir no iPhone e o PR for mesclado.**

| Item | Situação | O que falta |
|---|---|---|
| Página Agenda no RAC Modern Workspace (abertura, indicadores, Próxima melhor ação, filtro por área, lista agrupada, 14 dias, por área, novo lembrete) | **Feita na branch**, testada (Node e Chromium em 390, 768 e 1280 px, claro e escuro) | Merge e publicação; o dono ver no iPhone |
| Regras de negócio, leitura e ações rápidas | **Preservadas**: mesmos grupos e critérios, mesma régua, mesmos caminhos de gravação (testes comparam com os de antes) | — |
| Isolamento de `js/sistema.js` | Só a tela saiu para `js/agenda.js`; Backup, Busca, Monitor, IA, Sistema e os cartões do Início ficaram intactos | — |
| Casa (Fernanda) | A página não existe para a casa; 44 telas da casa comparadas com a `main` (11 rotas × 390 e 1280 px × claro e escuro): idênticas byte a byte | — |
| Início (`#inicio`) com os cartões antigos "Próxima melhor ação" e "Agenda" | **Não migrado** (convive até a decisão D-12) | Decisão do dono (Início × RAC Hoje) |
| Catraca de cores (`LINHA_DE_BASE_CORES`, 115) | **Não baixou**: o CSS antigo da Agenda ainda serve os cartões do Início | Baixar quando o Início migrar |

**Próximo módulo da DS-4: Saúde** (não iniciado; só começa depois do pedido do dono).

## 3.5 Andamento da DS-4.2 · Saúde e Garmin (encerrada em 13/11/2026)

A DS-4.2 foi concluída no escopo de preservação, classificação e publicação em produção. O redesenho visual da Saúde e as novas análises S2–S5 continuam como evolução futura, não como pendência desta entrega.

| Item | Situação | Evidência / pendência |
|---|---|---|
| Auditoria da Saúde, integração Garmin e inventário de métricas | **Concluída** | Documento 09 |
| M1 · Marco de propriedade 01/01/2026 e `NUCLEO.sauClassificar` | **Concluído e testado** | Classifica pela data do evento; antes do marco = `legado`; a partir do marco = `meus` |
| M2 · Leitores e fim das exclusões no site | **Concluído, mergeado e publicado** | PR #11; Pages com sucesso; site `2026-11-13.6` |
| M3 · Função `garmin` sem corte nem exclusão | **Concluído e publicado em produção** | Edge Function `garmin`, versão 13, ativa |
| M4 · Painel e ferramenta de medição/recuperação | **Implementados e publicados** | Medição é somente leitura; recuperação insere apenas ausentes, sem sobrescrever ou apagar |
| R0–R4 · Recuperação do histórico anterior a 01/11/2025 | **Opcional, não bloqueia o encerramento** | O dono decidiu não executar agora; poderá solicitar se sentir falta de algum registro. Não exigir nova medição ou uso do relógio para considerar a DS-4.2 concluída |
| S2–S5 · Redesenho da Saúde no Design System e sinais | **Não iniciados; evolução futura** | Próxima etapa possível da DS-4, com escopo próprio |

**Conferência de produção em 13/11/2026**

- CI da `main`: sucesso no commit `b893d34`.
- GitHub Pages: execução de publicação concluída com sucesso; versão do site `2026-11-13.6`.
- Edge Function `garmin`: versão 13, ativa; o código publicado não contém o corte `GARMIN_DESDE` nem exclusão das tabelas `garmin_dia` e `garmin_ativ`.
- Banco de produção: `garmin_dia` = 314 registros (19 legados e 295 do dono); `garmin_ativ` = 952 registros (952 do dono, nenhum legado).
- Os 19 dias legados existentes são 5 de novembro/2025 e 14 de dezembro/2025. Os dias do dono vão de 23/01/2026 a 13/11/2026. As atividades existentes vão de 24/01/2026 a 13/11/2026.
- Há backup semanal verificado no cofre privado em 08/11/2026. Não foi feita nova exportação manual nesta etapa.
- A recuperação de registros anteriores a 01/11/2025 **não foi executada**; a rotina Garmin havia apresentado respostas 504 em 12 e 13/11. O dono preferiu deixar essa recuperação para eventual necessidade futura. Isso não afeta a regra de propriedade: todo esse período é legado.

**Estado final:** DS-4.2 encerrada. A funcionalidade de proteção está em produção. A recuperação histórica permanece disponível como ação opcional do dono, não como bloqueio técnico ou de planejamento.

## 4. Como cada fase é entregue

- Um **lote funcional** por vez: planejar, implementar, rodar o teste do módulo, rodar a suíte inteira, relatório objetivo.
- Ordem de publicação de sempre: **SQL → função → site**, cada passo só com a autorização do dono.
- Cada lote termina com o registro no [histórico diário](historico-diario.md) (o que fizemos, o que estamos fazendo, o que
  vamos fazer) e, se mudar decisão ou estado, no [Documento 07](07-decisoes-e-pendencias.md).
- Telas da casa (Fernanda) e a função `garmin` só com autorização expressa.


## 3.6 Andamento da DS-4.3 · Saúde S1–S5 (13/11/2026)

Implementada, testada e **mesclada na `main` pela PR #13** (commit `e77c5e8e1e163f60ae1f93e8cfe35f6587860cfd`). O CI do head `97ac1a2` concluiu com sucesso. Fonte única, hub com 7 abas, sinais S1–S4 e S12 com histerese, atividades e musculação, condicionamento e Inteligência por regras. A PR #13 também incorporou os quatro commits documentais da antiga PR #12; por isso a PR #12 não deve ser mesclada separadamente. **GitHub Pages após o merge concluído com sucesso**, execução `43451156616`; site versão `2026-11-13.7`. Fora do escopo: mapas, IA de Saúde, coleta extra da Garmin, função `garmin`, SQL. Guia: [`docs/saude.md`](../saude.md); registro técnico: [Documento 09, seção 19](09-auditoria-saude-garmin.md).


## 3.7 Próxima frente após a Saúde: RAC Inbox (13/11/2026)

A prioridade seguinte à DS-4.3 é o **RAC Inbox**, aprovado pelo dono como a próxima grande frente do RAC e prioridade máxima posterior à Saúde.

- Cliente de e-mail real, não só agregador/leitor: Gmail, Outlook/Hotmail/Live e iCloud.
- Caixa unificada, envio, respostas, encaminhamento, rascunhos, anexos, busca, pastas, spam, lixeira, arquivamento, regras e filtros, conforme a capacidade real de cada provedor.
- IA para classificação, resumo, extração, busca em linguagem natural e sugestões de filtros/respostas. Ações externas exigem confirmação do dono.
- iCloud: limitações pequenas podem ser aceitas após prova técnica; receber, enviar e responder continuam essenciais. Testar IMAP/SMTP e restrições de rede na infraestrutura escolhida antes da arquitetura definitiva.
- Fases I0–I6 e critérios para desinstalar o Spark: [Documento 10 · RAC Inbox](10-rac-inbox.md).
- **Atualização de estado (27/11/2026; o item seguinte é o registro de 13/11 e foi mantido):** o RAC Inbox está **em produção** nos três provedores (iCloud, Gmail e Outlook): leitura, sincronização a cada 10 min, envio, resposta, encaminhamento e gerenciamento. Validação do dono (27/11/2026): Gmail e Outlook completos; iCloud sem excluir e arquivar (sem MOVE). Pendente para fechar o Inbox: decisão sobre o caminho do iCloud, migração de Compras e Carreira do `gmApi` e as validações de I4 a I6. Detalhes: `docs/inbox.md`.
- Estado: **Fase I0 iniciada (auditoria de código e documentação oficial)**; implementação não iniciada. POCs reais de OAuth, Graph e IMAP/SMTP ainda pendentes. Não há contas conectadas, credenciais, SQL, migrations ou serviços publicados. **Atualização (13/11/2026, noite):** a publicação e a validação OIDC da POC passam a um workflow privilegiado que existe **só na `main`** (Desenho B), com os Environments aceitando só a `main` e o commit da POC tratado só como dado verificado por hash; o workflow antigo foi retirado. Implementado e testado, **não executado**; falta o dono mesclar, configurar os Environments e autorizar o primeiro ensaio, sem credencial Apple. Ver [guia](../icloud-poc-deploy.md). A fase I0 **não** está concluída. **Atualização (14/11/2026):** a **I1 (fundação)** foi implementada em código e testes (página Inbox, modelo de dados preparado em `supabase/051_inbox_fundacao.sql`, contrato e cliente do serviço, sem leitura de e-mail); a migration **não foi aplicada**. Ver [docs/inbox.md](../inbox.md). **Atualização (14/11/2026, custódia):** o dono autorizou guardar credenciais no Supabase Vault; implementados em código e testes a migration `supabase/052_inbox_cofre.sql`, a função `supabase/functions/rac-inbox` e a evolução visual do Inbox (nada aplicado nem publicado; o canal com o Worker, P7, segue pendente). **Atualização (15/11/2026, P7 e I2):** implementados em código e testes **simulados** (nada publicado, nada testado contra a Apple): Worker de produto em branch isolada (canal HMAC, anti-replay, IMAP somente leitura), função `rac-inbox` v2 (canal, sincronização, leitura), migration 053 (cache de cabeçalhos) e a interface real do Inbox. O dono confirmou 051 e 052 aplicadas e a credencial no Vault. A **I2 só é concluída depois do primeiro teste real** (053, Worker, secrets, função v2, site); ver [docs/inbox.md](../inbox.md).

## 3.8 Novo RAC: evolução do produto (decidida em 27/11/2026, Lote 0)

O dono aprovou o conceito **RAC — Seu espaço. Sua vida. Seu mundo.** e cinco ambientes (Minha Casa, Minha Biblioteca, Meus Projetos, Descobrir, Minha Vida). A arquitetura está nos Documentos 12 a 19 e a **sequência de lotes** em
[18 · Roadmap técnico](18-roadmap-tecnico.md): Lote 1 (espaços e motor de Workspace), 2 (Minha Casa configurável e navegação), 3 (Timeline e Busca), 4 (Captura e Biblioteca), 5 (Intelligence), 6 (Mapa), 7 (Projetos e Descobrir), 8 (consolidação familiar).
Este é o **roadmap do produto daqui em diante**; as fases F0 a F8 acima seguem como registro do plano de 13/11/2026 e de seus andamentos. As frentes já abertas (migração de Compras e Carreira do `gmApi` para o Inbox; RAC Financeiro Inteligente) continuam registradas e a **ordem entre elas e o Lote 1 é decisão do dono**.
O Lote 0 não implementou nada, não alterou banco, função nem site.


## 4. Nova frente proposta · RAC Memórias (29/11/2026)

**Estado: ideia aprovada para entrar no planejamento; implementação ainda não priorizada nem autorizada.**

O proprietário propôs um diário visual privado para registrar acontecimentos pessoais e familiares com fotos, vídeos, textos, datas, locais e pessoas. Não é uma rede social. Ambiente sugerido: **Minha Vida**.

- Experiência desejada: timeline, detalhe de cada memória, álbuns, calendário, busca, mapa, retrospectivas e “Neste mesmo dia”.
- Arquitetura inicial proposta: metadados no PostgreSQL e mídias no Supabase Storage privado; miniaturas, otimização, paginação e carregamento sob demanda.
- Requisitos: RLS, URLs temporárias, compartilhamento explícito, backup independente dos objetos, exportação, medição de armazenamento/tráfego e alertas de custo.
- Não contratar servidor/serviço adicional antes de medir plano, consumo, volume e custo. R2 ou serviço de vídeo ficam como alternativas futuras, não decisões.
- Fases sugeridas: descoberta/arquitetura → MVP fotográfico → organização → vídeos → recursos familiares e retrospectivas.

Especificação: [Documento 23 · Proposta RAC Memórias](23-proposta-rac-memorias.md).

**Prioridade e sequência:** decidir somente após a auditoria de fechamento Metis e a revisão geral do roadmap. Comparar Memórias com as pendências técnicas e funcionais existentes; não iniciar automaticamente.
