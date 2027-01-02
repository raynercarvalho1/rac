# Histórico diário do RAC

Registro cronológico de cada dia de trabalho. Regras (pedido do dono em 13/11/2026; resumo no `CLAUDE.md`):

- Cada dia tem **três partes**: **1. O que fizemos** (alterações concluídas, testes, commits, PRs, publicações confirmadas,
  decisões tomadas) · **2. O que estamos fazendo** (trabalho em andamento, estado atual, bloqueios, dependências) ·
  **3. O que vamos fazer** (próximos passos, prioridades, critérios de conclusão).
- **Nunca registrar como concluído o que está só planejado.** Merge, SQL aplicado, função publicada e site publicado são
  estados diferentes (ver o [Documento 1](01-visao-e-mapa-mestre.md#como-ler-este-conjunto)).
- **Nunca apagar registros.** Correções entram como nova linha datada no dia em que foram feitas.
- Os dias ficam em ordem cronológica, do mais antigo para o mais novo (há teste: `tests/planejamento.test.mjs`). Mais de um
  registro no mesmo dia: `## dd/mm/aaaa · assunto`, cada um com as três partes.
- Cada registro diz o estado da entrega separando **branch**, **PR**, **merge** e **publicação** (e, quando houver, SQL e funções).

Antes deste registro, a história do projeto (23/10 a 12/11/2026) está no `git log` e nos documentos de cada módulo
(`docs/*.md`); o resumo está no [Documento 1](01-visao-e-mapa-mestre.md#o-rac-hoje-em-números-13112026).

## 13/11/2026

### 1. O que fizemos

- **Auditoria completa do RAC**, sem alterar funcionalidade: front-end (`index.html`, `js/app.js`, `nucleo.js`, `mercado.js` e os 23
  módulos de `js/`), banco (46 tabelas, migrations `schema.sql` a `049`, propostas), Edge Functions (`garmin`, `rac-ia`,
  `rac-newsletter`, `radar`), robôs e workflows, testes, documentação e o histórico completo do Git (358 commits) e do GitHub
  (5 PRs, todos mesclados; só a `main` e uma branch antiga).
- **Consulta só de leitura ao banco de produção** (sem login, o mesmo teste que o CI roda às segundas, `tests/banco.test.mjs`):
  os 96 objetos das migrations aplicadas existem; a `040` continua pendente.
- **Documento 1 oficial criado** em `docs/planejamento/`: visão e mapa mestre (01), auditoria arquitetural (02), Design System (03),
  RAC Intelligence proativa (04), integrações e automações (05), roadmap (06), decisões e pendências (07), frentes funcionais (08)
  e este histórico.
- **Documentos atualizados**: `docs/mapa.md` (linha do planejamento), `README.md` (seção "Planejamento") e `CLAUDE.md` (seção
  "Planejamento e histórico diário", com a regra deste arquivo).
- **Teste novo** `tests/planejamento.test.mjs`: documentos esperados, links e âncoras internos, caminhos citados, dados pessoais e a
  estrutura deste histórico.
- **Testes executados** (nuvem, como o CI, `bash scripts/nuvem_testes.sh`): Grupo 1 com 1.377 testes, 1.376 passaram, 0 falhas e
  1 pendente esperado (a função da `040`, ainda não aplicada); Grupo 2 (PGlite) com 73 testes, todos passaram. `git diff --check` sem
  problemas.
- **Commit e PR**: commit `2faf9c7` na branch `claude/rac-audit-planning-a8gzde`, push da branch e **PR #6** aberto para a
  `main` (não mesclado). Este registro do número do PR entrou num segundo commit da mesma branch.
- **Nenhuma alteração** em código do site, SQL, Edge Function, segredos, `.claude/settings.json`, `ia_config` ou orçamento.
  Nenhuma chamada paga. Nenhuma publicação manual.
- **Decisões do dono registradas** no [Documento 07](07-decisoes-e-pendencias.md#decisões-tomadas): frente fiscal (OCR, SEFAZ,
  acompanhamento fiscal) fora do planejamento; Central da Família e da Casa no escopo oficial; Central de Compras mantida para
  etapa posterior; IA proativa e não chatbot; n8n só como possibilidade futura; ES5 sem framework como premissa; registro diário
  obrigatório; localização do Garmin só com privacidade.

### 2. O que estamos fazendo

- O trabalho desta etapa está no **PR #6** (branch `claude/rac-audit-planning-a8gzde`), aguardando revisão e merge do dono (o merge publica
  só a documentação; o site continua na versão `2026-11-12.9`).
- **Dependências**: as decisões D-01 a D-14 do [Documento 07](07-decisoes-e-pendencias.md#questões-abertas-dependem-do-dono),
  principalmente D-14 (conferir o estado real das migrations 036, 038 e 039) para reconciliar a documentação.
- **Bloqueios**: nenhum.

### 3. O que vamos fazer

Fase 1 do [roadmap](06-roadmap.md) (confiabilidade), cada item com o seu critério de conclusão:

1. **Notificação das 6h abre o destino certo**: tocar no push abre a página certa com o app aberto, fechado e recém-atualizado
   (teste no iPhone com "Mandar um teste").
2. **Atualizar ao voltar à aba** sem apagar o que está sendo digitado: volta depois de 5 min atualiza; com campo alterado ou
   foco em campo, nada muda (testes do núcleo).
3. **Monitor de integrações M1 e M2**: todo processo agendado com estado, última execução, sucesso, falhas e próxima prevista;
   teste que compara os horários do monitor com os agendamentos reais.
4. **Correção da busca lateral** (P-19).
5. **Reconciliar a documentação de estado** (I-01 a I-10), depois da conferência só leitura pelo dono.

Em seguida, a Fase 2 (fundação técnica: camada de dados, contrato de fontes e auditoria sem lista fixa) antes da Central da
Família e da Casa.

## 13/11/2026 · Revisão final do PR #6

### 1. O que fizemos

- **Revisão final pedida pelo dono, só documental**: sem refazer a auditoria e sem tocar em código do site, banco, migrations,
  Edge Functions, segredos ou orçamento. Arquivos alterados: documentos 01, 02, 03, 05, 06, 07 e 08, este histórico e o teste
  `tests/planejamento.test.mjs`.
- **Central Fiscal e migration 040** (decisão do dono): OCR, SEFAZ, emissão e acompanhamento fiscal fora do planejamento; nenhuma
  funcionalidade fiscal nova; a Central Fiscal não volta ao roadmap; o código existente fica no ar, congelado; a `040` não é
  pendência de desenvolvimento. Registrada em "Decisões tomadas" do [Documento 07](07-decisoes-e-pendencias.md#decisões-tomadas);
  a questão D-03 ficou marcada como resolvida, com o texto original preservado; a linha da `040` em "Pendências técnicas" mantém o
  registro anterior e diz que deixou de ser pendência; o [roadmap](06-roadmap.md) tirou a Central Fiscal da tabela de iniciativas e
  a cita só numa nota "Fora do roadmap"; os documentos 01, 02 e 08 deixaram de chamar a `040` de pendente.
- **Correção do registro anterior** (não apagado): o registro "13/11/2026" acima diz que "a `040` continua pendente". Continua
  verdade que ela não foi aplicada, mas, desde esta revisão, ela não é pendência de desenvolvimento.
- **Proteção da `main`**: a ruleset criada pelo dono está ativa (a API do GitHub mostra a `main` como protegida na primeira consulta
  desta sessão, na madrugada de 13/11/2026, e de novo por volta de 02h05 UTC). Registrada nos documentos 01, 05, 06 e 07; a questão D-11 ficou marcada como resolvida.
  Não é mais apresentada como pendência.
- **Robôs depois da proteção, evidência conferida**: os últimos pushes de robô na `main` foram o de Notícias (`2bcfe29`, 23h35 UTC de
  12/11) e o de Vagas (17h48 UTC de 12/11). Não se sabe daqui se a ruleset já existia nesses horários, então eles **não comprovam**
  o funcionamento depois dela. A execução de Notícias de 02h05 UTC de 13/11 (execução 96) terminou com sucesso, mas era a rodada
  só da Newsletter, não havia nada novo e **não houve push**. Resultado: ainda sem evidência; segue como pendência.
- **Questões D-01 a D-14 revisadas** no Documento 07: D-03 e D-11 resolvidas; D-07 registrada como regra vigente (IA só a pedido;
  automática só com autorização expressa); D-14 passou a "ação do dono", não decisão; as outras dez seguem em aberto, separadas em
  "próximas fases" (D-02, D-05, D-10, D-13) e "quando a fase chegar" (D-01, D-04, D-06, D-08, D-09, D-12). Recomendações do Claude
  ficaram numa coluna própria, marcadas como "não é decisão"; para a Fernanda (D-02), o tema (D-01), o destino da notificação (D-05) e o
  canal de push dos sinais (D-06) não há recomendação, só as opções e os fatos técnicos.
- **Consistência entre documentos**: o roadmap (06) passou a citar, em cada fase, a questão em aberto de que depende (sem presumir
  tema, acesso da Fernanda, destino da notificação ou papel do Início); a Fase 1 ganhou a comprovação dos robôs; o Documento 01
  registra o PR #6 aberto e a proteção da `main`; o Documento 03 deixou de dar o tema como definido na fase DS-2.
- **Teste**: o título de registro do histórico passou a aceitar mais de um registro no mesmo dia (`## dd/mm/aaaa · assunto`).
- **Testes executados**: `tests/planejamento.test.mjs` 6 de 6; `git diff --check` sem problemas; links, âncoras e caminhos citados
  sem nenhum quebrado; suíte integrada (`bash scripts/nuvem_testes.sh`, como o CI): Grupo 1 com 1.377 testes, 1.376 passaram,
  0 falhas e 1 "todo" (a marca `-- status: pendente` do arquivo da `040`, que não é pendência de desenvolvimento); Grupo 2
  (PGlite) 73 de 73.
- **Publicações confirmadas**: nenhuma nesta revisão.

| Entrega | Situação |
|---|---|
| Branch `claude/rac-audit-planning-a8gzde` | Commit desta revisão feito e enviado (push) |
| PR #6 | Aberto e atualizado com esta revisão (o número do commit aparece no PR; um commit não consegue citar o próprio número) |
| Merge na `main` | **Não feito** (é do dono) |
| Publicação do site | **Nenhuma**: o site segue na versão `2026-11-12.9`; quando houver merge, o GitHub Pages publicará só os `.md` novos |
| SQL em produção e Edge Functions | Nenhum |

### 2. O que estamos fazendo

- O PR #6 está pronto para revisão e aguarda o merge do dono.
- **Pendente**: comprovar que os robôs de Notícias e Vagas continuam gravando na `main` depois da ruleset. Critério: um commit
  "Notícias atualizadas" e um "Vagas atualizadas em …" de `github-actions[bot]` na `main` depois da criação da ruleset.
- **Questões em aberto para as próximas fases**: D-02, D-05, D-10 e D-13; **ação do dono**: D-14 (conferências só leitura das
  migrations 036, 038 e 039, só para a documentação).
- **Bloqueios**: nenhum.

### 3. O que vamos fazer

1. Depois do merge: registrar aqui o merge e a publicação dos documentos (datas e commit da `main`).
2. Registrar a primeira evidência de push de cada robô depois da ruleset ou, se falhar, o erro e a correção necessária.
3. Seguir para a Fase 1 do [roadmap](06-roadmap.md), com os critérios já registrados no registro anterior.

## 13/11/2026 · Fase 1 — Confiabilidade

### 1. O que fizemos

- **Merge e publicação do PR #6 conferidos** (item 1 do registro anterior): merge na `main` no commit `7d8b733` (02h18 UTC de 13/11);
  "pages build and deployment" desse commit terminou com sucesso (02h19 UTC) e o workflow "Testes" (execução 144) também (02h19 a
  02h23 UTC). Publicou só os documentos: o site continuou na versão `2026-11-12.9`. A branch da sessão foi avançada até `7d8b733`.
- **Auditoria das cinco frentes da Fase 1 no código atual** (sem presumir que a auditoria de 13/11 estava completa). Fatos novos: o P-19
  deixou de ser hipótese (sem `js/esportes.js` carregado, o foco na busca lançava `ReferenceError`, registrado como "página" em `erros`);
  o clique na notificação dependia só do `navigate`, sem tratar a recusa; o GitHub atrasa muito os robôs (Vagas, agendado para 10h UTC,
  começou entre 15h57 e 20h16 UTC de 07/11 a 12/11; Notícias roda cerca de 5 vezes por dia).
- **A · Monitor de integrações M1 e M2** (na branch): catálogo `MON_PROCESSOS` com os 6 processos agendados (rotina das 6h, Newsletter e
  Radar no pg_cron; Notícias, Vagas e Testes no GitHub) e os crons reais; regras `NUCLEO.mon*`; painel "Monitor de integrações" na página
  Sistema com estado, última execução, último sucesso, falhas em 7 dias, duração, registros e próxima prevista; o painel antigo "Robôs de
  coleta" foi incorporado (sem duplicar). M2 pelas execuções públicas do GitHub, sem mexer nos robôs. Detalhe e limites no
  [Documento 05](05-integracoes-e-automacoes.md#43-implementação-de-m1-e-m2-fase-1-13112026).
- **B · Notificação** (na branch): o `sw.js` traz a janela para a frente, avisa a página (que troca de página sozinha), usa o `navigate` só
  como reserva e só para trocar o "#…" do mesmo endereço, e guarda o destino por 5 minutos (para o app que abre no início). Destinos
  iguais aos de antes (Agenda, Resumo ou Lista; D-05 em aberto); horário e frequência da notificação não mudaram.
- **C · Atualizar ao voltar** (na branch): depois de 5 minutos fora, a página aberta se atualiza pelo mesmo ↻ (`atuAtualizar`, em modo
  silencioso). Não atualiza com campo em foco, formulário alterado, captura aberta, operação em andamento, sem internet ou logo depois de
  outra atualização; uma vez por volta. Só para o dono (a casa continua igual; questão D-15).
- **D · Busca lateral (P-19)** (na branch): carrega Esportes antes de pedir os times; os times continuam na busca do dono; para a casa nada
  muda.
- **E · Robôs depois da ruleset**: investigação dos workflows e do push condicional (ver as pendências técnicas do
  [Documento 07](07-decisoes-e-pendencias.md#pendências-técnicas)). A `main` continua protegida (consulta às 02h42 UTC). Nenhum push de
  robô na `main` desde a revisão do PR #6: **ainda sem evidência**. Nada foi forçado, nenhum commit vazio, nenhum serviço pago.
  Conferido de novo às 05h48 UTC: o GitHub não disparou nenhuma execução do robô de Notícias depois da de 02h05 UTC (as rodadas
  agendadas de 03h15 em diante não rodaram), e o de Vagas não roda desde 12/11 (o próximo costuma começar entre 16h e 20h UTC).
- **Versão do site na branch**: `2026-11-13.1` (`VERSAO` em `sw.js` e `MOD_VERSAO` em `js/app.js`, juntas).
- **Testes novos**: `tests/monitor.test.mjs`, `tests/notificacao.test.mjs`, `tests/voltar_aba.test.mjs` e `tests/busca_lateral.test.mjs`.
  Os testes do P-19 e do service worker falham com o código anterior e passam com o novo (conferido).
- **Testes e site ajustados**: `tests/newsletter.test.mjs` procurava o painel antigo "Robôs de coleta"; a asserção passou a conferir o
  mesmo dado no monitor (Newsletter com fontes fora do ar e limite de 14 h), sem pular nada. `index.html` ganhou uma regra de CSS (`.monint`)
  para as linhas do monitor quebrarem em vez de cortar com reticências; conferido numa página de prova a 390 px, sem rolagem lateral.
- **Documentos**: 02 (nota datada), 05 (seção 4.3 e os atrasos do GitHub), 06 (seção 3.1, andamento da Fase 1), 07 (questão D-15 e
  linhas novas nas pendências), `docs/mapa.md` e `README.md`. Nenhum registro anterior foi apagado.
- **Fora do escopo, intocados**: SQL e migrations, Edge Functions (inclusive `garmin` e `rac-ia`), workflows e scripts dos robôs,
  `.claude/settings.json`, segredos, `ia_config` e orçamento. Nenhuma chamada paga de IA.

### 2. O que estamos fazendo

- O trabalho está na branch `claude/fase-1-confiabilidade-rac-dhwm7a`, no **PR #7** para a `main`, aguardando revisão e merge do dono.

| Entrega | Situação |
|---|---|
| Branch `claude/fase-1-confiabilidade-rac-dhwm7a` | Commit `6847746` (o trabalho) e um segundo com este registro do PR; push feito |
| PR #7 | Aberto para a `main` |
| Merge na `main` | **Não feito** (é do dono) |
| Publicação do site | **Nenhuma**: o site segue na versão `2026-11-12.9`; com o merge, o GitHub Pages publica a `2026-11-13.1` |
| SQL em produção e Edge Functions | Nenhum (a Fase 1 não precisa) |

- **A Fase 1 não está concluída.** Dependem de evidência de fora: (a) o clique na notificação no iPhone, nos 3 cenários (app aberto,
  fechado e recém-atualizado), depois da publicação; (b) um push bem-sucedido de cada robô (Notícias e Vagas) na `main` depois da ruleset.
- **Decisão do dono**: D-15 (a atualização ao voltar vale também para a casa?). Continuam em aberto D-02, D-05, D-10 e D-13; D-14 é ação do
  dono (conferência só leitura para reconciliar os documentos, item da Fase 1 não iniciado nesta execução).
- **Bloqueios**: nenhum.

### 3. O que vamos fazer

1. Depois do merge do PR da Fase 1: registrar aqui o merge e a publicação do site `2026-11-13.1` (não há SQL nem função para publicar antes).
2. **Teste no iPhone** (roteiro): com o app aberto em outra página, Sistema → Notificações → "Mandar um teste" e tocar no aviso: deve
   abrir o Sistema; repetir com o app fechado (mandar o teste e fechar o app antes de chegar); e logo depois da publicação, antes de reabrir
   o app, tocar num aviso. Na manhã seguinte, o aviso das 6h deve abrir a Agenda (ou o Resumo no domingo, ou a Lista).
3. **Robôs**: registrar o primeiro commit "Notícias atualizadas" e o primeiro "Vagas atualizadas em …" de `github-actions[bot]` na `main`
   depois da ruleset ou, se o push falhar, o erro (o monitor mostrará "falhou").
4. Conferir no celular a volta ao site (sair por 5 minutos ou mais e voltar) e o painel do monitor.
5. Só depois: reconciliar os documentos (D-14) e, com autorização do dono, a Fase 2.

## 13/11/2026 · Fase 2 — Fundação técnica

### 1. O que fizemos

- **Preparação conferida**: a `main` contém o merge do PR #7 (commit `95940e4`, 05h55 UTC). Workflows desse commit: "pages build and
  deployment" concluído com sucesso (05h55–05h56 UTC) e "Testes" (execução 147) também (05h55–05h58 UTC). A branch `claude/fase-2-fundacao-tecnica-rnfabm` foi avançada até `95940e4` (avanço rápido, nada descartado).
  Linha de base antes de mexer: Grupo 1 com 1.422 testes (0 falhas, 1 "todo"), Grupo 2 com 73/73.
- **Decisão do dono** (registrada no [Documento 07](07-decisoes-e-pendencias.md#decisões-tomadas)): a Fase 1 está encerrada para fins de
  planejamento; as validações de fora (iPhone e robôs) não bloqueiam a Fase 2.
- **Auditoria conferida contra o código atual** (não presumida): achados novos que mudaram o plano. A Alimentação usava `enviarArquivos`
  da Família sem declarar (vinha pelo Resumo); o Painel usava Saúde, MBA e Família por tabela; a seleção da Agenda dependia de `FAM`,
  `AGENDA_ICO` e `tipoInfo`, espalhados entre Família e Sistema; existe a migration 049 (posterior à auditoria), então a nova é a 050;
  6 tabelas pessoais faltavam no teste "sem login não lê".
- **Implementado na branch** (A1 a A6, detalhes no [Documento 02](02-auditoria-arquitetural.md#9-plano-gradual-de-melhoria)):
  - A1 · camada de dados `js/dados.js`: cliente único do Supabase (pedidos simultâneos recebem a mesma instância), `dadosPaginar`, `sbOk`
    com o código do erro; `RACmercado.client`, `.url` e `.chave` como apelidos; login, Lista e RAC Hoje pela camada.
  - A2 · `js/graficos.js` com os gráficos `rs*` (código idêntico); Compras e Custos de IA carregam só o kit; a Alimentação só o kit e a
    Família (que ela usa); nenhum dos quatro carrega mais o Resumo; `BRL` virou apelido de `brl`.
  - A3 · registro de rotas `js/rotas.js`: `tabs`, `DA_CASA`, `ROTA_MODS`, o menu lateral (antes HTML fixo) e o desenho de cada rota saem de
    uma tabela; a regra de CSS da casa olha `data-casa`. Menu, rotas e permissões iguais (o que a Fernanda vê não mudou).
  - A4 · contrato de fontes `js/fontes.js` + `js/fonte-agenda.js`, `js/fonte-newsletter.js`, `js/fonte-mba.js`, `js/fonte-familia.js`:
    o RAC Hoje não lê mais `NLS`, `FAM`, `mbaFin` nem `AGENDA_ICO` e não carrega as telas do Sistema e do MBA.
  - A5 · `NUCLEO.saudeInsights`, `NUCLEO.famMeds`, `NUCLEO.agendaItens` e `NUCLEO.mba*De`, puras; as telas chamam o núcleo.
  - A6 · `supabase/050_seguranca_catalogo.sql` (catálogo `seguranca_catalogo` + `seguranca_estado()` lendo dele) e a conferência
    `supabase/conferencias/050_conferir_producao.sql`; procedimento de tabela nova em `docs/seguranca.md`; a Auditoria do dono ganha a linha
    "Catálogo da auditoria" só quando a função nova existir. **Migration preparada e testada, NÃO aplicada.**
- **Testes novos**: `tests/dados.test.mjs` (5), `tests/graficos.test.mjs` (5, inclui "nenhuma dependência escondida" para todos os
  módulos), `tests/rotas.test.mjs` (4; route() de antes e de agora lado a lado em mais de 250 combinações), `tests/fontes.test.mjs` (7),
  `tests/nucleo_fase2.test.mjs` (7; centenas de cenários comparados com o código de antes, em Brasília e UTC),
  `tests/seguranca_catalogo.test.mjs` (10, 5 no PGlite). Cópias do código de antes em `tests/fixtures/fase2/`.
- **Testes ajustados** (o texto antigo virou registro ou fonte; o que cada um confere continua): rotas e menu em `alimentacao`, `central`,
  `central_compras_tela`, `compras`, `compras_loja`, `fiscal_tela`, `hoje`, `newsletter`, `painel`, `esportes`, `estrutura`,
  `mercado_alertas_push`, `central_radar_tela`; o cliente em `banco`, `central`, `hoje` e `navegador`; ambientes falsos que agora carregam as
  fontes (`hoje`, `atualizar_modulos`, `olivia_medidas`); a 050 em `banco_lote3` e `central_compras_tela`; 6 tabelas a mais em `seguranca`.
- **Versão do site na branch**: `2026-11-13.2` (`VERSAO` e `MOD_VERSAO` juntas).
- **Fora do escopo, intocados**: Central de Compras, Central Fiscal, função `garmin`, `rac-ia`, orçamento de IA, segredos, cron, workflows
  dos robôs e `.claude/settings.json`. Nenhuma chamada paga de IA, nenhum SQL em produção, nenhum deploy de função, nenhuma publicação.

### 2. O que estamos fazendo

- O trabalho está na branch `claude/fase-2-fundacao-tecnica-rnfabm`, no **PR #8** para a `main`, aguardando revisão e merge do dono.
  O resultado do CI do PR fica no próprio PR e no relatório da sessão (este registro vai no commit que dispara o CI).

| Entrega | Situação |
|---|---|
| Implementação A1 a A5 | Feita na branch, testada |
| A6 (migration 050) | Preparada e testada (PGlite); **não aplicada** em produção |
| Commits na branch | `a323fb5` (A1 a A5), `12028b2` (A6, migration 050 preparada) e `cfc4234` (documentos); um quarto com este registro do PR |
| Push da branch | Feito (autorizado pelo dono para esta fase) |
| PR para a `main` | **PR #8** aberto (autorizado pelo dono) |
| Merge na `main` | **Não feito** (é do dono) |
| Publicação do site | **Nenhuma**: o site segue na versão `2026-11-13.1`; com o merge, o GitHub Pages publica a `2026-11-13.2` |
| SQL em produção e Edge Functions | Nenhum |

- **A Fase 2 não está concluída**: falta o merge (dono) e a aplicação da 050 (dono, com autorização própria).
- **Bloqueios**: nenhum.

### 3. O que vamos fazer

1. Depois do merge: registrar aqui o merge e a publicação do site `2026-11-13.2` e conferir no celular o login, o Mercado, a Lista, o menu
   do dono e o da casa, o RAC Hoje, a Agenda, a Saúde, a Família, o Resumo, Compras e o Painel.
2. Quando o dono autorizar: aplicar `supabase/050_seguranca_catalogo.sql` no SQL Editor, rodar `supabase/conferencias/050_conferir_producao.sql`
   (tudo `true`), tirar a marca `-- status: pendente` e conferir a Auditoria no site.
3. Seguir para a Fase 3 (Design System base) e a Fase 4 (Família e Casa), que já nascem sobre o registro de rotas, as fontes e o catálogo.

## 13/11/2026 · Fase 3 — Design System (DS-0 e DS-1)

### 1. O que fizemos

- **Conferência de partida**: PR #8 mesclado (`1654395`); workflow "Testes" da `main` com sucesso (run 150) e Pages publicado. A branch da sessão estava atrás da `main`
  (sem trabalho próprio) e foi avançada por fast-forward até `1654395`.
- **Auditoria**: o [Documento 03](03-design-system.md) já continha o diagnóstico completo; foi reaproveitado, com os números-chave reconferidos no código
  (cores soltas fora de variáveis: 115; 29 itens de menu num grupo só). Não foi repetida.
- **DS-0**: tokens `--rac-*` em `index.html` (marca, estados, superfícies, espaço, raio, sombra, movimento, camadas, alvo de 44 px, tipografia), apontando para os tokens atuais.
- **DS-1**: classes `rac-*` (cartão, botão, chip, selo, estado, esqueleto, campo, lista, tabela, tipografia); página interna `#componentes` (só dono, sem menu, `js/componentes.js`); módulo no cache offline (`sw.js`).
- **Testes**: novo `tests/design_system.test.mjs` (8 testes); `tests/rotas.test.mjs` ajustado para aceitar a única rota nova (30 → 31). Versão do site na branch: `2026-11-13.3` (`VERSAO` e `MOD_VERSAO`).
- **Resultados reais**: suíte completa `bash scripts/nuvem_testes.sh` — Grupo 1: 1475 testes, 1473 ok, 0 falhas, 2 `todo`; Grupo 2 (PGlite): 73 ok, 0 falhas. `git diff --check` limpo.
  Chromium (Playwright): 4 capturas (390 e 1280 px × claro e escuro), sem rolagem lateral, menor alvo de toque 44 px, nenhum erro de console.
- **Documentação**: `docs/design-system.md` (novo), `docs/mapa.md`, Documento 03 (§8), Documento 06 (§3.3), Documento 07 (atualização), este registro.
- **Decisões**: tokens novos apontam para os atuais (nenhuma tela muda); página de componentes é rota só do dono. **Não decidido**: tema padrão (D-01), só recomendação.
- **Fora do escopo, intocados**: Central de Compras, Central Fiscal, `garmin`, `rac-ia`, segredos, cron, workflows, `.claude/settings.json`, SQL. Nenhuma IA paga, nenhuma publicação.

### 2. O que estamos fazendo

- Trabalho na branch `claude/rac-fase-3-design-system-0msm91`; commit, push e PR conforme autorizado no pedido da fase (ver o PR para os hashes). **Merge: não feito (é do dono).** Site em produção segue sem a Fase 3.
- Limitações: a verificação visual foi no Chromium da nuvem, não no iPhone; o `tests/navegador.test.mjs` roda de fato no GitHub (CI).

### 3. O que vamos fazer

1. Dono: revisar o PR, abrir `#componentes` no celular nos dois temas e, se aprovar, mesclar (a publicação é o GitHub Pages).
2. Decidir D-01 (tema padrão) com a recomendação de `docs/design-system.md`.
3. DS-2 e DS-3: tema escuro como opção, menu agrupado e piloto no RAC Hoje e no Monitor; baixar a catraca (`LINHA_DE_BASE_CORES`). DS-5 (casa) só com autorização expressa.

## 13/11/2026 · Fase 3 — Redefinição visual e piloto RAC Hoje (RAC Modern Workspace)

### 1. O que fizemos

- **Conferência de partida**: branch = cabeça do PR #9 (`385b327`), baseada na `main` atual (`1654395`), sem divergência; PR #9 aberto e limpo.
- **Decisão do dono (substitui a direção "Noite Dodger")**: **RAC Modern Workspace** (produtividade moderna + analytics minimalista + dashboard analítico); tema **claro** como padrão; fundo e azul Dodger preservados;
  escuro existente funcional. **D-01 está decidida** (a recomendação anterior de escuro como opção primeiro foi superada). O DS-1 da primeira entrega foi auditado: mantidos os nomes `rac-*`, escalas e testes; refinados tokens,
  botões, chips, campos, lista e tabela; **substituídos** o cartão com borda, a tipografia condensada nos números e a página `#componentes` (classificação completa em `docs/design-system.md`).
- **Design System**: `css/rac.css` (tokens, componentes por função, shell do dono, piloto) e `js/kit.js` (`rk*`); gráficos reaproveitam `js/graficos.js` (inalterado) com `racDica`.
- **Navegação**: menu do dono em 6 áreas e **barra inferior no celular**, ambos gerados pelo registro `js/rotas.js` (campos `area` e `curto`; a ordem do registro não mudou); item ativo com tinta azul e indicador.
- **Piloto RAC Hoje**: painel com abertura, indicadores (atenção, gasto com variação, orçamento com medidor, prontidão), prioridades com link para o módulo, gastos atual × mês passado, contexto do dia, saúde
  (série real de passos e treinos), análise da IA e pergunta lado a lado, histórico e fontes recolhidos. **Sem fonte nova, sem dado inventado**; a lógica de IA, cache e cobrança não foi alterada.
- **Casa preservada**: todo o shell novo está sob `html.logado:not(.casa)`; 20 telas da casa (5 rotas × 390 e 1280 px × claro e escuro) comparadas com a `main`: 18 idênticas byte a byte, 2 com 1 pixel de diferença (antialiasing). Central de Compras (`#mercado`) não tocada.
- **Testes** (resultado real): `bash scripts/nuvem_testes.sh` — Grupo 1: 1478 testes, 1476 ok, 0 falhas, 2 `todo`; Grupo 2 (PGlite): 73 ok, 0 falhas. `git diff --check` limpo. `tests/design_system.test.mjs` reescrito
  (catraca, 40 pares de contraste, escopo do dono, menu por área, kit, página, piloto, ES5, versões); testes legados ajustados só nos pontos que mudaram (rotas, fontes, hoje, painel, newsletter, central).
- **Chromium real** (3 larguras: 390, 768, 1280; claro e escuro; dono e casa): sem rolagem horizontal, alvos de toque ≥ 44 px, **console sem erros**; interações conferidas (barra inferior, gaveta, "mostrar todas", dica dos gráficos, recolher, link do indicador, foco por teclado).
- **Versão do site na branch**: `2026-11-13.4` (`VERSAO`, `MOD_VERSAO` e `?v=` do CSS juntas).
- **Fora do escopo, intocados**: Central de Compras, Central Fiscal, `garmin`, `rac-ia`, orçamento, segredos, cron, workflows, `.claude/settings.json`, SQL, Edge Functions. Nenhuma chamada de IA, nada publicado, sem merge.

### 2. O que estamos fazendo

- Trabalho na branch `claude/rac-fase-3-design-system-0msm91`, **PR #9** (aberto; commit desta etapa depois do `385b327`, hash no PR). **Merge: não feito (é do dono). Publicação: nenhuma**; o site em produção segue sem a Fase 3.
- Aguardando o dono: ver o resultado e aprovar o piloto no iPhone (critério da F3).
- Limitações: capturas em Chromium da nuvem com dados fictícios e o fundo de fallback (a foto vem da internet); não testado no iPhone nem com os dados reais do dono.

### 3. O que vamos fazer

1. Dono: revisar o PR #9; depois do merge e da publicação, abrir `#rachoje` e o menu no iPhone e dizer o que ajustar.
2. DS-4: migrar os demais módulos um por vez (candidatos: Agenda e Saúde, que já alimentam o painel), baixando `LINHA_DE_BASE_CORES`; o Início ainda usa a tipografia condensada antiga (convive até a migração, D-12).
3. DS-5 (telas da casa) só com autorização expressa; Fase 4 (medicamentos, encomendas, contas) alimenta o painel sem novo desenho.

## 13/11/2026 · DS-4.1 — Modernização da Agenda (RAC Modern Workspace)

### 1. O que fizemos

- **Conferência de partida** (informada pelo dono): Fase 3 concluída, PR #9 mesclado na `main` (`f75a1f1`), piloto RAC Hoje validado no iPhone, direção RAC Modern Workspace aprovada. A branch da sessão
  (`claude/agenda-modernizacao-ds4-xuijw0`) estava 17 commits atrás da `main` e sem trabalho próprio; foi avançada por fast-forward até `f75a1f1`. A branch do PR #9 não foi reutilizada.
- **Página Agenda (`#agenda`) refeita no Design System**, só a tela, em módulo novo `js/agenda.js` (depende de `sistema`, `kit` e `graficos`): abertura azul com uma frase só com contagens reais; 4 indicadores
  (Atrasados, Hoje, Próximos 7 dias, Até 30 dias); **Próxima melhor ação** (destaque com ações rápidas e linhas secundárias); filtro por área; lista agrupada com marca de prioridade e "quando" em palavra, cor e marca;
  **Próximos 14 dias** (uma célula por dia, com data, dia da semana e quantidade); **Por área** (barras do kit); formulário de novo lembrete. Reaproveita o esqueleto `.rh-*` do piloto e o kit; só o que é da Agenda
  entrou numa seção nova do CSS (`.ag-*`, sem cor escrita). Guia: [`docs/agenda.md`](../agenda.md).
- **Regras no núcleo** (`NUCLEO.agd*`, funções puras): grupos, "quando", indicadores, frase, série de dias, áreas, filtro e peso da linha. Os critérios dos 6 grupos são os de antes (o teste copia os antigos e compara em todas as bordas de data).
- **Regras e comportamentos preservados**: leitura só por `agendaColetarLeitura`; régua `proximasSelecao`; ações rápidas `proximaAcao` (mesmos caminhos de gravação); "sem retorno" não é atraso; leitura parcial/falha dizem a verdade
  (falha total **não** mostra indicadores zerados); formulário grava em `PESSOAL.lembretes` como sempre. Melhorias pequenas de apresentação, sem mudar regra: botões da linha desligados após o toque (toque duplo não adia duas vezes),
  link de fora só http/https, aviso quando o filtro não deixa nada. O Início continua com os cartões antigos "Próxima melhor ação" e "Agenda" (`js/sistema.js` sem mudança nessas funções; D-12 em aberto).
- **Isolamento de `js/sistema.js`**: a única mudança é a saída de `renderAgenda` (para `js/agenda.js`) e dois comentários. Backup, Busca, Monitor, IA, página Sistema, régua, ações rápidas e cartões do Início ficaram como estavam.
- **Registro**: rota `agenda` com `mods:["agenda"]`, `MOD_DEPS.agenda`, módulo no cache offline (`sw.js`). Versão do site na branch: `2026-11-13.5` (`VERSAO`, `MOD_VERSAO` e `?v=` do CSS juntas).
- **Testes** (resultado real): `bash scripts/nuvem_testes.sh` — Grupo 1: 1493 testes, 1491 ok, 0 falhas, 2 `todo` (eram 1478 antes: +5 do núcleo e +10 da tela); Grupo 2 (PGlite): 73 ok, 0 falhas. `git diff --check` limpo.
  Novo `tests/agenda_tela.test.mjs` (10 testes, a tela de verdade num ambiente falso) e 5 testes `agd*` em `tests/nucleo.test.mjs`; ajustados só nos pontos que mudaram: marcadores de `tests/hoje.test.mjs`, equivalência de módulos por rota em `tests/rotas.test.mjs`
  (a única mudança aceita é a Agenda) e ES5/nomes/cache em `tests/design_system.test.mjs`. Áreas compartilhadas rodadas à parte: hoje 96, monitor 15, busca_lateral 5, seguranca 59, central 12, atualizar_modulos 16, painel 5, estrutura 7, rotas 4, fontes 7, planejamento 6, todas sem falha.
- **Chromium real** (Playwright, 390, 768 e 1280 px × claro e escuro, Supabase falso com dados fictícios): sem rolagem horizontal; 49 alvos de toque na página e **nenhum abaixo de 44 px**; console sem erros;
  interações conferidas (filtro, dica do dia, atalho do formulário, adicionar lembrete, Feito, Adiar 3 dias, link para o módulo, botão ↻ mantendo filtro e o texto digitado, foco por teclado). Início, Busca e Sistema abrem normalmente.
- **Casa (Fernanda)**: 44 telas (11 rotas × 390 e 1280 px × claro e escuro) comparadas com a `main`: **44 idênticas byte a byte**, sem erro de console. A Agenda não existe para a casa.
- **Áreas do dono que compartilham código** (Início, RAC Hoje, Sistema, Busca, Saúde, Painel, Carreira, Segurança, Resumo, Componentes × 390 e 1280 px × claro e escuro): 30 de 40 idênticas byte a byte; as 10 restantes diferem **no mesmo grau em que a própria `main` difere dela mesma**
  entre duas capturas (relógio ao vivo no Início e antialiasing de 1 px em contadores do menu; ex.: Início 1280 claro 17.477 px de ruído contra 17.480 antes × depois), sem diferença visível.
- **Fora do escopo, intocados**: função `garmin`, `rac-ia`, Edge Functions, SQL, secrets, cron, workflows, `.claude/settings.json`, Central de Compras. Nenhuma chamada paga de IA, nenhum SQL, nada publicado.

### 2. O que estamos fazendo

- Trabalho na branch `claude/agenda-modernizacao-ds4-xuijw0`; commit `01eee35`, push e **PR #10** para a `main`, conforme autorizado pelo dono no pedido da DS-4.1 (o resultado do CI fica no próprio PR). **Merge: não feito (é do dono). Publicação: nenhuma.**
- **A DS-4.1 não está concluída**: falta o dono ver a Agenda no iPhone e mesclar o PR.
- Limitações: capturas no Chromium da nuvem com dados fictícios e fundo de reserva (a foto vem da internet); não testado no iPhone nem com os dados reais do dono; a comparação da Casa usou poucos dados fictícios (várias telas apareceram no estado vazio).

### 3. O que vamos fazer

1. Dono: abrir a Agenda no iPhone (claro e escuro), dizer o que ajustar e, se aprovar, mesclar o PR (a publicação é o GitHub Pages).
2. Depois: **Saúde** (próxima área da DS-4; não iniciada), um módulo por vez; migrar o Início só com a decisão D-12; baixar a catraca de cores quando o CSS antigo sair de uso.

## 13/11/2026 · DS-4.2A — Auditoria da Saúde e do potencial de Inteligência Garmin

### 1. O que fizemos

- **Conferência de partida**: a DS-4.1 (Agenda) está na `main` (PR #10, `81c9999`); a árvore da branch da sessão é idêntica à do `origin/main` (`git diff` vazio), então nada foi refeito.
- **Auditoria somente leitura** da tela Saúde (`js/saude.js`), das regras no núcleo, da função `garmin` (`supabase/functions/garmin/index.ts`), da migration `007`, do cron da rotina, dos leitores do banco do relógio (Saúde, RAC Hoje, Painel, Resumo, Sistema, Carreira e o servidor), dos testes e dos documentos de planejamento.
- **Relatório técnico** [`09-auditoria-saude-garmin.md`](09-auditoria-saude-garmin.md): arquitetura atual, inventário real das métricas gravadas (e do que **não** é coletado), origem e limites dos dados, classificação do potencial de inteligência (A a E), 12 análises determinísticas (S1–S12), oportunidades e limites de IA, requisitos de privacidade, proposta de navegação (hub com 8 abas), lacunas e riscos (L1–L16), roadmap S0–S8 e critérios de aceitação. Cada conclusão marcada como fato confirmado, hipótese ou oportunidade futura.
- **Principais achados (fatos)**: 6 leitores diferentes do banco do relógio, nenhum pelo contrato de fontes; `idadeFitness` só existe no dia mais recente (sem histórico); VO₂ máx é gravado por treino e **nunca exibido**; musculação guarda só totais de séries e repetições (exercício, carga e rota só sob demanda, não guardados); sem série intradiária (FC, estresse, Body Battery); a limpeza de dados anteriores a 01/11/2025 roda dentro de uma leitura; `js/saude.js` não tem teste de tela e a tradução Garmin → banco não tem teste.
- **Documentos atualizados**: `docs/planejamento/06-roadmap.md` (seção 3.5), `docs/planejamento/08-frentes-funcionais.md` (nota em "Garmin avançado"), `docs/mapa.md` (linha da Saúde e andamento da DS-4.2). Histórico: só este registro foi acrescentado.
- **Validação (leitura apenas)**: `node --test tests/planejamento.test.mjs` e `git diff --check`; resultado no relatório final da sessão. **Nenhum arquivo funcional (JS, CSS, HTML, `sw.js`, SQL, funções, workflows, `.claude/settings.json`) foi alterado.**
- **Não feito (por regra desta etapa)**: nenhuma consulta ao banco de produção ou à Garmin, nenhuma sincronização, nenhum SQL, nenhuma chamada de IA, nenhuma chamada externa nova, nenhum commit, push, PR ou merge.

### 2. O que estamos fazendo

- Aguardando a revisão do dono sobre o Documento 09. **A DS-4.2B (implementação) não começou.** Alterações desta etapa estão só na árvore local (não commitadas).
- Limitação principal: sem acesso a dados reais, a presença de cada campo nas linhas do banco é **hipótese**; a conferência de leitura da seção 3.4 do Documento 09 fecha essa lacuna.

### 3. O que vamos fazer

1. Dono: ler o Documento 09, decidir D-S1 a D-S12 (seção 13) e, se quiser, rodar a conferência de cobertura (SQL só de leitura).
2. Com o escopo aprovado e a autorização de commit/push dada no chat: S1 (fundação: regras no núcleo, fonte "saude", testes de tela), depois S2 (Visão geral, Recuperação e Sono no Design System), um lote por vez.
3. Mudanças na função `garmin`, SQL, mapas/trajetos e IA da Saúde só com autorização expressa e na ordem SQL → função → site.

## 13/11/2026 · DS-4.2A (complemento) — Marco temporal de propriedade do Garmin

### 1. O que fizemos

- **Investigação somente leitura** para substituir o corte provisório por um marco de propriedade (primeiro login/configuração do relógio comprado usado). Resultado registrado na seção 15 do [Documento 09](09-auditoria-saude-garmin.md); as seções anteriores ficaram intactas.
- **Conclusão: não há evidência confiável da data do primeiro login no repositório.** A única data é a constante `GARMIN_DESDE = 2025-11-01` (dia 1º de um mês, sem registro de origem). O clone Git é raso e só tem commits de 09/11/2026 em diante, então não dá para datar a constante. A função `garmin` e a migration não gravam nenhuma data de configuração do relógio. **A data não foi inventada; foi pedida ao dono.**
- **Achado:** não existe filtro geográfico no código; o filtro é por data. Pior: o corte atual **apaga** dados anteriores (a função apaga treinos antigos a cada rotina diária e o site apaga dias e treinos antigos ao abrir a Saúde; a função também nem grava treinos anteriores ao corte). Isso contradiz a regra "preservar tudo"; para cumpri-la, a exclusão precisa sair do site e da função (função: autorização expressa).
- **Diferenciados** os quatro eventos (primeiro login, primeira sincronização, primeira atividade, primeiro registro recebido pelo RAC); só o primeiro login serve de marco. Definida a classificação por data do registro (dias e treinos independentes), o tratamento do dia do marco ("revisar", padrão conservador), do dado tardio com data antiga e das exceções para revisão manual; proposta de estrutura auditável (registro em `pessoal`, função pura no núcleo, grupos `meus`/`legado`/`revisar`, revisões só de acréscimo).
- **Validação (leitura apenas):** testes de planejamento e `git diff --check`; nenhum arquivo funcional, banco, função, sincronização ou interface alterado. Nada commitado.

### 2. O que estamos fazendo

- Aguardando as respostas M1 a M8 do dono (seção 15.9). **Nada de implementação.** A regra provisória em vigor continua a do código (corte em 01/11/2025), sem alteração.
- Dependências: data do marco (M1) e a conta Garmin (M2) decidem a regra; qualquer mudança na função `garmin` depende de autorização expressa.

### 3. O que vamos fazer

1. Dono: responder M1 a M4 (no mínimo) e decidir M5 e M6; opcionalmente, rodar as consultas da 15.8.
2. Com o marco confirmado: etapa 1 (só site e núcleo): classificar na leitura e parar de apagar no site; teste de que nada é excluído.
3. Depois, com autorização expressa: retirar a exclusão e o filtro da função `garmin`, publicar a função antes do site e sincronizar de novo para recuperar o legado descartado.

## 13/11/2026 · DS-4.2A (decisão definitiva) — Marco de propriedade do Garmin em 01/01/2026

### 1. O que fizemos

- **Registradas as decisões do dono** (seção 16 do [Documento 09](09-auditoria-saude-garmin.md)): marco de propriedade **01/01/2026, inclusive**; M1 primeiro login em 01/01/2026; M2 conta Garmin Connect pessoal, criada pelo dono; M3 relógio restaurado de fábrica antes do primeiro login; M4 nenhum critério geográfico, regra só temporal. Anterior ao marco = `legado`; a partir dele = `meus`; vale a **data do evento**, não a do recebimento; o dia 01/01/2026 é do dono e **não** vai para revisão; originais preservados e classificação sem apagar nem modificar nada. As atividades antigas que continuam no Garmin Connect não entram na decisão. Substitui, onde diferente, as recomendações provisórias da seção 15 (dia do marco em "revisar" e corte em 01/11/2025).
- **Mapeados os nove pontos de `GARMIN_DESDE` em quatro arquivos** (`js/saude.js` 3, `js/painel.js` 2, `js/resumo.js` 1, função `garmin` 3) com a mudança de cada um, e os leitores que **não** usam a constante e hoje recebem tudo (RAC Hoje, Sistema, Carreira); backup e Monitor ficam sem filtro de propósito.
- **Prioridade 1 planejada**: remover os dois descartes (exclusão ao abrir a Saúde e exclusão/filtro de gravação na função), sempre com a classificação entrando junto ou antes; a etapa do site não depende da função.
- **Plano de recuperação** (R0 a R4): inventário por leitura, backups, medição na Garmin sem gravar, preenchimento por janelas autorizadas e relatório do que não voltou, sem presumir sucesso. Todo o descartado é anterior a 01/11/2025 e portanto legado também pelo marco novo: não há perda de dado do dono.
- **Sequência de implementação e testes** (fases M0 a M5), com os testes de borda do marco, o teste de guarda "nunca excluir" e as autorizações exigidas.
- **Validação (leitura apenas)**: testes de planejamento e `git diff --check`. Nenhum arquivo funcional, banco, função, sincronização, interface ou dado foi alterado. Sem commit, push ou PR.

### 2. O que estamos fazendo

- Aguardando a **autorização específica para implementar** (e até qual fase: M1 e M2 apenas, ou também M3 e M4). **Nada foi implementado.** O código continua com o corte de 01/11/2025 e com os dois descartes ativos até a implementação.
- Efeito a avisar quando implementar: novembro e dezembro de 2025 passam a legado (saem das tendências, do Painel e do Resumo; continuam no banco e no backup).

### 3. O que vamos fazer

1. Dono: autorizar a implementação (M1 e M2, primeiro) e, se quiser, rodar o R0 (contagens por mês e lista de backups).
2. M1 (núcleo) e M2 (site: leitura classificada, fim da exclusão, nove pontos e leitores), com testes de borda, teste de guarda e comparação da Casa.
3. M3 (função sem exclusão nem filtro) e M4 (recuperação) só com autorização expressa e na ordem: função publicada pelo dono antes do site, quando o site depender dela.

## 13/11/2026 · DS-4.2 (execução) — Marco de propriedade do Garmin: implementação, testes e o que ficou pendente

### 1. O que fizemos

- **Autorização geral do dono** para executar M1 a M5. Branch da sessão atualizada com a `main` por **merge** (sem reescrever histórico nem force push); as alterações locais de documentação foram preservadas e incorporadas.
- **M1** (`nucleo.js`): `NUCLEO.SAU_MARCO` (01/01/2026, inclusivo, origem registrada) e `NUCLEO.sauClassificar` (função pura; `meus`/`legado`; a data do evento decide; devolve as mesmas linhas sem alterá-las).
- **M2** (site): removidos os nove usos de `GARMIN_DESDE` e **a exclusão que a Saúde fazia ao abrir**; Saúde, RAC Hoje, Sistema (prontidão e busca) e Carreira passam pela classificação; Painel e Resumo usam o marco. Backup e Monitor sem filtro, de propósito. Versão do site na branch: `2026-11-13.6` (`VERSAO`, `MOD_VERSAO` e `?v=` do CSS juntas).
- **M3** (código da função `garmin`): sem corte por data e sem `delete` das tabelas do relógio; modos opcionais `somenteNovos` (nunca sobrescreve) e `apenasContar` (não grava); janelas `desde`/`ate`.
- **M4** (ferramenta): painel "Histórico anterior à posse" na Saúde (só o dono): conta o legado guardado, mede e recupera por janelas, com relatório por mês; **trava** que só deixa rodar se a função publicada responder no formato novo (a antiga gravaria por cima).
- **M5**: `tests/saude_marco.test.mjs` (16 testes: bordas do marco, guarda permanente contra exclusões, a função real contra banco de mentira, trava de versão); documentos atualizados (Documento 09 seções 16 e 17, mapa, roadmap, `docs/painel.md`, Documento 05).
- **Verificação em Chromium real** (390 e 1280 px, claro e escuro, dados inventados): só dados de 01/01/2026 em diante nas análises, 01/01 incluído; nenhuma gravação nem exclusão ao abrir; medição sem gravar; recuperação só com `somenteNovos`; sem erro de console nem rolagem horizontal. Bug achado e corrigido: o relatório sumia ao redesenhar.
- **Sem migration, sem SQL, sem mudança de cron, workflow, secret, `rac-ia` ou outras integrações.**
- **Git**: commit `7972a64` na branch `claude/agenda-modernizacao-ds4-xuijw0`, push e **PR #11** para a `main` (merge só depois do CI verde; o resultado fica no próprio PR).

### 2. O que estamos fazendo

- **Bloqueios reais deste ambiente** (não contornados): sem credencial do Supabase e com CLI/`psql`/API de gerenciamento negados pelo `.claude/settings.json`, **a função `garmin` não foi publicada**; a rede não alcança a Garmin, então **a medição e a recuperação não foram executadas** e **não há contagens reais** de registros preservados e recuperados; o site publicado não é acessível daqui, então a versão em produção **não foi aberta e conferida**.
- Até o dono publicar a função, a versão antiga continua apagando treinos anteriores a 01/11/2025 a cada rotina (legado, sem efeito nas análises).

### 3. O que vamos fazer

1. Dono: publicar a função (Edge Functions → garmin → Code → Deploy), exportar um backup, abrir Saúde → "Histórico anterior à posse", **medir**, **recuperar** e **medir de novo** (seção 17.4 do Documento 09); então registrar aqui as contagens reais.
2. Depois, se o dono quiser: redesenho da Saúde no Design System e os sinais (S2 a S5 da seção 11), que **não** fazem parte desta entrega.


## 13/11/2026 · Encerramento da DS-4.2 em produção

### 1. O que fizemos

- **Encerramento funcional da DS-4.2**, a pedido do dono. O backfill do histórico anterior a 01/11/2025 foi considerado opcional e não bloqueia mais a conclusão nem a continuidade do desenvolvimento do site.
- **CI e publicação do site conferidos:** CI da `main` (execução `43438657518`) e GitHub Pages (execução `43438657212`) concluídos com sucesso; versão `2026-11-13.6`.
- **Edge Function `garmin` publicada em produção:** versão 13, ativa. Deploy incluiu `index.ts` e `alertas_preco.ts`; manteve `verify_jwt: false`. O código publicado não possui mais o corte `GARMIN_DESDE` nem exclusões em `garmin_dia`/`garmin_ativ`.
- **Conferência somente leitura do banco de produção:** `garmin_dia` = 314 (19 legados, 295 do dono); `garmin_ativ` = 952 (0 legados, 952 do dono). Os 19 dias legados são 5 de novembro/2025 e 14 de dezembro/2025. Atividades existentes vão de 24/01/2026 a 13/11/2026.
- **Backup disponível:** cofre privado contém backup de 08/11/2026, com `verificado: true` no log da rotina. Nenhuma recuperação ou nova exportação manual foi realizada nesta sessão.
- **Limite conhecido:** o log da rotina registra HTTP 504 da Garmin ao pedir token em 12 e 13/11. O dono preferiu não executar a medição ou recuperação agora. Não foram inventadas contagens do período anterior a 01/11/2025.
- Nenhuma migration ou alteração SQL foi necessária. PR #11 permanece como entrega de código mergeada (`b893d34`); CI e Pages confirmados acima.

### 2. O que estamos fazendo

- **DS-4.2 está encerrada** no escopo aprovado: propriedade temporal, classificação em todos os leitores, fim dos descartes, função publicada e painel de backfill disponível.
- A recuperação do legado anterior a 01/11/2025 permanece **opcional, adiada e fora do caminho crítico**. O dono poderá solicitá-la caso sinta falta de algum registro; não pedir que use o relógio por um dia ou faça uma atividade para concluir este tópico.
- O redesenho visual da Saúde no Design System (S2–S5) ainda não foi iniciado.

### 3. O que vamos fazer

1. Seguir com o desenvolvimento do RAC sem aguardar backfill Garmin.
2. Próxima evolução possível da DS-4: redesenho da Saúde no RAC Modern Workspace (S2–S5), com escopo e critérios próprios; depois, seguir para os demais módulos por área conforme prioridade do dono.
3. Só reabrir a recuperação histórica se o dono solicitar.


## 13/11/2026 · DS-4.3 · modernização da Saúde (S1–S5)

### 1. O que fizemos

- **Implementado e testado** na branch `claude/saude-modernizacao-s2-s5` (a partir da branch da PR #12, sem alterá-la): fonte única `js/fonte-saude.js`; regras `sau*` no núcleo; hub `js/saude-hub.js` com Visão geral, Recuperação, Sono, Atividades, Condicionamento, Tendências e Inteligência; sinais S1–S4 e S12 com histerese; S5, S6, S8, S9, S10 e S11; preferências (metas, ocultar valores, esconder local) em `PESSOAL.saudePrefs`.
- Leitores consolidados (RAC Hoje, Sistema, Carreira; Painel e Resumo por `saudeLer`) com regressão contra os leitores de antes. Tela da Fernanda comparada com a `main` em 390 e 1280 px, claro e escuro: idêntica.
- Testes novos: `tests/saude_regras.test.mjs`, `tests/fonte_saude.test.mjs`, `tests/saude_tela.test.mjs`; testes existentes ajustados só onde codificavam a estrutura antiga (rotas, deps do RAC Hoje, leitores). Chromium 390/768/1280, claro e escuro: sem rolagem horizontal, alvos de 44 px, sem erro de console.
- Versão do site `2026-11-13.7` (`sw.js`, `MOD_VERSAO`, CSS). Nada de SQL, Edge Function, secrets, cron ou produção.
- Commit, envio e PR: ver o item 2 (registrados só depois de feitos).

### 2. O que estamos fazendo

- Aguardando revisão do dono. **Não mesclado, não publicado.** A PR #12 segue aberta e sem alteração.

### 3. O que vamos fazer

1. Dono revisa a PR, mescla se aprovar; o GitHub Pages publica o site (nenhum SQL nem função a publicar).
2. Fora do escopo, para decisão futura: mapas e trajetos (S7), IA de Saúde (S8), coleta extra da Garmin (S6).


## 13/11/2026 · RAC Inbox — prioridade aprovada após Saúde

### 1. O que fizemos

- O dono aprovou que, depois da conclusão da modernização da Saúde S1–S5, a próxima grande frente será o **RAC Inbox**, com prioridade máxima do desenvolvimento seguinte.
- Objetivo confirmado: transformar o RAC no cliente principal de e-mail, com capacidade de substituir o Spark no uso diário — não apenas agregar mensagens ou abrir links de outras caixas.
- Escopo planejado: Gmail, Outlook/Hotmail/Live e iCloud; caixa unificada; leitura, envio, resposta, encaminhamento, rascunhos, anexos, busca, organização de pastas, arquivamento, spam, lixeira, filtros e regras; IA e integração com os módulos RAC.
- A aceitação de limitações pontuais do iCloud foi aprovada, desde que sejam pequenas, comprovadas e alinhadas. Receber, enviar e responder são essenciais para a substituição.
- Criado o [Documento 10 · RAC Inbox](10-rac-inbox.md), que especifica visão de produto, conectores, arquitetura, segurança, fases I0–I6 e critérios para desinstalar o Spark.
- Risco técnico registrado: a viabilidade de SMTP iCloud na infraestrutura Supabase precisa ser testada; não presumir que a porta documentada pela Apple esteja acessível pelo runtime escolhido.

### 2. O que estamos fazendo

- A Saúde S1–S5 já foi implementada e está em revisão na **PR #13**, branch `claude/saude-modernizacao-s2-s5`, head `97ac1a2434573e3f4cb500bd7aa8ab267c6ecf52`. No momento deste registro, o CI do commit estava em andamento; merge e publicação ainda não ocorreram.
- O RAC Inbox está **planejado, não implementado**. Nenhuma conta foi conectada, nenhum segredo foi criado, nenhuma migration foi aplicada e nenhum serviço foi publicado.
- Esta documentação está em uma branch/PR separada, empilhada sobre a branch da Saúde para não misturar o escopo do Inbox com a revisão da PR #13.
- A PR #13 inclui os quatro commits documentais da antiga PR #12. A PR #12 permanece aberta por enquanto; depois que a PR #13 for aprovada e mesclada, conferir e encerrar a PR #12 como incorporada/supersedida, sem criar um segundo merge dos mesmos documentos.

### 3. O que vamos fazer

1. Revisar o CI e a PR #13; concluir Saúde S1–S5 por merge e publicação.
2. Depois, integrar este planejamento à `main` e iniciar RAC Inbox pela fase I0: prova de viabilidade de OAuth/Gmail API, Microsoft Graph, IMAP iCloud e SMTP iCloud na infraestrutura pretendida.
3. Fechar a arquitetura com base nos testes reais; depois desenvolver fundação multicon­ta, cliente de e-mail, administração/filtros, inteligência e ecossistema RAC.
4. Manter o Spark como contingência até todos os critérios da seção 8 do Documento 10 estarem validados em uso real.

## 13/11/2026 · Atualização — merge da Saúde e preparação do RAC Inbox

### 1. O que fizemos

- **DS-4.3 Saúde S1–S5 mesclada na `main` pela PR #13**, usando squash. Commit resultante: `e77c5e8e1e163f60ae1f93e8cfe35f6587860cfd`.
- CI da PR #13 conferido no head `97ac1a2434573e3f4cb500bd7aa8ab267c6ecf52`: workflow `Testes` concluído com sucesso; 1 job aprovado. A suíte, validação Chromium e comparação da Casa estão detalhadas na PR.
- A PR #13 incorporou os quatro commits documentais que estavam na PR #12. A PR #12 permanece aberta, mas seu conteúdo já está na `main`; ela será encerrada como supersedida, sem segundo merge.
- A documentação do RAC Inbox foi reconstruída em uma branch nova diretamente a partir da `main` pós-merge, para evitar que a PR documental carregue novamente o histórico inteiro da Saúde.

### 2. O que estamos fazendo

- Saúde S1–S5: implementada, testada e integrada à `main`. A confirmação da execução do GitHub Pages após o merge ainda está em verificação.
- RAC Inbox: planejamento apenas. O Documento 10 descreve as fases I0–I6; nenhuma implementação, conta conectada, credencial, migration ou serviço publicado.
- A PR documental do RAC Inbox deve conter somente o planejamento e suas referências, sem reapresentar código ou commits da Saúde.

### 3. O que vamos fazer

1. Validar CI e publicação do GitHub Pages após o merge da PR #13.
2. Encerrar a PR #12 como supersedida, pois os quatro commits documentais foram incorporados pela PR #13.
3. Revisar e integrar a PR documental do RAC Inbox; então iniciar a fase I0, com provas de viabilidade por provedor antes de definir a arquitetura.

## 13/11/2026 · Confirmação da publicação e encerramento das PRs anteriores

### 1. O que fizemos

- GitHub Actions da `main` após o merge da PR #13: workflow **Testes** concluído com sucesso (execução `43451157429`).
- GitHub Pages após o merge da PR #13: **build and deployment concluído com sucesso** (execução `43451156616`). A versão publicada no `sw.js` da `main` é `2026-11-13.7`.
- A PR #12 foi encerrada sem merge separado; seus quatro commits documentais já estão incorporados à `main` pelo merge da PR #13.
- A PR #14 empilhada foi encerrada como substituída por uma branch documental limpa, criada diretamente a partir da `main` pós-merge.

### 2. O que estamos fazendo

- A PR #16 está aberta sobre a `main`, com alterações restritas a cinco arquivos de documentação.
- O primeiro CI da PR #16 falhou em dois testes de consistência documental: referência a arquivo futuro ainda inexistente e cabeçalhos não padronizados no histórico. As correções foram aplicadas na própria branch; a nova execução do CI deverá confirmar o resultado.

### 3. O que vamos fazer

1. Conferir a nova execução completa do CI da PR #16.
2. Com o CI aprovado, revisar e integrar o planejamento do RAC Inbox à `main`.
3. Iniciar a fase I0 somente depois de o planejamento estar integrado: provas técnicas dos conectores e infraestrutura antes de fechar a arquitetura.

## 13/11/2026 · RAC Inbox — primeira auditoria da Fase I0

### 1. O que fizemos

- CI da versão anterior da PR #16, commit `de49360`, concluiu com sucesso nos dois grupos de testes (execução `43455078492`). A PR #16 segue aberta; nenhuma alteração foi integrada à `main` nesta etapa.
- Auditoria somente leitura do código atual: cartão de e-mail em `js/app.js` usa Google Identity Services e `gmail.readonly` no navegador, com token curto em `localStorage`; a importação Gmail da Central de Compras em `js/compras.js` usa o mesmo escopo, mantém o token em memória, confere a conta e exige confirmação antes de gravar pedidos.
- Revisão das documentações oficiais Gmail API, Google OAuth, Microsoft Graph, Apple iCloud Mail e Supabase Edge Functions. A matriz e as limitações estão no Documento 10, seção 12.
- Achado de produto importante: o registro atual em `docs/compras.md` informa o OAuth Google como Externo/em teste. Se o Console ainda estiver assim, o projeto fica limitado a 100 test users e refresh tokens Gmail expiram em sete dias; confirmar o estado real antes da arquitetura.
- Achado de infraestrutura: Apple documenta SMTP iCloud na porta 587; Supabase Edge Functions bloqueia saída nessa porta. O envio iCloud precisa de runtime separado ou outra solução validada. IMAP 993 ainda precisa de teste real.
- Atualizados Documento 10, Documento 05, roadmap e este histórico para registrar os achados e o que continua pendente.

### 2. O que estamos fazendo

- I0 avançou na auditoria documental e no inventário do código; **nenhuma prova de conceito autenticada foi executada**. Não conectamos contas reais, não obtivemos tokens, não criamos senhas específicas de app, não alteramos Secrets, banco, Edge Functions, GitHub Actions ou produção.
- As capacidades documentadas do Gmail, Graph e iCloud estão mapeadas, mas ainda precisam ser confirmadas com testes por provedor no ambiente escolhido.
- O RAC Inbox permanece sem implementação. Nenhuma mensagem ou anexo está sendo copiado para o Supabase ou enviado à IA.

### 3. O que vamos fazer

1. Confirmar no Console Google se o consentimento OAuth segue Externo/em teste e determinar escopos/revisão necessários para o uso pretendido.
2. Definir um ambiente de teste controlado para OAuth Gmail e Microsoft Graph, com contas de teste e permissões delegadas mínimas.
3. Selecionar um runtime com saída TCP e provar IMAP 993 + SMTP 587 do iCloud, sem inserir senhas no navegador ou no chat.
4. Comparar custos e operação do worker iCloud; só então fechar arquitetura e propor I1. Não aplicar migrations nem conectar contas pessoais de produção nesta fase.

## 13/11/2026 · RAC Inbox — armazenamento de credenciais e candidatos de infraestrutura

### 1. O que fizemos

- Consulta somente leitura à implantação Supabase RAC: quatro Edge Functions ativas (`garmin` v13, `rac-ia` v11, `rac-newsletter` v3 e `radar` v6); nenhuma função de Inbox/e-mail.
- Consulta somente leitura às extensões confirmou `supabase_vault` 0.3.1 instalado. O Vault cifra segredos em disco e expõe uma view descriptografada; é candidato para refresh tokens e senha específica iCloud, após revisar as permissões da view.
- Revisada a estrutura de `rac_segredos`: tabela privada do servidor, sem privilégios para o navegador, atualmente usada para chaves VAPID. Não foi lido nenhum valor e não se decidiu reutilizá-la para e-mail.
- Comparadas opções para o conector iCloud: Cloudflare Workers Paid (mínimo US$ 5/mês; TCP de saída e STARTTLS, porta 25 bloqueada; Cron de minuto em minuto, com limites de execução) e Railway Pro (US$ 20/mês de assinatura-base, SMTP de saída habilitado). Cloudflare é a primeira candidata de POC por custo; Railway fica como alternativa para worker convencional.

### 2. O que estamos fazendo

- A auditoria documental e de metadados de infraestrutura está concluída. Nenhum plano externo foi contratado, nenhum Worker foi criado, nenhuma migration/secret/Edge Function foi alterada e nenhuma conta de e-mail foi conectada.
- O modelo de armazenamento seguro ainda exige validar as permissões de `vault.decrypted_secrets`, o acesso estritamente pelo servidor e o isolamento por usuário/conta.
- A PR #16 continua aberta e sem merge; esta atualização amplia apenas a documentação da I0.

### 3. O que vamos fazer

1. Validar permissões do Vault sem selecionar nem expor valores secretos; definir a convenção de identificação e rotação por provedor/conta.
2. Fazer POC de conectividade Cloudflare Workers para Apple IMAP 993 e SMTP 587/STARTTLS, primeiro sem credenciais. Comparar *polling* de um minuto com requisitos de sincronização e notificações.
3. Só depois de uma POC aprovada pelo dono, decidir a contratação do plano mínimo e testar autenticação com conta de teste, nunca com senha no chat.
4. Manter Gmail e Microsoft Graph como conectores HTTPS no backend; provar OAuth/PKCE, escopos e renovação em contas controladas antes de I1.

## 13/11/2026 · RAC Inbox — revisão dos privilégios do Vault

### 1. O que fizemos

- Conferência somente de metadados das permissões do Supabase Vault: `vault.decrypted_secrets` tem SELECT para `postgres` e `service_role`; a tabela `vault.secrets` tem SELECT/DELETE para os mesmos papéis; `vault.create_secret()` e `vault.update_secret()` têm EXECUTE para os mesmos papéis. Não há grants observados para `anon`/ `authenticated`.
- Nenhum segredo, valor descriptografado ou conteúdo de e-mail foi consultado. Nenhuma permissão foi alterada.
- Registrada a proposta de arquitetura em que a Edge Function Supabase controla autenticação e acesso ao Vault e o Worker Cloudflare atua como ponte TCP autenticada, sem receber `service_role` e sem persistir credenciais.

### 2. O que estamos fazendo

- Essa fronteira é requisito da POC, não implementação. A assinatura/HMAC deverá ter validade curta, autorização por conta/provedor, proteção contra replay e logs sem credenciais nem corpos de e-mail.
- O CI da PR #16 ainda está executando para o commit documental anterior; a nova atualização da I0 vai gerar uma nova execução.

### 3. O que vamos fazer

1. Validar o contrato HTTPS assinado entre Edge Function e Worker, sem credenciais reais e sem chave `service_role` no Worker.
2. Fazer a prova de conectividade TCP no runtime Cloudflare; depois, testar autenticação somente com uma conta iCloud de teste e autorização específica.
3. Revisar permissões, retenção, escopo de logs e comportamento de revogação antes de qualquer conta pessoal.

## 13/11/2026 · RAC Inbox — refinamento de escopos e runtime após validação oficial

### 1. O que fizemos

- Refinada a matriz OAuth do Gmail: `gmail.send` é sensível; `gmail.modify` e `gmail.settings.basic` são restritos. A avaliação independente de segurança é exigida quando dados de escopos restritos são armazenados ou transmitidos em servidores, ressalvadas as exceções oficiais.
- Refinada a matriz Microsoft Graph: listar regras da Inbox pede `MailboxSettings.Read`; criar/alterar regras pede `MailboxSettings.ReadWrite`; `Mail.Send` é separado de `Mail.ReadWrite`. A documentação lista permissões delegadas também para contas pessoais Microsoft.
- Corrigida a descrição dos limites de Cloudflare Workers Paid: até 15 minutos de tempo total em Cron, até 5 minutos de CPU no plano pago e seis conexões TCP de saída simultâneas por requisição. STARTTLS suportado; apenas a porta 25 aparece como bloqueada na documentação de TCP sockets.
- Atualizadas referências e comparação de custo: Cloudflare Workers Paid tem mínimo de US$ 5/mês com franquias e cobrança de excedentes; Railway Pro tem US$ 20/mês com crédito equivalente e habilita SMTP. A conectividade real para o SMTP Apple na porta 587 permanece pendente.

### 2. O que estamos fazendo

- A arquitetura do worker iCloud permanece provisória. Cloudflare é o primeiro candidato por custo e capacidade TCP documentada, não uma escolha final. Railway continua como alternativa se o modelo Cloudflare não suportar a sincronização necessária.
- O CI da revisão anterior da PR #16 foi cancelado durante o grupo de testes PGlite; o primeiro grupo havia passado. Esta revisão atualizada deverá rodar a suíte completa novamente.

### 3. O que vamos fazer

1. Concluir o CI completo da revisão atual da PR #16 e integrar o pacote documental depois do gate verde.
2. Preparar prova de conectividade Cloudflare TCP para Apple IMAP 993 e SMTP 587/STARTTLS, primeiro sem autenticação.
3. Só testar autenticação depois de criar ambiente/contas de teste e obter autorização específica. Não usar senha ou token no chat e não conectar caixas pessoais de produção.

## 13/11/2026 · RAC Inbox — precisão do limite CPU no Cron do Cloudflare

### 1. O que fizemos

- Corrigida a interpretação da tabela oficial de limites do Cloudflare: o teto de 5 minutos de CPU no Workers Paid é para requisições HTTP. Para Cron com frequência menor que uma hora (caso do polling a cada minuto), o teto é **30 segundos de CPU por execução**; o tempo total de parede permanece até 15 minutos. No Free, Cron tem 10 ms de CPU.
- Ajustadas as seções 12.7 e 12.10 do Documento 10 e o resumo no Documento 05 para não confundir os dois tipos de invocação.

### 2. O que estamos fazendo

- A estratégia de polling por minuto continua tecnicamente candidata; 30 segundos de CPU no Paid devem ser medidos na POC com IMAP/SMTP real. Nenhum cron ou Worker foi criado, e nenhum plano foi contratado.

### 3. O que vamos fazer

1. Quando houver acesso ao Cloudflare, começar por uma chamada HTTP de teste sem credenciais; medir tempo de CPU e verificar handshake TCP/STARTTLS com as portas Apple.
2. Depois testar Cron de um minuto no plano adequado e observar CPU real, reconexões e confiabilidade do polling.
3. Não contratar Workers Paid até que o teste inicial comprove que a plataforma funciona para o protocolo iCloud.

## 13/11/2026 · RAC Inbox — workflow manual de deploy da POC iCloud (PR independente)

### 1. O que fizemos

- Decisão do dono: publicar a POC iCloud pelo GitHub Actions, sem token Cloudflare na sessão de nuvem (que não alcança `api.cloudflare.com`). Detalhes em `docs/icloud-poc-deploy.md`.
- Criados .github/workflows/icloud-probe-deploy.yml (retirado em 13/11/2026) (só `workflow_dispatch`, `contents: read`, ambiente `cloudflare-poc`, Wrangler `4.161.0`, `PROBE_TOKEN` aleatório por execução e descartado, trava de branch) e tests/icloud_probe_deploy.test.mjs (retirado em 13/11/2026) (escopo e segredos; ignora o que depende da POC enquanto ela não está na branch).
- Validação local: YAML e `bash -n` de cada passo; simulação do passo do `/probe` com servidor falso (sucesso, falha de SMTP, erro de limite de CPU). Isso **não** é prova de rede real.
- Atualizados roadmap, decisões/pendências e mapa. Nenhum código funcional da POC foi alterado.

### 2. O que estamos fazendo

- Esta PR aguarda o merge do dono. Nada foi publicado: sem login ou deploy na Cloudflare, sem token/secret, sem conta Apple. A conectividade com a Apple **continua não comprovada**.
- Bloqueio real, que depende do dono: token Cloudflare só com `Account → Workers Scripts → Edit`, Environment `cloudflare-poc` (aprovador e branches restritas) e os secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.

### 3. O que vamos fazer

1. Dono mescla esta PR e configura o ambiente e os secrets.
2. Acionar o workflow a partir de `poc/icloud-cloudflare-connectivity`, ler o `/probe` e registrar a evidência real (IMAP 993, SMTP 587/STARTTLS, tempos, erros).
3. Remoção do Worker: atividade futura, com autorização específica.

## 13/11/2026 · RAC Inbox — Desenho B: workflow privilegiado só na main

### 1. O que fizemos

- Implementado o Desenho B aprovado pelo dono: o workflow que acessa os secrets da Cloudflare agora existe **só na `main`**, é disparado a partir dela e trata o commit da POC como **dado de entrada**, sem executar nada dele. Três jobs com fronteiras claras: `verificar` (sem secrets: valida a entrada, baixa a ferramenta da `main` e o commit da POC só como dados, confere a lista fixa de arquivos, empacota sem publicar, inspeciona e calcula o `sha256`), `provisionar` (Environment `cloudflare-poc`, só secrets da Cloudflare nos dois últimos passos, sem baixar a branch: confere o hash e publica exatamente o pacote conferido) e `executar` (Environment `icloud-auth-poc`, sem secrets, só `id-token: write`). Wrangler pelo lockfile da `main`, sem scripts, com integridade conferida; actions por SHA, conferidos nos repositórios oficiais.
- **Workflow antigo `icloud-probe-deploy.yml` retirado** na mesma mudança (e o teste dele): não se mantêm dois caminhos de publicação privilegiada com políticas diferentes. Registrado o procedimento manual para neutralizá-lo até o merge.
- Teste novo do workflow com **execução real** dos passos sem rede (guarda da entrada, montagem do pacote, reconstituição com conferência de hash): recusa `.env`, `.dev.vars`, `package.json`, link simbólico, `build.command` na configuração, commit trocado, pacote adulterado e hash errado. Guia `docs/icloud-poc-deploy.md` reescrito; regra permanente acrescentada ao `CLAUDE.md`.
- **Nada foi executado:** sem deploy, sem run do workflow, sem Environment ou secret criado, lido ou alterado, sem acesso à Apple, ao IMAP ou ao SMTP, sem alteração de configuração do GitHub.

### 2. O que estamos fazendo

- Esta PR aguarda o merge do dono. A política OIDC do Worker (agora exigindo a `main`) e o código do Worker estão na PR #17, que segue em Draft.
- **Não comprovado:** o primeiro deploy real com este desenho (a publicação sem bundle só foi exercitada em `--dry-run`), o formato real das claims e do JWKS, o CPU real e o comportamento das aprovações de Environment. A fase I0 não está concluída.

### 3. O que vamos fazer

1. Dono mescla esta PR, configura os Environments (aprovador obrigatório, só `main`; `icloud-auth-poc` sem secrets), neutraliza o workflow antigo até o merge e emite o token Cloudflare de permissão mínima com prazo.
2. Atualizar a PR #17 com a `main` e, com autorização, executar o primeiro ensaio OIDC (somente validação do JWT, sem credencial Apple).
3. Replay (uso único) e política do JWKS ficam a reavaliar antes de qualquer operação real na caixa; P1 e seguintes só com autorização específica.

## 13/11/2026 · Atualização da PR #18 (protocolo permanente de autonomia)

### 1. O que fizemos

- Investigada a condição `mergeable: false` da PR #18: a PR só altera `CLAUDE.md` e `docs/planejamento/07-decisoes-e-pendencias.md`; a `main` avançou apenas com commits dos robôs (`vagas.json`, notícias), sem arquivo em comum. Não havia conflito; o GitHub passou a reportar `mergeable_state: clean`. O falso provavelmente veio do cálculo logo após a criação da PR, com a base defasada.
- Branch da PR atualizada com um merge normal da `main` (sem force push), em `git worktree` separado; o trabalho local da POC iCloud não foi tocado.
- Validação local no worktree: `planejamento`, `estrutura`, `nuvem`, `monitor` e `seguranca` — 92 testes, 92 aprovados, 0 falhas. A suíte completa fica para o CI da PR.

### 2. O que estamos fazendo

- A PR #18 aguarda o CI e o merge do dono (não mesclada por esta sessão). A PR #17 (POC iCloud) não foi alterada.
- O trabalho da POC (workflow, teste e documentação) segue só no working tree da sessão, sem commit.

### 3. O que vamos fazer

1. Dono mescla a PR #18 depois do CI verde.
2. Retomar a POC iCloud já sob o protocolo novo: commit, PR separada do workflow e configuração do Environment `cloudflare-poc` pelo dono.
3. Atenção: PR #17 e PR #18 acrescentam texto ao fim deste histórico; o segundo merge pode pedir resolução trivial de ordem das seções.

## 14/11/2026 (noite, 2) · RAC Inbox — PR-A local: suporte do workflow à P2 e portão do pin

### 1. O que fizemos

- Branch local `claude/inbox-p2-workflow`, criada a partir da `main` (`4ff3ed9`), **sem a PR #17** (que segue em Draft): o suporte `p2_imap` no workflow (operação, `uid_mensagem`, passo "P2 IMAP" sem retry, inspeção do pacote com listas exatas de verbos) e o **portão do pin**.
- **Portão do pin:** `aprovados.json` com os pins P1 e P2 e a tabela operação → pin; conferência no job `verificar` (sem secrets) antes de montar e empacotar, com os hashes lidos dos objetos do Git, lista fixa validada, `wrangler.jsonc` incluída e reconferência após a cópia; inspeção do pacote dependente do pin. Node do workflow fixado em `24.22.2`. Hash do bundle **não** entra no pin.
- **Validação:** testes do workflow executando os passos reais (aceitação e recusa por operação, byte alterado, ausente, extra, renomeado, link, submódulo, executável, `.gitattributes`, pin inválido ou inconsistente, variável tentando trocar o pin, configuração do Wrangler adulterada) e mutações no próprio portão detectadas; passos reais executados contra os **commits reais** da POC (P1 `68403f5` e P2 `7653915`) com o Wrangler do lockfile em `--dry-run`: combinações corretas aprovadas e as cruzadas, um byte alterado e um arquivo extra recusados no portão. A execução real encontrou um defeito (a inspeção exigia a lista de verbos da P2 também no pacote P1, o que quebraria o rollback), corrigido e coberto por teste.
- Documentação: guia de publicação (seção "Portão do pin" e regra de revisão), decisões e este histórico.
- **Não feito (de propósito):** push, PR, merge, publicação do Worker, execução da P2 real, configuração do GitHub.

### 2. O que estamos fazendo

- Aguardando a autorização do dono para push e PR-A para a `main`. PR #17 em Draft, sem merge. P2 **não** executada e **não** concluída.

### 3. O que vamos fazer

1. Com autorização: push da branch e PR-A para a `main`; o dono revisa o diff do workflow e do pin e o diff do Worker da P2 (`68403f5...7653915`).
2. Depois do merge: atualizar a branch da P2 com a `main` (sem rebase) e acrescentar o teste de desvio do pin; o dono configura a regra de revisão; autorizar publicação e **uma** execução de `p2_imap`.

## 14/11/2026 (noite, 3) · RAC Inbox — revisão da PR #22, correções e CODEOWNERS

### 1. O que fizemos

- **Revisão da PR #22** com evidências do GitHub: o log real da P1 (43599209307) confirmou o commit publicado (`68403f5`, igual ao pin P1), os comandos reais do `actions/checkout` (`--filter=blob:none --depth=1`, sparse-checkout, reproduzidos localmente: `git ls-tree` e `git cat-file` funcionam no checkout parcial) e o Node real do runner (`24.22.2`).
- **Correções na PR:** Node fixado em `24.22.2` (era `24.22.3`); recusa, no `verificar`, de pacote acima de 120000 caracteres em base64 (limite de 131072 bytes por variável de ambiente no job seguinte; o bundle P2 usa ≈99 mil); textos e contagem do lockfile alinhados; testes novos (limite de tamanho, versão do Node, CODEOWNERS).
- **`CODEOWNERS`** criado. **Ruleset: não configurado** (sem ferramenta nem permissão administrativa); documentado exatamente o que falta e dois riscos (conta única e robôs na `main`).
- Não feito (de propósito): PR #17, Worker, secrets, publicação, execução da P2 real.

### 2. O que estamos fazendo

- Aguardando o CI da PR #22 com as correções; depois do merge, integrar a `main` à branch da P2 por merge e revalidar os pins.

### 3. O que vamos fazer

1. Mesclar a PR #22 se o CI e os critérios passarem; atualizar a branch da P2 (sem rebase, sem force push) e validar pins e compatibilidade.
2. O dono decide o ruleset (bypass ou segundo revisor) e a correção opcional da segunda resposta FETCH do Worker. A execução real da P2 depende de autorização específica.

## 14/11/2026 (noite, 5) · RAC Inbox — correção das respostas FETCH da P2 e novo pin

### 1. O que fizemos

- **Defeito investigado e corrigido** no Worker da P2 (correlação explícita das respostas FETCH, descrita nas decisões): causa em `lerFetch` (sobrescrita silenciosa) e nos três pontos que exigiam uma única resposta; o dado sem UID e as seções não pedidas eram aceitos. Teste novo `icloud_auth_probe_p2_fetch` (caso real, respostas repartidas e ordem, duplicadas idênticas e conflitantes, outro UID, sem UID, itens não pedidos, malformadas, fragmentação, limites, timeout e desconexão, LOGOUT, sem comandos de escrita, sem console, sem vazamento); mutações no código corrigido foram detectadas.
- **Novo pin P2** (commit `2e1055e34a253e896b27d2319f10cc90414338f9`, manifesto `a3d8311861ca36a4c63db9c69589dad85bb567ff7943c875a250308d4715c997`); pin P1 preservado; pin P2 anterior recusado para `p2_imap` (testes e passos reais contra commits reais).
- Não feito (de propósito): publicação do Worker, execução da P2 real, mensagens reais, secrets, P3 a P5, PR #17.

### 2. O que estamos fazendo

- Aguardando a revisão e o merge da PR do pin pelo dono; a P2 real depende de autorização específica. P2 **não** concluída; I0 não concluída; I1 não iniciada.

### 3. O que vamos fazer

1. Com o pin novo na `main`: integrar a `main` à branch da P2 por merge e, com autorização, publicar pelo workflow e executar **uma** `p2_imap`; registrar o resultado e só então marcar a P2 como concluída.

## 14/11/2026 (noite, 6) · RAC Inbox — PR #23 mesclada e branch da P2 integrada

### 1. O que fizemos

- **PR #23 mesclada** (`58054fe4b5c1f51e499323504520f76e60454969`) depois de revisão (pin P2 novo conferido contra os blobs de `2e1055e`; P1 byte a byte inalterado; só 5 arquivos, sem mudança no workflow nem no Worker) e CI verde.
- **Branch da P2 integrada à `main` por merge**, sem rebase nem force push; conflitos documentais resolvidos preservando todas as entradas.
- **Validação integrada:** suíte do Worker, do processamento FETCH e do portão 178/178; suíte completa do projeto com Grupo 1 de 1.756 testes (0 falhas, 0 ignorados, 2 `todo`) e Grupo 2 com 73/73; passos reais do workflow e bundle (Wrangler do lockfile) para P1 e P2; checkout parcial com `git cat-file`; negativos e rollback P1.
- Não feito (de propósito): PR #17, publicação do Worker, execução da P2 real, mensagens reais, secrets, Environments, P3 a P5.

### 2. O que estamos fazendo

- Aguardando decisões do dono: ruleset, mensagem de teste em `RAC-TESTE` e autorização específica para publicar e executar **uma** `p2_imap`. P2 **não** concluída; I0 não concluída; I1 não iniciada.

### 3. O que vamos fazer

1. Com autorização: publicar pelo workflow (o `verificar` confere o pin e o dono revisa o resumo antes de aprovar os Environments), executar `p2_imap` **uma vez** e registrar o resultado; só então marcar a P2 como concluída.


## 14/11/2026 (tarde, 7) · RAC Inbox — primeiras execuções reais da P2 e novo pin

### 1. O que fizemos

- **Run 43616823166 (`p2_imap`, commit `2e1055e`, pin `a3d8…c997`):** `verificar` e publicação do Worker P2 no Cloudflare comprovados; OIDC validado; login iCloud e logout ok; falhou em `pasta_localizar` (`pasta_inexistente`): a pasta `RAC-TESTE` ainda não existia no iCloud. Nada lido nem alterado.
- **Run 43618431506 (mesmo commit e pin), com a pasta criada (1 mensagem de teste):** pasta achada; falhou em `mensagem_localizar` (`mensagem_erro`, `somente_leitura_confirmado: false`): o servidor da Apple recusou `FETCH * (UID)`. O motivo exato é **hipótese** (o Worker descartava o texto do servidor). Nada lido nem alterado.
- **Correção (commit `abc5251703928a1b796a7158c6d7c897dbf8c50d`, branch de trabalho):** o UID da última mensagem passa a ser pedido por `FETCH N (UID)` (N = total do EXAMINE, sem curinga) e a falha de comando devolve só `motivo` (`NO`/`BAD`/`OUTRO`) e `detalhe` (código de lista fechada), sem texto livre. Testes da P2, do FETCH e do contrato: 65/65, incluindo teste novo (sem vazamento).
- **Novo pin P2** (manifesto `b88240b13cbad54b28c29c0c4fc32fa4841d4aca9aa5c1dff138fa079d2ccf59`); P1 preservado; pins P2 anteriores recusados para `p2_imap`.

### 2. O que estamos fazendo

- PR do pin na `main` e nova rodada de `p2_imap` com o commit `abc5251`. P2 **não** concluída; I0 não concluída; I1 não iniciada.

### 3. O que vamos fazer

1. Publicar e executar **uma** `p2_imap` com o pin novo (aprovação dos dois Environments pelo dono); registrar o resultado (se falhar de novo, usar `motivo`/`detalhe` para a próxima correção) e só então marcar a P2 como concluída.

## 14/11/2026 (noite, 8) · RAC Inbox — P2 concluída em runtime real

### 1. O que fizemos

- **PR #25 mesclada** (`881714387451b55d3b6b14f047be93343647fa99`, CI verde): novo pin P2 `b88240b13cbad54b28c29c0c4fc32fa4841d4aca9aa5c1dff138fa079d2ccf59` (commit `abc5251703928a1b796a7158c6d7c897dbf8c50d`).
- **Run 43620523689 (`p2_imap`): sucesso nos três jobs.** `verificar` conferiu o pin; o Worker foi publicado (SHA-256 do pacote `f948736adf18a7d3f85a9f9a8d4aa0bd8691775da1da945d8908bf78b06c8ea6`); OIDC validado; login iCloud, leitura da última mensagem da pasta `RAC-TESTE` e logout. Indicadores: `ok: true`, `estagio: concluido`, `mensagens_na_pasta: 1`, mensagem de 7.769 bytes, `multipart/mixed` com 1 parte, cabeçalhos lidos (7 campos, 0 linhas inválidas), HTML de 2.406 bytes lido (utf-8, sem script, imagem remota, formulário ou iframe), 0 anexos. Nada alterado, nada guardado, nenhum conteúdo pessoal no resumo.
- **Histórico das tentativas:** 43616823166 (pasta inexistente, depois criada pelo dono) e 43618431506 (o iCloud recusou `FETCH * (UID)`; corrigido para `FETCH N (UID)`).
- **Observação aberta:** `somente_leitura_confirmado: false` no EXAMINE real. Não bloqueou a execução; investigar antes de P3.
- Não feito (de propósito): P3 a P5, busca global, outras pastas, PR #17, remoção do Worker.

### 2. O que estamos fazendo

- Fechamento do registro da P2. A fase I0 **não** está concluída (P3 a P5, sincronização e substituição do Spark não comprovados); I1 não iniciada.

### 3. O que vamos fazer

1. Decidir com o dono o próximo passo da I0 (investigar o `[READ-ONLY]` ausente; planejar P3 marcação/flags com autorização específica) e o futuro do Worker de POC (remoção só com autorização).

## 14/11/2026 (noite, 9) · RAC Inbox — investigação do `somente_leitura_confirmado: false`

### 1. O que fizemos

- Investigação documental e de código, **sem nenhuma execução nova** (P0, P1, OIDC, uso único e P2 não repetidos; Worker publicado, credenciais e secrets intactos; nenhum comando que altere mensagens; P3 a P5 não implementadas).
- **Conclusão:** o campo só registra se a resposta etiquetada do `EXAMINE` trouxe `[READ-ONLY]`; o texto bruto do servidor é descartado, então a confirmação pelo servidor **não é obtenível** com o Worker atual. A garantia de somente leitura é **por construção** (verbos fechados e conferidos, só `BODY.PEEK`, inspeção do pacote a cada publicação). Risco baixo; não bloqueia P6; tratar antes de P3. Detalhes e recomendações em `07-decisoes-e-pendencias.md`.
- Teste do módulo da P2 e do portão do workflow rodados (ver relatório). RFC 3501 não pôde ser conferido (proxy bloqueou `rfc-editor.org`): o que se diz do RFC é conhecimento, não verificação.

### 2. O que estamos fazendo

- Aguardando a decisão do dono sobre o encerramento da I0 e sobre o próximo passo. I0 **não** concluída (P3 a P7 pendentes); I1 não iniciada.

### 3. O que vamos fazer

1. Com a decisão do dono: P6 (sincronização e polling, somente leitura) junto com o indicador de EXAMINE; só depois, com autorização específica, P3 a P5; P7 (Vault, Edge Function, HMAC) é a base da I1. Se o dono quiser iniciar a I1 antes de P3 a P5, o critério de saída da I0 precisa ser revisado e registrado (decisão do dono).

## 14/11/2026 · Saúde — a meta de treinos por semana não conta caminhada

### 1. O que fizemos

- **Pedido do dono** (a partir da tela "Ajustes de Saúde"): a meta de treinos por semana não pode considerar caminhada.
- **Regra no núcleo** (`nucleo.js`): `NUCLEO.sauContaTreino` e `NUCLEO.SAU_NAO_TREINO` (`walking`, `casual_walking`, `speed_walking`). Trilha (`hiking`) **não** foi incluída, porque o dono falou de caminhada.
- **Telas** (`js/saude-hub.js`): "Esta semana" (Visão geral) e "Por semana" (aba Atividades) contam só o que não é caminhada; a Visão geral diz "Caminhada não conta para a meta" e quantas caminhadas houve na semana; com o filtro só em caminhada, "Por semana" mostra "—" e não dispara alerta de meta; a ajuda do campo de ajustes avisa "Caminhada não conta". A caminhada **continua** na lista, no histórico e no total de atividades.
- **Teste novo** em `tests/saude_tela.test.mjs` (22 testes no arquivo, todos ok) e conferência em Chromium real (390 px) com dados inventados. Versão do site: `2026-11-14.3` (a `main` estava em `2026-11-14.2`). Documentado em `docs/saude.md`. Suíte completa com a `main` incorporada: Grupo 1 com 1651 testes (1648 ok, 0 falhas, 1 ignorado, 2 `todo`) e Grupo 2 com 73 de 73.
- **Fora do escopo, intocados**: RAC Hoje ("dias sem treino"), Painel (consistência), sinais de carga e a função `garmin` continuam contando caminhada como atividade; não há SQL, migration, função, cron ou secret.

### 2. O que estamos fazendo

- Entrega no **PR #30** (`claude/saude-meta-treinos`), atualizado com a `main` por merge (único conflito, neste arquivo, resolvido mantendo as três entradas de 14/11). O merge por squash segue a política permanente (CI verde no SHA atual, sem conflito, dentro do escopo); a publicação e a conferência no iPhone ficam registradas abaixo depois do merge.
- O campo "Meta de treinos" apareceu **vazio** no print do dono; não reproduzi no código atual (mostra 3 em todos os cenários testados), o que sugere uma versão antiga em cache no aparelho.

### 3. O que vamos fazer

1. Dono: depois da publicação, recarregar o site e conferir em Saúde que "Esta semana" não conta caminhada e que o campo "Meta de treinos" mostra 3.
2. Se quiser, decidir se a caminhada também deve sair do RAC Hoje ("dias sem treino") e do Painel, e se trilha conta.

## 14/11/2026 · Central Fiscal — "Dar entrada no Mercado" passa a mostrar um OK claro

### 1. O que fizemos

- **Problema relatado pelo dono** (print do iPhone): ao clicar em "Dar entrada no Mercado" a tela parecia não mudar e não dava um "ok". **Causa confirmada no código**: a entrada funcionava (a mensagem "Entrada feita no Mercado: 8 itens… lidos de volta" aparecia), mas só como um texto pequeno e cinza abaixo de um botão que apenas desbotava; no cartão logo depois de salvar a foto o `FX.recarregar` só relê a lista "Notas já gravadas" e não redesenha esse bloco, então nada reforçava o resultado.
- **Correção só de apresentação** (`js/fiscal.js`, `fxBlocoEntradaMercado`): o botão mostra "Dando entrada…" durante a chamada e fica "✓ Entrada feita" no fim; a mensagem fica verde com ✓ e a tela rola até ela; atalho "Abrir o Mercado"; erro e falta do "Conferi" aparecem com ⚠ e o botão volta ao normal; "já existia" e "duplicada" com ℹ. A regra de negócio, a função do banco e o texto das mensagens não mudaram.
- **Testes**: `tests/fiscal_foto_gravar.test.mjs` ganhou asserções do novo comportamento (botão, cor/classe da mensagem, atalho, caixa travada, erro devolve o botão ao normal, nunca ✓ sem a entrada); `fiscal_foto_gravar`, `fiscal_tela`, `fiscal` e `estrutura`: 100 de 100 ok. Chromium real (390 px, claro e escuro, banco de mentira): botão "✓ Entrada feita", mensagem verde, sem erro de console. Versão do site na branch: `2026-11-14.2`.
- **Sem SQL, função, secret, cron ou workflow.**

### 2. O que estamos fazendo

- Alteração na branch `claude/fiscal-entrada-feedback`, com PR para a `main`; **sem merge nem publicação** (o merge fica com o dono). Não testado no iPhone nem com a nota real.

### 3. O que vamos fazer

1. Dono: revisar o PR, mesclar e, depois da publicação, recarregar o site e conferir o botão numa nota pendente (a entrada que já foi feita não se repete: o banco devolve "já deu entrada").

## 14/11/2026 · Política permanente de autonomia do Claude Code (permissões do projeto)

### 1. O que fizemos

- **Pedido do dono**: reduzir as aprovações manuais no desenvolvimento do RAC, sem autorização irrestrita e sem desligar as travas de segurança.
- **`.claude/settings.json`** (escopo do projeto, versionado e compartilhado): 78 regras `allow` (Git não destrutivo, `git add`, `git commit` sem `--amend`, trocar e criar branches de trabalho, `git push` só de `claude/*`, testes e verificações, edição no escopo, leitura da API do GitHub, criar branch e criar ou atualizar PR), 30 `deny` (as 21 antigas, todas preservadas, mais `--force-with-lease`, `git add -A`/`.`, `git commit --amend` e `git switch` com descarte) e 18 `ask` (merge automático, `reset`, `rebase`, `stash`, apagar branch, disparar workflow e editar `.claude/`, `.github/workflows/` e `CODEOWNERS`).
- As entradas antigas `Bash(git commit *)`, `Bash(git push *)` e `create_pull_request` saíram da lista de confirmação (a confirmação vence a permissão, então não dava para liberar sem tirá-las). **Decisão do dono no mesmo dia: o merge de PR deixou de pedir aprovação** (`merge_pull_request` foi para `allow`); o Claude só mescla com CI verde no commit atual, sem conflito, dentro do escopo pedido e sem tocar em `.claude/`, workflows, `CODEOWNERS`, secrets ou permissões; o merge automático continua pedindo.
- **Teste de guarda** `tests/permissoes.test.mjs` (6 testes): simula a decisão permitir / pedir / negar para uma tabela de comandos reais e confere que as travas antigas continuam, que não há Bash irrestrito e que merge, reset, rebase, stash e push fora de `claude/*` pedem. Documentado em `CLAUDE.md`, `docs/mapa.md` e na decisão permanente do `07`.
- **Sem merge e sem nenhuma operação de produção** (SQL, função, secret, workflow).

### 2. O que estamos fazendo

- Alteração na branch `claude/politica-autonomia`, com PR; **o merge fica com o dono**. A política só passa a valer em sessão nova depois de mesclada na `main` (a nuvem clona a `main`); o modo de permissão escolhido no app da sessão pode sobrepor parte das regras.

### 3. O que vamos fazer

1. Dono: revisar e mesclar o PR; abrir uma sessão nova e conferir que commit, push de `claude/*` e PR não pedem aprovação e que merge, `reset`, `rebase` e `stash` pedem.
2. Ajustar a lista se alguma rotina ainda pedir aprovação sem necessidade (cada ajuste passa pelo teste de guarda).

## 14/11/2026 · RAC Inbox — I1 (fundação)

### 1. O que fizemos

- **P6 comprovada em duas rodadas reais** (runs 43642891880 e 43647140993): primeira leitura UIDVALIDITY 1752612613 e UIDNEXT 4; segunda `sem_mudanca`, sem mudança de UIDVALIDITY e sem UIDs novos. O iCloud respondeu `[READ-WRITE]` ao `EXAMINE` (a garantia de somente leitura é do Worker).
- **I1 implementada em código e testes** (detalhes em docs/inbox.md): página Inbox só do dono (três áreas no desktop; lista, leitura e caixas em telas próprias no iPhone, áreas seguras, tokens do Design System, temas claro e escuro); cadastro de conta (única gravação da tela); estados carregando, vazio, erro, estrutura pendente e desconectado; "exemplo da interface" fictício, rotulado e isolado; matriz de paridade honesta.
- **Banco:** `supabase/051_inbox_fundacao.sql` (preparada, **não aplicada**): contas, pastas, sincronização por pasta e identidade externa de mensagens; RLS só do dono (a casa fora), trava "mfa", chaves compostas com o dono, sem credencial e sem conteúdo; nada para `anon` nem `service_role`. Testes em PGlite provam o isolamento entre usuários.
- **Integração:** contrato só de leitura e só com IDs, cliente do serviço (não publicado, nada simulado) e normalizador no formato real da P6.
- Testes novos: `inbox_nucleo` (12), `inbox_sql` (11) e `inbox_tela` (6); testes de rotas, segurança e backup ajustados à rota e às tabelas novas. Versão do site `2026-11-14.4`.
- Registrado em branch de trabalho da sessão; **sem PR, sem merge, sem SQL em produção, sem publicação, sem deploy de função, sem alteração do Worker nem dos pins.**

### 2. O que estamos fazendo

- Aguardando as decisões do dono: custódia da credencial do iCloud (bloqueia a I2), autorização para aplicar a 051 e confirmação do backup só-exportar.

### 3. O que vamos fazer

1. Com a custódia decidida: P7 (cofre, função `rac-inbox` e canal assinado com o Worker), cada passo com autorização própria.
2. I2: sincronizar pastas e estado (`inbox_pastas` e `inbox_sincronizacao`) e a lista real de mensagens no lugar do exemplo; decidir a retenção antes de guardar qualquer conteúdo.

## 14/11/2026 · RAC Inbox — custódia de credenciais no Vault e evolução visual

### 1. O que fizemos

- **Decisão do dono:** credenciais de provedores podem ser guardadas de forma persistente no Supabase Vault (substitui a regra anterior; registro em 07 e 10). Só a senha **específica de app** da Apple; nunca a principal.
- **Banco (preparado, não aplicado):** `supabase/052_inbox_cofre.sql`: ponteiro `inbox_credenciais` sem coluna de senha, schema **privado** `inbox_cofre` (sem RPC; só o dono das funções executa), funções `guardar`, `ler`, `remover`, `estado`, `marcar` e `conferir`, gatilho que apaga o segredo junto com o ponteiro, RLS só do dono e trava "mfa". Provado em PGlite com um **Vault de mentira**: isolamento entre usuários, substituição sem órfão, exclusão (inclusive em cascata), falha do Vault sem alternativa, privilégios.
- **Função de servidor (escrita e testada, não publicada):** `supabase/functions/rac-inbox`: JWT e MFA, conexão direta ao Postgres sem chave de serviço, códigos fechados; testes provam que nenhuma resposta, erro ou registro contém a credencial, que conta sem credencial não chega ao Worker e que a falha do cofre não tem alternativa.
- **Site:** contrato e cliente com as operações de credencial; formulário de conexão, substituição e desconexão (só com o serviço publicado; senha enviada uma vez, campo limpo na hora, nunca no estado); revisão visual completa do Inbox (lista agrupada por data, leitura com cabeçalho e anexos, gaveta no tablet, iPhone com lista em tela cheia, leitura e caixas em telas próprias, barra de ações inferior, áreas seguras); sem token ou cor nova. Versão do site `2026-11-14.5`.
- Testes novos: `inbox_cofre_sql` (12) e `inbox_cofre_servico` (12); `inbox_nucleo` (14), `inbox_tela` (7) e `inbox_sql` (11) atualizados.
- **Sem migration em produção, sem publicação de função, sem secret, sem alteração do Worker nem dos pins, sem operação IMAP/SMTP, sem PR.**

### 2. O que estamos fazendo

- Aguardando as autorizações do dono: aplicar 051 e 052, conferir o cofre e os logs, publicar a função e decidir o canal com o Worker (P7).

### 3. O que vamos fazer

1. Com as autorizações: aplicar e conferir as migrations; publicar a função; ligar `INBS.publicado`; conectar a conta do iCloud pela tela e conferir `inbox_cofre.conferir()`.
2. P7 (Worker de produto e canal assinado) e, então, a I2: sincronizar pastas e estado e a lista real de mensagens no lugar do exemplo.

## 15/11/2026 · RAC Inbox — habilitar o serviço publicado

### 1. O que fizemos

- Conferido que a branch `claude/rac-inbox-audit-ejpbe9` está em `4587f7e0231ea26b862cd5703c0421a681cc2d89`, a referência da função publicada (v1, `verify_jwt=true`, informado pelo dono).
- `INBS.publicado = true` em `js/inbox-servico.js` (única mudança no código do produto); versão do site `2026-11-15.1` (sw.js, js/app.js e index.html).
- Testes do Inbox ajustados ao novo padrão (o ramo "flag desligada" continua coberto) e uma asserção do exemplo tornada independente da hora do dia (falha preexistente após 00:00 UTC). Documentação atualizada (docs/inbox.md, 07, mapa).
- **Sem** alteração da função, secrets, migrations, Worker, credencial real ou sincronização de mensagens.

### 2. O que estamos fazendo

- PR para a `main`; aguardando o CI do SHA atual. Merge só com CI verde, sem conflito e sem arquivo protegido.

### 3. O que vamos fazer

1. Dono: confirmar as migrations 051/052 em produção; depois o primeiro cadastro real (senha de app) e `inbox_cofre.conferir()`.
2. P7 e I2, com autorização própria.

## 15/11/2026 · RAC Inbox — P7, Worker de produto e I2

### 1. O que fizemos

- **Estado recuperado antes de agir:** PR #33 mesclado, `main` em `d984b1a` com CI verde (Grupos 1 e 2) e Pages com sucesso; o dono confirmou 051 e 052 aplicadas e a credencial no Vault (`inbox_cofre.conferir()` coerente).
- **Lote 1 · Worker de produto** (`experimentos/rac-inbox-worker`, branch isolada `claude/inbox-p7-worker`, commit `9818ea1`): canal HMAC com anti-replay (Durable Object), IMAP somente leitura e seis operações; 12 testes com servidor IMAP falso; suíte completa verde naquela branch (1.825 e 73).
- **Lote 2 · função `rac-inbox` v2 e migration 053** (branch `claude/inbox-i2-sync`): `canal.ts` (vetor de assinatura fixo igual ao do Worker), `sync.ts`, `repositorio.ts`, `servico.ts`; `supabase/053_inbox_cabecalhos.sql` (preparada); 24 testes novos (canal, serviço, SQL no PGlite) e testes antigos ajustados.
- **Lote 3 · interface real:** lista do cache, Sincronizar, leitura sob demanda, anexos, estados; correção do estado vazio ilegível no iPhone; site `2026-11-15.2`; 8 testes novos. Suíte completa verde (1.741 e 73).
- Documentação integrada: `docs/inbox.md` (seção I2), Documento 10 (seção 16), Documento 07, roadmap e mapa.
- **Não foi feito, por não ser autorizado ou possível aqui:** publicar o Worker ou a função, cadastrar secrets, qualquer teste contra o iCloud real (a 053 foi aplicada depois pelo ChatGPT). **Tudo acima foi provado só com simulações.**

### 2. O que estamos fazendo

- PR do site e da função (branch `claude/inbox-i2-sync`) para a `main`; o Worker fica na branch isolada, sem PR e sem merge. Aguardando o CI do PR e as ações do dono.

### 3. O que vamos fazer

1. **Dono (nesta ordem):** publicar o Worker; cadastrar `RAC_CANAL_K1` (nos dois lados) e `RAC_INBOX_WORKER_URL`; republicar a função; autorizar o merge do PR do site.
2. **Primeiro teste real** (login real na Apple, primeira leitura, abrir mensagem, baixar anexo, sincronizar de novo sem duplicar) e só então dar a I2 como concluída.
3. Depois: envio (SMTP), sincronização automática e `STATUS (UNSEEN)`, com autorização própria.

## 15/11/2026 (tarde) · RAC Inbox — publicação do Worker (parou por falta de login)

### 1. O que fizemos

- Recuperado o estado: branch `claude/inbox-p7-worker` em `9818ea1` (Worker de produto, intacto; o Worker de prova não foi tocado); PR #34 aberto, HEAD `87d729b`, **sem merge**; o ChatGPT aplicou a **053** em produção (colunas e índice conferidos).
- Tentativa de publicar o Worker: `wrangler whoami` = **não autenticado** (sem login nem token). Pelo combinado, **a publicação foi interrompida** e nenhum token foi pedido.
- Testes do Worker: 12 de 12 (simulados). **Validação do canal em runtime real (workerd, local, chave descartável): 17 de 17**, inclusive replay, 10 simultâneos (1 aceito, 9 replays) e falha fechada sem o Durable Object; logs sem credencial nem chave.
- **Não feito:** deploy na Cloudflare, secrets (`RAC_CANAL_K1` nos dois lados, `RAC_INBOX_WORKER_URL`; sem acesso do Claude ao Supabase e nenhuma chave gerada), publicação da função, qualquer teste com a Apple.

### 2. O que estamos fazendo

- Atualizando a documentação na branch do PR #34 (sem merge) e aguardando o dono fazer o login Cloudflare e os passos de publicação.

### 3. O que vamos fazer

1. Dono: `wrangler login` e `wrangler deploy`; chave do canal gerada e colocada nos dois lados sem aparecer na tela (procedimento em `docs/inbox.md`); informar a URL real e a confirmação dos secrets ao ChatGPT.
2. ChatGPT: publicar `rac-inbox` v2 pelo conector Supabase, com o SHA do código da função.
3. Primeiro teste real com a Apple; só então a I2 é dada como concluída.

## 15/11/2026 (noite) · RAC Inbox — preparação da validação real

### 1. O que fizemos

- Auditoria do fluxo da função (`index.ts`, `servico.ts`, `canal.ts`) e do Worker (`rotas.mjs`). **Achados:** nenhum código do site chamava `testar_conta`; não havia teste do canal sem a Apple; o log da função descartava o motivo da falha do Worker.
- **Worker (branch `claude/inbox-p7-worker`):** operação `ping` (só assinatura e nonce; sem credencial; sem IMAP) e carimbo `rac-inbox-worker@p7.2`; 13 testes simulados.
- **Função e site (branch `claude/inbox-i2-sync`, PR #34):** `testar_canal` (carimbo `rac-inbox@i2.2`), `detalhe` fechado no registro, `http_NNN` para respostas que não são JSON, botão **Testar conexão**; site `2026-11-15.3`.
- **Runtime real local (workerd):** `ping` e a lógica real da função contra o Worker: 11 de 11; regressão do canal: 17 de 17; logs sem credencial nem chave.
- Roteiro de validação (PowerShell e console) em `docs/inbox.md`.
- **Não foi possível ao Claude:** publicar o Worker ou a função, ler logs do Supabase/Cloudflare ou falar com a Apple (sem credencial Cloudflare, sem acesso ao Supabase, sem rede para `workers.dev`).

### 2. O que estamos fazendo

- PR #34 pronto para revisão (sem merge). Aguardando a publicação do Worker p7.2 e da função v5 e os testes A, B e C do roteiro.

### 3. O que vamos fazer

1. Dono: publicar o Worker (`npx wrangler deploy`); ChatGPT: publicar a função v5; rodar os testes A, B e C e informar os resultados (status e `detalhe`, nunca credencial).
2. Com A, B e C aprovados: sincronização controlada e leitura de uma mensagem; só então decidir o merge do PR #34.

## 15/11/2026 (noite) · RAC Inbox — correção da persistência da sincronização

### 1. O que fizemos

- **Reproduzido o defeito** do log de produção (22023 `cannot call jsonb_to_recordset on a non-array`) com o driver real `postgres@3.4.4`, as mesmas opções da função e `sql.unsafe(texto, params)`, num PostgreSQL 16 real e descartável (local). **Causa:** o driver descreve o statement e serializa o parâmetro `jsonb` com `JSON.stringify`; a string JSON do repositório foi codificada duas vezes (jsonb escalar). Os demais tipos de parâmetro (text[], bigint[], bigint, boolean, nulo, uuid, inteiro) foram verificados e não são afetados.
- **Correção:** `jsonb_to_recordset($5::text::jsonb)` em `repositorio.ts`; adaptador do driver extraído para `sessao.ts` (testável). Sem migration; RLS, MFA, isolamento, transação e idempotência intactos.
- **Teste de regressão** `tests/inbox_sync_driver.test.mjs`: no CI, adaptador que emula o driver sobre o PGlite; opt-in, o driver real contra um PostgreSQL real (5 de 5). Reintroduzir o defeito faz três testes falharem, com o erro de produção. Cenários: 174 mensagens com assuntos difíceis, repetição sem duplicar, flags, remoção, cursor, UIDVALIDITY, lote vazio e rollback.
- **Não feito (por restrição):** publicar a função, deploy do Worker, sincronização contra a conta real, alterar secrets ou aplicar migration.

### 2. O que estamos fazendo

- PR #34 com a correção (sem merge). Aguardando a republicação da função.

### 3. O que vamos fazer

1. ChatGPT/dono: republicar `rac-inbox` com o commit da correção.
2. Repetir a sincronização real (INBOX, 174 mensagens): esperado `primeira_leitura` com 174 novas; repetir deve dar `sem_mudanca` sem duplicar; conferir `inbox_mensagens_ref` e `inbox_sincronizacao`.

## 15/11/2026 (tarde) · RAC Inbox — PR #34 mesclado e conexão discreta

### 1. O que fizemos

- **PR #34 mesclado** (`86b12b4`); CI da `main` e Pages com sucesso; versão `2026-11-15.3`. O dono validou na tela: **Testar conexão** ok (função `rac-inbox@i2.2`, Worker `rac-inbox-worker@p7.2`) e a primeira sincronização trouxe as mensagens (50 mais recentes da INBOX).
- **Interface:** a conexão com a credencial guardada virou uma linha discreta com a última sincronização e o botão ⋯ **Opções da conexão** (Testar conexão, Substituir senha, Desconectar); sincronizar é o ícone do topo. Credencial ausente ou recusada mantém os botões grandes. Versão `2026-11-15.4`; testes novos (tela e núcleo).

### 2. O que estamos fazendo

- Decidir com o dono a **sincronização automática** (hoje só manual, sem novidade em tempo real) e a **paginação** (a lista mostra as 50 mais recentes).

### 3. O que vamos fazer

1. Sincronização automática no navegador (ao abrir o Inbox, ao voltar para o app e a cada poucos minutos com o Inbox aberto), se autorizada.
2. Carregar mensagens mais antigas (o Worker já tem o modo `antes_de_uid`; falta a função e a tela).

## 15/11/2026 (noite) · RAC Inbox — sincronização automática do iCloud e notificações (branch `claude/rac-inbox-sync-notifications-7qwi6v`)

### 1. O que fizemos

- **Diagnóstico:** arquitetura (navegador → função `rac-inbox` → Worker → iCloud), Web Push/VAPID existentes (`push_inscricoes`, `rac_segredos`, `sw.js`) e agendamentos pg_cron já usados pelo RAC. IDLE: a prova P6 (14/11) registrou que o iCloud não tem IDLE/CONDSTORE/QRESYNC; a consulta não pôde ser repetida hoje (sem rota de rede para a Apple neste ambiente). A entrega `claude/inbox-conexao-discreta` já está na `main` (PR #35); nada foi misturado.
- **Decisão técnica:** agendar por **Supabase pg_cron a cada 10 min** → função `rac-inbox` (modo rotina, senha da rotina) → Worker, em vez de Cron do Cloudflare (limite de CPU do Free e mais superfície no Worker).
- **Implementado em código (não publicado):** `rotina.ts` (rodada por conta com trava, backoff, isolamento de falhas e aviso), `push.ts` (Web Push), modo `agenda` em `sync.ts` (EXAMINE; só o que é novo desde o cursor; janela completa de hora em hora), SQL do repositório, rota `x-rac-rotina` em `index.ts` (carimbo `rac-inbox@i3.0`), migration 054, proposta 055, `sw.js` (selo e `renotify`), preferências e selo na tela do Inbox (versão `2026-11-15.5`).
- **Testes:** `tests/inbox_automatico.test.mjs` (22 casos: rotina sem navegador, e-mail novo, sem duplicação, primeira leitura sem aviso, concorrência, recuperação, login recusado, push cifrado e decifrado, 404/410 e renovação, SQL no PGlite) e ajustes em `inbox_sync_sql.test.mjs`. Resultado da suíte completa: ver o relatório da entrega.
- **Documentação:** `docs/inbox.md` (seção "Automático": diagnóstico, custo Free x Paid, arquitetura, notificações, ordem de publicação, Gmail/Outlook), `docs/mapa.md`.

### 2. O que estamos fazendo

- Entrega pronta para revisão. **Nada foi publicado:** migration 054, função v3, agendamento 055, Worker e site continuam passos do dono.

### 3. O que vamos fazer

1. Dono: aplicar a 054 → republicar `rac-inbox` v3 (decidir `--no-verify-jwt`) → mesclar o site → disparar uma rodada à mão → rodar a 055.
2. Medir no primeiro dia o CPU do Worker Free (erro 1102) antes de decidir pelo plano Paid (US$ 5/mês).
3. Depois: teste real com e-mail novo; Gmail (Pub/Sub) e Outlook (Graph) na fase I3, conforme a arquitetura documentada.

**Atualização (15/11/2026, auditoria final):** a proposta 055 passou a autenticar a chamada agendada com `Authorization: Bearer` (chave anon lida do Vault, com guarda que recusa service_role/chaves sb_*) mais `x-rac-rotina`, mantendo `verify_jwt=true`; orçamento da rotina reduzido a 45 s com prazo na leitura por páginas; testes novos dos cabeçalhos e da guarda. Nada aplicado nem publicado.

**Atualização (15/11/2026, revisão do PR #36 — tempo):** a estimativa de pior caso de 125 s estava errada (45 s de orçamento + até 3 chamadas de 40 s ≈ 165 s, acima do timeout de 120 s do `pg_net`). Valores finais: orçamento para iniciar conta 45 s; chamada ao Worker ≤ 40 s (recebe `min(40 s, resto)`); prazo duro 90 s (`prazo_esgotado` não conta como falha); margem de gravação 10 s ⇒ resposta ≤ 100 s; `pg_net` 120 s; função 150 s. Autenticação: JWT público (Bearer anon do Vault) no gateway + `x-rac-rotina` na função. Teste de consistência entre `rotina.ts`, 055 e documentação. Nada aplicado nem publicado.

## 15/11/2026 (noite) · RAC Inbox — correção: tocar na notificação abre o Inbox (branch `claude/inbox-push-abrir-inbox`)

### 1. O que fizemos

- Teste real: sincronização automática e push funcionaram; o toque abriu o RAC mas mostrou "não consegui carregar a seção inbox (sem internet?)".
- Auditoria do fluxo (`sw.js`, `js/app.js`, `js/rotas.js`, `js/inbox.js`, `index.html`): o roteamento do toque está correto; o `<script>` de `js/inbox.js` falhou. Defeitos provados: `sw.js` não usava a cópia guardada quando a rede respondia erro (5xx/429/404), e o carregador tratava toda falha como "sem internet", sem nova tentativa e sem botão. Detalhes em `docs/inbox.md` ("Correção: tocar na notificação…").
- Corrigido: cópia guardada em resposta de erro; 3 tentativas por módulo; erro identificável; botão "Tentar de novo". Versão `2026-11-15.6`. Testes: `tests/inbox_notificacao_abrir.test.mjs` (10).

### 2. O que estamos fazendo
- PR aberto; falta publicar e repetir o teste real no iPhone (a causa exata na rede daquele instante não é observável daqui).

### 3. O que vamos fazer
1. Mesclar e esperar o Pages; no iPhone, fechar o RAC, mandar um e-mail, esperar o push e tocar.
2. Se ainda falhar, o erro agora traz módulo, tentativas e estado online (registrado em `erros`) para o diagnóstico.

## 15/11/2026 (noite) · RAC Inbox — barra inferior subindo ao rolar no iPhone (branch `claude/inbox-barra-fixa-ios`)

### 1. O que fizemos

- **Sintoma (dono, iPhone/PWA):** ao rolar a lista do Inbox, a barra inferior e os botões flutuantes (←, ↑, +) sobem até o meio da tela; ao rolar para cima, voltam.
- **Correção defensiva** (`css/rac.css`, versão `2026-11-15.9`): camada própria (`translate3d`) para `#barra`, `.voltarbtn`, `.topobtn`, `.capbtn` e `overflow:clip` na lista. Teste de texto em `tests/inbox_notificacao_abrir.test.mjs`.

### 2. O que estamos fazendo

- **Causa não comprovada:** não havia WebKit/iPhone neste ambiente. A hipótese era o WebKit arrastar elementos `position:fixed` com a camada da página numa lista longa recortada por `overflow:hidden` + `border-radius`.
- A correção defensiva aguardava validação no iPhone.

### 3. O que vamos fazer

- O dono confirma no iPhone; se persistir, medir (lista com poucas mensagens? outra página também?) e considerar limitar as linhas desenhadas (paginar a lista).
## 15/11/2026 (noite) · RAC Inbox — notificação com assunto/remetente e abertura direta (branch `claude/inbox-push-mensagem-direta`)

### 1. O que fizemos
- Auditoria: o aviso era montado em `rotina.ts` (`montarAviso`, só contagem) a partir de ids de `pendentes()`; a mensagem tem id estável (`inbox_mensagens_ref.id`); o `sw.js` já abre qualquer destino do aviso; faltava o Inbox aceitar a mensagem na rota.
- `pendentes()` passou a devolver id, pasta, assunto e remetente (da linha já gravada); uma notificação por mensagem (até 4; acima, 3 + resumo); título = assunto, corpo = remetente, destino `#inbox/conta/pasta/mensagem`; limpeza e corte de texto; falha de push só mantém pendente a mensagem afetada. `js/rotas.js` e `js/inbox.js` abrem direto a leitura. Versão `2026-11-15.8`.
- Testes: `tests/inbox_automatico.test.mjs` (conteúdo, agrupamento, integração com deduplicação), `tests/inbox_notificacao_abrir.test.mjs` (toque fechado/segundo plano/aberto, destinos distintos), `tests/inbox_tela.test.mjs` (abertura direta).

### 2. O que estamos fazendo
- PR aberto. **Exige republicar a função `rac-inbox`** (o aviso novo é montado no servidor) e o site; sem migration.

### 3. O que vamos fazer
- Validar no iPhone: assunto/remetente corretos e toque abrindo a mensagem, sem passar pela lista.

## 15/11/2026 · RAC Inbox I3 — envio, resposta, resposta a todos e encaminhamento (branch `claude/rac-inbox-smtp-send-xpg9gm`)

### 1. O que fizemos
- Auditoria: o Worker de produto só existe na branch `claude/inbox-p7-worker` (não mesclada); seus arquivos foram trazidos para esta branch. O Worker era IMAP-leitura (TLS implícito 993); não havia SMTP.
- Worker `p8.0`: `smtp.mjs` (STARTTLS, AUTH só após TLS, três classes de resultado), `saida.mjs` (MIME ASCII/UTF-8, validação fechada), operações `smtp_prova` e `enviar`, `References` na leitura. Função `i3.1`: `envio.ts`, operações `smtp_prova` e `enviar_mensagem`, migration `056_inbox_envios.sql` (pendente). Tela: Nova mensagem, Responder, Responder a todos, Encaminhar, revisão antes de enviar, resultados enviado/falha/incerto/confirmar, prova SMTP nas Opções. Site `2026-11-15.11`.
- Testes novos: `rac_inbox_worker_smtp`, `inbox_envio_servico`, `inbox_envio_sql` (PGlite), `inbox_envio_nucleo`, ampliações em `inbox_tela`.
- **Prova SMTP real: NÃO executada** (sem DNS externo, credencial e Worker publicado no ambiente de desenvolvimento).

### 2. O que estamos fazendo
- PR para a `main`. Depende do dono: SQL 056, publicação do Worker e da função, e a prova real.

### 3. O que vamos fazer
- Rodar `smtp_prova` real; depois o envio de teste; validar no iPhone até a mensagem chegar ao destino. Se o iCloud não salvar cópia em Enviados, lote próprio para `APPEND`. Anexos de saída e encaminhamento de anexos ficam para lote posterior.

## 15/11/2026 (noite) · RAC Inbox — toque na notificação não levava à mensagem (branch `claude/inbox-toque-confirmacao`)

### 1. O que fizemos

- **Sintoma (iPhone, versões .8/.9):** o toque só trazia o app para a frente, na página que estava aberta (Início).
- **Auditoria:** a rota e a leitura direta funcionavam no site de verdade (teste novo em Chromium); a falha estava entre o service worker e a janela do iPhone. Causa exata **não comprovada**.
- **Correção (versão `2026-11-15.10`):** a página confirma o aviso (`rac-ack`); sem confirmação em 1,5 s o service worker navega a janela ao destino e, se falhar, abre janela nova; diagnóstico do toque (`__rac-diag`) vai para Sistema → erros quando houve reserva ou erro. Testes atualizados (`notificacao`, `inbox_notificacao_abrir`, `navegador`).

### 2. O que estamos fazendo

- A correção estava implementada no código, mas aguardava novo teste real no iPhone.

### 3. O que vamos fazer

- Novo teste no iPhone; se ainda falhar, ler o erro "toque sem confirmação da página" em Sistema.

## 15/11/2026 (noite) · RAC Inbox — publicação protegida do Worker de produto pelo GitHub Actions (branch `claude/rac-inbox-smtp-send-xpg9gm`)

### 1. O que fizemos
- Implantação do dono/ChatGPT confirmada por ele: migration 056 aplicada, função `rac-inbox` v9 (`verify_jwt=true`), GitHub Pages publicado, CI da `main` (run #255) aprovado.
- Tentativa de publicar o Worker `p8.0` daqui: **impossível** (sem credencial Cloudflare e sem acesso à API da Cloudflare neste ambiente). Nada foi publicado; a `smtp_prova` real não rodou.
- Criado o workflow manual `.github/workflows/rac-inbox-worker-publicar.yml` (só `main`, Environment `cloudflare-production`, commit de 40 caracteres da história da `main` com CI aprovado, Wrangler `4.161.0` fixado em `experimentos/rac-inbox-worker-ferramenta/`, testes e `--dry-run` antes de qualquer secret, sem `secret put`, confirmação de deployment ID e saúde sem assinatura). Guia: `docs/inbox-worker-deploy.md`. Teste: `tests/rac_inbox_worker_publicar_workflow.test.mjs`. Os passos do job `verificar` e a reconstituição do pacote foram simulados localmente (ok); o deploy real não foi executado.

### 2. O que estamos fazendo
- PR para revisão do dono (não mesclado por mim: altera `.github/workflows/`). Dono precisa: criar o token e o Environment `cloudflare-production` com os secrets, e mesclar o PR.

### 3. O que vamos fazer
- Dono executa o workflow pelo iPhone, depois **Testar conexão**, **Testar envio (SMTP)** (sem e-mail) e o envio de teste. Só então o resultado real do SMTP é registrado aqui.

### Auditoria do PR #42 (15/11/2026, antes da mesclagem)
- Verificado no código do Wrangler `4.161.0`: `deploy` herda secrets (`keepSecrets` fixo), mas apagaria variáveis de texto não declaradas (corrigido com `--keep-vars`); a migração `v1` só é tratada como aplicada com `migration_tag == v1` no Worker publicado (agora conferido antes do deploy). Permissões da API (secrets, deployments, subdomínio) aceitam Workers Scripts Write segundo a documentação, **sem teste real**. Erro de API deixou de virar "secret ausente"; falhas parciais passam a ser sinalizadas ("PUBLICADO, MAS NÃO CONFIRMADO"). Limite conhecido: bindings não declarados de outros tipos (KV, D1…) não são preservados.

## 15/11/2026 (noite) · RAC Inbox — aviso definitivo: auditoria ponta a ponta e causa do toque (branch `claude/inbox-aviso-definitivo`)

### 1. O que fizemos
- **Auditoria ponta a ponta** (teste `inbox_aviso_ponta_a_ponta`): sincronização → pendentes → push cifrado → `sw.js` → destino; tudo correto no código. O aviso genérico visto no iPhone vinha de função publicada antiga.
- **Causa provada do toque:** a atualização automática ao voltar ao site re-rodava a rota do Inbox e fechava a leitura recém-aberta (reproduzido no Chromium). Corrigido com `parts.refresh` / `renderInbox(..., refresh)`; resultado da abertura registrado (`notifAbriu`) e separado do recebimento (`rac-ack`). Versão `2026-11-15.12`.
- **Não feito:** publicar a função `rac-inbox` (sem conector do Supabase; CLI/API bloqueadas pelo ambiente).

### 2. O que estamos fazendo
- PR aberto/mesclado conforme CI; falta confirmar a função publicada (carimbo `rac-inbox@i3.1`) e o teste físico.

### 3. O que vamos fazer
- iPhone: conferir título/corpo e a abertura direta; se falhar, ler "toque que não chegou à mensagem" em Sistema → erros.

## 16/11/2026 · RAC Inbox — botão "Adicionar conta" não abria no iPhone (branch `claude/rac-inbox-smtp-send-xpg9gm`, versão `2026-11-16.1`)

### 1. O que fizemos
- Diagnóstico em Chromium real: o formulário existia no DOM mas ficava coberto pela camada fixa das caixas (painel "caixas") no celular; no desktop funcionava. Correção: abrir o formulário fecha a camada e rola até ele; Cancelar; campos que guardam o digitado. Testes no DOM de teste e no Chromium (390 e 1440 px); ambos falham no código antigo. Documentação em `docs/inbox.md`.

### 2. O que estamos fazendo
- PR aberto para revisão; sem migration, sem função e sem Worker: só o site.

### 3. O que vamos fazer
- Dono confirma no iPhone depois de publicado: Inbox → menu das caixas → Adicionar conta → o formulário aparece no topo; Cancelar fecha.



### Segunda rodada do Adicionar conta (16/11/2026, versão `2026-11-16.2`)
- O aparelho do dono ainda estava na versão antiga (PR #44 não mesclado): o formulário ficava aberto ao navegar e sem Cancelar; "Testar conexão" não aparecia (linha de conexão só existia com conta selecionada e o botão ficava em Opções). Corrigido: o formulário fecha ao navegar; Sincronizar e Testar conexão à vista, inclusive em "Todas as contas" com uma única conta; painel sólido na linha de conexão. Testes atualizados (o desenho antigo "discreto" foi substituído de propósito).

## 16/11/2026 · Compras online — leitura do print do Mercado Livre (branch `claude/peaceful-edison-lfxv7q`)

### 1. O que fizemos
- Diagnóstico: o leitor de texto de pedidos não entendia a tela "Detalhes da transação" do Mercado Livre (perdia itens, número, data e total, e tratava o desconto como produto). Criado `coLerML` em `nucleo.js` (usado pela importação de print/PDF/e-mail), ajustes de categoria (garrafa PET não é animal; limpador, milho, ketchup, coca-cola) e teste `tests/compras_ml_transacao.test.mjs`. Testes de Compras, Central, estrutura e núcleo: 172 passaram. Documentado em `docs/compras.md`.

### 2. O que estamos fazendo
- PR #46 mesclado em 16/11/2026 (`2c88bb1`); CI do PR, CI da `main` (Testes, execução 266) e publicação no GitHub Pages (execução 376) concluídos com sucesso. Versão `2026-11-16.3` no ar (`VERSAO`, `MOD_VERSAO` e `?v=` do CSS trocados juntos; suíte completa: 1887 + 73 testes, 0 falhas). Sem SQL, sem função, sem secret. Falta o teste do dono com um print real (o OCR do aparelho não foi exercitado).

### 3. O que vamos fazer
- Dono testa com um print real em Compras → Importar (o OCR do aparelho não foi exercitado aqui, só o texto). Depois: avaliar importação de vários prints de uma vez e colar texto.

## 16/11/2026 · Fernanda com acesso igual em Finanças e compras (branch `claude/peaceful-edison-lfxv7q`, versão `2026-11-16.5`)

### 1. O que fizemos
- Pedido do dono: a Fernanda com acesso igual ao dele em toda a área Finanças e compras (Radar compartilhado, IA fiscal liberada, Gmail fica só do dono; um lote único). Código pronto e testado, **nada aplicado nem publicado**.
- Banco: `supabase/057_casa_radar_fiscal.sql` (6 chaves de `pessoal`, 9 tabelas do Radar, 3 funções fiscais sem a trava de dono editadas dentro da definição existente, políticas de foto/PDF e leitura de tentativas/histórico, remoção da trava `ia_config_fiscal_so_dono`; o que liga a IA para a casa fica à parte, em `supabase/058_ligar_ia_fiscal_casa.sql`) e `supabase/conferencias/057_conferir_producao.sql`.
- Funções: `radar` (sem o 403; tudo na conta do dono) e `rac-ia` (`fiscal.nota` aceita `casa`).
- Site: `isDonoOuCasa()`, 6 chaves compartilhadas em `js/app.js`, Radar/alertas/junção em `mercado.js`/`js/radar.js`, Central Fiscal em `js/fiscal.js`. Testes: novos `banco_casa_radar_fiscal` (PGlite) e `pessoal_casa`; testes antigos que descreviam "só o dono" foram reescritos para a regra nova (não afrouxados nem apagados). Documentação em `docs/seguranca.md`, `docs/radar.md`, `docs/fiscal.md` e `07-decisoes-e-pendencias.md`.

### 2. O que estamos fazendo
- Aguardando o dono: PR e a ordem SQL → `radar` → `rac-ia` → site. Sem SQL, função ou site publicados por mim.

### 3. O que vamos fazer
- Depois que o dono aplicar: rodar a conferência 057, testar com a conta da Fernanda (Radar, alertas, nota por foto) e então rodar a 058 (liga a IA fiscal para a casa); avaliar teto de custo das buscas pagas do Radar para ela.

## 16/11/2026 · RAC Inbox I3.2 — gerenciamento de mensagens (branch `claude/rac-inbox-message-management-deiton`, versão `2026-11-16.4`)

### 1. O que fizemos
- Estado de partida (dono): leitura, sincronização, notificações, Vault, SMTP, nova mensagem, resposta, resposta a todos e encaminhamento **validados em produção** (corrige os registros anteriores que ainda os davam como pendentes; o histórico foi preservado).
- Implementado em código: operação `organizar_mensagem` (marcar lida/não lida, arquivar, excluir=Lixeira, spam, não é spam, mover para pasta): Worker (`imap.mjs`, seção I3.2; `p9.0`), função (`organizar.ts`; `i3.2`), site (`inbox.js`, `nucleo.js`, CSS). Sem migration.
- Auditoria: o `CAPABILITY` real do iCloud (P6, antes do login) não tem MOVE nem UIDPLUS; por isso mover só ocorre se o MOVE aparecer depois do login, e sem ele há erro controlado, sem fallback destrutivo.
- Testes (simulados, não contra o iCloud real): novos `rac_inbox_worker_gestao`, `inbox_organizar_servico`, `inbox_organizar_sql`, `inbox_organizar_nucleo`, `inbox_organizar_tela`; Chromium a 390 e 1440 px (52 verificações ok).

### 2. O que estamos fazendo
- PR aberto para revisão; **nada publicado**: Worker, função e site dependem de autorização do dono; nenhum SQL.

### 3. O que vamos fazer
- Dono: mesclar, publicar Worker e função, validar no iPhone (roteiro em `docs/inbox.md`, "I3.2") e informar se o iCloud anuncia MOVE depois do login. Depois: decidir sobre caminho alternativo se não anunciar; ações em lote; botão por linha.

## 16/11/2026 · Correção do verificador de publicação do Worker após o I3.2 (branch `claude/rac-inbox-worker-scanner-i32`)

### 1. O que fizemos
- Causa: a etapa "Empacotar sem publicar (dry-run)" do workflow `rac-inbox-worker-publicar.yml` ainda reprovava `SELECT`, `STORE` e `MOVE`, embora façam parte do gerenciamento restrito do I3.2 (main `f55aaec`). Novo inspetor `inspecionar-verbos.mjs` com política exata (SELECT controlado, UID STORE só de \Seen para um UID, UID MOVE de um UID com MOVE anunciado) e proibição de COPY, APPEND, EXPUNGE/UID EXPUNGE, DELETE, RENAME, SUBSCRIBE, IDLE, AUTHENTICATE, CLOSE e \Deleted. Textos do workflow corrigidos. Teste novo `rac_inbox_worker_inspecao`.

### 2. O que estamos fazendo
- PR aberto; **nada publicado** (Worker `p9.0`, secrets e Durable Object intactos).

### 3. O que vamos fazer
- Dono: mesclar e só então rodar o workflow de publicação do Worker; depois, validação no iPhone (docs/inbox.md, I3.2).

## 16/11/2026 · Central Fiscal: confirmação única "Estou de acordo" (branch `claude/central-fiscal-rac-redesign-r9r578`, versão `2026-11-16.6`)

### 1. O que fizemos
- Decisão do dono (16/11/2026), que **supera** o "congelamento" da Central Fiscal e a decisão sobre a `040` (registrada no Documento 07). Análise integral do fluxo (tela, núcleo, 034/036 a 040/057, `rac-ia`, testes) e plano aprovado com as decisões 1 a 8.
- **Código (local, sem commit, nada aplicado nem publicado):** `nucleo.js` (correspondência de produto e de estabelecimento com corte de 70% por Jaccard simétrico e travas de marca/tamanho/embalagem/variante, decisões da entrada, quatro estados da nota, leitura da resposta; `SEG_TABELAS` com `notas_fiscais_entradas`); `supabase/059_central_fiscal_entrada_unica.sql` (tabela `notas_fiscais_entradas`, RPCs `nota_fiscal_confirmar` e `nota_fiscal_entrada_mercado`, ajudantes internos, gatilho de revisão, catálogo/`seguranca_estado()`) e `conferencias/059_conferir_producao.sql`; `js/fiscal.js` (seletor único, fila com progresso, cartão com a compra no Mercado, botão único "Estou de acordo", resultado único, "Tentar de novo", lista com quatro estados, nota antiga com confirmação individual); `index.html` (estilo); `sw.js`/`js/app.js`/`index.html` na versão `2026-11-16.6`; `scripts/calibrar_correspondencia.mjs`; `040` marcada como substituída (recusa-se a rodar).
- **Testes:** novos `banco_entrada_unica` (PGlite, 17) e `fiscal_correspondencia` (7); `fiscal_foto_gravar`, `fiscal_validacao`, `fiscal_tela`, `fiscal_ia`, `banco_foto_pdf_site`, `banco_casa_radar_fiscal` e os guardas de migration/catálogo reescritos ou ajustados para o fluxo novo (nenhum teste foi apagado para passar sem equivalente). Resultado da suíte completa no relatório do lote.
- Documentação: `docs/fiscal.md` (seção "Confirmação única"), `docs/seguranca.md`, `docs/mapa.md`, `README.md`, `docs/planejamento/` (01, 06, 07, 08).

### 2. O que estamos fazendo
- Ajustes pedidos pelo dono depois do relatório (16/11/2026): (1) a confiança baixa da IA volta a esconder o botão (a revisão humana não substitui a validação mínima; vale o editor que já existia); (2) recuperação técnica provada em teste (nota, original e confirmação preservados; falha registrada; "Tentar de novo" sem nova leitura nem confirmação; sem duplicar); (3) suíte completa reexecutada. A 057 **já está aplicada** em produção (informado pelo dono): não reaplicar.
- Aguardando a autorização do dono para qualquer passo de produção. **Nada foi commitado, empurrado, publicado nem aplicado**; a `059` não foi rodada no Supabase real; nenhuma chamada de IA foi feita.

### 3. O que vamos fazer
- Dono, na ordem: (1) conferir o relatório; (2) a `057` já está aplicada: não reaplicar; (3) rodar a `059` no SQL Editor e a conferência `059`; (4) autorizar commit/PR/publicação do site; (5) teste real com uma nota (XML e foto) e, se quiser, calibrar os 70% com `scripts/calibrar_correspondencia.mjs` usando os produtos reais. Depois: decidir sobre estudo de viabilidade da consulta à SEFAZ (continua fora do escopo).

## 16/11/2026 · RAC Inbox — os ← do app saíam do Inbox (versão `2026-11-16.3`)

### 1. O que fizemos
- Causa: `voltarPagina()` usa `history.back()` e as telas internas do Inbox não criam histórico. Correção: gancho `VOLTAR_LOCAL` (app.js) + `inboxVoltar()` (lista → menu das caixas; leitura/escrever/formulário/Opções desfeitos antes de sair; do menu o app sai). Testes no DOM de teste e em Chromium (o último falha sem a correção). Documentado em `docs/inbox.md`.

### 2. O que estamos fazendo
- PR para revisão. Só o site; sem SQL, função ou Worker.

### 3. O que vamos fazer
- Dono confere no iPhone depois de publicado: da lista, ← leva ao menu do Inbox; do menu, ← sai.


## 20/11/2026 · Central Fiscal: correção após o teste real da versão 2026-11-16.6 (branch `claude/central-fiscal-rac-redesign-r9r578`, versão `2026-11-20.1`)

### 1. O que fizemos
- O teste real mostrou que o fluxo não correspondia ao aprovado: a confiança da IA (mínimo de 90%, com teto de 85% quando a IA marcava campo incerto) e a caixa "Conferi" ainda impediam a confirmação. Correção em um lote, **sem migration nova** (a 059 aplicada fica como está; as funções 037/039/059 não mudaram).
- **Confiança só informa**; removidos o mínimo de 90%, o teto de 85% e a caixa "Conferi" (editor e lista). O clique em "Estou de acordo" vai ao banco como `revisada = true` com a confiança real. Bloqueia só impedimento real, sempre com o motivo: dado essencial ausente, conta que não fecha, cancelada/rejeitada, conflito de chave, duplicidade.
- **Campo não impresso não é erro** (subtotal, descontos, frete, outras, valor pago, número, série, CNPJ, protocolo e chave): nada é inventado; cartão separa não impresso × ilegível × divergência real. Foto/PDF sem chave legível entra como pendente fiscal.
- **QR Code da NFC-e** lido no aparelho (jsQR 1.4.0 por CDN, versão exata): chave validada (DV) complementa a IA; divergência vira conflito mostrado e decidido no formulário; sem QR/ilegível/leitor indisponível segue só com a IA. **Consulta à SEFAZ-SP avaliada e não implementada** (proteção antirobô; nada contornado); QR e consulta nunca mudam a situação fiscal nem bloqueiam o Mercado.
- Testes: novo `fiscal_qr` (12); `fiscal`, `fiscal_ia`, `fiscal_foto_gravar`, `fiscal_validacao`, `fiscal_tela` ajustados e ampliados; `banco_entrada_unica` ganhou o teste do banco real com confiança baixa e campos não impressos. Documentação em `docs/fiscal.md`.

### 2. O que estamos fazendo
- Aguardando a autorização do dono para commit, push, PR e publicação (nada foi publicado desta correção).

### 3. O que vamos fazer
- Dono: autorizar a publicação; testar com notas reais (foto com QR, foto sem QR, PDF) e informar se o QR foi lido; decidir sobre estudo de canal oficial para a consulta (continua fora).

## 20/11/2026 · Central Fiscal: lote integrado definitivo (2º comando do dono; branch `claude/central-fiscal-rac-redesign-r9r578`, versão `2026-11-20.1`)

### 1. O que fizemos
- **Regra de confiança corrigida pelo dono:** mínimo de **60%** para permitir a confirmação humana; **60–69%** confirma com aviso de baixa confiança; **70% ou mais** normal (substitui a regra "só informa" do lote anterior do mesmo dia). O banco repete o piso de 60% (migration 060, dentro de `nota_fiscal_confirmar`).
- **Entrada no Mercado sem segunda ação:** a 060 (proposta) retoma sozinha as entradas confirmadas que falharam (job SQL `fiscal-entradas`, a cada 6 h, intervalo crescente, até 6 tentativas), pelas decisões guardadas, sem nova confirmação, sem duplicar compra; reconciliação liga notas antigas a compras que já existem (mesma chave) sem criar compra nem inventar confirmação. Estados de Mercado na tela: Não lançada, Lançada, Falha na entrada, Aguardando nova tentativa, separados da situação fiscal.
- **Validação fiscal diária (código pronto, sem acesso oficial):** funções do banco `nf_validacao_pendentes`/`nf_validacao_registrar` (situação só muda com evidência oficial; histórico sem duplicar; cancelamento posterior marca a compra para revisão), tabela `notas_fiscais_consultas`, Edge Function `fiscal-consulta` (não publicada) e agendamento diário 061 (proposta). **Limite real:** o web service da SEFAZ exige certificado digital e endereço por UF; sem eles a rodada registra "indisponível" e nada muda. Não foi possível verificar o formato contra a SEFAZ real.
- Monitor: duas rotinas novas; Documento 05, `mapa`, `seguranca`, `fiscal.md` atualizados; conferências só leitura `060_conferir_producao.sql` e `060_diagnostico_notas.sql`.
- Testes: `banco_fiscal_rotinas` (7, PGlite) e `fiscal_consulta` (6) novos; `fiscal`, `fiscal_ia`, `fiscal_foto_gravar`, `fiscal_correspondencia`, `banco_foto_pdf_site`, `monitor` e os guardas (`central`, `seguranca`, `seguranca_catalogo`, `banco_lote3`) ajustados. A causa exata da nota "sem entrada" em produção não pôde ser provada sem ler o banco de produção (não autorizado): ver o diagnóstico só leitura.

### 2. O que estamos fazendo
- Validação final (suíte completa, `git diff --check`) e relatório. Nada foi commitado, enviado, aplicado em produção nem publicado; aguardando a autorização do dono.

### 3. O que vamos fazer
- Dono: autorizar commit/push/PR; aplicar a 060, publicar a função `fiscal-consulta`, aplicar a 061 e publicar o site (nessa ordem); rodar `060_diagnostico_notas.sql`; decidir sobre o certificado digital e os endereços da SEFAZ (sem eles a consulta oficial fica "indisponível").

## 20/11/2026 · Central Fiscal: preparação para revisão, SEFAZ fora do escopo (mesma branch)

### 1. O que fizemos
- Por decisão do dono, a consulta oficial à SEFAZ ficou para um lote futuro: a função `fiscal-consulta` só age com `FISCAL_CONSULTA_ATIVA=1` e certificado (padrão: desligada, não lê nem grava nada); a 061 saiu da sequência e ficou em `supabase/propostas/`; o Monitor perdeu a rotina `fiscal-validacao`; a tela diz "Validação oficial automática ainda não habilitada". Nenhum Secret da SEFAZ é necessário. Entrada automática, recuperação, reconciliação, QR e regra de 60/70% não foram tocados.

### 2. O que estamos fazendo
- Nada em produção: a branch aguarda a revisão do dono (sem PR, merge, SQL, função ou site).

### 3. O que vamos fazer
- Dono: revisar; aplicar a 060 e publicar o site quando autorizar. Lote futuro: certificado A1, endereços por UF, função, 061.

## 20/11/2026 · Mercado: categoria Farmácia e correção do fallback para Mercearia (versão `2026-11-20.2`)

### 1. O que fizemos
- O teste real da Central Fiscal foi concluído com sucesso (nota da Raia Drogasil de 19/11/2026, R$ 569,99, dois itens, valores e descontos corretos, compra registrada). Defeito: os dois medicamentos saíram como Mercearia.
- **Causa raiz:** não havia categoria Farmácia nem regra de medicamento, e a entrada automática trocava "sem classificação" por "Mercearia". Correção: Farmácia virou a 12ª categoria oficial; regra de medicamento por princípio ativo, marca, dose e forma farmacêutica sem ambiguidade (higiene continua Higiene Pessoal; o estabelecimento nunca classifica); sem classificação segura o produto recebe a etiqueta neutra "Outros" + revisar, nunca Mercearia. Nenhuma migration, nenhum dado de produção alterado; a compra da Drogasil já registrada fica como está (correção manual pela tela).
- Testes novos em `mercado_classificacao`; `alimentacao`, `mercado_reclassificar`, `mercado_comparar` e `fiscal_correspondencia` ajustados.

### 2. O que estamos fazendo
- Publicação pelo fluxo normal (PR, checks, merge, GitHub Pages).

### 3. O que vamos fazer
- Dono: corrigir a categoria dos dois itens da Drogasil em Mercado → Notas → Editar item; aplicar a migration 060 (pendente desde o lote anterior).

## 20/11/2026 · RAC Knowledge: memória técnica permanente (branch `claude/rac-knowledge-module-h1tc3r`)

### 1. O que fizemos
- Auditoria da arquitetura (rotas, módulos do dono, migrations 051/056, catálogo de segurança, backup, MFA) e decisão: duas tabelas novas (`conhecimento`, `conhecimento_historico`), porque `erros`/`rotina_log` são logs técnicos e `pessoal` é chave-valor.
- Migration `062_conhecimento.sql` (**aplicada em produção em 20/11/2026 via Supabase MCP e conferida**): RLS só do dono + trava mfa, anon e service_role sem acesso, histórico gravado por gatilho (site só lê), sem DELETE pelo site, gatilho que recusa segredo/CPF, catálogo da auditoria; conferência só leitura.
- Tela `#conhecimento` (`js/conhecimento.js`, menu Sistema, só do dono): busca, filtros, detalhe, novo, erro rápido, edição, histórico com restauração, importação do repositório e cópia para o agente; regras puras `NUCLEO.kn*`.
- Ponte com os agentes: `scripts/conhecimento.mjs`, 30 registros iniciais em `docs/conhecimento/registros/` e índice; protocolo obrigatório no `CLAUDE.md`; `docs/conhecimento.md`.
- Testes novos: `conhecimento_nucleo`, `conhecimento_sql` (PGlite), `conhecimento_tela`; ajustados `rotas`, `design_system`, `seguranca`, `seguranca_catalogo`, `inbox_notificacao_abrir` (versão). Versão `2026-11-20.3` (sw.js, app.js, index.html).

### 2. O que estamos fazendo
- PR #54 aberto; checks do CI e merge a confirmar. Supabase MCP conectado pelo dono; 062 aplicada e conferida (ver acima). Site ainda não publicado.

### 3. O que vamos fazer
- Merge do PR #54 e confirmação do site publicado (`2026-11-20.3`); dono: abrir RAC Knowledge → ⇄ Repositório → Importar; opcionalmente liberar `Bash(node scripts/conhecimento.mjs *)` em `.claude/settings.json`.

## 20/11/2026 · RAC Knowledge: reforço do protocolo (lote pequeno)

### 1. O que fizemos
- **RAC Knowledge em produção**: PR #54 mesclado (`8ddb6ed`), CI da `main` e Pages verdes, versão `2026-11-20.3` na `main`; migration 062 aplicada e conferida pelo Supabase MCP. O site publicado não foi aberto por esta sessão (o proxy bloqueia o domínio).
- Reforço do protocolo, pedido pelo dono: lembrete "Antes de qualquer trabalho" no topo do `CLAUDE.md`; checklist de conclusão (decisão, erro, procedimento, estado, índice, commit do lote) e linha obrigatória "RAC Knowledge: registrado … / nada novo, porque …" no relatório final; `.claude/settings.json` libera só `node scripts/conhecimento.mjs` com `antes`, `buscar`, `listar`, `ver`, `novo`, `indice` e `verificar`; o `novo` recusa nome de arquivo com barra ou `..`. Testes: `permissoes` (lista fechada e variantes perigosas) e `conhecimento_nucleo`. Registros novos: decisão da permissão e erro "estado deduzido da documentação diverge do banco"; estado do projeto corrigido pelo `list_migrations` (aplicadas 051–057, 059, 060, 062; pendentes 050 e 058).

### 2. O que estamos fazendo
- PR do reforço aberto; checks do CI e merge a confirmar. Sem banco, migration, interface ou site alterados.

### 3. O que vamos fazer
- Dono: importar os registros no site (RAC Knowledge → ⇄ Repositório); decidir quando aplicar a 050 (catálogo) e a 058; conferir o site publicado no iPhone.

## 20/11/2026 · RAC Inbox: cartão E-mail do Início integrado ao Inbox (versão `2026-11-20.4`)

### 1. O que fizemos
- Auditoria: código do Inbox (I1, I2, I3, I3.2, automático) lido; banco conferido em leitura (migrations 051 a 056 aplicadas; função `rac-inbox` v10 ativa, `verify_jwt=true`). PRs: #45 aproveitado (merge nesta branch); #15 (docs, base antiga) e #17 (POC Draft, "não mesclar") não tocados.
- Cartão E-mail do Início agora é do Inbox (`inboxCartao`, `NUCLEO.inbCartao`): contas do Inbox com não lidas reais, estado, Atualizar por conta e Abrir na conta; as duas contas Gmail seguem identificadas como "Fora do Inbox". Leitura direta do Gmail no cartão removida.
- Testes: `inbox_inicio` (13) novo e teste Chromium a 390/820/1440 px. Detalhes em `docs/inbox.md` ("Início").

### 2. O que estamos fazendo
- PR para revisão. Sem SQL, função, Worker ou secrets alterados; nada publicado.

### 3. O que vamos fazer
- Dono: mesclar e conferir no iPhone; decidir o Gmail no Inbox (projeto Google Cloud/OAuth, secret, publicação, migration) e a validação real da I3.2. Depois: Gmail no Inbox e migração de Compras/Carreira/alertas de vagas, que ainda leem o Gmail pelo navegador.

## 20/11/2026 · RAC Inbox I4: Gmail e Outlook por OAuth, lote 1 (conexão e custódia; versão `2026-11-20.5`)

### 1. O que fizemos
- Novo escopo do dono: Inbox só concluído com iCloud, as duas contas Gmail e uma Outlook conectadas e em uso real, validação final no iPhone. Auditoria da arquitetura (`Worker` do serviço, cofre, contrato, cache por `uid`) e decisão de reaproveitar tudo.
- **Lote 1 (fundação):** OAuth 2.0 com PKCE e state de uso único (`oauth.ts`, migration 063 pendente, operações `oauth_iniciar`/`oauth_concluir`), troca do código só na função autenticada, conferência da conta autorizada, só o refresh token no Vault, renovação a cada operação, desconexão com revogação no Google, tela Conectar/Reconectar/Desconectar, retorno do provedor em memória e cartão do Início com as contas dos três provedores. Testes novos: `inbox_oauth` (18) e `inbox_oauth_tela` (7); suíte completa verde.
- Instruções exatas dos consoles Google Cloud e Microsoft Entra, Secrets e URI de redirecionamento em `docs/inbox.md` (I4).

### 2. O que estamos fazendo
- PR #56 (branch `claude/bold-franklin-51d7uv`) acumula o cartão do Início e este lote. Nada publicado, nenhum SQL aplicado, nenhum secret criado, nenhuma chamada ao Google ou à Microsoft.

### 3. O que vamos fazer
- Lotes 2 a 5 (nada implementado ainda): Gmail leitura/sincronização, Outlook leitura/sincronização (uid sintético por pasta, mesmo funil), envio/resposta/encaminhamento, gerenciamento, automático/notificações, migração de Compras/Carreira/vagas e remoção do `gmApi`. Dono: criar os apps no Google Cloud e no Entra, cadastrar os Secrets, aplicar a 063 e republicar a função; depois validar no iPhone.

## 20/11/2026 · RAC Inbox I4 lote 2: leitura e sincronização do Gmail (versão `2026-11-20.6`, função `rac-inbox@i4.1`)

### 1. O que fizemos
- O dono validou em produção o lote 1: a conta Gmail conectou ("Conta conectada"), mas a tela dizia sem leitura e não havia Sincronizar (esperado). Implementada a leitura: adaptador `gmail.ts` com a forma do Worker do iCloud, uid sintético por pasta (ID do Gmail em `id_externo`), pastas, sincronização pelo mesmo algoritmo, leitura de mensagem e anexo, tratamento de token expirado. Tela e cartão do Início: Gmail conectado passa a ter Sincronizar/Atualizar; Nova mensagem e organizar ficam desligados para Gmail. Testes: `inbox_gmail` (9) e ajustes; suíte completa verde.

### 2. O que estamos fazendo
- PR #56 atualizado. Nada publicado: o dono precisa republicar a função e o site; sem SQL nem secret novos. Sem prova com mensagens reais.

### 3. O que vamos fazer
- Lotes seguintes: envio/resposta/encaminhamento e gerenciamento do Gmail; sincronização incremental e automática; Outlook (Graph) completo; migração de Compras/Carreira/vagas; validação no iPhone.

## 20/11/2026 · RAC Inbox: menu com seção Contas e Gerenciar contas (versão `2026-11-20.7`)

### 1. O que fizemos
- Conferido: PRs #56 e #57 mesclados; lote do Gmail (função `i4.1`) fora do escopo desta interface. Branch nova `claude/inbox-menu-contas` a partir da `main`.
- Tela de mensagens sem cartões de conexão; menu com Caixa unificada, seção **Contas** recolhível (contas e pastas por conta, não lidas) e **Gerenciar contas** (cartão por conta com provedor, estado, última sincronização e só as ações que o provedor implementa). Sem mudança em OAuth, credenciais, sincronização, função, banco ou Worker. Testes: `inbox_menu_contas` (10) e Chromium a 390/820/1440 px; suíte completa verde.

### 2. O que estamos fazendo
- PR para revisão; sem publicação.

### 3. O que vamos fazer
- Dono: mesclar, conferir no iPhone. Depois: envio/gerenciamento do Gmail, sincronização automática, Outlook, migração de Compras/Carreira/vagas.

## 20/11/2026 · RAC Inbox: menu e Gerenciar contas conforme o protótipo (versão `2026-11-20.8`)

### 1. O que fizemos
- Causa do defeito do #58: estado de expansão por conta no menu (várias árvores abertas). Removido: só a conta selecionada mostra "Pastas (conta)". Menu reorganizado como no protótipo (Caixa unificada, Contas compactas na ordem da conexão, Pastas da conta, Gerenciar contas no rodapé fixo). Sincronizar permanece no cabeçalho com a palavra (inativo e explicado quando não há conta que leia). Gerenciar contas com um cartão por conta, ícones por ação e Sincronizar tudo. Sem mudança em OAuth, credenciais, sincronização, função, banco ou Worker. Testes e capturas no PR.

### 2. O que estamos fazendo
- PR para revisão visual; sem merge nem publicação até a validação do dono.

### 3. O que vamos fazer
- Dono: validar as capturas e o iPhone; depois mesclar. Próximos lotes do Inbox: envio/gerenciamento do Gmail, sincronização automática, Outlook.

## 20/11/2026 · RAC Inbox: fidelidade visual ao protótipo (PR #59, versão `2026-11-20.9`)

### 1. O que fizemos
- Menu lateral do iPhone/tablet como painel à esquerda sobreposto às mensagens, com véu escurecido, fechamento ao tocar fora, acima da barra inferior e das áreas seguras; barra azul no cabeçalho com Sincronizar integrado (contraste conferido). Sem mudança de lógica, hierarquia, OAuth, banco, função ou Worker. Testes de navegador atualizados (390/820/1440 px) e novas capturas.

### 2. O que estamos fazendo
- PR #59 atualizado para a validação visual do dono (autorizado o merge após a correção).

### 3. O que vamos fazer
- Merge após CI verde; dono confere no iPhone. Depois: envio/gerenciamento do Gmail, sincronização automática, Outlook.


## 20/11/2026 · Central de Compras: painéis por área de consumo e gestão de categorias (versão `2026-11-20.10`, em PR)

### 1. O que fizemos
- Modelo de áreas de consumo no núcleo (`ar*`): cada item pertence a uma categoria e cada categoria a uma área; Mercado, Automotivo, Farmácia e Bebê/Infantil de fábrica, com as 13 associações iniciais pedidas; áreas e categorias novas criadas pelo dono, sem mudar código. Nenhuma outra categoria foi atribuída sozinha (Tecnologia, Saúde, Vestuário, Pet, Alimentação, Outros e as personalizadas ficam "sem área").
- Painel de cada área (mesma tela da Central, reduzida aos itens da área), "Por área de consumo" na Central (Σ áreas + não classificados + ajustes = total) e **Gestão de categorias** (`#mercado/categorias`). Painel do Mercado do dono só soma a área Mercado. Frete, taxas e descontos gerais não são rateados.
- Configuração em `PESSOAL["mercado-areas"]` (tabela `pessoal`, MFA, backup).
- **Correção de regra do dono (mesmo dia):** a Fernanda tem acesso integral e igual dentro da Central de Compras (áreas, painéis, Gestão de categorias, criar/editar/excluir, associações), com a configuração compartilhada. Implementado: chave em `PESSOAL_CASA`, telas liberadas para a casa, migration **064** (depois aplicada e conferida em produção pelo ChatGPT, informado pelo dono) e testes dono × casa (`areas_consumo`, `banco_casa_areas` em PGlite).
- Testes: `tests/areas_consumo.test.mjs` (19 testes cobrindo os 14 pontos pedidos); dois testes antigos ajustados de propósito (Painel agora testado como casa; regex de rota). Documentação: `docs/central-areas.md`, `docs/mapa.md`, `docs/central-compras.md`, `docs/mercado-classificacao.md`, `docs/painel.md`, `docs/seguranca.md`.

### 2. O que estamos fazendo
- PR #60 atualizado com a `main` (merge limpo, só `newsletter.json` mudou), CI do `05758a5` verde; 064 aplicada e conferida pelo ChatGPT; aguardando revisão final. Sem merge e sem publicação do site.

### 3. O que vamos fazer
- Dono: revisar, mesclar e publicar o site (a 064 já está aplicada), conferir no iPhone e associar as categorias sem área. Depois, se quiser: filtrar Preços, Consumo, Comparar e Produtos por área.

## 20/11/2026 · Central de Compras: navegação reorganizada (versão `2026-11-20.11`, novo PR)

### 1. O que fizemos
- O commit `0c20884` (navegação) ficou de fora do PR #60 mesclado. Branch sincronizada com a `main` por merge (sem rebase, `0c20884` preservado) e versão trocada para `2026-11-20.11` (sw.js, js/app.js, index.html).
- Navegação (pedido do dono): caixa principal com Central, Mercado, Automotivo, Farmácia e Bebê/Infantil; linha inferior com Painel do Mercado, Preços, Consumo, Comparar, Não classificados e Gestão de categorias. Sem mudança funcional.

### 2. O que estamos fazendo
- Novo PR em revisão; CI a conferir. Sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: revisar, mesclar e conferir no iPhone.

## 21/11/2026 · Central de Compras: lote A, motor único de painel (versão `2026-11-21.1`, em PR)

### 1. O que fizemos
- PR #61 (navegação) mesclado em 21/11/2026 (decisão do dono). Corrigido o teste do Inbox `inbox_menu_contas`, que quebrava na virada do dia (relógio fixo).
- Lote A (desenho aprovado pelo dono): o Painel do Mercado virou o motor único de painel, com área e fonte unificada (notas + pedidos online). Mercado, Automotivo, Farmácia, Bebê/Infantil, áreas novas e a Central usam o mesmo painel; Central com gasto incluindo ajustes de pedidos, "Por área", "Por canal" e conferência; períodos 12 meses e Tudo; comparação de dois períodos livres e variação de preço por produto em cada painel.
- Teste de regressão com a saída do Painel de antes (6 cenários idênticos); testes de áreas, Central e comparação atualizados. Sem migration, SQL, função ou regra financeira alterada.

### 2. O que estamos fazendo
- PR do lote A para revisão (CI a conferir); sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone. Depois, lote B (área Delivery e fim da página Alimentação) e lote C (Central Fiscal como Entrada, Compras online dentro dela; mensagens de "pendente" fora da tela).

## 21/11/2026 · Central de Compras: lote B, área Delivery e fim da página Alimentação (versão `2026-11-21.2`, em PR)

### 1. O que fizemos
- PR #62 (lote A) mesclado a pedido do dono. Lote B: pedidos de delivery e restaurante viram compras da Central (área Delivery, categorias Delivery e Restaurante; taxas, gorjeta e descontos como ajustes, sem ratear); a Central passa a somar o delivery.
- A página Alimentação deixou de ser tela de consulta: ficou só a entrada do pedido (novo, editar, ver), sem item no menu; botão + Adicionar pedido na Central; links antigos abrem o painel Delivery. Tabelas, RPC, view, backup e dados intocados.

### 2. O que estamos fazendo
- PR do lote B para revisão (CI a conferir); sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone (painel Delivery, botão + Adicionar pedido, a Central com o delivery somado). Depois, lote C (Central Fiscal como Entrada, Compras online dentro dela, mensagens de "pendente" fora da tela).

## 21/11/2026 · Central de Compras: lote C, Central Fiscal como Entrada (versão `2026-11-21.3`, em PR)

### 1. O que fizemos
- PR #63 (lote B) mesclado a pedido do dono, depois de rerodar o CI (falha 522 de rede no teste que fala com o Supabase). Lote C: a Central Fiscal ganhou os atalhos de entrada (notas, pedidos online, importar, delivery); Compras online virou "Pedidos online", só entrada, sem Resumo/Produtos/loja/categoria nem recorrências e sem item no menu; "pendente" saiu da tela da Central Fiscal (chip, linha, frases e aviso), só exibição.
- Sem SQL, função ou migration; nenhuma nota ou pedido alterado. Testes das telas removidas ajustados; novo `tests/entrada_fiscal.test.mjs`.

### 2. O que estamos fazendo
- PR do lote C para revisão (CI a conferir); sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone. Depois, o lote da SEFAZ (estados e consulta oficial) quando quiser retomar; filtros por área em Preços/Consumo/Comparar, se desejado.

## 21/11/2026 · Central de Compras: lote D, Preços, Consumo e Comparar por área (versão `2026-11-21.4`, em PR)

### 1. O que fizemos
- PR #64 (lote C) mesclado a pedido do dono. Lote D: as abas Preços, Consumo e Comparar ganharam o seletor de área e usam a fonte unificada (notas, pedidos online e delivery) reduzida à área; categorias das listas só da área escolhida. Sem SQL, função ou migration; contas e exportações inalteradas.

### 2. O que estamos fazendo
- PR do lote D para revisão (CI a conferir); sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone. Depois, o lote da SEFAZ (estados e consulta oficial) e a limpeza do código das telas que saíram, quando quiser.

## 21/11/2026 · Central Fiscal: lista de notas silenciosa (lote E, versão `2026-11-21.5`, no PR do lote D)

### 1. O que fizemos
- A pedido do dono (itens e valores já estão certos; SEFAZ não é necessária): a lista "Notas já gravadas" mostra a nota normal sem etiquetas; só aparecem Cancelada/Rejeitada e o que não entrou no Mercado. Só exibição, sem SQL.

### 2. O que estamos fazendo
- Junto ao PR do lote D (mesma branch), para revisão; sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone. Depois, limpeza do código obsoleto das telas que saíram, se quiser.

## 21/11/2026 · Inbox: endereço da conta Outlook corrigido e leitura do Outlook (I4 lote 3, versão `2026-11-21.6`, função `rac-inbox@i4.2`)

### 1. O que fizemos
- Endereço da conta Outlook corrigido em produção por `UPDATE` de uma linha em `inbox_contas` (de `.com` para `.com.br`), autorizado pelo dono; o dono reconectou e a Microsoft confirmou. Nenhum código tinha o endereço.
- Leitura e sincronização do Outlook em código (`outlook.ts`, Microsoft Graph, só GET), mesmo funil do Gmail e do iCloud; `sync.ts` aceita o ID da Graph; o servidor regrava o refresh token novo da Microsoft; a tela libera Sincronizar e Testar conexão para o Outlook. Testes novos em `tests/inbox_outlook.test.mjs` e ajustes dos que diziam "Outlook não lê". Sem SQL.

### 2. O que estamos fazendo
- Lote pronto no branch, não publicado; a Graph real ainda não foi provada com mensagens reais.

### 3. O que vamos fazer
- Dono: republicar `rac-inbox` (`i4.2`) e o site, abrir a conta Outlook e tocar em Sincronizar; reportar o que aparecer. Depois: envio e gerenciamento (Gmail e Outlook), `delta`/`history` e sincronização automática.

## 21/11/2026 · Inbox I4 lote 4: central de e-mail completa para Gmail, Outlook e iCloud (versão `2026-11-21.8`, função `rac-inbox@i4.3`; a `.7` ficou com o lote G da Central, já na `main`)

### 1. O que fizemos
- Desenho aprovado pelo dono (abordagem A, rotina mantida em 10 min, sem marcador do Gmail e sem SQL) e implementado em código na mesma branch: `gmail.ts` e `outlook.ts` respondem os mesmos verbos de Worker do iCloud (marcar lida/não lida, mover, verificar, enviar), então `organizar.ts` e `envio.ts` (trava anti-duplicação, incerto nunca repetido, conferência do estado real) valem para os três provedores. Apagar = Lixeira; nada apaga de vez.
- `servico.ts`: `abrirWorkerOauth` extraído e `ESCRITA_OAUTH` (interruptor). `rotina.ts`/`repositorio.ts`: a rotina de 10 min inclui Gmail e Outlook com aviso de e-mail novo. Site: Gmail e Outlook com envio e ações liberados, 6º botão Inbox na barra de baixo (só o dono) com o número de não lidas.
- Testes: 5 arquivos novos (provedores simulados e PGlite) e ajustes dos que afirmavam "não escreve". Nenhum SQL, migration ou secret.

### 2. O que estamos fazendo
- Código pronto na branch, **não publicado e não provado com mensagens reais** (Gmail e Outlook reais ainda não foram usados para enviar, arquivar ou apagar).

### 3. O que vamos fazer
- Dono: republicar `rac-inbox` (`i4.3`), publicar o site e testar no iPhone entre as próprias contas (sincronizar, lida, arquivar, apagar, enviar, responder, encaminhar; depois aguardar a rotina e o aviso).
- Depois: anexos e rascunhos no envio, esvaziar lixeira, marcador de mudança do Gmail (migration 065) e push em tempo real, se o dono quiser.

## 21/11/2026 · Central de Compras: lote F, tela mais direta (versão `2026-11-21.6`, em PR)

### 1. O que fizemos
- PR #65 (lotes D e E) mesclado. Lote F, a pedido do dono: Últimas compras (3) no topo, números do mês logo depois, filtros abaixo, análises longas recolhidas, cabeçalho curto e + Adicionar nota abrindo a Central Fiscal (a página antiga em demonstração deixou de ser aberta). Só exibição; sem SQL.

### 2. O que estamos fazendo
- PR do lote F para revisão (CI a conferir); sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone. Depois, limpeza do código obsoleto (inclui a função da foto antiga), se quiser.

## 21/11/2026 · Limpeza de código obsoleto (lote G, versão `2026-11-21.7`, em PR)

### 1. O que fizemos
- PR #66 (lote F) mesclado. Lote G, a pedido do dono: removido o código sem uso das telas que saíram (fluxo antigo "Nota pela foto" do Mercado, evolução antiga da Central, helpers da Compras online, CSS das listas antigas). Nenhuma tela, regra ou dado mudou; Edge Functions, banco e funções puras do núcleo intocados.

### 2. O que estamos fazendo
- PR do lote G para revisão (CI a conferir); sem merge e sem publicação.

### 3. O que vamos fazer
- Dono: conferir no iPhone. Sem pendências técnicas planejadas.

## 21/11/2026 · Central Fiscal: campo "Tenho só a chave" (versão `2026-11-21.9`, em branch)

### 1. O que fizemos
- A pedido do dono, cartão na Central Fiscal para colar a chave de acesso (44 dígitos ou endereço do QR Code): confere no aparelho, mostra o que a chave informa, diz se a nota já está na Central Fiscal e oferece copiar a chave e abrir a consulta oficial. Não grava, não consulta a SEFAZ e não lança compra (a chave não traz itens nem valores). `NUCLEO.nfChaveColada` e `nfConsultaChave` em `nucleo.js`; `tests/fiscal_chave.test.mjs`. Nenhum SQL, função ou secret.

### 2. O que estamos fazendo
- Código na branch `claude/amazing-brown-ssqn68`, **não publicado**. Os links da consulta oficial apontam para a página inicial dos portais e não foram abertos (sem rede aqui).

### 3. O que vamos fazer
- Dono: conferir no iPhone (colar uma chave real, abrir o link, enviar o PDF). Se quiser lançar só pela chave no futuro, depende da consulta oficial à SEFAZ (certificado digital; lote futuro já decidido).

## 22/11/2026 · Reestruturação visual, Lote 1: o Hoje como tela inicial do dono (versão `2026-11-22.1`, em branch)

### 1. O que fizemos
- A pedido do dono (o Início tinha cartões que ele não usa; o Hoje é mais útil), desenho e plano em `docs/planejamento/11-reestruturacao-visual.md`, aprovados por ele. Lote 1 implementado e testado: o app do dono abre no **Hoje** (`rotaInicial()`); o **Início saiu do menu** (a rota `#inicio` continua existindo); a Fernanda não muda (continua no Mercado). O Hoje ganhou uma **faixa fina** (atenção, gasto, orçamento ou projeção, prontidão) no lugar dos quatro cartões grandes e os blocos **E-mails, Newsletter, Esportes e Sorocaba** depois da Saúde, reaproveitando os cartões do Início (sem IA). A Newsletter mostra "Atualizada às HH:MM" e quantos destaques são novos desde a última visita (`NUCLEO.nlNovos`). Barra de baixo do celular: Hoje, MBA, Saúde, Compras, Inbox (a Agenda saiu da barra).
- Testes: `tests/rotas.test.mjs` (equivalência com o roteador de antes, com as exceções da abertura declaradas), `tests/hoje.test.mjs`, `tests/newsletter.test.mjs`, `tests/design_system.test.mjs`, rodados pelo `scripts/nuvem_testes.sh` (Node 24). Sem SQL, função, secret ou IA paga.

### 2. O que estamos fazendo
- Branch `claude/peaceful-hopper-84odeu`; PR, CI, merge e publicação ainda **não confirmados** neste registro (ver a linha de correção abaixo, se houver). Não foi possível ver a tela no navegador nesta sessão: a conferência visual é do dono, no iPhone.

### 3. O que vamos fazer
- Lote 2: blocos MBA (aula ao vivo ou próxima, avaliações pendentes, boleto, "Onde parei"), Últimas compras e Saúde/Garmin no Hoje. Lote 3: botão **+** contextual por tela, só do dono. Fora de escopo por decisão do dono: horário da newsletter e e-mails externos das 6h/9h.

## 22/11/2026 · Reestruturação visual, Lote 1: merge e publicação confirmados (correção do registro anterior do mesmo dia)

### 1. O que fizemos
- PR #71 **mesclado** na `main` (commit de merge `082bc3e`), com o CI do PR verde no commit testado (`c787aa0`) e sem conflito. Depois do merge: workflow **Testes** da `main` com sucesso (run 330) e **pages build and deployment** com sucesso (run 431), ambos para `082bc3e`. Isto corrige a linha "não confirmados" do registro anterior.

### 2. O que estamos fazendo
- Nada em andamento neste lote. **Não conferido:** a versão `2026-11-22.1` realmente servida pelo site (o domínio não respondeu a partir da máquina da sessão) e o visual no iPhone; as duas conferências são do dono.

### 3. O que vamos fazer
- Lote 2 (blocos MBA, Últimas compras e Saúde/Garmin no Hoje) e lote 3 (botão **+** contextual por tela, só do dono), cada um em PR próprio.

## 22/11/2026 · Hoje: botão de recolher nos cartões (versão `2026-11-22.2`, em branch)

### 1. O que fizemos
- A pedido do dono (a tela do Hoje ficou longa), cada cartão do Hoje (Prioridades, Gastos, Saúde, Análise da IA e Pergunta) ganhou um botão pequeno de recolher ("mostrar menos"), `hjRecolhivel` em `js/hoje.js`. A escolha fica só no aparelho, junto com a dos cartões do Início. Só exibição: nenhum dado, regra, IA, SQL ou função mudou. `tests/hoje.test.mjs`.

### 2. O que estamos fazendo
- Branch `claude/peaceful-hopper-84odeu`, PR a abrir; merge e publicação **não confirmados**. Visual não conferido no navegador (conferência do dono, no iPhone).

### 3. O que vamos fazer
- Lote 2 do Hoje (blocos MBA, Últimas compras e Saúde/Garmin) e, depois, o lote 3 (botão **+** contextual).

## 22/11/2026 · Reestruturação visual, Lote 2: MBA, últimas compras e último treino no Hoje (versão `2026-11-22.3`, em branch)

### 1. O que fizemos
- Logo abaixo da faixa do Hoje, o foco do dono: **MBA e estudos** (aula ao vivo ou próxima, aulas para assistir com "Assistida", avaliações com "Já respondi", boleto e "Onde parei"; alertas para vencido e atrasado) e **Últimas compras** (5 notas mais recentes, só leitura). O cartão de Saúde ganhou o **último treino**, com link para a página do treino (o mapa fica lá). "Aula assistida" é nova e fica em `PESSOAL.mbaFeito` (`au:<id>`), sem tabela nova.
- Testes: `tests/nucleo.test.mjs`, `tests/hoje.test.mjs`, `tests/hoje_foco.test.mjs` (novo; com verificação de mutação). Sem SQL, função, secret ou IA paga.

### 2. O que estamos fazendo
- Branch `claude/peaceful-hopper-84odeu`; PR a abrir; merge e publicação **não confirmados**. Visual não conferido no navegador (conferência do dono).
- **Limite que o dono precisa saber:** o banco não guarda quem lançou a compra, então as Últimas compras não mostram "você ou a Fernanda". Mostrar isso exigiria uma coluna nova (SQL em produção), não feita.

### 3. O que vamos fazer
- Lote 3: botão **+** contextual por tela, só do dono. Opcional: coluna de quem lançou a compra, se o dono quiser (SQL).

## 22/11/2026 · Hoje: botão de recolher e Lote 2 mesclados e publicação confirmada (correção dos dois registros anteriores sobre eles)

### 1. O que fizemos
- PR #73 **mesclado** na `main` (commit de merge `f3b5f99`, versão `2026-11-22.3`), com o CI do PR verde no commit testado (`4a83ffb`) e sem conflito. Depois do merge: workflow **Testes** da `main` com sucesso (run 335) e **pages build and deployment** com sucesso (run 433), ambos para `f3b5f99`. Isto corrige "merge e publicação não confirmados" dos registros do botão de recolher e do Lote 2. O deploy do PR #72 (`fe0b9fb`, run 432) também terminou com sucesso.

### 2. O que estamos fazendo
- Nada em andamento nestes dois itens. **Não conferido:** a versão `2026-11-22.3` realmente servida pelo site (o domínio não respondeu da máquina da sessão) e o visual no iPhone; as duas conferências são do dono.

### 3. O que vamos fazer
- Lote 3 (botão **+** contextual por tela, só do dono). Opcional, só com autorização do dono para SQL: coluna de quem lançou a compra, para o Hoje mostrar "você ou a Fernanda".

## 22/11/2026 · Reestruturação visual, Lote 3: botão + contextual por tela (versão `2026-11-22.4`, em branch)

### 1. O que fizemos
- A pedido do dono, o botão **+** passa a abrir só as ações da tela aberta (campo `acoes` do registro de rotas): Hoje, Agenda, Inbox (nova mensagem), Compras (adicionar nota na Central Fiscal e item na lista), Lista, MBA, Estudos, Carreira, Vagas, Conexões, Olivia, Eddie e Veículos. Telas sem ação não mostram o botão. As ações reaproveitam os formulários, o `#fiscal` e o `inboxCompor("novo")` que já existiam. **A Fernanda não muda:** mantém a folha "Anotar rápido" completa em todas as telas. `tests/captura_contextual.test.mjs` (com verificação de mutação). Sem SQL, função, secret ou IA.

### 2. O que estamos fazendo
- Branch `claude/peaceful-hopper-84odeu`, PR a abrir; merge e publicação **não confirmados**. Visual e toques não conferidos no navegador nem no iPhone (conferência do dono).
- **Limite:** a Saúde ficou sem botão porque o sistema não tem entrada manual de métrica (os dados vêm do relógio). Criar essa entrada é um recurso novo e depende de decisão do dono (qual métrica, onde guardar e onde mostrar).

### 3. O que vamos fazer
- Dono: conferir o **+** em cada tela no iPhone. Depois, se quiser, entrada manual de métrica na Saúde e a coluna de quem lançou a compra (esta exige SQL, só com autorização).

## 22/11/2026 · Lote 3 mesclado e publicação confirmada; falha de rede no CI da main investigada (correção do registro anterior do Lote 3)

### 1. O que fizemos
- PR #75 (Lote 3, botão **+** contextual) **mesclado** na `main` (commit de merge `26ee9c5`, versão `2026-11-22.4`), com o CI do PR verde no commit testado (`9ff25e7`) e sem conflito. Depois do merge: workflow **Testes** da `main` com sucesso (run 339) e **pages build and deployment** com sucesso (run 435), ambos para `26ee9c5`. Isto corrige "merge e publicação não confirmados" do registro do Lote 3.
- **Falha investigada:** o workflow Testes da `main` para `0cca45f` (merge do PR #74, só documentação; run 337) terminou em **falha**. Causa: `tests/banco.test.mjs` ("a tabela/view compras existe no banco e está fechada sem login") chama o Supabase real e recebeu **HTTP 522** (a conexão com o servidor expirou); falha de rede, não de código. Evidências: o commit era só documentação, o CI do próprio PR #74 passou e o run seguinte da `main` (339, que contém tudo de `0cca45f`) passou nesse mesmo teste. Nenhuma execução foi disparada de novo.

### 2. O que estamos fazendo
- Nada em andamento. **Não conferido:** a versão `2026-11-22.4` realmente servida pelo site (o domínio não respondeu da máquina da sessão) e o visual e os toques do **+** no iPhone; as duas conferências são do dono.
- **Observação:** os testes que chamam o banco real pela internet (`tests/banco.test.mjs`) podem falhar por rede sem relação com o código; a decisão de mantê-los assim ou de mudá-los é do dono.

### 3. O que vamos fazer
- Dono: conferir o Hoje e o **+** em cada tela no iPhone e dizer qual botão antigo "nem funcionava". Opcional, dependem de decisão do dono: entrada manual de métrica na Saúde; coluna de quem lançou a compra (exige SQL, só com autorização expressa).

## 22/11/2026 · Reestruturação visual, Lote 4: Hoje mais direto e mais inteligente (versão `2026-11-22.5`, em branch)

### 1. O que fizemos
- A pedido do dono (conferência no iPhone): **Itens do dia** tocáveis (3 à vista e "ver todos" no mesmo lugar) no lugar do cartão Prioridades; **O que mudou desde ontem** logo abaixo, com prontidão, treino, compras, MBA e resultado dos times (linhas só de exibição, fora do pacote da IA); botões Reler as fontes e Custos de IA reorganizados; nova ordem da tela; resumo da IA no topo.
- **IA automática, autorizada pelo dono em 22/11/2026:** até 2 análises pagas por dia, a partir das 6h e das 14h, com o app aberto, **interruptor desligado por padrão** (liga na conta, com aviso de custo). Travas: marca da janela gravada antes de chamar, contagem de chamadas do dia no servidor (`ia_custos`), nunca repete depois de erro, mesmo caminho do botão (cache, chave e teto). CLAUDE.md e o RAC Knowledge atualizados com a exceção. Sem SQL, função, secret nem mudança de limite. **Nenhuma chamada de IA foi feita por mim.**
- Testes: núcleo, Hoje (cenários de gasto, com verificação de mutação), MBA. Entrega pela alternativa A escolhida pelo dono (um PR só).

### 2. O que estamos fazendo
- Branch `claude/peaceful-hopper-84odeu`; verificação visual, suíte completa e PR a fazer; merge e publicação **não confirmados**. O interruptor está **desligado**: nada é gasto até o dono ligar.

### 3. O que vamos fazer
- Dono: conferir o Hoje no iPhone e, se quiser, ligar a análise automática e acompanhar em Custos de IA. Pendentes que dependem do dono: entrada manual de métrica na Saúde; coluna de quem lançou a compra (SQL, só com autorização expressa).

## 22/11/2026 · Lote 4 do Hoje mesclado e publicação confirmada (correção do registro anterior do Lote 4)

### 1. O que fizemos
- PR #77 (Lote 4: itens do dia, o que mudou, botões e IA automática desligada por padrão) **mesclado** na `main` (commit de merge `3150ac2`, versão `2026-11-22.5`), com o CI do PR verde no commit testado (`e7be89a`) e sem conflito. Depois do merge: workflow **Testes** da `main` com sucesso (run 343) e **pages build and deployment** com sucesso (run 438), ambos para `3150ac2`. Isto corrige "merge e publicação não confirmados" do registro do Lote 4.

### 2. O que estamos fazendo
- Nada em andamento neste lote. **A IA automática está DESLIGADA**: nenhuma chamada paga acontece até o dono ligar o interruptor no cartão da análise; nenhuma chamada de IA foi feita pelo agente. **Não conferido:** a versão `2026-11-22.5` realmente servida pelo site (o domínio não respondeu da máquina da sessão) e o visual e os toques no iPhone (a verificação visual foi em Chromium com dados de exemplo, não nos dados nem no aparelho do dono).

### 3. O que vamos fazer
- Dono: conferir o Hoje no iPhone; decidir se e quando liga a análise automática (acompanhar em Custos de IA; o consumo real do mês não pôde ser conferido na sessão); dizer qual botão antigo "nem funcionava". Pendências que dependem de decisão do dono: entrada manual de métrica na Saúde; coluna de quem lançou a compra (SQL, só com autorização expressa). Pendência técnica separada: no cartão de Saúde, o gráfico "Passos por dia" corta a primeira coluna na borda esquerda no celular (já existia).

## 22/11/2026 · Hoje, Lote 5: ícone em cada linha do "O que mudou desde ontem" (versão `2026-11-22.6`, em branch)

### 1. O que fizemos
- A pedido do dono, cada linha do "O que mudou desde ontem" ganhou o ícone do assunto: o da rota (coração para prontidão, treino e passos; carrinho para compras e gastos; capelo para o MBA; vagas; Newsletter) e o **escudo do time** nas linhas de esportes. `rkLista` aceita `ico`; `hjIcone` e os ganchos das fontes (`rota` ou `logo`). Só exibição; sem SQL, função, secret ou IA. `tests/hoje.test.mjs`. Conferido em Chromium no tamanho do iPhone, com dados de exemplo (o escudo foi um substituto, pois a internet externa é bloqueada na sessão).

### 2. O que estamos fazendo
- Branch `claude/peaceful-hopper-84odeu`; PR a abrir; merge e publicação **não confirmados**. A IA automática segue **desligada**.

### 3. O que vamos fazer
- Dono: conferir no iPhone, inclusive os escudos reais dos times, que dependem da internet do aparelho.

## 22/11/2026 · Lote 5 do Hoje mesclado e publicação confirmada (correção do registro anterior do Lote 5)

### 1. O que fizemos
- PR #79 (Lote 5: ícone em cada linha do "O que mudou desde ontem") **mesclado** na `main` (commit de merge `fb65e1e`, versão `2026-11-22.6`), com o CI do PR verde no commit testado (`9f24381`) e sem conflito. Depois do merge: workflow **Testes** da `main` com sucesso (run 347) e **pages build and deployment** com sucesso (run 440), ambos para `fb65e1e`. Isto corrige "merge e publicação não confirmados" do registro do Lote 5.

### 2. O que estamos fazendo
- Nada em andamento. **A IA automática segue DESLIGADA** (nenhuma chamada paga até o dono ligar o interruptor). **Não conferido:** a versão `2026-11-22.6` realmente servida pelo site (o domínio não respondeu da máquina da sessão) e o visual no iPhone, inclusive os escudos reais dos times, que dependem da internet do aparelho (na verificação em Chromium o escudo foi um substituto).

### 3. O que vamos fazer
- Dono: conferir o Hoje no iPhone e decidir se e quando liga a análise automática (acompanhar em Custos de IA). Pendência técnica separada: no cartão de Saúde, o gráfico "Passos por dia" corta a primeira coluna na borda esquerda no celular (já existia).

## 22/11/2026 · Correção visual da Agenda e do cabeçalho da Saúde (versão `2026-11-22.7`, em branch)

### 1. O que fizemos
- A pedido do dono (prints do iPhone): **Agenda** — os cartões de indicadores estavam estreitos e empilhados porque o Lote 1 do Hoje (c787aa0) apagou do `css/rac.css` as regras de `.rh-kpis`, ainda usadas pela Agenda e pelas abas Sono e Atividades da Saúde; regras restauradas. **Saúde** — o botão "Atualizar agora" não fica mais por cima do título (`.sh .rh-hero-acoes` no fluxo) e o botão "Ocultar valores" saiu do cabeçalho (o ajuste continua em Inteligência → Ajustes). Testes: `agenda_tela`, `saude_tela` e `inbox_notificacao_abrir` ajustados/ampliados (teste novo da grade `.rh-kpis`).

### 2. O que estamos fazendo
- Branch `claude/funny-goldberg-0oxo4a`; sem PR, merge nem publicação. **Não conferido:** o visual no iPhone.

### 3. O que vamos fazer
- Dono: conferir Agenda e Saúde no iPhone após a publicação.


## 23/11/2026 · Lote 1 do plano Garmin e Resumo: Treinos sem caminhada e Atividades recentes no Hoje (versão `2026-11-23.1`, em branch)

### 1. O que fizemos
- A pedido do dono: **"treino" não conta caminhada**. Painel (Este mês, Evolução, Comparação, aba Saúde) e Resumo (cartão e detalhe de Treinos, dias com treino, mês mais ativo) usam `NUCLEO.sauContaTreino` (a regra que a meta semanal da Saúde já usava). Esporte, Distância e Passos do Resumo, a lista de atividades e o mapa do treino seguem com todas as atividades. Gastos não mudou.
- **Atividades recentes** saiu do Painel e virou o último bloco do RAC Hoje (`wAtividadesRecentes`, só do dono; a Fernanda não vê o Hoje). Mesmo conteúdo: as 10 mais novas de todas as áreas, com a caminhada incluída.
- Teste novo em `tests/painel.test.mjs`; `tests/navegador.test.mjs` sem o quadro no Painel. Sem SQL, função, secret ou IA.

### 2. O que estamos fazendo
- Branch `claude/lote1-treinos-atividades-hoje`, PR aberto. **Não conferido:** o visual no iPhone e a versão servida pelo site.

### 3. O que vamos fazer
- Lotes seguintes (decisões do dono em 23/11/2026): 2 função `garmin` (dados novos desde 01/01/2026), 3 mapa geral, 4 recomendação do dia, 5 lugares (compras e passeios), 6 resumo semanal com IA no clique.

## 23/11/2026 · Lote 2 do plano Garmin: dados extras do relógio no código (versão `2026-11-23.2`, função NÃO publicada)

### 1. O que fizemos
- Função `garmin`: tipo novo `extras` (`extras.ts` + `sincExtras`): curvas do dia, estado de treino, prontidão e recuperação, respiração, SpO₂ e peso, só acrescentando `garmin_dia.dados.extras` (nada apagado ou trocado). Cada chamada à Garmin é tentada sozinha. A rotina diária refaz ontem e hoje. Regra do `CLAUDE.md` atualizada (função liberada pelo dono para o plano Garmin). Saúde → Inteligência ganhou "Dados extras do relógio" (testar sem gravar; completar desde 01/01/2026). Teste novo `tests/garmin_extras.test.mjs`. Suíte completa verde.
- **Fato:** o relógio já entregava mais do que a tela usava (estresse e Body Battery do dia, respiração, SpO₂, VO₂ máx, carga, zonas de FC); o que faltava e agora é tentado: curvas do dia, Training Status/Readiness, recuperação e peso.

### 2. O que estamos fazendo
- **Bloqueio:** a função precisa ser republicada (a antiga é denunciada pelo botão). **Não conferido:** se a conta da Garmin libera cada caminho; o botão "Testar o que a Garmin libera" mostra isso sem gravar.

### 3. O que vamos fazer
- Republicar a função, testar, completar o histórico, e só então telas dos lotes 4 e 6 que usam esses dados. Lote 3 (mapa geral) segue independente.

## 23/11/2026 · Lote 2 corrigido: endpoints oficiais da Personal API nos extras do Garmin (versão `2026-11-23.3`, função NÃO publicada)

### 1. O que fizemos
- O teste do botão mostrou **erro 404 nos sete caminhos** (eram caminhos de bibliotecas da comunidade, não da API pessoal). Trocados pelos endpoints do cliente oficial da Garmin: batimentos e SpO₂ por data; estresse, Body Battery e peso por intervalo (uma consulta por janela de até 28 dias). Training Status e Readiness removidos (sem endpoint documentado); VO₂ máx só na sondagem. Leitores novos por dado, com agrupamento por dia e hora local; HTTP 204 separado de erro; sondagem só com nomes e tipos. Testes novos (`tests/garmin_extras.test.mjs`). Sem SQL, secrets, cron ou publicação.

### 2. O que estamos fazendo
- PR aberto, **sem merge** (pedido do dono/ChatGPT: a revisão e a publicação são conduzidas pelo ChatGPT). **Não conferido:** o formato real das respostas (o Swagger não foi lido por este agente; o cliente da Garmin não o descreve).

### 3. O que vamos fazer
- Republicar a função, rodar "Testar", ajustar os leitores à estrutura real e só então completar o histórico desde 01/01/2026.

## 23/11/2026 · Lote 3: mapa geral dos percursos (versão `2026-11-23.4`, SQL e função pendentes de aplicar)

### 1. O que fizemos
- Código: migration `065_garmin_rotas.sql` (tabela nova, só do dono, com mfa), função `garmin` com o tipo `rotas` e passo na rotina, e o cartão "Mapa geral dos percursos" na aba Atividades da Saúde (filtros da aba, partida de cada treino, local escondido respeitado). Backup e catálogo de segurança atualizados. Testes novos em `tests/garmin_rotas.test.mjs`.
- **Fato:** nenhum dos 986 treinos guardava coordenadas; só 809 têm o nome do local.

### 2. O que estamos fazendo
- **Bloqueios:** (1) a migration 065 **não foi aplicada**: o conector do Supabase pediu confirmação ao dono e não houve resposta a tempo (tabela confirmada como inexistente por leitura); (2) a função `garmin` precisa ser republicada (com o tipo `rotas` e os extras corrigidos). Sem os dois, o botão do mapa avisa e o resto do site segue igual.

### 3. O que vamos fazer
- Aplicar a 065, republicar a função, buscar as rotas dos 986 treinos e conferir o mapa no iPhone. Depois, Lote 4 (recomendação do dia).

## 23/11/2026 · Política Permanente de Autonomia Operacional implementada (versão `2026-11-23.5`)

### 1. O que fizemos
- Lote 3 concluído e integrado: PR #85 mesclado (merge `60fed87`), CI e deploy das Pages verdes; migration 065 aplicada em produção (pelo dono/ChatGPT) com o grant da `service_role`; função `garmin` v23 publicada (PRs #84 e #85).
- Política do proprietário implementada de ponta a ponta: `CLAUDE.md` reescrito (autorizações, protocolo, publicação, Git na nuvem, IA, Supabase MCP), `.claude/settings.json` (ask vazio, Bash liberado, só guardas de higiene), `.mcp.json` (`functions`), registros do RAC Knowledge, decisões (07), docs de governança e testes `tests/permissoes.test.mjs` e `tests/politica_autonomia.test.mjs`.

### 2. O que estamos fazendo
- PR da política, com CI e merge. **Restrições técnicas externas que a política não remove:** o conector do Supabase pede confirmação na tela do dono em `apply_migration` e pode expirar; o modo de permissão da sessão do Claude Code (classificador) pode bloquear ações de merge por API; a publicação da função pelo chat esbarra no tamanho dos arquivos (o workflow manual resolve quando o token do Supabase estiver no Environment).

### 3. O que vamos fazer
- Lote 4 (recomendação do dia); buscar as rotas dos 986 treinos e rodar o "Testar" dos extras; configurar o token do Supabase para o workflow de publicação.

## 23/11/2026 · Lote 4: recomendação do dia (versão `2026-11-23.6`)

### 1. O que fizemos
- `NUCLEO.sauRecomendacao` (regra pura: prontidão do RAC + carga recente, só reduz), cartão "Recomendação do dia" na Saúde → Visão geral e linha no cartão Saúde do RAC Hoje. Sem IA, sem custo, sem SQL, sem função nova. Testes novos em `tests/saude_recomendacao.test.mjs`.

### 2. O que estamos fazendo
- PR, CI e merge (política de autonomia). **Não conferido:** o visual no iPhone nem a versão servida pelo site.

### 3. O que vamos fazer
- Lote 5 (lugares: compras e passeios no mapa) e Lote 6 (resumo semanal com IA no clique). Rodar "Buscar rotas dos treinos" e "Testar" dos extras (dono) para os lotes 5 e refinamentos.

## 23/11/2026 · Correção do limite de pedidos da Garmin e do formato real (versão `2026-11-23.7`, função a republicar)

### 1. O que fizemos
- O teste real mostrou que os endpoints oficiais funcionam (estresse, batimentos, SpO₂ e Body Battery `ok`; peso e VO₂ máx sem dados na conta). A recuperação das rotas parou em 168 de 987 treinos por **HTTP 429** da Garmin (e 504). Corrigido: blocos menores, pausas, parada educada no 429 e mensagem no site; horários em texto aceitos nos leitores. Testes novos. Sem SQL.

### 2. O que estamos fazendo
- PR, CI e merge. **Pendente:** republicar a função `garmin` (o ajuste de 429 está nela) e tocar de novo em "Buscar rotas dos treinos" e "Completar" (agora com pausas).

### 3. O que vamos fazer
- Lote 5 (lugares) e Lote 6 (resumo semanal com IA no clique); decidir quais campos extras dos conjuntos já coletados vale guardar.

## 23/11/2026 · Lote 5: lugares, compras e passeios no mapa (versão `2026-11-23.8`)

### 1. O que fizemos
- Regras puras `lug*` (notas por mercado, sugestão pelo GPS com lift para excluir a casa, passeios por nome do local), cartão "Lugares" na Saúde → Atividades (marcar, trocar, remover, confirmar sugestão), marcação guardada em `PESSOAL.saudeLugares` (só do dono, no backup; sem tabela nova nem serviço de endereço). Testes novos em `tests/lugares.test.mjs`.

### 2. O que estamos fazendo
- PR, CI e merge. **Pendente do dono:** republicar a função `garmin` (429) e buscar as rotas dos treinos (hoje 168 de 987): as sugestões dependem delas. **Não conferido:** o visual no iPhone.

### 3. O que vamos fazer
- Lote 6 (resumo semanal com IA no clique). Possível refinamento: horário da compra (se a nota tiver) para escolher o ponto mais próximo.

## 23/11/2026 · Lote 6: resumo semanal da Saúde com IA no clique (versão `2026-11-23.9`; SQL 066 aplicada, `rac-ia` a publicar)

### 1. O que fizemos
- `NUCLEO.sauResumoSemana` (texto por regras + fatos agregados), ação `saude.resumo` na `rac-ia` (Haiku, só dono, só REAL, validação "todo número está nos fatos"), migration `066_ia_saude_resumo.sql` (molde da 028, sem teto novo) e o cartão "Resumo da semana" na Saúde (confirmação antes de gastar, "Guardar" explícito). Testes novos em `tests/saude_resumo.test.mjs`. **Nenhuma chamada paga foi feita nesta entrega.**

### 2. O que estamos fazendo
- PR #91 com CI verde. **A 066 foi aplicada em produção e conferida por leitura** (`acoes_reais` com `saude.resumo`, casa sem ela, `limite_brl` intacto). Falta republicar a `rac-ia` (SQL → função → site). **Não conferido:** a resposta real da IA (nenhuma chamada foi feita) e o visual no iPhone.

### 3. O que vamos fazer
- Após a publicação, o dono toca em "Resumir com IA" uma vez para validar o formato real e o custo; ajustar o prompt se a validação recusar.

## 24/11/2026 · Funções `garmin` v24 e `rac-ia` v21 publicadas e conferidas (plano Garmin, lotes 1 a 6 na `main`)

### 1. O que fizemos
- **Conferido por leitura (lista de Edge Functions do Supabase):** `garmin` v24 ATIVA e `rac-ia` v21 ATIVA, ambas com `verify_jwt: false` preservado. Informado pelo agente que publicou: a `rac-ia` foi republicada com os 9 arquivos da `main` (contém a ação `saude.resumo`) e a `garmin` já estava na v24 (extras corrigidos, rotas, tratamento de 429 com pausas). Migrations 065 e 066 aplicadas e conferidas por leitura. Nenhuma chamada à Anthropic nem à Garmin foi feita pela republicação.

### 2. O que estamos fazendo
- **Validação funcional no site, pelo dono (não conferida por este agente):** Saúde → Visão geral (resumo por regras, "Resumir com IA" com confirmação, custo em Custos de IA), "Buscar rotas dos treinos" (168 de 987 antes), "Completar desde 01/01/2026" dos extras e o visual no iPhone.

### 3. O que vamos fazer
- Se a validação da IA recusar a resposta real, ajustar o prompt de `saude.resumo`; depois da busca das rotas, conferir as sugestões de lugares; decidir quais campos extras já coletados vale guardar (hidratação, escores de sono, faixas da VFC).

## 24/11/2026 · Score do sono na Saúde (versão `2026-11-24.1`; função `garmin` a republicar para os escores por fase)

### 1. O que fizemos
- Pedido do dono depois de validar o plano Garmin. Indicador "Score do sono" na Visão geral, cartão e tendência na aba Sono (`NUCLEO.sauScoreSono`: nota, rótulo, médias de 7 e 30, melhor e pior das 14 noites) e escores por fase em `extras.sono` (função `garmin`, mesmo endpoint de sono, uma consulta por janela). Sem SQL, sem IA, sem custo. Testes novos em `tests/saude_score_sono.test.mjs`.

### 2. O que estamos fazendo
- PR, CI e merge. **Pendente:** republicar a `garmin` e tocar em "Completar" nos Dados extras para os escores por fase dos dias antigos. O score principal (nota e rótulo) já aparece com o que está gravado.

### 3. O que vamos fazer
- Avaliar guardar outros campos já coletados e não usados (hidratação, faixas da VFC, cochilo, FC no sono).

## 24/11/2026 · Hoje: Análise da IA mais limpa (versão `2026-11-24.2`)

### 1. O que fizemos
- Pedido do dono (capturas do iPhone): tirar a descrição do topo do cartão "Análise da IA"; concentrar avisos, ressalvas de fontes, erros e explicações técnicas numa seção recolhida "Avisos e detalhes técnicos" no fim da análise (com a contagem de avisos); o aviso de "chamadas sem resultado" saiu do topo e virou resumo no título de "Histórico recente"; "O que merece atenção" ficou compacto, com prioridade e Fato/Inferência em chips acima do título, motivo e base (fatos) em letra pequena, para caber numa tela. A linha da análise automática ficou numa linha só. Só apresentação: mesmas regras, fontes, cache, cobrança e textos (todos continuam na tela, só reorganizados). `js/hoje.js` e `index.html` (CSS). Testes: `hoje.test.mjs` e suíte completa (2.314 passam, 0 falham).

### 2. O que estamos fazendo
- PR, CI e merge. A versão servida e o visual no iPhone dependem da conferência do dono.

### 3. O que vamos fazer
- Conferir no iPhone se "O que merece atenção" cabe numa tela e ajustar o espaçamento se preciso.

## 24/11/2026 · Hoje: análise ainda mais enxuta, usando a largura da tela (versão `2026-11-24.3`)

### 1. O que fizemos
- Pedido do dono (capturas do iPhone, 08:15): não quer ver na análise o aviso de fontes com ressalva, a lista "Fontes no momento da análise", a linha "Fatos: f01…" abaixo do resumo e o texto "Fato e Inferência…". Tudo isso fica só dentro de "Avisos e detalhes técnicos" (recolhido). A base do resumo e da resposta também foi para lá. Em "O que merece atenção", Relações, Recomendações e Incertezas, o texto usa a largura toda: chips (prioridade, Fato/Inferência) e os ids dos fatos numa linha só em cima, texto embaixo, sem a coluna lateral que deixava metade da tela vazia. `js/hoje.js`, `index.html` (CSS). Só apresentação; textos preservados dentro do recolhido.

### 2. O que estamos fazendo
- PR, CI e merge. Conferir no iPhone (o dono) e confirmar a versão servida (a #94, `2026-11-24.2`, foi mesclada; a verificação do deploy não foi possível pela rede da nuvem).

### 3. O que vamos fazer
- Rever o que sobra de texto explicativo em "Pergunte sobre o seu dia", "Histórico recente" e "Fontes de informação", conforme o dono disser como usa a análise.

## 24/11/2026 · Eddie: "Peso do dia" opcional em todos os tipos de registro (versão `2026-11-24.4`)

### 1. O que fizemos
- Pedido do dono: o formulário de registro do Eddie passa a ter o campo **Peso do dia (kg, opcional)** em todos os tipos (exame, consulta, vacina…), sem ser obrigatório, alimentando as bases que mostram o peso dele. Decisão técnica: o peso preenchido vira uma **pesagem de verdade** (registro `tipo="peso"`, mesma data, título "Pesagem (tipo)", `dados.pesoDe` aponta para o registro; o registro guarda `dados.peso` e `dados.pesoRegId`). Assim o quadro, o gráfico e o resumo de peso (que leem `tipo="peso"`) e o + rápido continuam iguais, sem tocar nos leitores. Editar atualiza a pesagem ligada; esvaziar o campo apaga só ela; no tipo "Peso" nada muda. Olivia e veículos ficaram como estavam (flag `pesoEmTodos` só no Eddie, em `js/fonte-familia.js`). Sem SQL, função ou IA. `js/familia.js`, `js/fonte-familia.js`, `tests/eddie_peso.test.mjs` (6 testes).
- Apagar o registro original (ex.: a consulta) **não** apaga a pesagem: ela é um dado de peso válido e se apaga à parte.

### 2. O que estamos fazendo
- PR, CI e merge. O dono confere no iPhone (e o gráfico só aparece com 2 ou mais pesagens).

### 3. O que vamos fazer
- Se o dono quiser, apagar a pesagem junto com o registro de origem, ou mostrar "peso do dia" dentro do cartão do registro.

## 24/11/2026 · Eddie: apagar o registro apaga a pesagem; Hoje sem perguntas (versão `2026-11-24.5`)

### 1. O que fizemos
- Decisão do dono: **apagar um registro do Eddie (ex.: consulta) apaga também a pesagem que veio com ele** (via `dados.pesoRegId`); apagar uma pesagem avulsa ligada a um registro solta o vínculo dele (remove `dados.peso`/`pesoRegId`). `js/familia.js`.
- Decisão do dono: **sem perguntas no Hoje** (ele só lê a análise). Saiu o cartão "Pergunte sobre o seu dia" e o aviso "Perguntas bloqueadas"; a análise ocupa a largura toda. O motor de perguntas segue no código e nos testes, sem botão. `js/hoje.js`, `tests/hoje.test.mjs` (contagem de usos de `hjAnalisar` 6→5), `CLAUDE.md`, `docs/hoje.md`.

### 2. O que estamos fazendo
- PR, CI e merge. O dono confere no iPhone.

### 3. O que vamos fazer
- Enxugar o texto explicativo que sobra em "Histórico recente" e "Fontes de informação", se o dono quiser.

## 24/11/2026 · Eddie: "Diagnóstico mais recente" considera a consulta cadastrada (versão `2026-11-24.6`)

### 1. O que fizemos
- Relato do dono: a consulta "Dermatite Bacteriana (Piodermite)" (23/11/2026) cadastrada à mão não aparecia no topo do resumo do Eddie, que mostrava a Pancreatite de 18/09/2026. Causa: o cartão só olhava registros com `dados.diagnostico` (laudos importados) e ignorava consultas do formulário. Correção: `NUCLEO.famDiagnostico` escolhe o mais novo entre laudos com diagnóstico e consultas (o título da consulta é o diagnóstico; o profissional vem de `dados.vet` ou do campo da consulta); na mesma data, o diagnóstico escrito vence. Só para o Eddie (não-bebê); a Olivia ficou como estava. O rótulo segue "Diagnóstico mais recente". `nucleo.js`, `js/familia.js`, `tests/nucleo.test.mjs`.

### 2. O que estamos fazendo
- Junto ao PR #97 (mesma branch): CI e merge. O dono confere no iPhone.

### 3. O que vamos fazer
- Se o dono quiser, separar visualmente "Diagnóstico" de "Consulta de rotina" quando a consulta mais recente não for um diagnóstico.

## 24/11/2026 · Busca por CEP ou endereço para marcar mercados no mapa (versão `2026-11-24.2`)

### 1. O que fizemos
- Pedido do dono (marcar no mapa exigia dar zoom e procurar o estabelecimento). Campo de CEP ou endereço no modo "Marcar no mapa": CEP → ViaCEP → endereço; endereço → Nominatim (OpenStreetMap), só Brasil; marcador verde, ajuste tocando no mapa e "Usar este ponto" para gravar. **Muda a decisão do Lote 5 ("nenhum serviço externo de endereço")** por pedido expresso do dono: só o texto digitado sai do RAC, só ao tocar em Buscar. - Segundo pedido do dono no mesmo dia: "as notas já têm endereço, você marca e eu só confirmo". As notas não guardam o endereço como texto (9 mercados, 7 com CNPJ, 3 com cidade), então o RAC procura sozinho o endereço pelo CNPJ (BrasilAPI) → Nominatim, com fallback nome + cidade, uma vez por mercado (resultado em `PESSOAL.saudeLugares.enderecos`); o dono só toca em "Confirmar aqui". Versão final `2026-11-24.7` (corrige um deslize meu: a numeração tinha ficado em `.2`, abaixo da `.6` da `main`). Sem SQL, função, secret ou IA. Testes novos em `tests/lugares.test.mjs`.

### 2. O que estamos fazendo
- PR, CI e merge. **Não conferido:** a resposta real do BrasilAPI, do Nominatim e do ViaCEP (nenhuma consulta foi feita pelo agente) e o visual no iPhone.

### 3. O que vamos fazer
- Se o Nominatim errar o ponto de algum estabelecimento, o dono ajusta tocando no mapa; avaliar, se preciso, a busca pelo nome do lugar.

## 24/11/2026 · Inbox: caixa de ativar e desativar a notificação de e-mail em cada conta (site `2026-11-24.8`)

### 1. O que fizemos
- A pedido do dono, a preferência `notificar` (já existente, migration 054) ganhou uma caixa à vista no cartão de cada conta conectada em Gerenciar contas (iCloud, Gmail e Outlook); antes só o iCloud tinha, escondida em "Opções da conexão". Sem SQL, função ou secret novo; só o site.

### 2. O que estamos fazendo
- Código pronto na branch, não publicado.

### 3. O que vamos fazer
- Dono: publicar o site `2026-11-24.8` e testar a caixa nas três contas (desligar uma conta e conferir que a rotina deixa de avisar dela).

## 24/11/2026 · Central de Compras: editar nome e categoria na página do produto (site `2026-11-24.9`)

### 1. O que fizemos
- Pedido do dono: mudar o nome e a categoria de um produto direto na página dele, sem ir à aba Produtos. Quadro recolhido "✎ Editar nome e categoria" na página do produto (dono e casa). Nota do Mercado grava em `produtos`; pedido online usa a junção e um novo campo `categorias` em `PESSOAL["mercado-equivalencias"]` (sem migration, sem SQL, sem função). Funções novas no núcleo: `cmRenomearOn`, `cmCategoriaOnDefinir`, `cmCategoriasOn`; `cmAplicarEquivalencias` ganhou o 3º parâmetro. Testes: módulo `central_mercado` (puro e telas) passando.

### 2. O que estamos fazendo
- Suíte completa, PR, CI e merge. **Não conferido:** o uso real no site (gravação em `produtos` e em PESSOAL com a conta do dono) e o visual no iPhone.

### 3. O que vamos fazer
- Dono: publicar o site `2026-11-24.9` e testar renomear e trocar a categoria num produto de nota e num de pedido online (como o Bellacotton da Amazon).


## 25/11/2026 · MBA: todas as disciplinas, lembrete do material e cadastro de avaliações (site `2026-11-25.2`)

### 1. O que fizemos
- Causa de só aparecer a Estatística: o `mba.json` importado em 28/10 tinha roteiro só dela e `js/mba.js` escondia disciplina sem roteiro. A tela não lê o Drive; a estrutura vem do .json importado e as marcações ficam em `PESSOAL.mbaFeito`.
- `js/mba.js`: mostra todas as disciplinas (as futuras só com datas); disciplina com todos os tópicos marcados vira concluída sozinha e recolhida (Onde parei segue para a próxima); formulário "Nova avaliação ou atividade"; importação junta aulas e avaliações por id; painel "Material das próximas aulas" na página do MBA e no Hoje (`NUCLEO.mbaMaterialPendente`, 3 dias antes, sem palestras, marcação `mat:<id>`).
- `tests/mba_material.test.mjs` novo; versão `2026-11-25.2` (sw.js, app.js, index.html e o teste de versão).
- Novo `mba-novo.json` (fora do repositório, por ter valores e links pessoais): roteiro de Python (15 tópicos, marcados) e de BI (12), Social Network Analysis, Metodologias Ágeis, Engenharia de Dados e Business Case, e as 3 avaliações pendentes do portal (BI I até 03/12, BI II e Estatística/Python até 10/12; a de Estatística/Python já com nota 10, marcada).

### 2. O que estamos fazendo
- Suíte completa, PR, CI e merge. **Não conferido:** a importação do arquivo no site real e o visual no iPhone.

### 3. O que vamos fazer
- Dono: importar o `mba-novo.json` (MBA, botão Importar) e conferir; mandar print quando surgirem provas e atividades novas ou cadastrá-las pelo formulário. Conferir o material de Social Network Analysis I a partir de 28/11.

## 25/11/2026 · Produtos: itens só de pedido online dentro da lista principal (site `2026-11-25.3`)

### 1. O que fizemos
- O dono mostrou que o produto só de pedido online (ex.: Papel Higiênico Vip) aparecia só num quadro separado e não na lista de Produtos. Os produtos só online agora entram na mesma lista (selo "online"), com nome e categoria editáveis na linha; o quadro separado saiu. Sem SQL, função ou secret.

### 2. O que estamos fazendo
- PR, CI e merge. **Não conferido:** o uso real no site e o visual no iPhone.

### 3. O que vamos fazer
- Dono: testar renomear e trocar a categoria de um produto online na aba Produtos.

## 25/11/2026 · Categorias: a mesma lista completa em todos os seletores (site `2026-11-25.4`)

### 1. O que fizemos
- Relato do dono (iPhone): alguns produtos ofereciam Pet no seletor de categoria e outros não. Causa: cada tela montava a lista a partir das categorias dos itens que tinha à mão (Pet só existia nos pedidos online). Agora há uma lista única (`mkTodasCategorias`) em Produtos, na página do produto e no editor de item das Notas. Sem SQL, função ou secret.

### 2. O que estamos fazendo
- PR, CI e merge. **Não conferido:** o uso real no site e no iPhone.

### 3. O que vamos fazer
- Dono: abrir um produto de nota e um de pedido online e conferir que os seletores têm as mesmas categorias.

## 26/11/2026 · Monitor de integrações: M1 e M2 concluídos em código (site `2026-11-26.1`)

### 1. O que fizemos
- Auditoria do monitor da `main` contra a produção (leitura de `cron.job` pelo Supabase MCP): cinco jobs ativos, todos com o horário do catálogo; o `inbox-sync` (`*/10 * * * *`) estava fora do catálogo e a `055` seguia marcada "não aplicada"; `fiscal-validacao` não existe em produção. Matriz de cobertura no Documento 05 (seção 4.4).
- Núcleo (`nucleo.js`): catálogo com 8 processos (`inbox`), `monDeInbox`, `monPainel` e `monFiltro`, última falha e "recuperou", histórico de execuções, janela real do GitHub, execução em andamento nunca é atraso (passou de 2 h vira alerta) e limite curto em minutos.
- Tela (`js/sistema.js`, `js/rotas.js`, `index.html`): subpágina `#monitor` com quatro cartões que filtram, alertas e observações, lista com detalhes, fita de 7 execuções (`racDica`), hora da consulta e estado do cache; a página Sistema mantém só um resumo. Horários em Brasília. Corrigido: "falhas em 7 dias" do GitHub contava só 30 execuções (cerca de 1 dia no robô de notícias).
- Testes: `tests/monitor.test.mjs` ampliado (22 testes: divergência com o `inbox-sync`, inbox, janela, em andamento, recuperação, painel, filtro, cache, GitHub indisponível, resposta incompleta, fuso e ligações). Sem migration, tabela, Edge Function, IA ou mudança nos robôs.
- Entrega verificada: suíte completa local (2341 passando, 0 falhas; banco 73 de 73) e capturas em 390, 768 e 1280 px nos dois temas sem rolagem horizontal; PR #105 com CI verde e mesclado (`b3a140e`); Pages #484 com sucesso; Testes da `main` #406 com sucesso; o domínio serve `sw.js`/`MOD_VERSAO` `2026-11-26.1`, o `index.html` com `#monitor-view` e os arquivos novos (`sisMonColetar`, rota `monitor`, `monDeInbox`). O host do site foi liberado no ambiente "RAC" para essa conferência.
- Decisões do dono: tema escuro como referência visual, subpágina própria, quatro cartões sem "% de sucesso" nem "tempo médio", fita de histórico, janela do GitHub rotulada pela janela real.

### 2. O que estamos fazendo
- Nada em aberto. A validação no iPhone foi confirmada pelo dono depois da entrega (mensagem "Validado", sem detalhes). **Não conferido por mim:** o visual no aparelho, por ser do dono.

### 3. O que vamos fazer
- Frente do Monitor M1 e M2 encerrada. Próximo: M3 e M4 (view no servidor e detecção proativa, F6), quando o dono priorizar; e, se aparecer algo estranho no uso real (processo que roda aparecendo "sem informação"), ajustar a regra daquele processo. Depois, com M3 e M4 (F6), o alerta proativo e a visão no servidor.

## 26/11/2026 · Monitor M3 e M4: tabela sinais, view e o vigia monitor-alerta (site `2026-11-26.2`)

### 1. O que fizemos
- Decisões do dono (Q1 a Q5): tabela genérica `sinais` do Documento 04; função independente `monitor-alerta` por pg_cron, sem tocar na `garmin`, push só ao dono e sem Telegram; alertam Rotina, Newsletter, Inbox e os robôs de notícias e vagas (Radar, Central Fiscal e testes nunca); a cada 30 min, um aviso por incidente, até 3 por dia, silêncio das 22h às 7h, sem push de recuperação; limite e silêncio nunca descartam incidente.
- **Em produção, conferido por leitura:** migration `067` (tabela `sinais` com RLS do dono e trava `mfa`, view `monitor_processos` `security_invoker`, ciclo de incidentes só para o `service_role`), `068` (SELECT por coluna ao `service_role`) e `069` (job `monitor-alerta` `*/30`; os outros 5 jobs intactos); função `monitor-alerta` v1 (`verify_jwt` desligado, conteúdo conferido).
- **Erro achado e corrigido:** o primeiro ensaio respondeu 500 porque o `service_role` não tinha SELECT em `rotina_log`, `inbox_contas`, `inbox_sincronizacao` e `notas_fiscais_entradas`; a `068` concede só as colunas usadas (sem `resumo` nem endereço de e-mail) e o harness do PGlite passou a imitar a produção. O ensaio seguinte respondeu 200 sem gravar nada.
- **Primeira rodada real (14:00 UTC):** 2 incidentes abertos (Newsletter e Robô de notícias, atrasados de verdade: o `noticias.yml` não rodava desde as 05:23 UTC) e 1 push consolidado aceito pelo serviço de push.
- Tela: bloco "Ocorrências recentes" em `#monitor`. Testes novos (`monitor_sinais_sql`, `monitor_alerta`, ampliação de `monitor`) e cinco testes de guarda ajustados para as migrations 067 a 069. Documentos 04, 05, 06, 07, mapa e RAC Knowledge atualizados. A `garmin` não foi tocada; sem IA.
- **Publicação verificada:** PR #108 com CI verde e mesclado (`b850491`); Pages #487 com sucesso; o domínio serve `sw.js` e `MOD_VERSAO` `2026-11-26.2`, `js/sistema.js` com `sisMonOcorrencia` e a leitura de `sinais`, e o CSS novo no `index.html`.

### 2. O que estamos fazendo
- Nada em aberto no código. O dono validou no iPhone ("3 passos feitos, todos funcionam": o push, o bloco "Ocorrências recentes" e a conferência do `noticias.yml`; sem mais detalhes). **Não conferido por mim:** o visual no aparelho, por ser do dono. Às 14:43 UTC os JSON dos robôs seguiam com 11 h e os 2 incidentes abertos, como esperado.

### 3. O que vamos fazer
- Frente do Monitor M3 e M4 encerrada. O `noticias.yml` do GitHub segue sem rodar (causa não registrada); o vigia mantém os incidentes abertos e fecha sozinho quando os robôs voltarem (rodar o workflow à mão em Actions é o caminho mais rápido de ver a recuperação). Próximos passos possíveis: leitura do `sinais` no RAC Hoje (F5) e sinais de outras áreas.

## 27/11/2026 · Toque na notificação abria a última página (site `2026-11-27.1`)

### 1. O que fizemos
- Relato do dono: ao tocar na notificação da Newsletter, abria a página que estava aberta antes (o e-mail do Inbox). Causa **provável** (não reproduzida no iPhone): a atualização automática ao voltar ao site (`voltaOlhar` → `atuAtualizar(true)`) redesenhava a página antiga em corrida com o destino da notificação.
- Correção em `js/app.js`: `NOTIF_ULT` marca o toque; `voltaOlhar` espera o destino guardado (`notifPendente`) e não atualiza se ele foi aplicado ou se houve toque há menos de 15 s; `atuAtualizar` desiste se a página (hash ou seção) mudou enquanto o banco respondia. Versão `2026-11-27.1` (`VERSAO`, `MOD_VERSAO`, `?v=` do CSS). Teste novo em `tests/notificacao.test.mjs`; `tests/inbox_notificacao_abrir.test.mjs` ajustado ao novo texto e à versão.

### 2. O que estamos fazendo
- Suíte completa em verificação; commit, PR e publicação conforme o resultado. **Não conferido:** o comportamento no iPhone (só o dono valida).

### 3. O que vamos fazer
- O dono testa no iPhone: abrir um e-mail, sair do app por mais de 5 min e tocar na notificação da Newsletter. Se ainda falhar, ler Sistema → erros ("toque que não chegou…") para o diagnóstico do service worker.

## 27/11/2026 · RAC Inbox: auditoria, validação funcional do dono e investigação do iCloud

### 1. O que fizemos
- **Auditoria (somente leitura):** `main` em `ebf7763` (só dados dos robôs; último código `7377e09`, PR #110); site `2026-11-26.2` conferido no domínio; Testes da `main` e Pages com sucesso; PRs abertos só #15 e #17 (antigos). Banco conferido: migrations 051 a 056 e 063 aplicadas (055 também: job `inbox-sync` ativo), `rac-inbox` v20 ativa, 4 contas sincronizando a cada 10 min sem falhas, Vault coerente, 289 mensagens em cache.
- **Incidentes do Monitor:** Newsletter e Notícias de 26/11 fechados como "recuperou" com a prova das execuções do GitHub; novo incidente `noticias` aberto às 10:00 UTC de 27/11 (JSON de notícias com 9 h; o GitHub não rodou a coleta completa nas rodadas de 03:15, 06:15 e 09:15 UTC). Não foi fechado à mão: fecha sozinho na próxima coleta completa.
- **Validação funcional do dono (manual, contas reais):** Gmail e Outlook OK em enviar, responder a todos, encaminhar, excluir e arquivar; iCloud OK em enviar, responder a todos e encaminhar; iCloud falha em excluir e arquivar.
- **Causa das falhas do iCloud (confirmada):** o iCloud não anuncia MOVE depois do login (`acao_indisponivel` 422 no registro da função; único ponto de origem no Worker) e a pasta `Archive` vem sem atributo especial (`uso='outra'` em produção; daria `destino_ausente`). Excluir e arquivar não estavam confundidos: usam o mesmo `mover_mensagem`, com destinos diferentes.
- **Código (`rac-inbox@i4.4`, NÃO publicado):** `sync.ts` (`completarUsos`, classificação fechada por nome de Archive, Junk e Deleted Messages) e `organizar.ts` (diagnóstico de UIDPLUS no registro). Testes: `tests/inbox_organizar_servico.test.mjs` (16 de 16, 3 novos) e os 6 arquivos de teste do Inbox que conferem o carimbo, todos verdes.
- **Documentação (lote A):** `docs/inbox.md` (estado atual e seção nova), `docs/planejamento/06-roadmap.md`, `10-rac-inbox.md`, `07-decisoes-e-pendencias.md`, `docs/mapa.md` (054, 055, 056 e 063 aplicadas, conferido em `list_migrations`). Os cabeçalhos dos arquivos `.sql` 054, 056 e 063 ainda dizem "pendente": não foram alterados porque `tests/banco.test.mjs` depende deles. RAC Knowledge: 1 estado, 1 erro e 1 procedimento novos.
- **Lote C (auditoria, sem migração):** o Gmail direto no navegador (`gmApi`, escopo `gmail.readonly`, token de 1 h no aparelho) ainda é usado em três lugares: alertas de vagas (`js/app.js:734`), Carreira (`js/carreira.js:78`) e o bloco Gmail da Central Fiscal em Compras (`js/compras.js`, `ccGmailBloco`). Todos só leem.

### 2. O que estamos fazendo
- Aguardando a decisão do dono sobre o caminho do iCloud sem MOVE (`07-decisoes-e-pendencias.md`, 27/11/2026). A função `i4.4` não foi publicada (deploy de 14 arquivos pelo Supabase MCP); o iCloud continua sem excluir e arquivar em produção.

### 3. O que vamos fazer
- Publicar a função `i4.4` e pedir ao dono uma tentativa de excluir no iCloud para ler `sem_move_com_uidplus` ou `sem_move_sem_uidplus` no registro; só então decidir o Worker (COPY + UID EXPUNGE com UIDPLUS) ou manter as duas ações indisponíveis.
- Lote C: planejar a troca do `gmApi` por leitura no servidor (cache de cabeçalhos do Inbox para vagas e Carreira; leitura de mensagem e anexo pela função para as notas fiscais), preservando o comportamento atual e removendo `gmToken`/`gmApi`/`gmConectar` só depois da equivalência provada.

## 27/11/2026 (tarde) · Inbox: CI da main, alternativa IMAP sem MOVE (decisão do dono)

### 1. O que fizemos
- **CI da `main` no commit `f2c3bc6`:** workflow Testes, run #418, `success` (11:06 a 11:13 UTC), verificado separadamente do CI do PR.
- **Alternativa sem MOVE implementada em código (decisão do dono):** Worker `p9.1` (`imap.mjs`, `copiarEExcluir`; `verificar_mensagem` e `listar_mensagens` passam a tratar `\Deleted` como "já saiu"), função `rac-inbox@i4.4` (`acao_parcial`), mensagens da tela (`nucleo.js`), inspetor de verbos do workflow (`inspecionar-verbos.mjs`) com as formas exatas autorizadas e fixture regenerada do código-fonte. Estratégia e limites em `docs/inbox.md`.
- **Testes:** `rac_inbox_worker_gestao` (22: sem MOVE com e sem UIDPLUS, falha parcial, queda no COPY, COPY recusado e "OK" sem cópia, repetição, identidade, arquivar × excluir), `rac_inbox_worker_inspecao` (8), `inbox_organizar_servico` (17) e demais do Inbox.

### 2. O que estamos fazendo
- Publicação da função e do Worker e a validação real do dono no iCloud (arquivar e excluir). Nada é declarado corrigido antes disso.

### 3. O que vamos fazer
- Depois da validação real do iCloud: migração de Compras e Carreira do `gmApi` (não iniciada) e, concluído o Inbox, o RAC Financeiro Inteligente.

### 27/11/2026 (tarde, continuação) · Publicação do Worker p9.1 e da função i4.4
- **CI da `main`:** Testes #418 (commit `f2c3bc6`, PR #111) e #422 (commit `49d3476`, PR #113), ambos `success`.
- **Função `rac-inbox` i4.4: NÃO publicada (impedimento real).** Três tentativas pelo conector do Supabase (`deploy_edge_function`) falharam na montagem (a função tem 14 arquivos, ≈200 KB, e a chamada precisa levar todo o conteúdo; o pacote minificado ainda tem 106 KB). Nada foi alterado: a v20 segue ativa. Caminho que resolve: o dono rodar `npx supabase@<versão exata> functions deploy rac-inbox --use-api --project-ref hofnhbxnfebfnncwxrds` (sem `--no-verify-jwt`) na `main`, ou criar o segredo `SUPABASE_ACCESS_TOKEN` no Environment `supabase-producao` para um workflow de publicação.
- **Worker `p9.1`:** o workflow `rac-inbox-worker-publicar` (run 6, commit `49d3476`) **reprovou antes de publicar**, como projetado: o inspetor achou "MOVE" em um comentário que o esbuild preserva no bundle (erro registrado no RAC Knowledge). Corrigido e verificado com o Wrangler real em cópia temporária (inspeção aprovada; classe `NonceUnico` e carimbo único conferidos).

### 27/11/2026 (tarde, 3) · Publicações feitas pelo dono e primeiro teste real do iCloud
- **Publicado (confirmado por leitura):** Worker `p9.1` (run 7, `success`, aprovado pelo dono) e função `rac-inbox` v21 (`verify_jwt` ligado, 12:35 UTC; a rotina de 10 min seguiu `ok` depois, 0 falhas). A v21 foi publicada pelo dono pela CLI.
- **Teste real do dono no iPhone (10:19, manual):** arquivar e excluir no iCloud **continuaram falhando**. Arquivar: mensagem do próprio app ("O iCloud não identificou a pasta de Arquivo"): `Archive` seguia sem tipo porque o app só lista as pastas uma vez. Excluir: `acao_recusada` (422, 2 vezes, registro da função): o Worker novo respondeu, mas sem causa.
- **Feito:** UPDATE em produção de 2 linhas (`Archive`→`arquivo`, `Junk`→`spam`, conta iCloud). Código: Worker `p9.2` e função `i4.5` com a causa da recusa em código fechado (`sem_message_id`, `copia_*`); nada publicado ainda.
- **Em andamento / próximo:** pedir ao dono nova tentativa de arquivar (já deve funcionar até o `COPY`) e excluir; a causa aparece no registro depois da publicação da `p9.2` e da `i4.5`. O iCloud segue NÃO corrigido.

## 27/11/2026 (noite) · Inbox: encerramento da frente do iCloud

### 1. O que fizemos
- **CI da `main`:** Testes #418, #422, #424 e o do commit `fa26afa` (PR #115), todos `success`.
- **Publicado (confirmado por leitura):** Worker `p9.1` (run 7) e `p9.2` (run 8), ambos aprovados pelo dono; função `rac-inbox` v21 (`i4.4`), publicada pelo dono pela CLI. A função `i4.5` está só no repositório.
- **Estratégia sem MOVE no iCloud real:** `COPY` confirmada por busca do Message-ID, `\Deleted` e `UID EXPUNGE` só com UIDPLUS (sem EXPUNGE global). **Arquivar funciona** (validação manual do dono; registro `ok`).
- **Ajuste de dados:** `Archive`→`arquivo` e `Junk`→`spam` na conta iCloud (2 linhas).
- **Erros achados e registrados:** inspetor de pacote do Worker lendo comentário com "MOVE" (run 6, corrigido no PR #114); lista de pastas lida uma só vez pelo app (PR #115).

### 2. O que estamos fazendo
- Nada em aberto nesta frente. **Excluir no iCloud não funciona e ficou fora do escopo por decisão do dono** ("tudo bem não excluir"). Causa não identificada; para retomar: publicar a função `i4.5` (CLI ou segredo `SUPABASE_ACCESS_TOKEN` no Environment `supabase-producao` para um workflow) e ler o `detalhe` no registro.

### 3. O que vamos fazer
- Migração de Compras e Carreira do `gmApi` para o Inbox (auditada em 27/11/2026, não iniciada): três pontos de leitura do Gmail no navegador (`js/app.js` alertas de vagas, `js/carreira.js`, `js/compras.js` bloco Gmail da Central Fiscal). Depois do Inbox, o RAC Financeiro Inteligente.

## 27/11/2026 (noite) · Novo RAC, Lote 0: auditoria integral e arquitetura (só documentação)

### 1. O que fizemos
- **Auditoria do repositório e do banco (leitura):** rotas, módulos, Design System, dados, identidade, integrações e qualidade. Produção conferida por leitura no conector Supabase (`list_migrations`, `list_tables`, `list_edge_functions` e um `select` em `cron.job`, `storage.buckets`, `pg_views` e `auth.users`): 17 migrations no histórico (051 a 069), 58 tabelas com RLS, 7 views, 6 jobs `pg_cron`, 6 Edge Functions ativas (`garmin` v25), 2 cofres privados, 2 usuários; `seguranca_catalogo` (050) **não existe** em produção.
- **Oito documentos novos** em `docs/planejamento/`: 12 diagnóstico, 13 visão e arquitetura, 14 Workspace, 15 integração (Timeline, Captura, Biblioteca, Busca, Mapa, Projetos), 16 identidade e compartilhamento, 17 inteligência, 18 roadmap técnico (Lotes 1 a 8) e 19 registro de decisões (N-01 a N-24, Brainstorm e Grill Me). Atualizados: Documento 01 (tabela de documentos), 06 (seção 3.8), 07 (decisões e pendências), `docs/mapa.md` e `tests/planejamento.test.mjs` (lista de documentos esperados).
- **Achado principal:** o modelo de identidade é "dono + casa" (uma casa por dono, papel calculado no navegador); não há espaços nem compartilhamento por registro. Por isso a fundação de espaços entra no Lote 1 (única mudança de sequência).
- **Nenhum código do produto, SQL, função, secret ou versão do site foi alterado.** Nada foi publicado em produção.

### 2. O que estamos fazendo
- Integração dos documentos na `main` por PR, com o CI do PR e da `main` verificados.
- Aguardando do dono apenas decisões de prioridade (seção 4 do Documento 19); não bloqueiam o Lote 1.

### 3. O que vamos fazer
- **Pré-requisitos do Lote 1:** confirmar em Authentication que o cadastro aberto está desligado (hipótese não verificável pelo conector) e aplicar a migration 050.
- **Lote 1:** espaços e permissões no banco + motor de Workspace (Documento 18), com prévia, testes por papel (PGlite) e validação do dono no iPhone.
- Ordem entre o Lote 1 e as frentes paralelas (migração do `gmApi`, RAC Financeiro Inteligente): decisão do dono.

## 27/11/2026 (noite, 2) · Novo RAC, Lote 1: espaços, permissões e Workspace (site `2026-11-27.2`)

### 1. O que fizemos
- **Brainstorm e Grill Me** aplicados em modo autônomo (o skill interativo não foi executado até o fim; ver `19-registro-de-decisoes.md`, seção 5): alternativas, 15 perguntas de segurança e decisões N-25 a N-35.
- **Migration 050 aplicada em produção** (`20261127163831`): hash do corpo de `seguranca_estado()` idêntico ao arquivo; 47 linhas; as 12 tabelas criadas depois dela foram catalogadas (59); sem tabela fora do catálogo, sem tabela sem a trava, nada legível por `anon`.
- **Migration 070 aplicada em produção** (`20261127165238`): `espacos`, `espaco_membros`, `workspace_paginas`, `workspace_versoes`, `workspace_pessoal` e 14 funções (hash de cada uma conferido contra o arquivo; `anon` sem execução); seed de 2 espaços pessoais e 1 Casa derivada de `membros`; catálogo em 64 linhas; advisors sem achado novo.
  A primeira tentativa de aplicar falhou com Bad Gateway (resultado desconhecido): conferido por leitura que não tinha sido aplicada, e o segundo envio funcionou (erro registrado no RAC Knowledge).
- **Motor e tela do Workspace** (site `2026-11-27.2`, rota `#workspace`, só do dono): motor puro em `nucleo.js` (`ws*`), catálogo `js/widgets.js` com 4 widgets de referência, `js/workspace.js` (páginas, seções, catálogo, configurar, arrastar/teclado/menu, redimensionar, ocultar, desativar, remover da página, desfazer/refazer, histórico, conflito entre aparelhos, rascunho), CSS de 12/8/1 colunas.
- **Testes novos:** `espacos_sql` (18, PGlite: isolamento, escalada de privilégio, MFA, casa ao vivo, páginas), `workspace_nucleo` (18, inclui banco × navegador caso a caso) e `workspace_tela` (7, Chromium em 1280, 1000 e 390 px). Testes legados ajustados só nas listas de rotas, migrations e versão.
- **Suíte completa local** (`scripts/nuvem_testes.sh`, como o CI): Grupo 1 e Grupo 2 verdes na última rodada, depois de corrigir 6 testes legados que contavam rotas, módulos e migrations.
- Documentos 12, 13, 14, 16, 18, 19, `docs/mapa.md` e `docs/seguranca.md` atualizados; 3 registros novos no RAC Knowledge.

### 2. O que estamos fazendo
- PR do lote: CI do PR, merge, deploy do Pages e verificação do site publicado. **Não declarado publicado antes dessa verificação.**
- Validação do dono no iPhone e no computador (arrastar com toque longo não foi testado em aparelho real).

### 3. O que vamos fazer
- **Lote 2:** Minha Casa configurável: extrair os blocos do RAC Hoje como widgets (sem mudar regra nem dado), catálogo inicial, página padrão, modelos, navegação por cinco ambientes (com protótipo da barra do celular).
- Pendências para lotes futuros: tela de membros e convite (Lote 8), `espaco_id` nas tabelas legadas (Lote 8), `concessoes`, `espaco_modulos` e `usuario_prefs` junto do primeiro consumidor.

## 27/11/2026 (noite, 3) · Lote 1: adendo de qualidade visual e UX do Workspace

### 1. O que fizemos
- **Adendo do dono:** qualidade visual e de experiência passou a ser critério de conclusão (regra em `CLAUDE.md` e no RAC Knowledge). O merge do PR #118 (CI verde na versão anterior) foi **segurado** até a elevação visual.
- **Auditoria visual** do Design System e das telas (claro e escuro, computador e celular) e **Documento 20** (princípios, Brainstorm de 4 alternativas de edição, Grill Me das 8 perguntas do adendo, antes e depois, problemas achados e resolvidos, lista de consolidação das telas antigas). 21 capturas em `docs/planejamento/img/`.
- **Workspace redesenhado no Design System:** faixa azul com nome da página e "Personalizar", abas em contêiner, **barra fixa** só no modo personalizar (5 controles, o resto no menu), chrome por componente (alça, chip n/12, menu, canto), catálogo em cartões com ícone e motivo de bloqueio, fantasma + indicador de destino + rótulo de tamanho ao mover, toast de avisos, estados vazios com ícone.
- **Teste visual medido** (`tests/workspace_visual.test.mjs`: 3 larguras × 2 temas): rolagem lateral, sobreposição, alvos de 44 px, barra fixa ao rolar e contraste WCAG. Achou e corrigiu: botão de seção com 33 px, barra que não ficava fixa, catálogo espremido, widget com configuração incompleta que quebrava, nome truncado no celular.

### 2. O que estamos fazendo
- Suíte completa, CI do PR #118 atualizado, merge, deploy do Pages e verificação do site publicado (`2026-11-27.2`).
- Validação do dono no iPhone e no computador (critério final).

### 3. O que vamos fazer
- **Lote 2:** Minha Casa configurável com a consolidação visual combinada (kit de janelas e menus, abas padronizadas, tokens unificados, barra do celular com protótipo) e a migração das telas antigas uma a uma.

## 27/11/2026 (noite, 4) · Lote 1: publicação verificada

### 1. O que fizemos
- **PR #118 mesclado na `main`** (merge `34c2186`) com o CI do PR verde na cabeça final (Testes, incluindo os testes de banco em PGlite e os de Chromium do Workspace).
- **CI da `main`** (Testes #433, commit `34c2186`): `success`. **GitHub Pages** do mesmo commit: `success`.
- **Site no domínio, verificado por leitura:** `sw.js` com `VERSAO = "2026-11-27.2"`, `js/app.js` com `MOD_VERSAO="2026-11-27.2"`, `index.html` com `#workspace-view` e `rac.css?v=2026-11-27.2`, e os arquivos `js/workspace.js`, `js/widgets.js`, `js/widgets-base.js` e `css/rac.css` servidos (HTTP 200).
- Banco: migrations 050 e 070 aplicadas antes do merge e conferidas por leitura (ver os registros anteriores de hoje).

### 2. O que estamos fazendo
- Nada em aberto no código. **Validação do dono** no iPhone e no computador (critério final), com atenção ao toque longo para arrastar, que só foi testado em Chromium.

### 3. O que vamos fazer
- Lote 2 (Minha Casa configurável e consolidação visual), na ordem do Documento 18 e da seção 8 do Documento 20; a ordem entre o Lote 2 e as frentes paralelas (migração do `gmApi`, RAC Financeiro Inteligente) segue sendo decisão do dono.


## 27/11/2026 (noite, 5) · Lote 2: Minha Casa configurável

### 1. O que fizemos
- **Minha Casa** (`#workspace`, tela inicial do dono): primeira utilização com boas-vindas e três modelos (Meu dia, Casa completa, Em branco), página "Minha Casa" criada só depois da escolha, seções com nome digitado no próprio título, "Nova página…" e troca de espaço no menu ⋯, seletor de espaço só em espaço compartilhado, aviso de recusa com convite ao espaço pessoal, busca do catálogo sem acento.
- **10 widgets** em `js/widgets-modulos.js` (Hoje: Resumo do dia e Tarefas da casa; Saúde: Indicadores da semana, Atividades recentes e Evolução; Compras: Gasto do período, Notas recentes, Por categoria, Últimos estabelecimentos e Lista a comprar), só leitura, pelas fontes `agenda` e `saude` e pelas tabelas `compras` e `lista`; **sem migration e sem tabela de cópia**; contas puras no núcleo (`wsPeriodo`, `wm*`, `WS_MODELOS`).
- **Navegação:** campo `ambiente` em toda rota, `RAC_AMBIENTES`, Minha Casa como rota inicial do dono e Casa na frente da barra do celular (os cinco atalhos de antes seguem, 7 itens medidos em 390 px).
- **Migration 058 reconciliada:** efeito já em produção (`fiscal.nota` em `acoes_reais_casa` e `acoes_casa`), ausente do histórico; migration idempotente e aditiva reaplicada pelo `apply_migration` com o mesmo texto (`058_ligar_ia_fiscal_casa`, versão `20261127204346`); conferência por leitura antes e depois idêntica; cabeçalho do arquivo e teste atualizados.
- **Privacidade conferida:** RLS de `garmin_dia`, `garmin_ativ` e `garmin_rotas` só do dono (`so o dono` + `mfa`), lida em produção; o motor recusa Saúde e Hoje em espaço compartilhado antes de consultar (teste prova que nenhuma tabela do relógio é lida).
- **Testes:** `workspace_casa_nucleo` (17), `workspace_casa_tela` (9, Chromium), `workspace_casa_visual` (7, Chromium: 3 larguras × 2 temas + barra), ajustes em testes legados (rotas, barra, versão, 058, Lote 1). Grupo 2 (banco): 73/73. Grupo 1: 4 falhas legadas esperadas, corrigidas e reexecutadas.
- **Visual:** capturas olhadas uma a uma; 6 problemas achados e corrigidos (Documento 20, seção 10). **Instabilidade do `waitForFunction`:** uma falha em ~12 execuções sob carga, sem reprodução; hipótese e mitigação (sondagem por intervalo, sem aumentar timeout) no RAC Knowledge.
- Documentos 13, 14, 15, 18, 19 (seção 7: Brainstorm, Grill Me e decisões), 20 (seção 10), `docs/mapa.md`, `docs/hoje.md`, `docs/saude.md`, `CLAUDE.md` e RAC Knowledge (4 registros).

### 2. O que estamos fazendo
- Suíte completa final, PR, CI, merge, deploy do Pages e verificação do site `2026-11-27.3` (resultado no relatório e no registro de publicação).
- Validação do dono no iPhone e no computador (critério final): Casa na barra, toque longo para arrastar e a leitura dos cartões.

### 3. O que vamos fazer
- **Lote 3:** Timeline e Busca global sobre os mesmos provedores (fontes), com o widget `timeline.recente`.
- Atenção do dono: aprovar a Casa na barra do celular; decidir se o RAC Hoje deve continuar como item da barra.

## 27/11/2026 (noite, 6) · Lote 2: publicação verificada

### 1. O que fizemos
- **PR #120 mesclado na `main`** (merge `c4273ca`). O CI do PR ficou verde na cabeça `f0c0391`. A primeira execução (cabeça `3a7ad56`) tinha uma falha: o teste de arrastar do Workspace (Lote 1), que dependia da altura da janela e das fontes da máquina (a rolagem automática perto da borda de baixo mudava o ponto de soltar). Reproduzido localmente com janela baixa; o teste passou a usar janela alta e a margem extra que eu tinha posto entre seções saiu. Nenhum teste foi pulado nem teve limite aumentado.
- **GitHub Pages** do commit `c4273ca`: `success`. **Domínio verificado por leitura:** `sw.js` com `VERSAO = "2026-11-27.3"`, `js/app.js` com `MOD_VERSAO="2026-11-27.3"`, `index.html` com `rac.css?v=2026-11-27.3` e logo em `#workspace`, e `js/widgets-modulos.js`, `js/workspace.js`, `js/rotas.js`, `js/app.js`, `css/rac.css`, `index.html` e `nucleo.js` idênticos aos da `main`. Teste de fumaça no Chromium contra o domínio (sem login): 14 widgets registrados, 10 de Hoje, Saúde e Compras, nenhum recusado, nenhum erro de página, barra com Casa, Hoje, MBA, Saúde, Compras, Inbox e Menu.
- Banco: nenhuma migration nova; a 058 foi reconciliada no histórico do Supabase antes do merge (ver a entrada anterior).

### 2. O que estamos fazendo
- Nada em aberto no código. **Validação do dono** no iPhone e no computador (critério final): a Minha Casa como tela inicial, a Casa na frente da barra do celular (7 itens), o toque longo para arrastar (só testado em Chromium) e a leitura dos cartões com os dados reais.
- A rodada de testes com login real (dados do dono) não foi feita: o agente não tem sessão do app.

### 3. O que vamos fazer
- **Lote 3:** Timeline e Busca global, na ordem do Documento 18.
- Decisão do dono quando validar: manter a Casa na barra do celular e se o RAC Hoje continua nela.

## 27/11/2026 (noite, 7) · Lote 3: Timeline e Busca global

### 1. O que fizemos
- **Provedores** (`js/prov.js` e `js/prov-*.js`): contrato com `lerJanela`, `lerProximos` e `buscar`; orquestrador com tempo-limite por provedor, resultado parcial, validação do evento, espaço e origem impostos, privacidade (provedor privado nunca roda em espaço compartilhado) e cursor por provedor `{quando, vistos}`. 9 provedores de Timeline (registros, saúde, fiscal, pedidos online, Mercado, e-mail, newsletter, lembretes, agenda) e 14 de busca (mais MBA, aniversários, projetos, vagas, notícias, pelo índice de memória que a busca antiga já montava).
- **Núcleo puro** (`nucleo.js`, `tl*` e `bs*`): contrato do evento, fuso (-03:00), id estável, ordem total, deduplicação por vínculo, cursor, mesclagem, filtros, agrupamentos, períodos e texto da busca (regex do Postgres sem acento, conferida no Postgres real).
- **Telas:** `#timeline` (período, filtros, agrupamentos, agendado, carregar mais, parcial com nova tentativa, estados) e `#busca` (campo, filtros por origem e espaço, resultados agrupados, consulta nova cancela a anterior); busca rápida da barra lateral pelos provedores; ícone de busca no cabeçalho do celular (só dono); widget `timeline.recente` na Minha Casa. Barra inferior do celular **intacta**.
- **Bug antigo corrigido:** a página `#busca` nunca aparecia (o campo lateral e a seção tinham o mesmo `id`); o campo virou `#buscalateral`.
- **Banco:** nenhuma migration. Medido no Supabase de produção (somente leitura): índices existentes cobrem os acessos, volumes pequenos, planos por índice e `get_advisors` sem exigência do lote.
- **Testes novos:** `timeline_nucleo` (13), `timeline_prov` (15: dois usuários, membro removido, parâmetros manipulados, falha e lentidão, dedup, paginação, 10 mil registros), `timeline_tela` (10, Chromium), `timeline_visual` (7, Chromium, 3 larguras × 2 temas). Ajustados: rotas, menu, versão, busca lateral e a base simulada (`not`, `or`, atraso).
- Documentos 13, 15 (contratos reais de todos os provedores), 18, 19 (Brainstorm, Grill Me e decisões, seção 8), 20 (seção 11), `docs/mapa.md`, `CLAUDE.md` (premissa dos provedores) e RAC Knowledge.

### 2. O que estamos fazendo
- Suíte completa, PR, CI, merge, deploy do Pages e verificação do site `2026-11-27.4` (resultado no relatório final e no registro de publicação).
- Validação do dono: Timeline e Busca com os dados reais, o ícone de busca no iPhone e a barra inferior (que não mudou).

### 3. O que vamos fazer
- **Lote 4:** Captura universal e Biblioteca básica (Documento 18). A Timeline poderá ganhar provedores de Captura e Biblioteca pelo mesmo contrato.
- Se a regex da busca ficar lenta com o crescimento dos dados: `unaccent` com índice trigram (migration aditiva), só com medição.

## 27/11/2026 (noite, 8) · Lote 3: publicação verificada

### 1. O que fizemos
- **PR #122 mesclado na `main`** (merge `3de0244`) com o CI do PR verde na cabeça `88d9de0`. **CI da `main` (run 442) vermelho nas duas tentativas, com um teste de Chromium diferente em cada uma:** tentativa 1, `navegador.test.mjs` (Newsletter 375 px, `page.goto` com 30 s esgotados); tentativa 2, `workspace_tela.test.mjs` (1º teste do computador, `waitForFunction` com 30 s esgotados). Os dois são testes antigos, sem relação com os arquivos do Lote 3, passam no CI do PR (mesmo código) e na máquina local; causa-raiz **não confirmada** (hipótese: lentidão do executor ao abrir o primeiro navegador do arquivo, sob carga). Sem pular teste nem aumentar tempo-limite; a verificação seguinte é o CI desta própria PR de documentação, que roda a suíte inteira sobre o mesmo código. Antes do PR, a suíte completa local rodou duas vezes: a primeira achou 4 falhas legadas do Lote 3 (o título do cabeçalho a 375 px apertado pelo novo ícone de busca; um provedor que lia o relógio fora da fonte única; dependências de módulo não declaradas; arquivos novos com memória fora da lista do botão de atualizar); todas corrigidas por causa, sem pular teste nem aumentar tempo-limite; a segunda rodada passou (Grupo 1: 2538 aprovados e 0 falhas; Grupo 2: 73/73 localmente).
- **GitHub Pages** do commit `3de0244`: `success`. **Domínio verificado por leitura:** `sw.js` com `VERSAO = "2026-11-27.4"`, `js/app.js` com `MOD_VERSAO="2026-11-27.4"`, `index.html` com `rac.css?v=2026-11-27.4`, `#buscalateral` e `#timeline-view`; 20 arquivos do site idênticos aos da `main`. Teste de fumaça no Chromium contra o site real (sem login), em 1280 e 390 px: 14 provedores registrados, 11 widgets de Hoje, Saúde, Compras e Timeline sem recusa, as funções `renderTimeline` e `renderBuscaGlobal` carregam, nenhum erro de página e a barra inferior com Casa, Hoje, MBA, Saúde, Compras e Inbox.
- Banco: nenhuma migration; nada foi gravado em produção neste lote (só leituras para medir índices e planos).

### 2. O que estamos fazendo
- Nada em aberto no código. **Validação do dono** no iPhone e no computador, com os dados reais (o agente não tem sessão do app): Timeline, Busca (página e barra lateral), o ícone de busca no cabeçalho do celular e o Início que saiu do cabeçalho do celular do dono (a barra tem a Casa).

### 3. O que vamos fazer
- **Lote 4:** Captura universal e Biblioteca básica (Documento 18), com provedores de Captura e Biblioteca na Timeline pelo mesmo contrato.

## 28/11/2026 · Lote 4 do novo RAC: Captura universal, Caixa de entrada e Biblioteca básica

### 1. O que fizemos
- **Diagnóstico e decisões** (Documento 19, seção 9): auditoria do código real dos Lotes 1 a 3, conflitos documentação × código resolvidos (rota `#captura` preservada, botão `+` agora em toda tela do dono, fila de sempre estendida, Share Target mantido em GET) e nenhuma dúvida que dependesse do dono.
- **Captura universal:** campo no botão `+` (texto, link, foto com câmera, arquivo) em 2 toques; item pendente em `captura_itens` com id do aparelho; fila offline **única** (`bancoOuFila` com `upsert`, arquivos no IndexedDB e retenção de erro); classificação determinística em português (`NUCLEO.cp*`); compartilhar de outro app vira item pendente; atalhos de antes e a folha da Fernanda intactos.
- **Caixa de entrada** (`#caixa`): sugestão com 1 toque, conferência editável, confirmar, **desfazer**, descartar, arquivar, voltar, erros de sincronização com "Tentar novamente"; widget `captura.caixa`; busca (provedores `captura` e `biblioteca`).
- **Biblioteca** (`#biblioteca`): referências (link, nota, arquivo, documento existente) sem cópia; filtros, etiquetas, abrir por URL temporária; links antigos de Conexões como leitura.
- **Banco:** migration **071** (2 tabelas, bucket privado `captura`, função `cap_arquivo_pode`, políticas de Storage, trava `mfa`, catálogo) **aplicada em produção e conferida por leitura**; complementos 071b e 071c (fechar para `anon` a função auxiliar e os gatilhos) a pedido do teste do banco real, também aplicados e conferidos.
- **Testes novos:** `captura_nucleo` (10), `captura_sql` (7, PGlite: RLS, privacidade do autor, Storage, isolamento por espaço, idempotência), `captura_tela` (11, Chromium: 2 toques, offline, erro retido, caixa, compartilhar, Biblioteca, visual em 3 larguras × 2 temas). Testes antigos atualizados onde o comportamento mudou de propósito (botão `+` sempre visível, 2 rotas e 1 ambiente novos, última migration).
- Corrigido o teste do widget de data, que fixava "27 de novembro".

### 2. O que estamos fazendo
- PR, CI, merge, Pages e verificação do site `2026-11-28.1` (o resultado entra no registro de publicação). **Nada disto foi dado como concluído antes da verificação.**
- Falha **anterior ao lote** (confirmada no HEAD limpo): `tests/monitor.test.mjs` ("falha resolvida não deixa o painel vermelho") depende da hora do dia em relação à rotina das 6h; não faz parte do escopo.

### 3. O que vamos fazer
- Validação do dono no iPhone: câmera, galeria, captura sem internet e a Caixa.
- Pendências reais: arquivo compartilhado pelo sistema (exige Share Target em POST), migração com prévia de `pessoal.salvos` para a Biblioteca, provedores de Captura e Biblioteca na Timeline.
- **Lote 5:** Intelligence (sinais, preferências e IA opcional), podendo usar a Caixa para `captura.sugerir`.

## 28/11/2026 (2) · Lote 4: publicação verificada

### 1. O que fizemos
- **PR #124 mesclado na `main`** (merge `49f5f0a`) com o CI do PR verde na cabeça `f0d422b`. **Testes da `main` (run 446): sucesso** no commit do merge.
- **Domínio verificado por leitura:** `sw.js` com `VERSAO = "2026-11-28.1"`, `js/app.js` com `MOD_VERSAO="2026-11-28.1"`, `index.html` com `rac.css?v=2026-11-28.1`, `#caixa-view` e `#biblioteca-view`; os 9 arquivos alterados (captura, biblioteca, provedores, núcleo, app, rotas, css, index) têm o mesmo conteúdo da `main`. Fumaça no Chromium contra o site real, sem login: carrega sem erro, os 4 módulos novos respondem 200 e as rotas `caixa` e `biblioteca` existem.
- Banco: migration 071 e complementos 071b e 071c aplicados e conferidos por leitura (registro do dia anterior).

### 2. O que estamos fazendo
- Nada em aberto no código. **Validação do dono** no iPhone e no computador com dados reais (câmera, galeria, captura sem internet, Caixa, Biblioteca): o agente não tem sessão do app; o dono informou que os testes foram feitos.

### 3. O que vamos fazer
- **Lote 5:** Intelligence (Documento 18). Pendências do Lote 4 que seguem abertas por decisão: arquivo compartilhado pelo sistema, migração com prévia de `pessoal.salvos`, Captura e Biblioteca na Timeline.

## 28/11/2026 (3) · Lote 4.1 Doctor RAC: auditoria, saneamento documental e otimização de contexto

### 1. O que fizemos
- **Auditoria** (sem implementar nada do site, sem tocar no Supabase, nas funções ou no Pages): CLAUDE.md (138 linhas, 23,7 KB), `docs/` (51 documentos fora do RAC Knowledge, 117 registros), `scripts/conhecimento.mjs`, `docs/mapa.md` (36 KB) e o histórico diário (240 KB, só leitura cronológica, preservado integralmente). **Achado principal:** o desperdício não estava em texto literalmente copiado (nenhuma linha longa repetida entre documentos) e sim no **contexto carregado por tarefa**: o `antes` devolvia de 30 a 34 KB (todas as regras por inteiro, todos os estados e os registros relacionados por inteiro), as regras do RAC Knowledge repetiam o CLAUDE.md, e o mapa inteiro era lido para achar uma linha.
- **CLAUDE.md** reorganizado em A (regras permanentes), B (protocolo de trabalho) e C (referências): 94 linhas e 18,8 KB. O detalhe de publicação, Git e Supabase MCP foi movido **sem alteração** para `docs/nuvem.md`; as exceções de IA do dono para `docs/rac-intelligence.md`; as regras de código dos widgets e dos provedores para `docs/planejamento/14-arquitetura-do-workspace.md` e `docs/planejamento/15-arquitetura-de-integracao.md`. Duplicações de "quando parar" e "autonomia por lote" foram unificadas na política. Leitura integral do arquivo deixou de ser exigida a cada tarefa.
- **RAC Knowledge:** `antes` compacto (regras em uma linha, estado vigente sem os substituídos, até 4 erros e 5 decisões ou procedimentos pertinentes ranqueados por relevância, documentos citados, linhas do mapa e seções de documentos com arquivo e linha); `mapa <termos>`; marcação de **registros substituídos** ("supera <ref>"; continuam guardados); aviso de registro parecido ao criar; `verificar` avisa citações de "supera" sem registro; `--completo` mantém o formato antigo.
- **Saneamento:** marcadores de migration de `docs/mapa.md` conferidos pelo `list_migrations` real (050, 057 a 060 e 062 a 071 aplicadas; só 041, 044 e 061 sem registro) e uma extensão de arquivo errada em `docs/fiscal.md`. Três registros de estado antigos passaram a ser substituídos pelos vigentes (Lotes 1 a 3 → Lote 4; Monitor M1 e M2 → M3 e M4; Gmail em código → Inbox em produção); nenhum foi apagado.
- **Testes:** `tests/doctor_rac.test.mjs` (13): estrutura A·B·C e teto de tamanho, preservação de todas as linhas literais do CLAUDE.md anterior e das regras reformuladas, nenhum registro do RAC Knowledge desapareceu, índice e comandos funcionando, referências de caminho, marcadores do mapa, três tarefas simuladas (correção localizada, evolução transversal, lote novo) com tamanho limitado e conteúdo certo, substituição e duplicidade. Testes antigos atualizados onde o formato mudou de propósito (`antes` compacto e o comando `mapa` liberado em `.claude/settings.json`).
- **Medido** (bytes e palavras; tokens são estimativa): CLAUDE.md 23.661 → 18.761 bytes (−20,7%), 3.283 → 2.549 palavras (−22,4%), 138 → 94 linhas (−31,9%); `antes` das três tarefas de exemplo 32.636 / 30.020 / 34.426 → 8.357 / 7.657 / 7.421 bytes (−74% a −78%); consulta ao mapa 36.712 → de 3 a 5 KB.

### 2. O que estamos fazendo
- PR, CI e merge na `main` (documentação e ferramenta de consulta; sem publicação do site). O resultado entra no registro de integração.

### 3. O que vamos fazer
- **Lote 5** (Intelligence), já com o protocolo novo. Pendências do Doctor RAC por decisão: o `historico-diario.md` (240 KB) segue como está (cronologia preservada; consulta só por data); nenhum registro do RAC Knowledge foi removido por parecer duplicado (os pares parecidos têm informação complementar).

## 28/11/2026 (4) · Lote 5: RAC Intelligence (organização, percepção e IA opcional)

### 1. O que fizemos
- **Verificação inicial:** branch `claude/rac-intelligence-lote-5-vhe4jh` limpa, apontando para `dff52e6` (merge do PR #126, Doctor RAC), sem commits posteriores; **Testes da `main` (run 450) com sucesso** nesse commit. Doctor RAC e auditorias documentais não foram repetidos.
- **Diagnóstico e arquitetura** (RAC Knowledge `antes`, Documentos 04 e 17 e o código real): a tabela `sinais` (067) só tem o Monitor; as detecções determinísticas estavam espalhadas; a Caixa já classifica por regras; a `rac-ia` tem molde pronto (`saude.resumo`). Decisões N-51 a N-58 em `19`, seção 10, com conflitos, Grill Me e provas.
- **Nível 1 e 2:** `NUCLEO.sg*` em `nucleo.js` (formato único do sinal, 6 regras puras para 9 tipos, ordem de importância, limites 7 e 3 por área, preferências, dispensar, adiar, restaurar, hipóteses por pares conhecidos, sugestão da Caixa e pacote mínimo para a IA); `js/sinais.js` (coletor com a sessão da pessoa, tempo-limite e falha isolada por fonte; página `#sinais`: carregando, vazio, erro, parcial, sucesso; Ajustes) e `js/widgets-sinais.js` (widget `sinais.abertos`). Rota, seção do `index.html`, dependências do `app.js`, `sw.js` (versão `2026-11-28.2`) e CSS mínimo.
- **Nível 3:** ação `sinais.explicar` na `rac-ia` (Haiku, só dono, só REAL, validação de números, ids e links) e botão "Explicar com IA" com confirmação. Naquele momento não estava liberada; a migration foi aplicada depois e hoje está em `supabase/072_ia_sinais_explicar.sql`. Nenhuma chamada paga foi feita neste lote.
- **Testes novos:** `intelligence_nucleo` (18), `intelligence_ia` (6) e `intelligence_tela` (9, Chromium: porquê, dispensar e adiar, tipos desligados que nem leem, Guardar na Caixa só cria um item pendente, falha de fonte isolada, IA com confirmação e sem título no pacote, DEMO ignorada, a Fernanda sem acesso, widget e validação visual em 3 larguras × 2 temas). Duas listas de ações REAL em testes antigos ganharam `sinais.explicar`.
- **RAC Knowledge:** 2 decisões, 1 procedimento e 1 erro (teste de tela que não fecha o navegador); índice e verificação em dia. Documentos 04, 07, 17, 18, 19 e 20, `rac-intelligence.md` e o mapa atualizados.

### 2. O que estamos fazendo
- Suíte completa, commit, PR, CI e merge; depois a publicação do site no Pages e a verificação (ainda não feitas quando este registro foi escrito: o resultado entra no registro de publicação).
- **Impedimento real:** o Supabase MCP não conectou nesta sessão. Nada de banco ou função foi aplicado, e nada precisava ser: o lote não tem migration.

### 3. O que vamos fazer
- Decisão do dono: liberar ou não a IA dos sinais (aplicar a 072, publicar a `rac-ia` e ligar a ação), com os limites de consumo de hoje.
- Etapa B (rotina no servidor e push consolidado), "Sugerido agora" e página por contexto, e os tipos que dependem de Projetos, Descobrir e medicamentos; Lote 6 (Mapa) ou Lote 7, a critério do dono.

## 28/11/2026 (5) · Lote 5: publicação verificada

### 1. O que fizemos
- **PR #127 mesclado na `main`** (merge `5adb4dc`), CI do PR verde (run 451, cabeça `7dd246d`). **Testes da `main` (run 452)** reprovaram uma vez no teste de navegador "widget timeline.recente na Minha Casa" (timeout de 15 s) e **passaram na reexecução do mesmo commit**; localmente, 14 de 15 rodadas dos testes de Timeline passaram e, no commit anterior ao lote, 6 de 6. Tratado como intermitência sob carga, sem defeito identificado no código novo; fica anotado como risco conhecido.
- **Domínio verificado** (`raynercarvalho.com.br`): `sw.js` com `VERSAO = "2026-11-28.2"` e os 8 arquivos alterados (`nucleo.js`, `js/sinais.js`, `js/widgets-sinais.js`, `js/rotas.js`, `js/app.js`, `index.html`, `css/rac.css`, `sw.js`) com hash idêntico ao da `main`. Fumaça no site real sem login (o agente não tem sessão do app): núcleo com `sg*`, `#sinais-view` presente, 9 tipos, módulos `sinais` e `widgets-sinais` carregam e registram o widget, sem erro de página e sem resposta 4xx.
- **Banco e funções:** nada aplicado e nada publicado (o lote não tem migration; a `rac-ia` com `sinais.explicar` não foi republicada e a proposta `072` não foi aplicada).

### 2. O que estamos fazendo
- Nada em aberto no código. **Validação do dono** com dados reais (página `#sinais`, Ajustes, widget na Minha Casa, "Guardar na Caixa").

### 3. O que vamos fazer
- Decisão do dono sobre liberar a IA dos sinais; Etapa B (rotina e push consolidado); "Sugerido agora" e página por contexto; Lote 6 ou 7, a critério do dono.

## 28/11/2026 (6) · Minha Casa: widget Compras por categoria

### 1. O que fizemos
- Widget `compras.categorias`: removido o balde "Outras" (só categorias reais, `wmCategoriasTop` devolve `restantes`); cada barra abre `#mercado/categoria/<nome>` em vez da Gestão de categorias; link "Ver as outras N" quando sobram categorias; limite configurável até 20. Teste `tests/workspace_casa_nucleo.test.mjs` atualizado; versão 2026-11-28.3.

### 2. O que estamos fazendo
- Commit, PR, CI e merge; publicação só após verificação.

### 3. O que vamos fazer
- Tratar a tela Gestão de categorias (confusa, apontada pelo dono) em lote próprio.

## 28/11/2026 (7) · Lote 5.1: validação com dados reais e preparação da IA dos sinais

### 1. O que fizemos
- **Contexto:** branch limpa no commit do Lote 5; estado vigente, N-51 a N-58, seção 10 do Documento 19 e a proposta 072 recuperados pelo RAC Knowledge.
- **Frente A (validação):** sem sessão autenticada do app, cada regra foi conferida contra os registros reais de produção por **leitura** no Supabase (títulos em hash; nada pessoal em log, teste ou documento). Resultado: agenda, documentos e saúde corretos e sem sinal; finanças com um sinal informativo correto; Caixa e Monitor sem dados para provar. Detalhe em `19`, seção 11.
- **Correções (com teste):** prazo calculado (aviso de backup) tinha a data no id e o sinal dispensado ou adiado voltava no dia seguinte (N-59); prazo calculado nunca passa de "atenção" (N-60). Site `2026-11-28.4`.
- **Frente B (auditoria da IA):** `rac-ia` v21 ativa e idêntica ao repositório antes do Lote 5 (publicar acrescenta só a ação); `ia_config` e a restrição de produção conferidas; 072 revisada (trava também em `acoes_casa`, N-61), reversão `072_reversao_ia_sinais_explicar.sql`, conferência `072_conferir_producao.sql`; testes ponta a ponta com a Anthropic falsa (inerte antes da liberação, só dono, payload mínimo, falhas, consumo) e em PGlite (aplicar, ligar, reverter). Orçamento intocado: R$ 50, câmbio 6, sem recarga.
- **Não feito, por regra do pedido:** a 072 não foi aplicada, a `rac-ia` não foi republicada e a ação não foi ligada; nenhuma chamada paga.

### 2. O que estamos fazendo
- Suíte completa, PR, CI, merge e publicação do site (resultado no registro de publicação).

### 3. O que vamos fazer
- Apresentar a auditoria ao dono e aguardar a **confirmação final** para os 5 passos de ativação (`docs/rac-intelligence.md`). Validar a página e o widget no app logado, e os tipos que ainda não tiveram dados reais (Caixa, Monitor).

## 28/11/2026 (8) · Lote 6: Mapa e Lugares

### 1. O que fizemos
- **Auditoria:** estado real do banco por leitura (10 mercados, 1000 rotas, 6 marcações válidas e 5 entradas de cache em `PESSOAL.saudeLugares`; migrations até a 072) e do código (`lug*`, `js/saude.js`, `js/saude-hub.js`, provedores, widgets, backup). Reaproveitado o Leaflet da Saúde; nenhum segundo mapa.
- **Banco:** migration 073 (`lugares`, `lugares_geocache`, `mercados.lugar_id`, `lug_publicos`, RLS por espaço, trava mfa, catálogo, migração idempotente e reversível de `saudeLugares`). Prévia em produção, PGlite (RLS por papel, borrado, MFA, migração, idempotência, reversão) e **aplicada em produção** (20261128174407), conferida por leitura: 6 lugares com coordenadas idênticas à origem, 6 mercados vinculados, 5 linhas de cache, `pessoal` intacta, 0 grants para anon.
- **Site:** `#mapa` (`js/mapa.js`, `js/prov-lugares.js`), camadas de percursos, estabelecimentos e lugares salvos (viagens reservada), filtros de período e área, criar/editar/trocar/remover, geocodificação sob demanda com cache e 1,1 s entre consultas, casa e trabalho só como área, widget `mapa.percursos`, botões "Abrir no Mapa" na Saúde. Versão 2026-11-28.5.
- **Testes:** `lugares_sql`, `mapa_nucleo`, `mapa_tela`, `mapa_visual` (3 larguras × 2 temas, capturas com o Leaflet real) e ajustes em testes de rotas, versões, catálogo e dependências. A validação com o Leaflet real achou um erro de enquadramento que o mapa falso não pegava (registrado como erro no RAC Knowledge).

### 2. O que estamos fazendo
- PR, CI, merge e verificação da publicação do site (resultado registrado depois da verificação).

### 3. O que vamos fazer
- Dono: validar no iPhone real (toque nos marcadores, rolagem sobre o mapa, teclado do endereço) e decidir quando consolidar a Saúde no Mapa (hoje: Importar manual, N-67).
- Próximo lote do roadmap: Lote 7 (Projetos e Descobrir; viagens como projeto).

## 29/11/2026 (1) · Metis 3.6.0: Etapa 1 (fundação visual do dono)

### 1. O que fizemos
- **Referência fixada:** Metis v3.6.0, commit `4c5966d27c6af679f3b9062d64e58a9b06470b05` (MIT, `docs/metis-licenca.md`); clone temporário fora do repositório; SCSS de variáveis, temas, cabeçalho, barra lateral, navegação e cartões auditado.
- **Fundação (`css/rac.css`, `index.html`, `js/app.js`, `js/rotas.js`):** tokens do Metis remapeados para `--rac-*` só para o dono; cabeçalho fixo de 56 px (marca, busca, tema), barra lateral de 240 px (64 px recolhida), cartão plano com borda de 1 px, Inter 14 px; menu por ambientes aprovados (Meus Projetos oculto: sem rota); versão 2026-11-29.1.
- **Testes:** suíte ajustada onde o contrato mudou de propósito (menu por ambientes, versões, barra de edição abaixo do cabeçalho); testes visuais de Minha Casa, Mapa, Timeline e Busca passam em 3 larguras × 2 temas. Capturas conferidas por mim em 1440 e 390 px (não versionadas).
- **Não feito (por escopo):** nenhuma tabela, RLS, função, IA paga ou dependência nova; Lote 7 e 8 intocados; sem teste em iPhone real.

### 2. O que estamos fazendo
- Fechamento da Etapa 1 (suíte completa, PR e CI) e primeira revisão visual do RAC Hoje.

### 3. O que vamos fazer
- Etapa 2 (RAC Hoje e Minha Casa tela a tela), depois Etapas 3 a 5; Central de Compras e Mercado por último, preservando a experiência da Fernanda.

## 29/11/2026 (2) · Metis 3.6.0: fundação aprovada e publicada; Etapa 2 (primitivos)

### 1. O que fizemos
- **Fundação aprovada pelo dono e publicada:** PR #132 mesclado (`d57b1d6`) com CI verde no commit final `11aea24` (testes: 2.689 + 73, 0 falhas); deploy do Pages concluído e **versão 2026-11-29.1 conferida no domínio**. Regressões achadas na revisão (texto branco sobre fundo liso, contraste do verde) já estavam corrigidas.
- **Etapa 2 (esta entrega, versão 2026-11-29.2):** botões, chips, abas, campos, tabelas, selos e cartões antigos no padrão do Metis (raio 6 px, foco azul de 2 px, Inter nos títulos), sem tokens novos; Mercado e a casa intactos.

### 2. O que estamos fazendo
- PR da Etapa 2, CI e conferência da publicação.

### 3. O que vamos fazer
- Revisão tela a tela do restante (contraste de pílulas de Vagas/Newsletter, Saúde, Esportes), depois ambientes restantes; Mercado e Central de Compras por último; teste no iPhone real pelo dono.

## 29/11/2026 (3) · Metis 3.6.0: Etapa 3 (telas dos quatro grupos)

### 1. O que fizemos
- **Etapa 2 integrada e publicada:** PR #133 mesclado (`fcc80cb`), CI verde, site servindo 2026-11-29.2 (conferido no domínio).
- **Etapa 3 (versão 2026-11-29.3):** contraste dos selos `.vp`, `.nlcat`, `.hjtag` e do ícone de categoria; janela de captura no padrão do modal do Metis; correção da barra recolhida (escondia a navegação); interação exercitada em 620 cliques e no cabeçalho; comparação da Fernanda (16 capturas).
- **Não feito (por escopo):** Mercado e Central de Compras; banco, RLS, login, integrações; Lote 7 e 8.

### 2. O que estamos fazendo
- PR da Etapa 3, CI, merge e conferência da versão publicada.

### 3. O que vamos fazer
- Ambientes e telas restantes ainda não revisadas individualmente; Mercado e Central de Compras por último; teste no iPhone real pelo dono.

## 29/11/2026 (4) · Metis 3.6.0: Etapa 4 (organização pessoal, família, gestão)

### 1. O que fizemos
- **Etapa 3 integrada e publicada:** PR #134 mesclado (`ca2e445`), CI da `main` verde, site servindo 2026-11-29.3 (conferido no domínio).
- **Etapa 4 (versão 2026-11-29.4):** cartões de indicador do Resumo planos, botões de ação e primário no padrão do Metis, ícone de bloco neutro, campo de arquivo e caixa de seleção do Metis, alvos de 44 px no celular; 1.002 interações em 3 larguras e 2 temas sem erro; Fernanda comparada (16 capturas).
- **Não feito (por escopo):** Mercado e Central de Compras; banco, RLS, login, integrações; Lote 7 e 8.

### 2. O que estamos fazendo
- PR da Etapa 4, CI, merge e conferência da versão publicada.

### 3. O que vamos fazer
- Revisão de Mercado e Central de Compras (por último, preservando a experiência da Fernanda) e teste no iPhone real pelo dono.

## 29/11/2026 (5) · Metis 3.6.0: Etapa 5 (Mercado e Central de Compras, só dono)

### 1. O que fizemos
- **Etapa 4 integrada e publicada:** PR #135 mesclado (`256dc9a`), CI da `main` verde, site servindo 2026-11-29.4.
- **Etapa 5 (versão 2026-11-29.5):** Mercado e Central de Compras no padrão do Metis só para o dono (acento azul, tema escuro, abas, botões, campos, cartões do Radar/categorias/produtos); alvos de toque: 553 → 87 (controles reais corrigidos); teste `mercado_visual` (dono × Fernanda).
- **Regressão achada e corrigida na revisão:** um `@media` sem fechamento mostrou à Fernanda os títulos de grupo do menu (visto na comparação pixel a pixel antes do PR); teste novo de nível da regra da casa. Teste do Monitor tornado determinístico (já mesclado no #135).
- **Não feito (por escopo):** banco, RLS, login, integrações, regras de negócio; Lote 7 e 8.

### 2. O que estamos fazendo
- PR da Etapa 5, CI e conferência da versão publicada.

### 3. O que vamos fazer
- Teste no iPhone real (dono); Radar e importação com arquivos reais; manutenção do padrão nas telas novas.

## 29/11/2026 (6) · Metis 3.6.0: encerramento da Fundação de Experiência e Auditoria de Consolidação

### 1. O que fizemos
- **Etapa 5 integrada e publicada:** PR #136 mesclado (`f3f85e4`), CI do PR e da `main` verdes, site servindo 2026-11-29.5 (conferido no domínio). **As cinco etapas da Fundação de Experiência baseada no Metis 3.6.0 estão concluídas e aprovadas pelo dono** (PR #132 a #136).
- **Roteiro de validações** (`docs/roteiro-validacao-metis.md`): iPhone real, Radar com consulta real, importação de planilha e de XML, todos com ponto de parada antes de gravar.
- **Auditoria de Consolidação** (`docs/planejamento/21-auditoria-de-consolidacao.md`): diagnóstico só leitura (ambientes e navegação, duplicidades, desempenho e mobile, integrações e custos, débitos e divergências documentais), com correções necessárias separadas das melhorias opcionais e um plano de evolução em fases.
- **Não feito (por regra do pedido):** nenhuma implementação, nenhuma alteração de banco, RLS, autenticação, integrações ou dados; Lote 7 e Lote 8 não iniciados; nenhum dado de produção lido.

### 2. O que estamos fazendo
- Aguardando a avaliação do dono sobre o diagnóstico e a execução do roteiro de validações.

### 3. O que vamos fazer
- Depois da avaliação: Fase 0 de higiene (documentação, relógio nos testes, scripts de validação versionados, SRI das bibliotecas), se aprovada; medição real de desempenho no iPhone; decisões do dono listadas na seção 7 da auditoria.

## 29/11/2026 (7) · Registros em cartão, ícones por categoria e menu lateral rolável (todo o site)

### 1. O que fizemos
- **Documentação e auditoria integradas:** PR #137 (encerramento da Fundação, roteiro de validações, Auditoria de Consolidação) mesclado (`5fe83df`), CI verde.
- **Menu lateral:** defeito real do dono corrigido (a barra crescia até ≈ 2.500 px e a roda do mouse rolava a página): altura da tela, rolagem independente, título de grupo fixo; teste novo que reprova no código antigo.
- **Registros em cartão com ícone por categoria, para todos os perfis:** regra central `NUCLEO.catDe` (metadados reais, nunca o título), 12 ícones SVG + neutro, tokens por categoria (claro/escuro), decorador `js/categorias.js`; aplicado a ≈ 110 listas, Hoje, Agenda, Timeline (cartão compacto), Busca, Caixa, Sinais, Biblioteca, componentes da Minha Casa, Vagas e lista de compras/tarefas.
- **Correção:** o hover do indicador em destaque trocava o fundo azul por cinza-claro e o texto branco sumia (regra do Metis, só do dono); teste para dono e Fernanda.
- **Matriz de cobertura** das 40 rotas (`docs/planejamento/22-matriz-registros-e-icones.md`); versão 2026-11-29.6.

### 2. O que estamos fazendo
- PR deste lote e CI.

### 3. O que vamos fazer
- Mercado e Central de Compras (registros próprios), com comparação da Fernanda; conferência das rotas vazias no teste com dados reais (dono).


## 29/11/2026 (8) · Registros próprios (Mercado, Central de Compras, Fiscal, Estudos, família, Knowledge) e conferência das rotas vazias
### 1. O que fizemos
- Confirmado: o PR #138 foi mesclado (c2e27d9), a CI da `main` passou e a versão 2026-11-29.6 foi verificada no ar (o relato "nada funciona" vinha de o PR ainda estar aberto).
- Novo PR na versão 2026-11-29.7: tabela `PROPRIOS` em `js/categorias.js` (nota e linha de produto do Mercado, nota do Fiscal, item de estudo, Knowledge, aniversário), ícone em "Últimas compras", categorias e estabelecimentos do Mercado, registro da família (`.famcard`) e Conexões; produtos com a categoria real em `data-cat`. Sem mudança de regra de negócio, dado, RLS ou integração.
- Testes novos: `registros_mercado.test.mjs` (dono e Fernanda, claro e escuro, computador e celular) e `registros_proprios.test.mjs`.
- Verificações: matriz das 40 rotas com dados ricos (sem rolagem lateral e sem erro), menu lateral em 32 combinações, Fernanda antes × depois em 11 rotas (`docs/planejamento/22-matriz-registros-e-icones.md`).
### 2. O que estamos fazendo
- PR e CI do lote; capturas e relatório para revisão. Sem integração antes da revisão.
### 3. O que vamos fazer
- Conferir com dado real as rotas marcadas pendentes (carreira, rede, alimentacao, compras); roteiro do iPhone real.


## 29/11/2026 (9) · Fechamento da etapa Metis: auditoria das PRs #137, #138 e #139
### 1. O que fizemos
- Auditoria somente leitura (nenhum código, banco ou publicação alterado). PRs mescladas na `main`: #137 (5fe83df, 14:29 UTC), #138 (c2e27d9, 16:42 UTC) e #139 (29ed09c, 19:04 UTC). CI "Testes" verde no #137, no #138 e no #139 (a execução da própria PR); no push de merge do #137 e do #138 também verde.
- Publicação conferida no ar: `sw.js` e `js/app.js` em 2026-11-29.7, `index.html` com `rac.css?v=2026-11-29.7`, `js/categorias.js` com a tabela `PROPRIOS` (HTTP 200), iguais à `main`. A cópia local estava limpa.
- **Validação real do proprietário** (no site, após reiniciar o acesso): barra lateral com rolagem independente, ícones por categoria nos menus (incluindo Saúde) e ícones por categoria nos registros próprios. Os registros "em PR" do RAC Knowledge foram superados pelo estado de fechamento.
### 2. O que estamos fazendo
- Nada em andamento; aguardando orientação do proprietário.
### 3. O que vamos fazer
- Pendências documentadas (não bloqueadoras): conferir com dado real as rotas carreira, rede, alimentacao e compras (matriz do doc 22); roteiro do iPhone real, Radar, planilha e XML (`docs/roteiro-validacao-metis.md`); recomendações da Auditoria de Consolidação (doc 21) aguardam avaliação do proprietário. Lote 7 e Lote 8 não iniciados.


## 29/11/2026 (10) · Metis 1.1: acabamento visual (tipografia, cartões de compras e cabeçalho azul)
### 1. O que fizemos
- Versão 2026-11-29.8 (só dono): escala tipográfica um nível abaixo; linhas de lista do Design System na largura inteira (corrigido o `inline-flex` que encolhia os cartões); valores em coluna (tabulares, alinhados à direita) e barras de compras com coluna de valores comum (`subgrid`); cabeçalho azul da Minha Casa com degradê de três tons, sem sombra e com brilho discreto, contraste testado.
- Verificação: Fernanda 11 rotas × 2 combinações idênticas pixel a pixel antes × depois; `tests/acabamento_metis.test.mjs` (reprova no código anterior). Detalhes em `docs/design-system.md` ("Acabamento Metis 1.1").
### 2. O que estamos fazendo
- PR e CI; aguardando a revisão do proprietário (sem integração antes dela).
### 3. O que vamos fazer
- Fechar a etapa Metis após a revisão. A Consolidação Técnica (doc 21) não foi iniciada.


## 29/11/2026 (11) · Metis 1.2: anatomia dos registros, datas, tabelas, paleta e degradê (dono e Fernanda)
### 1. O que fizemos
- Pedido do proprietário a partir de capturas do iPhone (Timeline, Agenda, Saúde, Compras): data e hora na linha de cima, título na largura toda, valores alinhados, tudo para os dois perfis, e mais sofisticação de cor. Decisões do grill: Fernanda recebe tudo preservando a identidade (foto e verde); entrega no mesmo PR #140; aprovação delegada ("quando terminar eu já considero aprovado": mesclar e publicar).
- Versão 2026-11-29.9: anatomia (`.rac-linha-item--cima`, `.tl-ev` empilhado até 760 px), título em até 2 linhas, datas hoje/ontem/dd-mm/dd-mm-aaaa, colunas numéricas de tabela à direita, paleta slate do dono com degradê de fundo e do botão primário, ícones de categoria mais suaves, botão primário da Fernanda com degradê tonal. Corrigida a causa das larguras e quebras ruins: uma regra de alvo de toque (`li>a:only-child`) rebaixava `a.rac-linha-item` para `inline-flex`.
### 2. O que estamos fazendo
- CI do PR #140, merge e conferência da publicação.
### 3. O que vamos fazer
- Ajustes que o proprietário pedir depois de ver no iPhone. A Consolidação Técnica (doc 21) não foi iniciada.

## 29/11/2026 (12) · Consolidação Técnica: Fase 0 (higiene)
### 1. O que fizemos
- Autorizada pelo proprietário. Metis 1.2 já publicado (PR #140, versão 2026-11-29.9) e iPhone 16 Pro Max registrado como aparelho de referência (PR #142).
- Fase 0 do doc 21, sem mudança visual nem de banco: **C1** documentos do Metis atualizados (design-system, 03 histórico, CLAUDE.md); **C2** relógio simulado (`scripts/relogio_falso.mjs`, `scripts/testes_relogio.sh`): 24 testes de Node puro, 534 de 534 em 6 instantes futuros, nenhum frágil; **C3** scripts de validação visual versionados (`scripts/validacao_visual_*`, `docs/validacao-visual.md`, `nuvem_testes.sh --node`); **C4** as 7 propostas SQL registradas em `07-decisoes-e-pendencias.md` (decisão do dono; nada aplicado); **C5** verificado: os 7 usos de "ES6" são texto, nada a corrigir; **C6** SRI em 9 arquivos de CDN (a auditoria contava 4) e cache `rac-libs-2` no service worker; versão 2026-11-29.10.
### 2. O que estamos fazendo
- PR, CI (que confere as hashes na rede de verdade) e merge da Fase 0.
### 3. O que vamos fazer
- Fase 1 (medir no iPhone 16 Pro Max, O1) e Fase 2 (decisões do dono: propostas SQL, Fernanda migra para o Metis?, rotas sem menu, estrutura de Minha Vida). Lote 7 e Lote 8 não iniciados.

## 30/11/2026 (13) · Fase 1 · O1: protocolo de medição no iPhone 16 Pro Max e linha de base simulada
### 1. O que fizemos
- Fase 0 aprovada pelo proprietário. Conferido: CI da `main` verde após o #143 (`cbd0b15`) e site no ar em 2026-11-29.10 (`sw.js`, `app.js`, `rac.css`, cache `rac-libs-2`).
- **Limpeza administrativa pendente, sem bloquear nada:** a branch temporária `claude/rac-sri-hashes` (workflow que calculou as hashes SRI) continua no GitHub; o proxy da sessão não permite apagar branches. O proprietário pode apagá-la na tela do GitHub.
- Fase 1 preparada, **sem alterar o site**: protocolo `docs/medicao-desempenho.md` (regras, hipóteses H1 a H8, ficha de condições, caminhos A com Mac e B por vídeo, cenários S1 a S8, Wi-Fi × rede móvel, evidências e privacidade do HAR); ferramentas `scripts/medicao_inventario.mjs` (CALCULADO), `medicao_har_resumo.mjs` (resumo sem dado pessoal), `medicao_laboratorio.mjs` e `medicao_relatorio.mjs` (SIMULADO); linha de base simulada em `docs/medicoes/2026-11-30-laboratorio/`. O auxiliar de testes ganhou opções para o laboratório (servidor que imita o GitHub Pages, `localhost` para ligar o service worker), sem efeito nos demais testes.
- Achados simulados/calculados (a confirmar no aparelho): a primeira visita transfere ≈ 1,5 MB gzip (página + pré-carregamento do service worker, com arquivos repetidos); o RAC Hoje carrega 10 módulos além dos 9 declarados (≈ 167 KB gzip); rede lenta domina a carga fria; a carga quente faz dezenas de revalidações 304.
### 2. O que estamos fazendo
- Aguardando as medições REAIS do proprietário no iPhone 16 Pro Max (protocolo, seções 4 a 6).
### 3. O que vamos fazer
- Receber os resultados, produzir a linha de base REAL, comparar com a simulada e recomendar otimizações justificadas pelos dados. A Fase 2 e qualquer otimização só depois disso. Lote 7 e Lote 8 não iniciados.

## 30/11/2026 (14) · Encerramento definitivo da Fase 1 (medição e desempenho)
### 1. O que fizemos
- Decisão expressa do responsável: **Fase 1 completa e bem-sucedida**. S1 a S7 realizados no iPhone 16 Pro Max: funcionamento normal, sem problemas percebidos de desempenho, navegação, rolagem ou estabilidade. **S8 dispensado**. A validação real foi **predominantemente qualitativa**; nenhuma métrica quantitativa foi medida nem inventada.
- Conferido: CI da `main` verde após o #144 (`5f1a87c`); site no ar sem mudança (2026-11-29.10).
- Documentação atualizada: `docs/medicao-desempenho.md` (banner e seções 9 e 11), `docs/medicoes/2026-11-30-laboratorio/linha-de-base.md`, doc 21 (seção 10), `07-decisoes-e-pendencias.md` e RAC Knowledge. Resultados simulados e calculados preservados e rotulados como tais.
- Sem código de produção alterado, sem otimização, sem nova rodada de testes.
### 2. O que estamos fazendo
- Nada em andamento nesta frente. A Fase 1 permanece oficialmente encerrada.
### 3. O que vamos fazer
- Investigação de desempenho só a partir de um problema concreto observado. A Fase 2 (decisões do dono: propostas SQL, Fernanda no Metis, rotas sem menu, estrutura de Minha Vida) depende de nova orientação do responsável. Lote 7 e Lote 8 não iniciados.


## 30/11/2026 (15) · Atividades recentes em português na Minha Casa
### 1. O que fizemos
- Tipos de atividade da Garmin que apareciam em inglês na linha de atividades (widget Saúde: atividades recentes da Minha Casa, RAC Hoje e Timeline) agora usam os mesmos nomes da Saúde (walking → Caminhada, strength_training → Musculação). Nova função pura `NUCLEO.sauNomeTipo`; `hojeTreinoLinha` e o fallback de `ativTipo` a usam. Teste em `tests/nucleo.test.mjs`. Versão 2026-11-30.1.
### 2. O que estamos fazendo
- Aguardando o merge e a publicação para conferir no site.
### 3. O que vamos fazer
- Conferir no iPhone a Minha Casa em português.


## 30/11/2026 (16) · Ordem do menu lateral do dono
### 1. O que fizemos
- Menu do dono: o grupo Minha Casa passou a começar por RAC Hoje, Central de Compras (Contas), Central Fiscal (Notas), Minha Casa e Saúde, seguidos de Timeline, Agenda, Caixa de entrada, Sinais, Resumo, Produtividade, Lista de compras e Aniversários. Saúde, Central de Compras e Central Fiscal mudaram do grupo Minha Vida para Minha Casa (`RAC_AMBIENTE_DE`); a ordem vem de `RAC_MENU_ORDEM` em `js/rotas.js` (só o `--o` do item). Sem mudança de nomes, ícones, contadores, rotas, permissões nem do menu da Fernanda. Versão 2026-11-30.2. Teste novo em `tests/rotas.test.mjs`; suíte completa verde.
### 2. O que estamos fazendo
- Aguardando PR, CI e merge.
### 3. O que vamos fazer
- Conferir o menu no site publicado (o dono).


## 30/11/2026 (17) · Entrada de nota curta na Central Fiscal
### 1. O que fizemos
- Pedido do dono: a tela de entrada de nota tinha avisos demais (chave, SEFAZ, pendente, QR). Decididos e implementados em `js/fiscal.js`: cartão curto (emitente, data, total, itens, resumo do Mercado), só avisos que afetam o dinheiro, botão **Salvar compra** (antes "Estou de acordo") e **Detalhes** recolhido com o resto; chave e conflito de chave silenciosos; em foto/PDF a conta que não fecha só avisa (`nfDecisaoGravacao`, opção `tolerar_divergencia`); lista de notas sem quebra do nome e com nova tentativa automática silenciosa.
- Testes fiscais ajustados à nova regra (209 passando). Site `2026-11-30.3`. Sem migration, função ou IA. Consulta à SEFAZ em segundo plano **não feita** (sem canal oficial permitido).
### 2. O que estamos fazendo
- PR #148 mesclado na `main` (90b7945), CI e deploy do Pages com sucesso; versão servida e visual no iPhone ainda por conferir. Data da nota da CIA BRASILEIRA gravada como 08/11/2026 em produção (decisão do dono); falta a entrada dela no Mercado ("Tentar de novo").
### 3. O que vamos fazer
- Conferir tela de entrada, Detalhes e lista no iPhone e concluir a entrada da nota da CIA BRASILEIRA no Mercado.


## 01/12/2026 (1) · Nota fixa editável na vista e Capturar com destino claro
### 1. O que fizemos
- Pedido do dono (uso real no iPhone). Causas: a nota fixa mandava "Use Configurar", mas o Configurar só existe em Personalizar → ⋯ e o Aplicar não grava (só Concluir grava); o Capturar guardava em `captura_itens` (Caixa de entrada, `#caixa`) sem dizer isso, e o número vermelho do + não tinha nome nem destino.
- Implementado: botão Escrever/Editar nota no cartão (grava na hora, reverte se falhar); confirmação do Capturar com o destino e "Abrir este item" (`#caixa/<id>`); contador com nome e atalho na folha; id estável por tentativa (sem duplicar). Arquivos: `js/workspace.js`, `js/widgets-base.js`, `js/captura.js`, `js/rotas.js`, `js/app.js`, `css/rac.css`, testes de tela e visual. Site `2026-12-01.1`. Sem migration, função ou IA.
- Testes: captura_tela, workspace_tela e workspace_visual passando localmente (Chromium); suíte completa verde localmente. PR #150 mesclado (3e03cd1); deploy do Pages concluído e `sw.js` servido com `2026-12-01.1`.
- **Falha no CI da `main`** após o merge: um teste novo (nota fixa) digitava na folha enquanto ela movia o foco (30 ms) e, sob carga, o texto caía no campo Título; o teste antigo "computador (1280)" já tinha a mesma corrida na base. Correção: a folha de escrever foca o texto, e os testes esperam o foco antes de digitar (nada pulado). Detalhe em `erro/teste-de-tela-digitava-na-folha-enquanto-ela-movia-o-foco-fl`.
### 2. O que estamos fazendo
- PR #151 (correção) mesclado (cc4fdeb); CI da `main` e deploy do Pages com sucesso. Conferido por download: `sw.js` com `2026-12-01.1` e os três arquivos JS com o código novo. Dono validou o fluxo completo no iPhone em 01/12/2026.
### 3. O que vamos fazer
- **Validação concluída pelo dono no iPhone (01/12/2026):** nota fixa, Capturar, confirmação do destino e abertura do item funcionaram. Frente encerrada; sem pendência de validação.



## 01/12/2026 (2) · Encerramento definitivo dos antigos Lotes 7 e 8

### 1. O que fizemos
- Por decisão expressa do proprietário, os antigos Lotes 7 (Meus Projetos e Descobrir) e 8 (Consolidação da experiência familiar) foram **encerrados sem implementação e retirados do roadmap**. Foram considerados desnecessários à evolução aprovada. Atualizadas as fontes de planejamento para que não apareçam como pendências ou próximos passos: Documentos 13, 16, 18, 19, 21 e 07.
- O roadmap executável do Novo RAC termina no Lote 6 (Mapa). Preservados o modelo familiar atual, o `PAPEL` legado, os dados e a experiência da Fernanda. Nenhuma tela, tabela, migration ou funcionalidade foi criada para os escopos encerrados.

### 2. O que estamos fazendo
- Consolidação documental da decisão em uma branch e PR; nenhuma alteração de código ou banco.

### 3. O que vamos fazer
- Tratar Lotes 7 e 8 como encerrados, nunca como backlog. Só reabrir mediante nova decisão expressa do proprietário. Próximas prioridades serão definidas separadamente.


## 01/12/2026 (1) · Política de testes proporcional ao risco e CI em partes paralelas
### 1. O que fizemos
- Decisão do dono: reduzir testes redundantes em Chromium; o iPhone 16 Pro Max real é a validação visual principal. Política por tipo de alteração gravada no `CLAUDE.md` (regra permanente), em `docs/nuvem.md` ("Política de testes") e em `docs/validacao-visual.md`; regra e decisão no RAC Knowledge.
- `scripts/nuvem_testes.sh --sugerir` (só sugere os testes do que mudou, ou "suíte completa" para alteração transversal).
- Workflow `testes.yml`: Grupo 1 em 3 partes paralelas, Grupo 2 em paralelo só com PGlite, cache de npm e Playwright, job final `testes`; `tests/ci_particao.test.mjs` prova que nenhum teste some. Nenhum teste removido ou pulado; ruleset da `main` e CI completo do PR mantidos.
- Diagnóstico medido (execuções de 01/12/2026): job único em série, instalação 55 s, Grupo 1 414 s, Grupo 2 32 s, 8,5 a 12 min por execução.
- **Ação corretiva (mesmo dia):** o ciclo de medição consumiu mais de 22 minutos de desenvolvimento. Parado após a execução 4; logs dos jobs lidos. Causa raiz: o `--with-deps` rodava apt em cada runner (ubuntu-latest = Ubuntu 26.04, que já tem as bibliotecas) só para 9 pacotes de fontes, e os espelhos da Ubuntu oscilaram (7 min 28 s e uma falha de conexão); o cache do navegador funciona (178 MB). Corrigido: instalação sem apt (`playwright install chromium` + checagem `ldd`), sem laço de tentativas, 3 partes mantidas, push na main mantido. Execuções 1 a 4 e falhas preservadas em `docs/medicoes/2026-12-01-ci-playwright.md`. Execução controlada única após a correção: parede 3 min 08 s (mediana anterior 9 min 25 s), instalação 2 a 3 s, cache do navegador restaurado (178 MB), sem apt, Grupo 1 em 142 a 160 s por parte, todos os testes passando.
### 2. O que estamos fazendo
- Medindo o CI novo em execuções reais (PR #155). Execução 1 (cache vazio): parede 11 min 36 s; testes do Grupo 1 em 157, 172 e 207 s por parte (antes 414 s em série); um runner levou 470 s só na instalação do Chromium (apt) e dominou a parede, então o ganho de parede ainda não estava demonstrado. Execução 2: a instalação do Chromium falhou numa parte (apt do runner); a instalação passou a ter até 3 tentativas de 240 s. Execução 3: parede 3 min 18 s (partes de 144, 147 e 164 s), contra mediana de 9 min 25 s das 8 execuções anteriores de 01/12/2026 (8 min 33 s a 12 min 1 s); poucas amostras, a confirmar.
### 3. O que vamos fazer
- Registrar os tempos medidos, ajustar o equilíbrio das partes se uma ficar muito mais lenta e aplicar a política nos próximos lotes.


## 01/12/2026 (1) · Nome "Strength" das atividades em português
### 1. O que fizemos
- O nome da atividade que a Garmin grava ("Strength", "Strength Training", "<cidade> Strength") aparece como "Musculação" na Saúde (página do treino, Último treino, lista), no Painel e no Resumo; "Walking" no fim do nome vira "Caminhada". Nome digitado pela pessoa não muda. Função pura `NUCLEO.sauNomeAtiv`, teste em `tests/nucleo.test.mjs`. Versão 2026-12-01.2.
### 2. O que estamos fazendo
- Aguardando o CI, o merge e a conferência do dono na Saúde.
### 3. O que vamos fazer
- Se aparecer outro nome padrão da Garmin em inglês, entra em `sauNomeAtiv`.


## 02/12/2026 (1) · Olivia: medicações e nova página inicial
### 1. O que fizemos
- Análise de produto, UX e arquitetura em rodada única (dono delegou ao agente). Decisão: medicação é o tipo `medicacao` na tabela `registros`, um registro por dose (hora, dose, unidade, via, motivo e quem orientou em `dados`), sem tabela nem migration; receita e tratamento seguem como o prescrito.
- Formulário da Olivia com Medicação; aba Remédios com "Administrações registradas" (por medicamento e histórico) acima de "Remédios e tratamentos"; aba Resumo virou **Início** (Resumo de hoje + Atividades recentes, um item por registro, 20 por vez, toque abre detalhes com Editar e Ver completo). Provedor da Timeline leva a hora. Regras puras em `nucleo.js` (`famAtividades`, `famResumoDia`, `famAdmins`, `famAdminsPorMed`, `famDoseTxt`).
- Testes: `tests/olivia_inicio.test.mjs` (9) e `scripts/validacao_visual_olivia.mjs` (iPhone 16 Pro Max, tablet e computador, claro e escuro: quatro vacinas individuais, sem rolagem lateral nem texto cortado). Versão do site 2026-12-02.1. Uma primeira suíte completa falhou em 3 testes (kit carregado na Família, regex de versão, token de cor), corrigidos.
### 2. O que estamos fazendo
- Suíte completa final, PR, CI, merge e conferência no ar.
### 3. O que vamos fazer
- Pendências possíveis (fora do escopo): repetir dose com um toque, vincular administração a uma receita, lembrete da próxima dose, eventos do Napper no Início. A conferência no iPhone real é do dono.


## 02/12/2026 · Protocolo permanente de Brainstorm e Grill Me
### 1. O que fizemos
- Decisão do proprietário gravada como regra permanente: Brainstorm e Grill Me, numa rodada consolidada e proporcional, antes de toda implementação. Documentado em `CLAUDE.md` (seção do protocolo B), `docs/nuvem.md` (como aplicar), `docs/planejamento/07-decisoes-e-pendencias.md` e no RAC Knowledge (`regra/brainstorm-e-grill-me-em-toda-implementacao`, índice atualizado). Teto do `CLAUDE.md` no teste do Doctor RAC subiu de 19 KB para 20 KB para caber a regra, e um teste novo garante que ela continue presente. Nenhuma alteração de código de produção, banco ou site.
### 2. O que estamos fazendo
- Integrando por PR e CI.
### 3. O que vamos fazer
- Aplicar o protocolo em todos os lotes a partir daqui, com a linha "Brainstorm/Grill Me" no relatório.


## 02/12/2026 (2) · Olivia: Início enxuto, cartões alinhados e barra inferior do iPhone
### 1. O que fizemos
- Removido o bloco "Resumo de hoje" (e as funções do núcleo que só ele usava); "Atividades recentes" passou a ser a primeira seção, com os atalhos Registrar medicação, Vacina e Outro registro dentro do painel.
- Cartões de atividade refeitos em grade fixa (ícone 32 px | título | data, descrição abaixo na coluna do título), sem as classes do Design System que moviam a data; medido por cartão (0 desalinhamentos) com vacina, sintoma, medicação, título longo e descrição extensa, iPhone 16 Pro Max, tablet e computador, claro e escuro.
- Barra inferior: causa identificada no código (vai-e-volta de 1px síncrono que se anulava; ajuste que desistia com `select`/data/hora em foco; campo em foco removido no redesenho). `iosAjuste` rola de verdade em dois quadros e a Família tira o foco antes de redesenhar. Versão 2026-12-02.2.
- Testes: `tests/olivia_inicio.test.mjs` ampliado (13), novo `tests/barra_ios_ajuste.test.mjs` (Chromium; reprova no código antigo), `scripts/validacao_visual_olivia.mjs` com medição de alinhamento e da barra.
### 2. O que estamos fazendo
- Suíte completa, PR, CI, merge e conferência no ar.
### 3. O que vamos fazer
- O dono confirma no iPhone real (sem WebKit na nuvem) que a barra não se desloca mais; se voltar, anotar o que fez antes (seletor, teclado, salvar formulário).


## 02/12/2026 (3) · Olivia: Início só com a lista de atividades
### 1. O que fizemos
- A pedido do dono (captura do iPhone), removido o quadro marcado no Início: título "Atividades recentes", subtítulo e os botões Registrar medicação, Vacina e Outro registro, por redundância com o "+ Adicionar registro" do topo. A lista de atividades é agora o primeiro conteúdo após as abas; o botão Registrar medicação da aba Remédios foi mantido. Versão 2026-12-02.3.
- Testes: `tests/olivia_inicio.test.mjs` passou a reprovar o retorno do quadro; validação visual (iPhone 16 Pro Max, tablet e computador, claro e escuro) sem falhas.
### 2. O que estamos fazendo
- PR, CI, merge e conferência no ar.
### 3. O que vamos fazer
- Nada pendente além da conferência do dono no iPhone.

## 02/12/2026 (4) · RAC Memórias: entrega 1 (etapas 1 a 3)

### 1. O que fizemos
- **Pedido do dono:** módulo Memórias (fotos e vídeos da família no Cloudflare R2), compartilhado com a Fernanda; desenho e plano aprovados (`docs/planejamento/23-rac-memorias.md` e `-plano.md`); execução nativa com revisão independente no fim.
- **Conferências antes:** a 061 é proposta reservada (SEFAZ) e não afeta a 074; a `rac-inbox` v24 roda o código `i4.4` (repositório em `i4.5`, não alterada); Secrets R2 e CORS conferidos pelo diagnóstico real da função.
- **Implementado:** núcleo (`mem*`, `arqPartes`, `memExifData`, `memMovData`), migration 074, função `rac-arquivos` (SigV4 sem dependência, multipart, leitura, lixeira, diagnóstico), motor de envio (`js/arquivos.js`) e tela (`js/memorias.js`: Início com Neste dia, linha do tempo por data e pela idade da Olivia, momento, visualizador, álbuns, mapa só do marcado, Crescimento da Olivia, busca, favoritos, lixeira, Adicionar); versão `2026-12-02.4`.
- **Produção:** migration 074 aplicada (20261202181041) e conferida por leitura; `rac-arquivos` publicada (v3, `rac-arquivos@1.2`); diagnóstico real do R2 ok em v1.0, v1.1 e v1.2 (Secrets presentes, CORS para o site, escrita, leitura e exclusão de objeto temporário; nenhum arquivo da família tocado).
- **Revisão independente:** 10 achados; 9 corrigidos no lote (o principal: exclusão no R2 só com papel de editor) e 1 registrado como pendência (autoria no INSERT, migration futura).
- **Testes:** módulo (núcleo 11, banco PGlite 7, assinatura com os exemplos oficiais da AWS 4, função 13, motor 6, tela no Chromium 5) e validação visual a 440, 820 e 1440 px nos dois temas sem falhas; suíte completa rodada.
### 2. O que estamos fazendo
- PR, CI, merge e conferência do site no ar (`2026-12-02.4`).
### 3. O que vamos fazer
- Validação do dono e da Fernanda no iPhone 16 Pro Max (foto e vídeo 4K reais, retomada, Neste dia e Olivia com dados reais); depois, a migration 075 (autoria) e o plano de cópia dos originais e de migração dos outros arquivos para o R2.



## 02/12/2026 (5) · RAC Memórias: metadados próprios e separação das datas (migration 075)
### 1. O que fizemos
- Recomeçada a partir da `main` que recebeu o PR #162; branch nova `gpt/memorias-data-campos-075`.
- Auditoria real do Supabase: migration 074 presente; 2 arquivos concluídos, 2 mídias soltas, nenhum momento cadastrado; os dois arquivos têm data de captura e origem de arquivo.
- Confirmado que `arq_corrigir_data` da 074 sobrescrevia `arquivos.capturado_em`.
- Criada migration aditiva 075 com título, descrição e `memoria_em` em `mem_midias`; RPC de correção passa a alterar só `memoria_em`, aceitando NULL.
- Regra efetiva: data explícita da memória → data do momento → captura original. A mídia com data própria fica no seu próprio grupo da linha do tempo.
- Formulário Adicionar e visualizador receberam campos próprios; busca e ordenação usam a data efetiva; captura original fica visível e preservada.
- Versão do site preparada em `2026-12-02.5`; documentação e testes atualizados.
- PR #163 aberto; migration ainda não aplicada em produção e site ainda não publicado.
### 2. O que estamos fazendo
- Verificação da compatibilidade do SQL, das regras de data, dos testes de tela e da execução do CI no PR #163.
### 3. O que vamos fazer
- Corrigir qualquer falha de teste/revisão; após CI verde, integrar o PR, aplicar a 075 em produção, publicar o site e validar as duas mídias reais no iPhone.


## 02/12/2026 (6) · RAC Memórias: base de localidades estruturadas (migration 076)
### 1. O que fizemos
- Recuperado o escopo: Brasil completo, países/territórios selecionáveis, sem catálogo mundial de cidades; IBGE para UFs e municípios; listas dependentes e preenchimento automático como comportamento da interface futura.
- Auditoria de produção: 7 lugares; cidade/estado/país permaneciam texto livre em `mem_momentos`. Nenhum registro antigo foi reescrito.
- Criada e aplicada a migration aditiva 076: códigos de país ISO alpha-2, UF e município IBGE em `lugares` e `mem_momentos`; metadados cidade/estado/país em `lugares`; índices e trigger de coerência/vínculo no mesmo espaço.
- Verificado em produção: migration `20261202235544` registrada; colunas presentes; trigger instalado; migration 075 mantida.
- Teste de contrato SQL criado em `tests/memorias_localidades_sql.test.mjs`.
### 2. O que estamos fazendo
- Revisão do diff e validação CI da branch `gpt/memorias-localidades-076`.
### 3. O que vamos fazer
- Integrar o PR após CI verde; implementar o catálogo JSON versionado com os dados oficiais do IBGE e países/territórios; atualizar os formulários de lugares e momentos para seleção estruturada.


## 03/12/2026 · RAC Memórias: catálogo próprio de localidades (077)
### 1. O que fizemos
- Consultado o esquema real de `lugares` e `mem_momentos`, políticas RLS e o contrato da migration 076 antes da alteração.
- Fonte estática consultada: repositório público PNLBrasil/Municipios-Brasileiros; carga preparada com 27 UFs e 5.570 municípios. Nenhuma API será chamada pelo site.
- Criada a migration 077 na branch `gpt/memorias-catalogo-localidades` e aplicada em produção. A migration cria catálogo relacional, FK de município para estado, colunas `estado_id`/`municipio_id` nas tabelas de Memórias, índices e trigger de consistência; preserva os códigos opcionais da 076 sem preenchê-los com IDs internos.
- Formulário de momento atualizado com seleção dependente Brasil → estado → município e país estrangeiro com seletores brasileiros ocultos.
- Testes de contrato adicionados; controle de versão do site atualizado para `2026-12-03.1`.
### 2. O que estamos fazendo
- Validar contagem e integridade do catálogo em produção, rodar testes do módulo e CI do PR; revisar a integração do formulário antes do merge.
### 3. O que vamos fazer
- Corrigir eventuais falhas, abrir PR e integrar somente com CI verde; confirmar publicação Pages e testar fluxo em desktop e iPhone.

### Correção após CI inicial
- CI identificou: sequência de migrations desatualizada no teste `banco_lote3`; catálogo sem política MFA exigida pela regra transversal; versões `index.html`/testes ainda apontavam para `2026-12-02.5`.
- Corrigido: 077 agora cria as políticas restritivas MFA; migration 078 aplicada em produção para corrigir as tabelas já criadas; testes de segurança e ordem de migrations atualizados; cache busting e expectativas dos testes alinhados a `2026-12-03.1`.


## 03/12/2026 · Pausa temporária da seção de emprego
### 1. O que fizemos
- A pedido do dono, iniciada pausa por tempo indeterminado da seção pública de Vagas, sem excluir arquivos, rota, dados, robô, módulo Carreira, funil de candidaturas ou demais funcionalidades.
- A rota `#vagas` permanece registrada e acessível por endereço direto; o item Vagas deixa de ser renderizado no menu lateral.
- Suspensos os avisos de emprego no RAC: leitura dos alertas de vagas recebidos por e-mail, cartão de Vagas na tela inicial e menção a vagas novas no briefing. As funcionalidades e dados permanecem no código.
- Versão de cache preparada: `2026-12-03.2`.
### 2. O que estamos fazendo
- PR #166 ficou desatualizado; a pausa foi integrada pela consolidação de 04/12/2026 (PR #173).
### 3. O que vamos fazer
- Confirmar a publicação e que Vagas não aparece no menu nem nos avisos, mantendo a rota e os dados.


## 04/12/2026 · RAC Memórias: validação real confirmada pelo dono
### 1. O que fizemos
- O dono confirmou a validação no iPhone dos fluxos de fotos, vídeos 4K, retomada de upload, Neste dia e localidades. Esses itens deixam de ser pendências de validação real.
- PR #159 (documentação inicial do Projeto Memória com Cloudflare R2) encerrado como supersedido: a implementação evoluiu nos PRs #162–#165 e nas migrations posteriores. A branch antiga não foi integrada.
### 2. O que estamos fazendo
- Manter como pendências independentes a cópia externa dos originais armazenados no R2 e o plano de migração dos arquivos dos outros módulos.
### 3. O que vamos fazer
- Prosseguir para a próxima frente priorizada do RAC, sem repetir a validação já confirmada.


## 04/12/2026 · Auditoria visual completa e Lotes 1 e 2 de correção
### 1. O que fizemos
- Auditoria visual (Impeccable) só de leitura: 14 rotas em desktop claro e iPhone 16 Pro Max escuro, medições de alvos e fontes nos dois temas, detector e leitura de tokens. Nota 13/20 (aceitável); relatório entregue no chat; o dono aprovou e definiu a barra de 5 itens (Hoje, Inbox, Saúde, Compras, Esportes).
- Lote 1 (fundações, só `html.logado:not(.casa)`): borda de campo com contraste de 3:1 (`--rac-linha-campo`), texto de apoio mínimo de 12 px, alvos de 44 px no celular (`.hb`, links de seção), `NUCLEO.erroHumano` nos pontos de erro mais comuns (app, agenda, sistema, saúde).
- Lote 2 (navegação do celular): barra com 5 itens (só a rota com o campo `barra`), sem o botão Menu (o ☰ do cabeçalho abre o menu), um só "voltar" (o ← flutuante some), folga no fim da página para o botão "+".
- Testes: suíte completa com 2.793 passando; ajustados os testes que fixavam a barra antiga e as mensagens de erro; novo teste de `erroHumano`. `hoje.test.mjs` fica com 58 testes cancelados por travamento do ambiente, o mesmo resultado sem as mudanças deste lote (conferido). Versão do site `2026-12-04.1`. Validação visual medida no iPhone 440 × 956, claro e escuro: 5 itens de 83 × 57, sem rolagem lateral, item atual marcado.
### 2. O que estamos fazendo
- Lotes 1 e 2 estão no commit da branch `claude/sleepy-albattani-5ugw6y`; sem PR e sem publicação ainda. Não conferidos: a tela da Fernanda (não foi tocada, regras escopadas) e o iPhone físico.
### 3. O que vamos fazer
- Lote 3 (padrão de página e hierarquia tipográfica), Lote 4 (telas legadas: Central de Compras, Lista, Sistema, Memórias, Fiscal, MBA), Lote 5 (Mercado e telas densas, estilos inline e cores fixas), Lote 6 (emojis para ícones SVG, unificação das duas camadas de tokens, limpeza do CSS inline).


## 04/12/2026 (2) · Auditoria visual: Lote 3 (hierarquia tipográfica e padrão de página)
### 1. O que fizemos
- Dono aprovou a barra de 5 itens (já no ar na versão `2026-12-04.1`) e mandou seguir; autorizou abrir PR e fazer o merge após CI verde em todos os lotes.
- Lote 3, piloto RAC Hoje e Agenda, só `html.logado:not(.casa)`: título de cartão 16 px (antes 14 px, igual ao corpo), título de seção 18 px; faixa da Agenda sem o título repetido, botão que batia na data corrigido no celular, indicadores compactos e aviso de leitura parcial sem texto técnico. Versão `2026-12-04.2`.
- Testes: 66 de agenda/hoje e 213 de Agenda, Design System, Metis, Workspace, Mercado, Inbox, Timeline, Saúde, núcleo e menu, sem falha. Antes × depois no iPhone 440 × 956 (claro) e desktop 1440 (escuro).
### 2. O que estamos fazendo
- PR do Lote 3 em CI; merge só com tudo verde.
### 3. O que vamos fazer
- Lote 4: telas antigas (Central de Compras, Lista, Sistema, Memórias, Fiscal, MBA) no padrão novo; depois Lotes 5 e 6.


## 04/12/2026 (3) · Auditoria visual: Lote 4 (telas antigas)
### 1. O que fizemos
- Lote 3 mesclado (PR #168) e no ar na versão `2026-12-04.2`, conferido em `raynercarvalho.com.br/sw.js`.
- Lote 4, só o dono: título de painel 16 px, abas que rolam em vez de cortar, texto longo da Central Fiscal recolhido (a Fernanda segue com o texto aberto), topo da Central de Compras mais limpo (título repetido só para leitor de tela, e-mail e "Sair" numa linha, botões de adicionar lado a lado). Versão `2026-12-04.3`.
- Testes: suíte completa local (2.948; 2.800 passaram, 1 falha real corrigida, 112 cancelados pelo Node 22 do ambiente, que o CI roda no Node 24) e reexecução dos testes de Fiscal, Mercado, Design System, Metis, Inbox e Timeline: 138 sem falha.
### 2. O que estamos fazendo
- PR do Lote 4 em CI; merge só com tudo verde.
### 3. O que vamos fazer
- Lote 5: Mercado e telas densas (estilos inline e cores fixas); Lote 6: emojis para ícones SVG, tokens e CSS inline.

## 04/12/2026 (4) — Lote 5 da auditoria visual
**O que fizemos:** corrigimos o token de legenda (11,5 → 12 px na camada Metis, falha do Lote 1), subimos textos de 11/11,5 px para 12 px, corrigimos a coluna estreita do botão de comparação do Mercado e a altura dos links de Esportes. Versão 2026-12-04.4. Só o dono; Fernanda não muda.
**O que estamos fazendo:** PR, CI e publicação do Lote 5.
**O que faremos:** Lote 6 (emojis → ícones SVG, unificar as duas camadas de tokens, limpar CSS inline do index.html).

## 04/12/2026 (5) — Lote 6 da auditoria visual (primeira etapa)
**O que fizemos:** Lote 5 publicado (versão .4). No Lote 6, a folha Capturar do dono usa ícones SVG; Fernanda mantém emoji. Versão 2026-12-04.5.
**O que estamos fazendo:** PR, CI e publicação da etapa.
**O que faremos:** emojis restantes por módulo (rótulos de espaço, mapa, widgets), com teste por módulo; depois inventário de seletores para unir tokens e limpar o CSS do index.html.

## 04/12/2026 (6) — Lote 7: menu lateral, emojis e tokens
**O que fizemos:** Lote 6 (etapa 1) publicado (versão .5). Por pedido do dono: botão do menu lateral no canto inferior direito; emojis trocados por SVG nas telas do dono onde é seguro; variáveis antigas do dono unidas aos tokens --rac-* (144 tokens resolvidos idênticos). Versão 2026-12-04.6.
**O que estamos fazendo:** PR, CI e publicação.
**O que faremos:** emojis que ficaram (options, tooltips do mapa, regex, dados); limpeza do CSS embutido do index.html.
## 04/12/2026 (7) · Consolidação: pausa de Vagas integrada, banco endurecido, auditoria de robôs
### 1. O que fizemos
- PRs abertos revisados: #166 (pausa de Vagas) estava desatualizado e com conflitos; integrado por merge da sua branch na `main` atual, com conflitos resolvidos (versão e documentação) e um defeito corrigido (`#cnt-vagas` sem guarda em `vgDraw`/`vgLoad`, agora via `vgCont`). Versão do site `2026-12-04.7`.
- Pausa de Vagas: menu, cartão do Início, briefing e leitura dos alertas de e-mail suspensos; rota `#vagas`, dados e robô `vagas.yml` mantidos (o robô também mantém o banco acordado). Reversão documentada na decisão do RAC Knowledge.
- Migration 079 aplicada em produção e conferida por leitura: `rls_auto_enable()` sem EXECUTE para anon/authenticated; `ping()` com `search_path` fixo.
- Auditoria: migrations 050 a 079 conferidas contra o repositório; Edge Functions ativas (garmin v28, rac-ia v25, rac-inbox v24, rac-arquivos v3, radar v18, monitor-alerta v4, rac-newsletter v14); robôs de notícias e vagas verdes.
### 2. O que estamos fazendo
- Acompanhando CI, merge e publicação do PR da consolidação.
### 3. O que vamos fazer
- Dono: ligar "Leaked password protection" no painel do Supabase Auth (não há API para o agente).
- PRs #141, #15 e #17 (documentação antiga e POC em rascunho) tratados na entrega; avisos de performance do banco (FKs sem índice, `auth_rls_initplan`) só se a escala crescer.

## 04/12/2026 (8) · RAC Tech: fundação, protótipos das 10 áreas e piloto RAC Hoje
### 1. O que fizemos
- Camada `css/rac-tech.css` com os tokens `--rt-*` dos dois temas (escuro primário), shell, componentes e estados, só em `html.logado:not(.casa)`; `css/rac.css` não mudou.
- Protótipos navegáveis das 10 áreas da prancha em `#componentes/rac-tech/<área>` (`js/rac-tech.js`), com dados de demonstração e sem banco, IA ou armazenamento.
- Piloto real no RAC Hoje: sobretítulo com a data, saudação, horizonte SVG próprio por tema, acessos rápidos com ícone e o bloco "Para hoje". Cabeçalho do dono com a marca `rac.`, sino e avatar.
- Versão 2026-12-04.8.
- Testes:
  - novo `tests/rac_tech.test.mjs` (16/16): escopo, cor só nos tokens, contraste AA dos dois temas, casa com estilo calculado idêntico, piloto e protótipos;
  - suíte completa rodada: 39 falhas, todas corrigidas (alvos de 44 px, faixa da Minha Casa, raio dos registros, degradê do indicador, busca do celular, dependência sob demanda);
  - os 15 arquivos afetados foram rodados de novo: 265/265.
  - suíte completa final verde: 2.871 testes passaram, 0 falhas (4 pulados, 19 todo), e o grupo banco passou 73/73.
- Casa: 28 de 28 capturas idênticas pixel a pixel (`main` × branch).
- Galeria de 54 capturas em `docs/planejamento/img/rac-tech/`.
- Branch `claude/focused-fermat-es3597`, sobre a PR #174. **Sem merge e sem publicação.**
### 2. O que estamos fazendo
- PR #174 atualizada (branch avançada sem força, ainda em rascunho), aguardando o CI e a revisão do dono.
### 3. O que vamos fazer
- Revisão do dono: capturas, comparação com a prancha e validação no iPhone real.
- Depois da aprovação: CI verde, merge e publicação.
- Etapa D: migrar as telas por famílias.

## 05/12/2026 · RAC Tech validado; um botão de atualizar só no RAC Hoje
### 1. O que fizemos
- O dono validou a entrega RAC Tech e decidiu manter só o botão de atualizar do topo da tela no RAC Hoje.
- O ↻ "Reler as fontes" da abertura saiu. O botão do topo já relê tudo com leitura fresca, então nenhuma função se perdeu.
- Textos, testes e `docs/hoje.md` ajustados. Versão 2026-12-05.1.
- Testes do RAC Hoje e relacionados: 226/226.
- Capturas do RAC Hoje real refeitas na galeria.
### 2. O que estamos fazendo
- PR #174: CI, merge e publicação no GitHub Pages, com conferência do site publicado.
### 3. O que vamos fazer
- Validação no iPhone real pelo dono.
- Etapa D do RAC Tech: migrar as telas por famílias, começando por Agenda e Finanças.

## 05/12/2026 (2) · RAC Tech publicado
### 1. O que fizemos
- PR #174 com o CI verde (5 jobs) e mesclada na `main` por squash (`dcea357`).
- GitHub Pages publicou em cerca de 80 s; conferido no site real (raynercarvalho.com.br):
  - `sw.js` na versão 2026-12-05.1;
  - `css/rac-tech.css`, `js/rac-tech.js` e as duas ilustrações respondem 200;
  - o `index.html` carrega `rac-tech.css?v=2026-12-05.1` e a marca `rac.`;
  - o `hoje.js` publicado não tem mais "Reler as fontes".
### 2. O que estamos fazendo
- Nada em andamento neste lote.
### 3. O que vamos fazer
- Validação no iPhone real pelo dono.
- Etapa D do RAC Tech: migrar as telas por famílias, começando por Agenda e Finanças.

## 05/12/2026 (3) · RAC Tech Etapa D: Agenda
### 1. O que fizemos
- Agenda (`#agenda`, só do dono) na composição da prancha: a faixa "Próximos 14 dias" virou o calendário do mês (‹ mês ›, quantidade por dia, hoje com contorno, dia escolhido preenchido) com o painel do dia escolhido ao lado (embaixo no celular).
- Regras puras novas no núcleo: `agdMes`, `agdMesRef`, `agdMesMover`, `agdDoDia`, com teste em `tests/nucleo.test.mjs`.
- Trocar de mês não relê as fontes. Leitura, régua, filtro, lista, ações rápidas e novo lembrete sem mudança.
- Testes: tela da Agenda refeita para o calendário; `tests/rac_tech.test.mjs` com contraste do calendário e Chromium em 390, 440 e 1440 px nos dois temas.
- Versão 2026-12-05.2.
- Finanças: não há tela real "Finanças" (a área tem Mercado, Alimentação, Central de Compras e Central Fiscal, compartilhadas com a casa); a decisão foi levada ao dono.
### 2. O que estamos fazendo
- PR da Agenda: CI, merge e publicação, com conferência do site publicado.
### 3. O que vamos fazer
- Dono decide o caminho de Finanças (tela nova ou mapear o protótipo para uma tela existente).
- Próximas telas só do dono na Etapa D: Saúde, Inbox, Notícias e Newsletter.
- Validação no iPhone real pelo dono.

## 05/12/2026 (4) · Agenda RAC Tech publicada
### 1. O que fizemos
- PR #176 com o CI verde (5 jobs) e mesclada na `main` por squash (`376e91f`); o CI da `main` depois do merge ficou verde (8 jobs, inclusive o deploy).
- Suíte completa local antes do PR: 2.878 passaram e 0 falharam no grupo estrutura e regressão; banco 73/73.
- GitHub Pages publicou em cerca de 40 s; conferido no site real:
  - `sw.js` na versão 2026-12-05.2;
  - `js/agenda.js` com o calendário, `nucleo.js` com `agdMes` e `css/rac-tech.css` com as células do calendário;
  - o `index.html` carrega `rac-tech.css?v=2026-12-05.2`.
### 2. O que estamos fazendo
- Nada em andamento neste lote.
### 3. O que vamos fazer
- Dono decide o caminho de Finanças (tela nova ou mapear o protótipo para uma tela existente).
- Próximas telas só do dono na Etapa D: Saúde, Inbox, Notícias e Newsletter.
- Validação no iPhone real pelo dono.

## 05/12/2026 (5) · RAC Tech para a Fernanda também (Lote A)
### 1. O que fizemos
- Decisão do dono: a identidade RAC Tech vale para todas as telas, inclusive as que a Fernanda vê, e ela também vê o visual novo.
- Escopo `html.logado:not(.casa)` → `html.logado.rt` (mesma especificidade; a classe `rt` fica no `<html>` do `index.html`). O shell novo, os ícones SVG e o texto recolhido da Central Fiscal passam a valer para os dois papéis.
- Para a Fernanda continuam escondidos a busca e o sino do topo, os itens de menu do dono, os títulos de área e a barra inferior. O avatar mostra "F" e as ações do topo ficam à direita.
- Comparação antes × depois: o dono ficou idêntico em 72 de 72 capturas (18 telas, computador e celular, claro e escuro); as 52 capturas das 13 telas da Fernanda mudaram, como esperado, e foram revisadas.
- Testes que travavam o contrato antigo ("a Fernanda não muda") reescritos para o contrato novo; `tests/lote7_visual.test.mjs` ganhou `try/finally` (uma falha deixava o navegador aberto e a suíte parava).
- Versão 2026-12-05.3.
### 2. O que estamos fazendo
- PR do Lote A: CI, merge e publicação, com conferência do site publicado.
### 3. O que vamos fazer
- Lote B: composição do protótipo Finanças na aba Central da Central de Compras e do protótipo Compras na Lista de compras.
- Depois, as demais telas por famílias (Saúde, Inbox, Notícias e Newsletter, Memórias, Família e Veículos).
- Validação no iPhone real pelo dono, inclusive com a conta da Fernanda.

## 05/12/2026 (6) · Lote A publicado; Lote B: Finanças na Central e a Lista de compras
### 1. O que fizemos
- **Lote A:** PR #178 com o CI verde (5 jobs) e mesclada por squash (`36621a6`); conferido no site real: `sw.js` 2026-12-05.3, `<html class="rt">`, a regra da casa no `index.html` e o `rac-tech.css` sem `:not(.casa)`.
- **Lote B (versão 2026-12-05.4):**
  - protótipo "Finanças" na aba Central da Central de Compras, para o dono e para a Fernanda: mês com ‹ ›, gasto do mês com a comparação e o acumulado diário, Compras, Itens e Por categoria;
  - regras `NUCLEO.finAcumulado` e `finCategorias` com teste;
  - Lista de compras com as abas em pílula (todas as abas internas do site) e os itens como linhas-cartão.
- **Testes:** `rac_tech` 31/31, com Finanças nos dois papéis, celular e computador, nos dois temas, e a Lista nos dois papéis; núcleo verde.
### 2. O que estamos fazendo
- PR do Lote B: suíte completa, CI, merge e publicação, com conferência do site publicado.
### 3. O que vamos fazer
- As demais telas por famílias: Saúde, Inbox, Notícias e Newsletter, Memórias, Minha Casa, Família e Veículos.
- Validação no iPhone real pelo dono, inclusive com a conta da Fernanda.

## 05/12/2026 (7) · Lote B publicado
### 1. O que fizemos
- PR #179 com o CI verde (5 jobs, suíte completa) e mesclada por squash (`c9340e0`); o CI da `main` depois do merge ficou verde (8 jobs, inclusive o deploy).
- GitHub Pages publicou em cerca de 45 s; conferido no site real: `sw.js` 2026-12-05.4, `mercado.js` com `painelFinancas`, `nucleo.js` com `finAcumulado` e `rac-tech.css` com as seções 4c e 4d.
### 2. O que estamos fazendo
- Nada em andamento neste lote.
### 3. O que vamos fazer
- Composição da prancha nas telas que ainda têm só a identidade: Saúde, Inbox, Notícias e Newsletter, Memórias, Minha Casa, Família e Veículos.
- Validação no iPhone real pelo dono, inclusive com a conta da Fernanda.

## 05/12/2026 (8) · RAC Tech Lote C: sem duplicidade na Central e a prancha nas demais telas
### 1. O que fizemos
- **Central de Compras:** o bloco Finanças absorveu o gasto, as compras, os itens e as categorias do mês; a fileira de indicadores ficou com "Total desde…" e "Por canal" e o quadro "Por categoria" antigo saiu quando o bloco aparece. Os cliques continuam: o gasto, as compras e os itens abrem as compras do mês; cada categoria abre os itens dela.
- **Saúde:** cartão "Atividade da semana" com os minutos de intensidade dos últimos 7 dias.
- **Notícias:** abas em pílula e o primeiro destaque como cartão grande.
- **Inbox:** cabeçalho da caixa sem o degradê antigo.
- **Veículos:** um só botão cheio no cartão (Novo abastecimento).
- **Memórias e Minha Casa:** conferidas; já seguiam a composição dos protótipos.
- **Testes (versão 2026-12-05.5):** `rac_tech` 32/32 (teste novo das telas; Finanças com alvos de 44 px e o gasto uma vez só) e `tela_central` com o teste de duplicidade.
### 2. O que estamos fazendo
- Suíte completa, PR, CI, merge e publicação, com conferência do site publicado.
### 3. O que vamos fazer
- Validação no iPhone real pelo dono, inclusive com a conta da Fernanda.

## 05/12/2026 (9) · Lote C publicado
### 1. O que fizemos
- PR #181 com o CI verde (5 jobs, suíte completa) e mesclada por squash (`5b3ba9d`); o CI da `main` depois do merge ficou verde (8 jobs, inclusive o deploy).
- Conferido no site real: `sw.js` 2026-12-05.5, `rac-tech.css` com a seção 4e, `mercado.js` com a Central sem duplicidade (`cukpis--fin`) e `saude-hub.js` com a "Atividade da semana".
### 2. O que estamos fazendo
- Nada em andamento neste lote: a composição da prancha RAC Tech está aplicada em todas as telas previstas.
### 3. O que vamos fazer
- Validação no iPhone real pelo dono, inclusive com a conta da Fernanda (Central de Compras e Veículos).

## 05/12/2026 (10) · RAC Hoje volta a ser a tela inicial do dono (2026-12-05.6)
### 1. O que fizemos
- A pedido do dono, `rotaInicial()` do dono voltou de `workspace` para `rachoje` (js/rotas.js). Logo, botão Início e marca do cabeçalho (index.html) passaram a apontar para `#rachoje`; Voltar das páginas sobe para o RAC Hoje; a captura rápida volta ao RAC Hoje. Minha Casa intacta (menu, ambiente, `#workspace`). Fernanda sem mudança (cai no Mercado). Versão 2026-12-05.6 (sw.js, js/app.js, index.html). Testes atualizados: rotas, workspace_casa_tela, timeline_tela, inbox_notificacao_abrir.
### 2. O que estamos fazendo
- PR, CI e conferência no site real (ver o relatório do lote).
### 3. O que vamos fazer
- Validação no iPhone real pelo dono.

## 05/12/2026 (11) · Hoje: "Pede atenção" tocável (2026-12-05.7)
### 1. O que fizemos
- O bloco "Pede atenção" da faixa do Hoje (js/hoje.js, `hjFaixa`) agora, com itens em atenção, é um link que rola até o cartão "Itens do dia" (abre o cartão se estiver recolhido); sem itens segue informativo. Teste novo em tests/hoje.test.mjs; versão 2026-12-05.7.
### 2. O que estamos fazendo
- PR, CI e conferência no site real (ver o relatório do lote).
### 3. O que vamos fazer
- Validação no iPhone real pelo dono.

## 05/12/2026 (12) · Garmin: token com novas tentativas
### 1. O que fizemos
- Causa lida em `rotina_log`: de 30/11 a 05/12 a Garmin respondeu 504/500 ao pedir o token e a rotina tentava só uma vez (dados parados em 02/12). `token()` da função garmin agora tenta até 4 vezes (5xx, 429, rede); 401 não repete. Teste novo em tests/garmin_extras.test.mjs.
### 2. O que estamos fazendo
- Função publicada (v29, PR #186). Rotina disparada à mão: a Garmin respondeu 500 nas 4 tentativas; a sincronização segue parada.
### 3. O que vamos fazer
- O dono confere a chave pessoal da Garmin (revogada ou regenerada?) e grava a nova em Edge Functions → Secrets (GARMIN_PERSONAL_API_KEY); depois a rotina das 6h ou o botão Atualizar agora confirmam.

## 05/12/2026 (13) · Garmin: token pela Cloudflare (Worker rac-garmin-token)
### 1. O que fizemos
- Causa provada: o endpoint de token da Garmin responde 500 à chave do dono só quando o pedido sai do Supabase (chave falsa recebe 401; pela Cloudflare a chave real recebe 200). Worker `rac-garmin-token` (PR #188, publicado pelo workflow com Environment aprovado pelo dono) e função `garmin` v30: token pelo Worker (pedido assinado ECDSA, chave privada em `rac_segredos`) e caminho direto como reserva.
- Validação real: rotina manual (`rotina_log` id 39) `ok: true`, `garmin_token_via: worker`, 6 dias, 200 treinos, extras e rotas; `garmin_dia` voltou a avançar até 05/12.
### 2. O que estamos fazendo
- PR da função v30, doc e correção do health check do workflow (tentativas por ~60 s). Sonda temporária `garmin-sonda` neutralizada.
### 3. O que vamos fazer
- Conferir a rotina automática das 6h de 06/12 (`rotina_log` com `garmin_token_via: worker`). Dono: gravar `SUPABASE_ACCESS_TOKEN` no Environment `supabase-producao` para o workflow garmin-publicar voltar a funcionar.

## 05/12/2026 (14) · Inbox: seleção múltipla, ações em lote, busca e atualização automática (2026-12-05.9)
### 1. O que fizemos
- Pedido do dono: substituir o Spark pelo RAC Inbox com as 4 contas. Lote 1 só no site (`js/inbox.js`, `nucleo.js`, `css/rac.css`): seleção múltipla (avatar ou botão Selecionar, Todas/Nenhuma), barra de ações em lote (Lida/Não lida, Arquivar, Excluir, Spam, Mover) com progresso e Parar, busca nas mensagens sincronizadas e atualização automática a cada 2 min com o Inbox aberto. Detalhe em `docs/inbox.md` ("Lote 1 do substituir o Spark").
- Testes: `tests/inbox_lote.test.mjs` (8, novos) e os do Inbox existentes; validação visual `scripts/validacao_visual_inbox.mjs` (440 e 1440, claro e escuro) sem rolagem lateral nem texto cortado.
- Ambiente da nuvem: liberados `mcp.supabase.com` e `api.supabase.com` (o Supabase MCP falhava por rede); conexão conferida (lista de funções: `rac-inbox` v24 em produção).
### 2. O que estamos fazendo
- PR, CI e publicação do site deste lote.
### 3. O que vamos fazer
- Conferir o código da `rac-inbox` v24 em produção; diagnosticar o excluir no iCloud pelo registro da função; propor a rotina do servidor abaixo de 10 min; busca no provedor; validação do dono no iPhone.

## 05/12/2026 (15) · Inbox: publicação confirmada do Lote 1, excluir no iCloud validado e rotina a cada 2 min (2026-12-05.10)
### 1. O que fizemos
- Lote 1 publicado: PR #192 com CI verde, merge na `main` e `sw.js` do site em `2026-12-05.9` conferido. O dono validou com mensagens reais: seleção múltipla, ações em lote e excluir no iCloud.
- Lote 2: migration `080` (job `inbox-sync` de `*/10` para `*/2 * * * *`) aplicada pelo Supabase MCP e conferida em `cron.job`; monitor, Documento 05 e testes acompanham. Matriz de paridade do Inbox em "Comprovado" para os três provedores.
### 2. O que estamos fazendo
- PR, CI e publicação do site `2026-12-05.10`; conferência das primeiras rodadas de 2 min em `cron.job_run_details`.
### 3. O que vamos fazer
- Busca no provedor, sinalizar (estrela) e anexos no envio; conferir o código da `rac-inbox` v24 contra o repositório antes de qualquer mudança na função.


## 05/12/2026 (16) · Inbox: conta sem autorização avisa no Inbox e no Monitor (2026-12-05.11, migration 081)
### 1. O que fizemos
- PR #193 (Lote 2) com CI verde, mesclado; `sw.js` do site em `2026-12-05.10` conferido no ar.
- Lote 3: aviso de erro no topo da lista do Inbox para conta que perdeu a autorização, com Reconectar por conta (`js/inbox.js`, `nucleo.js` `inbContasSemAutorizacao`/`inbFraseSemAutorizacao`, `css/rac.css`, `css/rac-tech.css`); Monitor do site acusa a mesma falha (`monDeInbox`, `js/sistema.js`).
- Migration `081_monitor_inbox_autorizacao.sql` aplicada pelo Supabase MCP e conferida: `monitor_processos_em` mostra o Inbox em "falhou" ("2 contas pararam de sincronizar…", as duas Gmail); o `service_role` lê só `estado`, o endereço continua fechado. A função antes da troca era idêntica à da 067 (conferido por hash).
- Testes: suíte completa (grupo 1 e banco PGlite) verde depois dos ajustes de versão; novos casos em `inbox_lote.test.mjs` e `monitor_sinais_sql.test.mjs` (tela e banco concordam). Validação visual `scripts/validacao_visual_inbox.mjs` com o aviso (440 e 1440, claro e escuro) sem rolagem lateral, texto cortado nem alvo pequeno.
### 2. O que estamos fazendo
- PR, CI e publicação do site `2026-12-05.11`; conferir se o vigia `monitor-alerta` (a cada 30 min) abre o incidente do Inbox em `sinais`.
### 3. O que vamos fazer
- Dono: publicar o app OAuth do Google (Em produção) e reconectar as duas contas Gmail pelo botão do aviso. Depois: busca no provedor, sinalizar (estrela), anexos no envio e rascunhos.

## 05/12/2026 (17) · Graphify e investigação do histórico diário
### 1. O que fizemos
- Graphify instalado como skill global e incluído (com suporte a SQL) no script de configuração do ambiente RAC na nuvem; grafo de código + documentos gerado fora do repositório (10.119 nós, 426 comunidades; `index.html` e `docs/inbox.md` não lidos por tamanho).
- Investigação do "Histórico diário" como ponte do grafo: as 127 ligações vêm do próprio texto do histórico; nenhum código do site, banco ou função o lê (só testes e documentos). É registro de eventos, não fonte de verdade nem integração.
- A investigação achou o furo do teste do histórico (82 de 190 registros sem conferência), corrigido em paralelo pelo PR #194. Complemento deste lote: o teste reprova título `## ` sem data no início; registro `erro/teste-do-historico-diario-deixava-82-de-190-registros-sem-co`.
- Graphify: manifesto (802 arquivos) e cache dos 290 documentos recriados a partir dos lotes já extraídos, sem IA. Teste controlado numa cópia isolada do commit do grafo: sem mudança, 0 arquivos a reprocessar; código alterado atualizado sem IA (5 s, só o arquivo mudado); documento alterado: só ele marcado para a IA; regra no `.graphifyignore` removeu os 53 nós do histórico sem IA. Grafo de uso em `graphify-out/` na raiz, fora do Git (`.git/info/exclude`), com o código em dia. Procedimento em `procedimento/graphify-consultar-e-atualizar-o-grafo-do-rac-sem-reconstrui`.
### 2. O que estamos fazendo
- PR, CI e merge deste complemento.
- 10 documentos alterados desde a geração aguardam autorização para a atualização com IA (estimativa: ~90 mil tokens sem o histórico diário; ~230 mil a mais com ele).
### 3. O que vamos fazer
- Decisão do dono: excluir o histórico diário do grafo e onde guardar o grafo e o cache de forma persistente (hoje ficam no contêiner, que é temporário).

## 06/12/2026 (1) · Inbox: publicação do Lote 3 confirmada e página de privacidade para publicar o app OAuth do Google
### 1. O que fizemos
- Lote 3 publicado: PR #195 com CI verde, merge na `main` e `sw.js` do site em `2026-12-05.11` conferido, com `js/inbox.js` e `nucleo.js` novos no ar. O vigia `monitor-alerta` abriu o incidente urgente do Inbox às 23:00 UTC de 05/12 ("2 contas pararam de sincronizar") e enviou o push.
- O dono tentou publicar o app OAuth do Google e o botão "Publicar app" estava inativo: o Branding exige página inicial e Política de Privacidade. Criada a página pública `privacidade.html` (estática, sem script, claro e escuro, 440 e 1440 sem rolagem lateral) e o passo a passo em `docs/inbox.md`.
### 2. O que estamos fazendo
- PR, CI e publicação da página de privacidade.
### 3. O que vamos fazer
- Dono: preencher o Branding (links da página inicial e da privacidade, contato do desenvolvedor, sem logotipo), publicar o app e reconectar as duas contas Gmail. Depois, conferir no banco que voltaram a sincronizar e que o incidente fechou como "recuperou".

## 06/12/2026 (2) · Inbox Lote 4: estrela nos três provedores (2026-12-05.12, função i4.6, Worker p9.3)
### 1. O que fizemos
- Gmail reconectado pelo dono: as 4 contas com credencial ativa, sincronizando sem falha; a rotina do servidor das 00:20 UTC leu as 4; Monitor do Inbox de volta a "ok".
- Lote 4: estrela por mensagem e em lote (`js/inbox.js`, `nucleo.js`, `css/rac.css`), ações `sinalizar`/`remover_sinal` na função (`contrato.ts`, `organizar.ts`, `gmail.ts`, `outlook.ts`, `repositorio.ts`, `servico.ts`) ; a parte do Worker (`marcar_sinal`, que muda a lista fechada de comandos IMAP e o inspetor de verbos) foi preparada e testada, mas vai num PR separado para revisão humana do dono, como pede o próprio inspetor.
- Testes: suíte completa verde; novos casos em `inbox_organizar_servico`, `inbox_gestao_oauth`, `inbox_organizar_nucleo`, `inbox_lote`, `rac_inbox_worker_gestao` (este no PR do Worker). Validação visual 440 e 1440, claro e escuro, com o Selecionar à vista.
### 2. O que estamos fazendo
- Publicação da função `rac-inbox` (i4.6) e do site; o Worker p9.3 depende do dono disparar o workflow manual.
### 3. O que vamos fazer
- Dono: revisar e aprovar o PR do Worker p9.3; depois do merge, disparar `rac-inbox-worker-publicar.yml` com o commit da `main` e `rac-inbox-worker@p9.3` para a estrela funcionar no iCloud. Depois: busca no provedor, anexos no envio e rascunhos.

## 06/12/2026 (3) · Inbox: estrela no iCloud confirmada e Lote 5 (anexos no envio)
### 1. O que fizemos
- Lote 4 publicado e concluído: função `rac-inbox` v25 (i4.6) conferida arquivo a arquivo contra o repositório; site `2026-12-05.12` no ar; PR #200 (Worker p9.3) revisado e mesclado pelo dono, workflow de publicação do Worker com sucesso às 01:24 UTC; estrela no iCloud registrada no banco (03:40 UTC).
- Lote 5: anexos no envio (até 5 arquivos, 2,5 MB): `js/inbox.js`, `nucleo.js`, `css/rac.css`, função (`contrato.ts`, `envio.ts`, `gmail.ts`, `outlook.ts`). Testes novos em `inbox_envio_servico`, `inbox_envio_oauth`, `inbox_lote`; suíte completa verde; validação visual da composição com anexos (440 e 1440, claro e escuro).
### 2. O que estamos fazendo
- Publicação da função i4.7 e do site `2026-12-05.13`; PR do Worker p9.4 (anexos no iCloud) para a revisão do dono.
### 3. O que vamos fazer
- Dono: revisar e mesclar o PR do Worker p9.4 e disparar a publicação; testar um envio com anexo em cada conta. Depois: busca no provedor e rascunhos.

## 06/12/2026 (4) · Inbox: Lote 5 concluído e Lote 7 (rascunhos na própria conta)
### 1. O que fizemos
- Lote 5 publicado e concluído: função `rac-inbox` v26 (i4.7) conferida arquivo a arquivo; site `2026-12-05.13` no ar; PR #202 (Worker p9.4) mesclado pelo dono e publicado pelo workflow (05:47 UTC); envio com anexo confirmado no banco pelo Gmail (05:42) e pelo iCloud (05:50). Pela ordem do dono, o Lote 6 (busca no provedor) foi dispensado; sequência: 7, 9, 10, 11 e 12.
- Lote 7 (decisão do dono: rascunho na pasta Rascunhos da própria conta): operação `salvar_rascunho` na função (`rascunho.ts`, `contrato.ts`, `servico.ts`, `gmail.ts`, `outlook.ts`, `repositorio.ts`, `sync.ts`), tela (Salvar rascunho, Editar rascunho, rascunho para a Lixeira depois do envio) em `js/inbox.js`, `nucleo.js`, `css/rac.css`; pasta "Drafts" do iCloud reconhecida como Rascunhos (código e correção no banco). Worker p9.5 (APPEND só na pasta Rascunhos) no PR #203, para a revisão do dono.
- Testes: `inbox_rascunho_servico` (novo), `inbox_lote` e ajustes; suíte do Inbox 375/375; Worker 73/73 no PR #203; validação visual da composição (440 e 1440, claro e escuro).
### 2. O que estamos fazendo
- Publicação da função i4.8 e do site `2026-12-05.14`; o Worker p9.5 depende da revisão e da publicação do dono.
### 3. O que vamos fazer
- Dono: revisar e mesclar o PR #203 e publicar o Worker p9.5; testar salvar, editar e enviar um rascunho em cada conta. Depois: Lote 9 (anexos maiores e encaminhar com anexos), 10, 11 e 12.

## 06/12/2026 (5) · Inbox: Lote 7 concluído e Lote 9 (anexos maiores e encaminhar com anexos)
### 1. O que fizemos
- Lote 7 concluído: função `rac-inbox` v27 (i4.8) conferida arquivo a arquivo; site `2026-12-05.14`; PR #203 (Worker p9.5) mesclado e publicado pelo dono (11:08 UTC); rascunho salvo confirmado no registro da função nas 4 contas (iCloud às 11:16).
- Lote 9: limites de anexos por conta (decisão do dono: Gmail e Outlook 10 MB e 10 arquivos; iCloud 2,5 MB e 5, sem custo novo), envio em etapas no Gmail (acima de 5 MB), rascunho + sessão de upload no Outlook (acima de 3 MB) e encaminhar levando os anexos da original. Arquivos: `contrato.ts`, `servico.ts`, `gmail.ts`, `outlook.ts`, `oauth.ts`, `nucleo.js`, `js/inbox.js`. Sem mudança no Worker.
- Testes: `inbox_anexos_grandes` (novo), `inbox_lote`, `inbox_tela`, `inbox_envio_nucleo`, `inbox_gmail`, `inbox_outlook`; Inbox 383/383.
### 2. O que estamos fazendo
- Publicação da função i4.9 e do site `2026-12-05.15`.
### 3. O que vamos fazer
- Dono: testar um envio com anexo grande (entre 3 e 10 MB) no Gmail e no Outlook e um encaminhar com anexo. Depois: Lotes 10, 11 e 12.

## 06/12/2026 (6) · Inbox: Lote 9 publicado e Lote 10 (aviso instantâneo do Gmail e do Outlook)
### 1. O que fizemos
- Lote 9 publicado: função `rac-inbox` v28 (i4.9) conferida arquivo a arquivo; PR #205 mesclado com CI verde; site `2026-12-05.15` no ar; rotina sem falhas depois da publicação.
- Lote 10: migration `082_inbox_aviso_instantaneo.sql` aplicada (tabelas privadas `inbox_cofre.assinaturas` e `inbox_cofre.disparo`, função `disparar_rotina`); função nova `rac-inbox-aviso` v1 (verify_jwt=false; Outlook pelo clientState, Gmail pelo token OIDC do Pub/Sub) e `rac-inbox` v29 (i4.10: a rotina cria e renova as assinaturas; `assinar_aviso` no `gmail.ts` e no `outlook.ts`). Sem mudança no site nem no Worker.
- Testes: `inbox_aviso_instantaneo` (novo, 11 testes, inclui PGlite da 082 e OIDC assinado com chave de teste); Inbox, estrutura e segurança verdes. Função nova respondeu no ar: eco do handshake da Graph, aviso falso ignorado, Gmail sem configuração = 503.
### 2. O que estamos fazendo
- Conferência da primeira assinatura do Outlook criada pela rotina e do aviso real de um e-mail novo.
### 3. O que vamos fazer
- Dono: configurar o Pub/Sub no Google Cloud (docs/inbox.md, Lote 10) para o Gmail ter aviso instantâneo. Depois: Lotes 11 e 12.

## 06/12/2026 (7) · Inbox: Lote 10 concluído e Lote 11 parte 1 (assinatura e desfazer envio)
### 1. O que fizemos
- Lote 10 concluído: PR #206 mesclado com CI verde; aviso instantâneo do Outlook confirmado pelo dono e no banco (disparo às 12:56 UTC). Gmail aguarda a configuração do Pub/Sub pelo dono.
- Lote 11 parte 1: assinatura (padrão pedido pelo dono, editável em Gerenciar contas, guardada em `PESSOAL.inboxAssinatura`) e desfazer envio (5 s antes de qualquer chamada ao servidor). Arquivos: `nucleo.js`, `js/inbox.js`; versão do site `2026-12-05.16`.
- Testes: 3 novos em `inbox_lote` (núcleo da assinatura, assinatura na composição e no Gerenciar contas, desfazer com relógio controlado); validação visual (440 e 1440, claro e escuro) sem corte nem rolagem lateral.
### 2. O que estamos fazendo
- Publicação do site `2026-12-05.16`.
### 3. O que vamos fazer
- Lote 11 parte 2 (agendar envio, adiar mensagem, categorias) e Lote 12 (e-mails formatados com segurança).

## 06/12/2026 (8) · Inbox: Lote 11 parte 1 publicada e categorias
### 1. O que fizemos
- Parte 1 publicada: PR #207 mesclado com CI verde; site `2026-12-05.16` no ar; assinatura e desfazer envio aprovados pelo dono.
- Decisão do dono: sem agendar envio e sem adiar mensagem; só categorias.
- Categorias guardadas no RAC (`PESSOAL.inboxCategorias`): padrão do Documento 10, criar e remover em Gerenciar contas, marcar pela leitura e em lote, etiquetas na linha, filtro pelo botão de etiqueta ao lado da busca. Arquivos: `nucleo.js`, `js/inbox.js`, `css/rac.css`; site `2026-12-05.17`.
- Testes: 2 novos em `inbox_lote` (núcleo e tela); validação visual (440 e 1440, claro e escuro) sem corte, sem rolagem lateral e sem alvo pequeno.
### 2. O que estamos fazendo
- Publicação do site `2026-12-05.17`.
### 3. O que vamos fazer
- Lote 12: e-mails formatados (HTML) exibidos com segurança.

## 06/12/2026 (9) · Inbox: aviso do Gmail confirmado e Lote 12 (e-mails formatados com segurança)
### 1. O que fizemos
- Categorias aprovadas pelo dono (site `2026-12-05.17` no ar). Aviso instantâneo do Gmail confirmado: com o secret `RAC_GMAIL_PUSH_CONTA` adicionado pelo dono, os registros da `rac-inbox-aviso` mostram "disparado" (204) e o disparo da rotina atualizado.
- Lote 12: a leitura mostra o HTML original, limpo (`NUCLEO.inbHtmlLimpo`) e isolado (iframe com sandbox sem scripts e CSP própria), com imagens da internet bloqueadas até "Mostrar imagens". Função `rac-inbox@i4.11` publicada (v32) e conferida 15/15; site `2026-12-05.18`.
- Worker `p9.6` (HTML do iCloud) no PR #209, à espera da revisão e publicação do dono.
- Testes: limpeza contra lista de ataques, tela (iframe sem `allow-scripts`), Gmail e Outlook devolvendo HTML; validação visual em navegador real (nenhum script roda, nenhum pedido externo antes de "Mostrar imagens"; 440 e 1440, claro e escuro).
### 2. O que estamos fazendo
- Nada em andamento.
### 3. O que vamos fazer
- Dono: conferir um e-mail formatado no iPhone nas três contas.
### Atualização (mesmo dia)
- Site `2026-12-05.18` no ar (PR #210). Worker `p9.6` publicado pelo workflow (PR #209 mesclado; deployment `8ad61b2d`, saúde ok) depois da correção do workflow de publicação (PR #211: uma tentativa que falhou barrava as seguintes no mesmo commit).

## 06/12/2026 (10) · Navegação: título volta à raiz, Memórias começa na Linha do tempo, Biblioteca com Documento, divisor do Inbox
### 1. O que fizemos
- Pedido do dono em quatro pontos, código e testes prontos (site `2026-12-06.1`, sem migration): (1) tocar no nome da tela (menu, barra do celular ou título) volta à tela principal, mesmo estando nela; (2) Timeline com grupos recolhíveis e "Recolher/Expandir tudo"; Memórias passa a abrir na Linha do tempo, com Mapa, Álbuns e Olivia no topo, e o antigo Início sai (Neste dia, Favoritos e Lixeira ficam); (3) Biblioteca: "Documento" como categoria de um arquivo guardado e troca de categoria Arquivo ↔ Documento em Editar ("Documento existente" segue como referência); (4) Inbox no computador: divisor arrastável da coluna de contas e pastas (180 a 460 px, guardado no aparelho, duplo clique restaura); botão ← flutuante no canto inferior direito, ao lado do "+", só no computador.
### 2. O que estamos fazendo
- Suíte completa, CI e publicação.
### 3. O que vamos fazer
- Dono: conferir no computador o divisor do Inbox e o ← flutuante; no iPhone, a nova tela inicial das Memórias.

## 06/12/2026 (11) · Autorização total
### 1. O que fizemos
- Pedido do dono: tudo liberado. `deny` esvaziado em `.claude/settings.json`; `CLAUDE.md` e `docs/nuvem.md` reescritos (pode sim; relatar ao final de cada ação); `tests/permissoes.test.mjs` e o RAC Knowledge atualizados. PR #213 (navegação) mesclado e publicado no Pages.
### 2. O que estamos fazendo
- Integrar esta mudança na `main`.
### 3. O que vamos fazer
- Seguir o padrão: agir sem perguntar e informar ao final de cada ação.


## 06/12/2026 (12) · Consolidação documental e auditoria de produção
### 1. O que fizemos
- Worker rac-inbox-worker@p9.6 publicado e confirmado pelo workflow #47696620942: commit 71707b528627bbaeafcf45d27fa19452c0fcbcec, deployment 73b4b2bb-3738-44c0-9965-ce73a7956d5a, version ID 8f35cc50-bd5d-4b03-b2a0-6fcae0f38992; RAC_CANAL_K1 preservado e health check aprovado. O proprietário confirmou que o HTML do iCloud abriu formatado no RAC.
- Auditoria read-only: 34 migrations aplicadas e 9 Edge Functions ACTIVE. Divergências 071b/071c sem SQL versionado, garmin-sonda ativa sem pasta na main, fiscal-consulta no repo e não publicada, comentário de Radar desatualizado. 055 permanece aplicada em propostas por exceção histórica coberta por testes.
- Carimbos locais do site conferidos: sw.js e js/app.js em 2026-12-06.2. Leitura independente do domínio não foi possível.
- Criado Documento 24; guia do Worker, mapa, decisões, histórico e RAC Knowledge atualizados.
### 2. O que estamos fazendo
- Consolidar os documentos em PR e aguardar CI.
### 3. O que vamos fazer
- Recuperar SQL original de 071b/071c; decidir destino de garmin-sonda; corrigir comentário de Radar; comparar bundles das Edge Functions com a main; conferir SW servido pelo domínio e validar Inbox no iPhone 16 Pro Max.


## 06/12/2026 (13) · Memórias: validação real concluída no iPhone
### 1. O que fizemos
- O dono confirmou que já testou no iPhone a leitura, a exclusão e a restauração de arquivos em Memórias; tudo funcionou.
- A validação real complementar foi marcada como concluída em `docs/planejamento/23-rac-memorias-plano.md`. Com isso, não resta essa pendência de validação manual da entrega 1.
### 2. O que estamos fazendo
- Nenhuma atividade técnica foi iniciada nesta atualização; registro documental.
### 3. O que vamos fazer
- Retomar o roadmap geral do RAC pela próxima frente ainda não concluída, respeitando as prioridades e dependências registradas nos documentos 06, 07 e 18.


## 06/12/2026 (14) · Aceite final do Inbox e encerramento do RAC Tech
### 1. O que fizemos
- O proprietário declarou o RAC Inbox totalmente pronto e de acordo com o que deseja. A frente foi marcada como concluída; pendências históricas de evolução deixam de ser ativas.
- O proprietário também declarou o RAC Tech concluído. O ciclo de redesign e aplicação da identidade visual foi encerrado.
- A PR #226 foi integrada à main (merge squash `a238359f29b4856a40416b9877444d9135445d30`), registrando a validação de leitura, exclusão e restauração em Memórias no iPhone.
### 2. O que estamos fazendo
- Abrindo a etapa de exploração do RAC Financeiro Inteligente, sem implementação aprovada ainda.
### 3. O que vamos fazer
- Mapear o problema financeiro que o RAC deve resolver, os dados já existentes, as lacunas, os cálculos úteis, os riscos de privacidade e uma proposta mínima de produto. Apresentar opções e recomendar um escopo antes de desenvolver.


## 07/12/2026 · Central de Compras: Resumo, 4 abas e destaques (Lote 1)
### 1. O que fizemos
- Grill Me com o dono sobre a proposta "Central de Compras Inteligente": diagnóstico de que as análises já existiam e o problema era organização; decisão de reorganizar (4 abas + ⋯ Mais + ‹ Voltar), Resumo com mês × mês até o mesmo dia, categorias × mês anterior e destaques calculados.
- Implementado em `mercado.js` (Resumo, Categorias, navegação), `nucleo.js` (`ccrCategorias`, `ccrDestaques`), CSS em `index.html`; testes novos em `tests/central_resumo.test.mjs` e testes de navegação antigos atualizados. Versão 2026-12-07.1.
### 2. O que estamos fazendo
- PR, CI e publicação do Lote 1; validação do dono no iPhone real.
### 3. O que vamos fazer
- Lote 2: "Explicar o mês com IA" (rac-ia, só com os números calculados) e sugestões de junção de produtos com nomes parecidos (ex.: "1l" × "1 litro").


## 07/12/2026 (2) · Central de Compras: Explicar o mês com IA e possíveis repetidos (Lote 2)
### 1. O que fizemos
- Ação `compras.explicar` na `rac-ia` (Haiku 5.5, dono e casa, só REAL, valida números e fatos) e botão opcional no Resumo, com confirmação; pacote só com números calculados (`NUCLEO.ccrPacoteIA`).
- Migration `083_ia_compras_explicar.sql` aplicada em produção em 07/12/2026 (restrição conferida por SELECT); reversão em `supabase/propostas/`.
- "Possíveis repetidos" em Organizar produtos (`ccrNomeChave`/`ccrSugerirJuntar`), só pré-seleciona para o "Juntar selecionados".
- Conferido antes de publicar: a `rac-ia` v27 de produção era idêntica ao repositório nos 9 arquivos. Categoria Pet associada à área Pet (configuração, sem mexer em notas).
- Lotes 1 e 2 no mesmo PR (#231); versão 2026-12-07.2; testes de versão atualizados (inclusive a sequência de migrations até a 083).
- `rac-ia` v28 publicada pelo MCP e conferida: os 9 arquivos de produção idênticos ao repositório. Ação ligada em `ia_config` (`acoes_reais`, `acoes_casa`, `acoes_reais_casa`), conferido por SELECT.
### 2. O que estamos fazendo
- CI do PR e merge (publicação do site).
### 3. O que vamos fazer
- Validação do dono no iPhone real (Resumo, Voltar, Mais, Explicar o mês, Possíveis repetidos).

## 07/12/2026 (3) · Central de Compras: total do Resumo leva às compras do mês
### 1. O que fizemos
- Pedido do dono: o quadro do total do Resumo inteiro virou link para a origem do número (Análise detalhada no mês, com "Compras de <mês>" aberta); o "mês anterior fechou em" também. Teste novo em `tests/central_resumo.test.mjs`; Chromium 440 px, dono e casa, claro e escuro. Versão 2026-12-07.3 (PR #232).
### 2. O que estamos fazendo
- Nada pendente deste item: PR #232 mesclado e site em 2026-12-07.3, validado pelo dono no iPhone ("Deu certo").
### 3. O que vamos fazer
- Comparação lado a lado com o mês anterior (abaixo).

## 07/12/2026 (4) · Central de Compras: comparar com o mês anterior, lado a lado
### 1. O que fizemos
- A linha de comparação do Resumo virou botão para a tela nova `#mercado/comparames`: compras deste mês e do mesmo período do mês anterior em duas colunas, com os totais do Resumo; cada compra abre a nota ou o pedido. Teste em `tests/central_resumo.test.mjs`; Chromium 440 px, dono e casa, claro e escuro, sem corte nem rolagem lateral. Versão 2026-12-07.4.
### 2. O que estamos fazendo
- Nada pendente: PR #233 mesclado, site em 2026-12-07.4 e validado pelo dono no iPhone real ("apresentou certo").
### 3. O que vamos fazer
- Nada pendente da Central de Compras; próximas melhorias quando o dono pedir.

## 07/12/2026 (5) · Inbox: notificação de e-mail no formato do Spark, com prévia (Lote 13)
### 1. O que fizemos
- Decisão do dono: título = remetente; texto = assunto inteiro + prévia (até 180 caracteres); sem a conta. Revê a decisão de 15/11 ("nunca o corpo"); a prévia é lida na hora de avisar e nunca entra no banco nem no registro.
- `rotina.ts` (formato novo, `lerPrevias` com `ler_mensagem`, pasta e uidvalidity da própria mensagem, 8 s por leitura, falha = sem prévia), `repositorio.ts` (`pendentes` com `uid`), `index.ts` (`previas: true`); carimbo `rac-inbox@i4.12`. Sem mudança no site, no banco nem no Worker.
- Testes: 544 dos módulos do Inbox passam (1 pulado, como antes), com prévia nos adaptadores reais do Gmail e do Outlook e conferência de que nada da prévia vai ao banco nem ao registro.
- PR #237 com CI verde (6 jobs). Função `rac-inbox` publicada pelo MCP como v33 (ACTIVE, `rac-inbox@i4.12`) e conferida arquivo por arquivo: 15/15 iguais ao repositório.
### 2. O que estamos fazendo
- Merge do PR #237.
### 3. O que vamos fazer
- Validação do dono no iPhone real com o próximo e-mail novo (título = remetente; assunto e prévia no texto).

## 08/12/2026 · Hoje: "Para hoje" corrigido e voltar flutuante no celular
### 1. O que fizemos
- Bug: o bloco "Para hoje" do RAC Hoje dizia 1 enquanto a Agenda mostrava 0 para hoje. Causa: contava toda sugestão ou alerta criado pelo Hoje com data de hoje (treino, orçamento). Agora `NUCLEO.hojePrazoHoje` conta só prazo real de hoje vindo da Agenda ou do MBA (faixa e resumo do dia).
- Pedido do dono: o ← flutuante voltou no celular (40 px, canto inferior esquerdo, acima da barra); o voltar do cabeçalho continua. Reverte o trecho da auditoria de 04/12 que o escondia.
- Versão 2026-12-08.1. Testes novos em `tests/hoje.test.mjs` passam; sem SQL, função ou IA.
### 2. O que estamos fazendo
- Commit e push na branch `claude/peaceful-knuth-hcu56q`; validação do dono no iPhone.
### 3. O que vamos fazer
- Conferir no iPhone se o ← não cobre conteúdo e se "Para hoje" bate com a Agenda.

## 08/12/2026 (2) · RAC Mobile: auditoria, decisão e Lote 1 (base iOS)
### 1. O que fizemos
- Auditoria somente leitura da experiência no iPhone e comparação site × PWA × Capacitor × Swift. Decisão do dono: PWA instalada + camada mobile no mesmo código (D-MOB-1, `docs/rac-mobile.md`); pinça liberada; barras por papel.
- Lote 1 (versão 2026-12-08.2): campos com no mínimo 16px no celular (causa confirmada do zoom: campos herdavam 15px, busca e login 14px), `touch-action:manipulation` contra o zoom de toque duplo e "modo teclado" que esconde a barra e os botões flutuantes enquanto se digita (`css/rac.css`, `js/app.js`).
- Teste novo `tests/mobile_base.test.mjs` (reprova sem a correção: login e busca a 14px; passa com ela; sem rolagem lateral nas rotas do dono e da casa).
### 2. O que estamos fazendo
- PR, CI, merge e publicação do Lote 1; validação do dono no iPhone (tocar em campos de busca, login, lista e formulários; o teclado não deve mais deslocar a barra).
### 3. O que vamos fazer
- Lote 2 (navegação e histórico) e Lote 3 (barras por papel e "Mais").

## 08/12/2026 (3) · RAC Mobile: Lotes 2 (voltar desfaz a etapa) e 3 (barras por papel)
### 1. O que fizemos
- Lote 1 enviado no PR #241 (versão 2026-12-08.2).
- Lote 2 (versão 2026-12-08.3): camadas no histórico em `js/app.js`. O gesto de voltar e o ← fecham a folha da Captura e o menu, desfazem o passo do Inbox e perguntam "Sair sem salvar?" quando há texto num formulário; a rolagem volta ao voltar de página. Só no celular ou em tela de toque.
- Lote 3: barras por papel (`RAC_BARRA` em `js/rotas.js`): dono Hoje · Inbox · ＋ · Compras · Mais; Fernanda Compras · Lista · Olivia · Memórias · Mais. O Mais abre o menu com todos os módulos; o ☰ flutuante sai do celular. "Família" virou "Olivia" (não há página que junte Olivia e Eddie).
- Teste novo `tests/mobile_navegacao.test.mjs` (7 casos); testes antigos da barra atualizados para a decisão nova (`design_system`, `inbox_barra`, `lote7_visual`, `timeline_tela`). Visual medido a 440 px nos dois papéis e temas: 5 itens de 83 × 57 px, nenhum texto cortado, sem rolagem lateral.
### 2. O que estamos fazendo
- Suíte completa, PR, CI, merge e publicação; validação do dono e da Fernanda no iPhone.
### 3. O que vamos fazer
- Lote 4 (formulários e fotos: rascunho antes da câmera) e Lote 5 (visual por tela), conforme o uso real.

## 08/12/2026 (4) · RAC Mobile: Lotes 1 a 3 publicados
### 1. O que fizemos
- PR #241 (Lote 1) e PR #242 (Lotes 2 e 3) com CI verde (6 checks cada) e mesclados; GitHub Pages publicou e o site serve a versão 2026-12-08.3 (conferido em `sw.js`, `js/rotas.js` e `js/app.js` no domínio).
- Suíte completa na nuvem antes do PR #242: Grupo 1 com 3021 aprovados e 0 falhas; Grupo 2 com 73/73.
### 2. O que estamos fazendo
- Validação no iPhone real (dono e Fernanda, pelo ícone da Tela de Início): campos sem zoom, teclado sem deslocar a barra, voltar pela borda fechando folha e menu, Inbox passo a passo, "Sair sem salvar?", barras novas.
### 3. O que vamos fazer
- Lote 4 (rascunho antes da câmera em Abastecimento, Nota fiscal, Memórias e Captura) e Lote 5 (visual por tela), conforme o retorno da validação.

## 09/12/2026 · Harness do agente modernizado
### 1. O que fizemos
- Auditoria somente leitura do harness (instruções, skills, plugins, hooks, permissões, MCP, testes) segundo o artigo da Anthropic "Unhobbling agent harnesses"; decisão do dono: autonomia total, conector Supabase completo, menos processo e menos contexto.
- `CLAUDE.md` reescrito (98 → 85 linhas, 19,7 → 16,4 KB): autonomia numa seção só; saem "Antes de qualquer trabalho", a linha obrigatória "RAC Knowledge: registrado", a cadência de relatório por atualização e a rodada obrigatória de Brainstorm e Grill Me (vira "Antes de codificar"); fim do lote por critério objetivo.
- `.claude/settings.json`: 7 permissões amplas no lugar de ≈ 130 granulares, `deny` e `ask` vazios, `superpowers` desligado no projeto; `.mcp.json` retirado (vale o conector Supabase do claude.ai, conferido por leitura: projeto `ACTIVE_HEALTHY`). Skill `rac-otimizado` versionada e enxuta (`scripts/agente-rac-otimizado.md`, instalada por `scripts/agente_preparar.sh`, sem hook de início). Hooks do `impeccable` mantidos depois de medidos.
- Documentos corrigidos (`docs/nuvem.md`, `docs/conhecimento.md`, `docs/mapa.md`, menções às skills inexistentes); registros do RAC Knowledge atualizados e um novo (`decisao/harness-do-agente-modernizado`); testes do harness atualizados para as novas regras. Produção não foi alterada (só a leitura `get_project`).
- Script do ambiente "RAC" trocado (aprovado pelo dono na tela): o bloco embutido da `rac-otimizado` e o hook de início deram lugar à chamada a `scripts/agente_preparar.sh`, rodado e conferido nesta sessão; vale a partir da próxima máquina nova.
- PR #245 aberto; testes do harness 61/61 e suíte completa na nuvem (Grupo 1: 3022 aprovados, 0 falhas; Grupo 2: 73/73).
### 2. O que estamos fazendo
- PR da branch `claude/rac-harness-modernization` para a `main`, com o CI completo.
### 3. O que vamos fazer
- Depois do merge, numa sessão nova: conferir que a `rac-otimizado` foi instalada pelo script do ambiente e que o `superpowers` não carrega no RAC.

## 11/12/2026 · Faxina: versão nova com a aba aberta, repescagem da Garmin, migrations e avisos de segurança
### 1. O que fizemos
- Levantamento do site (só leitura) a pedido do dono; ele pediu para começar pela faxina.
- Erro "NUCLEO.inbComAssinatura is not a function" (erros, 06/12): aba aberta antes da publicação baixava o módulo novo sobre o núcleo antigo. Agora `versaoChecar` (js/app.js) confere a VERSAO do sw.js antes de baixar uma seção nova (no máximo a cada 10 min) e ao voltar ao site depois de 5 min, e recarrega só se nada se perde (`NUCLEO.atuVersaoSw`, `NUCLEO.atuVersaoNova`). Versão 2026-12-11.1.
- Garmin: a Garmin respondeu 500/504 ao token de 06 a 08/12 pelos dois caminhos (voltou em 09/12). Repescagem à tarde: `repescagemGarmin` na função `garmin` e a migration `084_garmin_repescagem.sql` (job 13h15 e 18h15), só se a Garmin ainda não gravou nada no dia, sem push nem rotina_log. Teste `tests/garmin_repescagem.test.mjs`.
- Marcas `-- status: pendente` retiradas das 051, 052, 053, 054, 056, 059, 060 e 063 (todas aplicadas, conferidas por `list_migrations`); testes ajustados; só a 040 (substituída) mantém a marca. README atualizado (I-08 resolvida).
- `tests/intelligence_tela.test.mjs` falhava também na `main` (3 casos) por depender do mês: de novembro a janeiro o lembrete automático de IPVA vira um sinal a mais; e o caso vazio não simulava a pasta de backups. O teste agora tira os veículos do IPVA e simula um backup de hoje (9/9).
- Avisos de segurança do Supabase revisados: as 24 funções SECURITY DEFINER são usadas pelo site, pelo RLS ou pela API de espaços (nada revogado; decisão registrada); `pg_net` em public e as duas tabelas sem política ficam como estão.
- PRs #17 (POC do iCloud, superada pelo Inbox em produção) e #184 (documento paralelo de planejamento, contra a regra de fonte única) fechados com comentário; branches mantidas.
- Publicação (conferida): PR #247 com CI verde (6 jobs), merge d48ab8e; site servindo `VERSAO` 2026-12-11.1 (sw.js, app.js com `versaoChecar`, nucleo.js com `atuVersaoSw`). O workflow `garmin-publicar` falhou por falta do `SUPABASE_ACCESS_TOKEN` no Environment `supabase-producao`; a função `garmin` foi publicada pelo MCP (v33, ativa, conferida arquivo por arquivo). Depois, 084 aplicada: `garmin-repescagem` em `cron.job` (15 16,21 * * *, ativo); chamada de teste respondeu 200 "nada a fazer: a Garmin já sincronizou hoje".
- Decisões do dono (11/12): PRs #197 (política de privacidade) e #246 (compra Amazon sem NF) fechados sem tratar, branches mantidas; proteção contra senha vazada não disponível no plano Free do Supabase, aviso aceito (MFA obrigatório compensa); `SUPABASE_ACCESS_TOKEN` gravado pelo dono no Environment `supabase-producao`; o `garmin-publicar` ganhou `--yes` (a CLI 3.6.0 pedia confirmação) e publicou a função `garmin` v34, idêntica ao repositório (PR #249).
### 2. O que estamos fazendo
- Nada em andamento deste lote.
### 3. O que vamos fazer
- Conferir na primeira falha real da Garmin se a repescagem recupera o dia (erros com "(repescagem)" e `garmin_dia.atualizado`).

## 11/12/2026 (2) · RAC Mobile: Lotes 4 (formulários e fotos) e 5 (consolidação visual)
### 1. O que fizemos
- Lote 4: motor de rascunho `js/rascunho.js` (regras puras `NUCLEO.rasc*`) ligado ao Abastecimento, à Central Fiscal, às Memórias e à Captura. O texto e as fotos ficam neste aparelho antes de a câmera ou a galeria abrirem. Ao recarregar, o formulário volta preenchido, com aviso e "Descartar". A Captura reabre a folha sozinha. O rascunho sai só com o Salvar confirmado, com Cancelar ou com Descartar, e também ao sair da conta.
- Dois defeitos corrigidos no caminho:
  - Memórias: o chip "quem aparece" apagava o título e a descrição digitados.
  - Abastecimento: a repetição depois de gravar dizia "já lançado" e as fotos não subiam. Agora atualiza o mesmo registro e sobe as fotos uma vez só.
- Lote 5: auditoria medida a 440 × 956 com toque emulado (claro e escuro, dono e Fernanda, 10 telas prioritárias). Ajustes pontuais no `css/rac.css` (bloco "RAC Mobile · Lote 5"):
  - folga no fim da página para o ← e o ↑;
  - alvos de 44 px nos links de lista, no "Ver as N categorias" e no "abrir";
  - caixas de seleção de 22 px no toque;
  - títulos de lista sem "…" no celular;
  - abas da Central Fiscal quebrando em linhas;
  - fotos do Abastecimento numa coluna.
- Testes novos: `tests/mobile_rascunho.test.mjs` (5 casos, com a página recarregada no meio) e o último caso de `tests/memorias_tela.test.mjs`. Desktop 1920 × 1080 conferido por captura, sem rolagem lateral.
- Versão do site 2026-12-11.2 (`sw.js`, `js/app.js`, `index.html`). Documentos atualizados: `docs/rac-mobile.md`, `docs/mapa.md`, `19-registro-de-decisoes.md` (seção 15) e RAC Knowledge (estado, decisão e dois erros).
### 2. O que estamos fazendo
- PR #251 com CI completo verde (Grupo 1 em 3 partes, Grupo 2 PGlite, Gitleaks), mesclado na `main` (commit `36f5f93`); o workflow "pages build and deployment" desse commit terminou com sucesso. A leitura direta do site publicado não foi possível desta sessão (domínio bloqueado pela rede da nuvem): a versão servida fica para a conferência no aparelho.
### 3. O que vamos fazer
- Validação no iPhone 16 Pro Max feita pelo dono em 11/12/2026 com a versão 2026-12-11.2, pelo roteiro de `docs/rac-mobile.md` (seção "Validação"): tudo correu bem. RAC Mobile (Lotes 1 a 5) encerrado.

## 11/12/2026 (3) · Assistente pessoal e familiar: avaliação das oito frentes e Entrega 1 (resumos, captura por voz, Garmin)
### 1. O que fizemos
- Avaliação das oito frentes com o estado real (Documento 26): o que existe, o que falta, riscos e a ordem das entregas, reorganizada (Central Financeira depois, por depender de decisão do dono sobre entradas e saldo).
- Entrega 1 implementada e testada: resumo da manhã e prévia de amanhã na função `garmin` (rotina `resumo`, regras puras em `resumos.ts`), preferência em Sistema → Notificações, captura por voz "RAC anota" (atalho `tipo: captura` → Caixa de entrada), repescagem Garmin em 4 horários e aviso de Garmin atrasada no resumo; migrations 085 (funções) e 086 (jobs); D-05 decidido; versão do site 2026-12-11.3.
- Testes: `tests/resumos.test.mjs` (novo, 9 casos) e os afetados (`monitor`, `notificacao`, `mercado_alertas_push`, `estrutura`, `nucleo`, `garmin_repescagem`, `planejamento`) passando no Node 24.
### 2. O que estamos fazendo
- Publicado e conferido: PR #254 com CI completo verde (Grupo 1 em 3 partes, Grupo 2 PGlite, Gitleaks), mesclado na `main` (`aac7411`); Testes, Varredura de segredos e "pages build and deployment" da `main` com sucesso. Migration 085 aplicada antes do merge (funções conferidas em `pg_proc`: SECURITY DEFINER, EXECUTE só do `service_role`); função `garmin` v35 publicada pelo workflow `garmin-publicar` (CLI 3.6.0), idêntica ao repositório arquivo por arquivo; só então a 086 (jobs `rac-resumos` 20 * * * * e `garmin-repescagem` 15 11,13,16,21 * * *, ativos). Chamada de prova da rotina `resumo`: 200 "nada na hora". Não conferido: a versão servida pelo site (domínio bloqueado pela rede da nuvem) e o primeiro resumo real (21h20 de hoje).
- Erros do caminho: o primeiro CI falhou por versões fixas nos testes e nos `?v=` do CSS, por um comentário com "supabase" no trecho puro do núcleo e porque o teste do banco real exige as funções aplicadas; daí a divisão 085 (funções, antes) × 086 (jobs, depois da função).
### 3. O que vamos fazer
- Dono: validar no iPhone o resumo da manhã e a prévia da noite, o toque abrindo o conteúdo e o atalho "RAC anota".
- Decisões do dono pendentes (Documento 26, seção 3): fonte de entradas e saldo da Central Financeira; orçamento de US$ 2/mês para a IA dos Sinais; resumos da Fernanda.
- Entrega 2: sugestões "possivelmente acabando" na Lista com confirmação e Retrospectiva semanal no RAC Hoje.

## 11/12/2026 (4) · Assistente pessoal e familiar: Entrega 2 (possivelmente acabando na Lista e Sua semana no RAC Hoje)
### 1. O que fizemos
- Auditoria antes de implementar (Documento 26, seção 5): a previsão de compras, o "+ Lista", o "Ainda tem" (adiamento só do dono) e os provedores da Timeline já existiam e foram reaproveitados; lacunas: título e componente antigos, nenhum estado sem histórico nem de erro, sugestão que não sumia com a Lista em tempo real, Memórias sem provedor e nenhuma retrospectiva visual.
- Parte A implementada e testada: "Possivelmente acabando" no Design System (`NUCLEO.acabandoSugestoes` sobre `previsaoCompras`, motivos sem histórico/insuficiente/nada, "Não é estoque"), "+ Lista" só por clique, "Ainda tem" só do dono pela regra de antes (`NUCLEO.acabandoAdiar`), sugestão some quando a outra pessoa adiciona o item.
- Parte B implementada e testada: cartão "Sua semana" no RAC Hoje pelos provedores (`provJanela`, `provProximos`; regras em `NUCLEO.retroSemana`), sem IA, sem tabela de cópia e sem valores somados; provedor novo `memorias` (momentos e fotos adicionadas por dia); estados carregando, vazio, parcial e erro.
- Testes: `tests/assistente_semana.test.mjs` (12 casos: previsão, adiamento, item já na Lista, histórico insuficiente, vários provedores, fonte fora do ar, vazio, dono × Fernanda, links ao original, sem IA e sem escrita) e `tests/assistente_visual.test.mjs` (12 cenários no Chromium: 1280 e 440 × 956, claro e escuro, dono e Fernanda na Lista; sem rolagem lateral nem texto cortado) passando; os afetados (`estrutura`, `nucleo`, `hoje`, `hoje_foco`, `design_system`, `timeline_prov`, `inbox_notificacao_abrir`, `captura_tela`) passando no Node 24. Site 2026-12-11.4.
### 2. O que estamos fazendo
- Publicado e conferido: PR #256 com CI completo verde no último commit (Grupo 1 em 3 partes, Grupo 2 PGlite, Gitleaks), mesclado na `main` (`8c3896c`); "pages build and deployment" e Varredura de segredos da `main` com sucesso. A versão servida (2026-12-11.4) não pôde ser lida desta sessão (domínio bloqueado pelo proxy). Sem banco novo, sem função nova, sem IA e sem custo.
- Erros do caminho: o primeiro CI falhou porque o RAC Hoje passou a usar `provJanela`/`provProximos` sem declarar `prov` no `MOD_DEPS` (teste de dependências escondidas), porque dois testes fixavam a lista antiga de dependências do `hoje` (`fontes`, `design_system`) e porque o teste visual de registros media a Lista pela lista antiga `ul.wl` (o cartão passou ao Design System); corrigidos sem retirar nenhuma verificação.
### 3. O que vamos fazer
- Dono: validar no iPhone a Lista ("Possivelmente acabando", "+ Lista", "Ainda tem") e o cartão "Sua semana" no RAC Hoje.
- Entrega 3: IA dos Sinais dentro do orçamento aprovado (US$ 5/mês, cache de 7 dias, no máximo 1 análise automática por semana).

## 11/12/2026 (5) · Assistente pessoal e familiar: Entrega 3 (IA dos Sinais: teto de US$ 5/mês, tendências, cache e automática semanal)
### 1. O que fizemos
- Auditoria antes de implementar (Documento 26, seção 6): sinais por regras, pacote mínimo, `sinais.explicar` só REAL, medição em `ia_uso`/`ia_custos`, reserva e teto global em `ia_reservar` e o padrão da automática do RAC Hoje já existiam e foram reaproveitados; faltavam teto por módulo, tendências de vários meses, cache e automática nos Sinais.
- Migration `087_ia_limite_sinais.sql` **aplicada em produção** (Supabase MCP) e conferida por leitura: `ia_config.limites_modulo_usd = {"sinais":5}`, `ia_reservar` chama `ia_comprometido_modulo_usd` depois do teto global e antes de gravar, execução só do `service_role`, gasto dos Sinais no mês = 0. Sem nova versão da `rac-ia`.
- Tendências determinísticas (desligadas por padrão): mercado acima da média dos 3 meses anteriores, sono caindo (30 × 60 dias) e menos treinos (28 × 56 dias), com a hipótese "sono × treino". "Recorrentes" ficou para a Central Financeira (adiada).
- Tela `#sinais`: cache de 7 dias por pacote de fatos, "Explicar de novo (nova cobrança)", análise automática semanal opcional (Ajustes, com confirmação) e gasto do mês contra US$ 5; mensagem própria na recusa por orçamento.
- Testes: `tests/assistente_sinais_ia.test.mjs` (14: regras, cache, travas, gasto e 5 cenários no Chromium, incluindo 440 × 956 e 1280, claro e escuro) e `tests/ia_limite_modulo_sql.test.mjs` (8, PGlite); `banco_lote3` (última migration 087) e `intelligence_tela` (12 tipos) atualizados. Versão 2026-12-11.5.
### 2. O que estamos fazendo
- PR, CI completo, merge e conferência da publicação desta entrega (estado registrado no relatório do lote e na próxima entrada).
### 3. O que vamos fazer
- Dono: validar no iPhone a página `#sinais` (tendências ligadas em Ajustes, cartão da IA, interruptor da automática).
- Entrega 5: Fernanda nos resumos (escopo aprovado) e captura universal. Entrega 4 (Central Financeira) segue adiada por decisão do dono.

## 12/12/2026 · Assistente pessoal e familiar: Entrega 5 (Fernanda nos avisos, arquivos pelo Atalhos e e-mail para a Caixa)
### 1. O que fizemos
- Entrega 3 (IA dos Sinais, PR #258, versão 2026-12-11.5): **validada no iPhone pelo dono** ("Validado. Seguimos").
- Auditoria da Entrega 5 (Documento 26, seção 7): push, painel de notificações, resumos, política "casa compartilha", registros da casa, Captura e captura por voz reaproveitados.
- Migration `088_assistente_casa_e_arquivos.sql` **aplicada em produção** (Supabase MCP) e conferida por leitura: chave `resumos-casa` na política da casa; funções `cap_atalho_espaco` e `cap_atalho_arquivo` só do `service_role`.
- Função `garmin`: resumo da casa para quem está em `membros` (só família, Eddie, veículos, documentos, chuva e lista; nada financeiro nem pessoal do dono), toque em rota da casa; arquivo e foto pelo atalho "RAC guarda" (Base64, 10 MB, tipos do bucket, nome seguro) gravados no bucket privado `captura`.
- Site: a Fernanda liga os avisos e os resumos da casa em Segurança; o dono guarda e-mail na Caixa de entrada pelo Inbox (referência, sem o corpo). Guia "RAC guarda" em `docs/atalhos-iphone.md`.
- Testes: `tests/assistente_captura.test.mjs` (14: regras, ligações, PGlite da 088 e Chromium da Segurança da Fernanda em 440 × 956); `banco_lote3` (última migration 088). Versão 2026-12-12.1.
### 2. O que estamos fazendo
- PR, CI completo, merge, publicar a função `garmin` e conferir o site (estado no relatório do lote).
### 3. O que vamos fazer
- Dono: validar no iPhone o atalho "RAC guarda" e o botão "Guardar na Caixa de entrada" do Inbox. Fernanda: ativar os avisos em Segurança no iPhone dela.
- Pendente: encaminhamento automático de e-mail para a Caixa (lote próprio do Inbox). Entrega 4 (Central Financeira) segue adiada por decisão do dono.

## 12/12/2026 (2) · Assistente, Entrega 5: o atalho "RAC guarda" na tela do site
### 1. O que fizemos
- Entrega 5 publicada: PR #259 mesclado (`352e372`), migration 088 aplicada antes do merge, função `garmin` versão 36 publicada pelo workflow e conferida (código novo presente), deploy do Pages concluído.
- O dono não achou o "RAC guarda": o passo a passo só estava em `docs/atalhos-iphone.md`. Agora está também no site, em Lista → "📱 Siri e a nota do iPhone" (Atalho 4), junto dos outros atalhos. O guia pedia um "Tipo MIME" que o app Atalhos não oferece; passou a usar Nome + Extensão do Arquivo (a função já deduz o formato pela extensão). Versão 2026-12-12.2.
### 2. O que estamos fazendo
- PR, CI, merge e publicação desta correção.
### 3. O que vamos fazer
- Dono: montar o "RAC guarda" pelo passo a passo do site e validar com uma foto e um PDF; Fernanda: ativar os avisos em Segurança.

## 12/12/2026 (3) · Caixa de entrada: miniatura dos anexos
### 1. O que fizemos
- O dono montou o atalho "RAC guarda" no iPhone e confirmou: os arquivos subiram e foram salvos (validação real da Entrega 5 para o atalho). O passo a passo do site entrou no PR #260 (versão 2026-12-12.2).
- Pedido do dono: ver uma prévia do arquivo na Caixa de entrada antes de decidir. Cada cartão com anexo ganhou uma miniatura de 64 px: foto aparece como imagem (endereço temporário de 1 h do armazenamento privado, pedido uma vez e guardado; arquivo ainda na fila usa a cópia do aparelho); PDF e outros mostram um quadrado com a extensão; tocar abre o arquivo inteiro. Formato que o navegador não mostra (HEIC fora do Safari) cai no quadrado. `js/captura.js` (`cxMiniatura`), `css/rac.css` (`.cx-mini`). Teste novo em `tests/captura_tela.test.mjs` (Chromium, 440 × 956). Versão 2026-12-12.3.
### 2. O que estamos fazendo
- PR, CI e publicação.
### 3. O que vamos fazer
- Dono: conferir no iPhone a miniatura de uma foto e de um PDF na Caixa de entrada.

## 12/12/2026 (4) · RAC Mobile: Lotes 1 a 3 concluídos; Lote 4 já estava na main; migration 089
### 1. O que fizemos
- O dono deu os Lotes 1 a 3 do RAC Mobile como concluídos ("deram certo, não vimos falhas"); a validação no iPhone já estava registrada (PR #253).
- Uma implementação paralela do Lote 4 (rascunho antes da câmera) e do "Enviar ao RAC" pelos Atalhos foi descartada sem push: a main já tinha os dois (`js/rascunho.js`, PR #251; atalhos "RAC anota" e "RAC guarda", 085 e 088).
- Essa implementação tinha aplicado em produção a migration `085_captura_atalho_servico` (grants de tabela ao service_role). A 089 desfaz os grants, aplicada e conferida por leitura; `cap_atalho_arquivo` segue executável pelo service_role.

### 2. O que estamos fazendo
- Nada pendente deste assunto.

### 3. O que vamos fazer
- Próxima entrega sugerida: tela de Finanças.

## 12/12/2026 (5) · Finanças: tela das contas da casa
### 1. O que fizemos
- PR #262 mesclado com o CI verde (migration 089 e a entrada (4) do histórico).
- Nova rota `#financas` (só do dono), versão 2026-12-12.4. Mostra o mês com ‹ ›, os indicadores (contas do mês, pago, em aberto e um atalho para as compras na Central), a lista com Paguei e Desfazer e o cadastro (encerrar ou apagar).
- Regras puras `NUCLEO.ct*`, com os dados na chave `contas` da `pessoal` (sem migration).
- Os vencimentos entram na Agenda (`ctAgenda`), e por ela no RAC Hoje e nos Sinais. No resumo da manhã entram pela mesma regra no servidor (`garmin/contas.ts`, na `agendaServidor`).
- Testes em `tests/financas.test.mjs`: núcleo; paridade entre o núcleo e o servidor; ligações; Chromium como dono (Paguei com erro no campo, cadastro, encerrar); iPhone 440 × 956 no tema escuro (sem rolagem lateral, nada cortado, botões de 44 px); a casa sem acesso.
- Capturas conferidas a 440 px (claro e escuro) e a 1280 px.

### 2. O que estamos fazendo
- PR, CI, merge, publicação da função `garmin` pelo workflow e conferência do site servido.

### 3. O que vamos fazer
- Validação do dono no iPhone. Depois, se ele quiser: anexar a fatura e o comprovante, consumo com alerta e um gráfico das contas pagas por mês.

## 12/12/2026 (6) · Remédios em casa
### 1. O que fizemos
- Confirmado em produção o lote de Finanças (PR #263 mesclado com o CI verde): função `garmin` na versão 37 com `contasAgenda`, e o site servindo a versão 2026-12-12.4 com `js/financas.js`.
- Decisão do dono (D-02, medicamentos): a Fernanda **vê e cadastra** remédios (resposta "3").
- Nova rota `#remedios` (dono e casa), versão 2026-12-12.5. Tem os indicadores (em casa, vencidos, vencem em 30 dias), filtros por pessoa e Vencendo, a lista com selo de validade e a foto da caixa. O cadastro e a edição mostram o erro no campo e têm Acabou, Descartei, Voltou para casa e Apagar.
- Migration `090_medicamentos.sql`: tabela da casa (`dono_da_casa()`), RLS "casa" com a trava "mfa", nada para anon, o servidor só lê, catálogo da auditoria e backup (`SEG_TABELAS`).
- Avisos de validade (30 dias):
  - na Agenda e no RAC Hoje (`medAgenda`);
  - nos Sinais (tipo novo `casa.remedio_vence`);
  - no resumo da manhã do dono e da Fernanda (`garmin/remedios.ts`, com a marca casa, abrindo `./#remedios`).
- Testes em `tests/remedios.test.mjs`:
  - núcleo, SQL, servidor e ligações;
  - Chromium como dono e como casa (cadastrar com erro no campo, Descartei);
  - iPhone 440 × 956 no tema escuro com o formulário aberto.
- Rotas, segurança e banco atualizados (43 rotas, a casa com Remédios, a última migration é a 090).
- Pedido do dono no mesmo dia: renomear o item vendo a nota. Notas › Editar ganhou "Nome do produto" (renomeia o produto ligado, vale para todas as compras dele; a descrição da nota fiscal não muda) e a nota mostra o nome do produto com o texto original embaixo (`NUCLEO.mkNomeEdicao`, `docs/mercado-classificacao.md`).

### 2. O que estamos fazendo
- A 090 foi aplicada em produção e conferida por leitura (RLS, políticas casa e mfa, nada para anon, service_role só lê, catálogo). Falta: PR, CI, merge, publicação da função `garmin` e conferência do site servido.

### 3. O que vamos fazer
- Validação do dono e da Fernanda no iPhone. Se pedirem depois: dose e horários, receitas e um atalho a partir das páginas da Olivia e do Eddie.

## 13/12/2026 · Minhas Finanças
### 1. O que fizemos
- Pedido do dono: implementação completa de **Minhas Finanças** (`#minhas-financas`), só dele e independente das outras áreas. A decisão de 11/12/2026 que adiava a Central Financeira fica superada (`19-registro-de-decisoes.md`, seção 21).
- Pesquisa de provedores nas fontes oficiais:
  - escolhido **Pluggy pelo Meu Pluggy** (gratuito para uso pessoal, até 5 conexões);
  - Belvo descartada (exclui uso pessoal, R$ 1.500/mês, sem Neon);
  - **Brasilcard sem Open Finance de dados** (só APIs de pagamento no Diretório): fica por importação OFX/CSV e cadastro manual.
  - Matriz em `docs/minhas-financas.md`.
- **Migration 091 aplicada em produção** e conferida por leitura:
  - 15 tabelas `mf_*` com RLS, 15 "so o dono" e 15 "mfa";
  - 0 grants a anon e service_role; catálogo com 15 linhas.
  - Fernanda testada no banco real (transação desfeita): 0 linhas e gravação negada; anon e service_role negados.
- **Função `minhas-financas` publicada** (versão 1, `verify_jwt`):
  - adaptador Pluggy atrás da interface `Provedor`;
  - sincronização idempotente, uma por vez e com intervalo mínimo.
  - Conferida de fora: sem token 401, só com a chave pública 401 `sem_login`, GET 405.
  - Os Secrets da Pluggy **não** estão configurados, portanto nenhuma conexão real existe nem foi validada.
- Site (versão 2026-12-13.1):
  - `js/minhas-financas.js` com 8 abas (Visão geral, Contas, Cartões, Movimentações, Planejamento, Compromissos com calendário, Relatórios, Instituições), formulários, importação OFX/CSV e todos os estados;
  - regras puras `NUCLEO.mf*` (centavos inteiros);
  - estilos `.mfi-*` só com tokens.
- Testes:
  - `minhas_financas.test.mjs` (núcleo, independência, não-vazamento, Chromium como dono e como Fernanda, 440 × 956 claro e escuro, 1280 × 800);
  - `minhas_financas_servidor.test.mjs` (serviço da função);
  - `minhas_financas_banco.test.mjs` (PGlite);
  - ajustes em rotas, segurança, catálogo e banco.
- Capturas a 440 px conferidas nos dois temas. Correção feita: o valor das entradas usava a cor de fundo e ficava quase invisível no escuro.

- **PR #265** com o CI completo verde no último commit. A única falha no caminho foi um teste do RAC Knowledge: um registro novo tirava um procedimento da lista de relacionados. Foi corrigida antes do merge.
- **PR #265 mesclado por squash** (`36d7eb4`). Na `main`, "Testes", "Varredura de segredos" e "pages build and deployment" ficaram verdes.
- **Site conferido no ar:** `sw.js` com `VERSAO = "2026-12-13.1"`, `js/minhas-financas.js` servido inteiro, a rota presente em `rotas.js` e a função `minhas-financas` versão 1 ativa.

- **Credenciais da Pluggy testadas** depois que o dono configurou os Secrets: `POST /auth` respondeu 200 e o conector MeuPluggy (id 200) está visível. O teste usou a função `mf-diagnostico`, de uso único, protegida por um código aleatório e com resposta só de códigos; depois dele, ela foi desativada (responde 410). Nenhuma instituição conectada ainda.
- **Versão 2026-12-13.2:** o botão "Verificar integração", que o `docs/minhas-financas.md` já citava e não existia, entrou em Instituições. Ele chama a operação `verificar` e mostra o aceite ou a recusa do provedor. Tem teste no Chromium para o aceite e para a recusa.

- **Primeira conexão real** (o dono conectou as cinco instituições pelo Meu Pluggy). Conferido no banco: 5 conexões ativas, cada uma com 1 conta com saldo, 1 cartão com limite e de 7 a 12 faturas fechadas. São 1.318 lançamentos de 12 meses, sem valor inválido, e as compras de cartão vieram ligadas às faturas.
- **Ajustes da primeira conexão** (versão 2026-12-13.3; função `minhas-financas` versão 4):
  - "Informar fechamento" no cartão sincronizado: o Open Finance não traz o dia, e sem ele a fatura do ciclo atual não aparecia;
  - natureza pelo Open Finance quando não há par: "Same person transfer" é transferência e "Credit card payment" é pagamento de fatura;
  - "Gambling" passa a lazer e as tarifas e encargos a impostos, com 79 lançamentos antigos recategorizados (só os que o dono não mudou à mão);
  - matriz com faturas e limites confirmados.
- **Versões 2 e 3 da função:** apareceram publicadas fora desta sessão, sem mudança no repositório, e foram elas que registraram as conexões. A versão 4 publicada agora é o código do repositório.

### 2. O que estamos fazendo
- Nada em andamento do lado do código. Falta só o que depende do dono, na parte 3.

### 3. O que vamos fazer
- O dono:
  - informa o dia de fechamento de cada cartão em Minhas Finanças → Cartões;
  - valida no iPhone.
- Restauração do backup para as tabelas `mf_*` (hoje só vão no backup baixado).

## 14/12/2026 · Veículos e abastecimento

### 1. O que fizemos
- **Auditoria** de Abastecimento e Veículos (Fase 1, sem Radar de Preços nem marketplaces) e **decisões do dono** numa sessão de perguntas: obrigatórios veículo, data, combustível, litros e total; km, tanque e fotos opcionais; preço calculado sem gravar; consumo menos restritivo; repetido por km bloqueia e por valor pergunta; IA real para dono e Fernanda; C3 fora; DS-5 só para Veículos (`19-registro-de-decisoes.md`, seção 22).
- **Lote implementado na branch `claude/amazing-maxwell-lm4blh`:**
  - núcleo: `abPrecoCalc`, `abTopo`, `abMesAnt`, `abKmVizinhos`, `iaAcaoReal`; âncora do consumo = tanque cheio com km; duplicidade forte e fraca; combustível obrigatório no novo;
  - frota: C3 removido de `FAM`; Resumo, Biblioteca, Sistema e o "+" leem os veículos de `FAM`; a pendência "sem km" saiu do Sistema;
  - tela no Design System: cartão Combustível (gasto do mês × anterior, último, consumo com base, preço médio, gráfico de 12 meses), formulário novo (campo único de fotos, Mais detalhes, Apagar, Salvar mesmo assim), histórico com "sem km" e Informar km; botão ⛽ Abastecer e atalho ⛽ Abastecimento no "+" para os dois papéis;
  - IA: contrato com hora e gasolina aditivada; sem modo demonstrativo e sem o colar do Claude; botão só com leitura real; migration `092_ia_abastecimento_real.sql` (com reversão) e workflow `rac-ia-publicar.yml`;
  - correção transversal pequena: o rótulo do indicador em destaque (`rac-kpi--destaque`) perdia o contraste no tema RAC Tech;
  - versão do site `2026-12-14.1`.
- **Testes:** `veiculos`, `ia`, `estrutura`, `navegador` (fluxo novo inteiro a 375 px, inclusive a IA real da Fernanda só preenchendo), `mobile_rascunho` e `rac_tech` passando; suíte completa registrada no PR.
- **Validação visual** no Chromium a 440 × 956, dono e Fernanda, claro e escuro: sem rolagem lateral, sem texto cortado, alvos de 44 px, texto ≥ 12 px, sem erro no console.

- **PR #270** com o CI completo verde no último commit (`ea52130`). As falhas no caminho eram testes que guardavam o estado antigo e foram atualizados antes do merge:
  - a última migration (091);
  - a versão `2026-12-13.3`;
  - o C3 na frota;
  - as ações de Veículos;
  - um registro do RAC Knowledge que tirava um procedimento do topo da busca.
- **Suíte completa local verde:** grupo 1 com 3.213 testes e 0 falhas; grupo 2 com 73 de 73.
- **PR #270 mesclado por squash** (`85f4b4d`). Na `main`, "pages build and deployment" ficou verde.
- **Site conferido no ar:** `sw.js` com `VERSAO = "2026-12-14.1"` e `js/familia.js` servido com `veicTopo`, `abInformarKm` e `veicIaReal`.
- **`rac-ia` versão 31**, publicada pelo workflow `rac-ia-publicar.yml` (CLI 3.6.0, testes antes). Conferida: ativa, `verify_jwt` desligado e os 9 arquivos iguais aos da `main`.
- **092 aplicada** (`apply_migration`, `092_ia_abastecimento_real` na lista de produção). Conferida em `ia_config`: modo REAL, limite R$ 50 e a ação uma vez em cada lista (`acoes_reais`, `acoes_casa` e `acoes_reais_casa`).

- **PR #271** (documentação do estado conferido) com CI verde e mesclado (`28fbec1`).
- **Teste do dono no iPhone:** a leitura com foto real funcionou (preencheu litros, total, preço, hora e posto; mostrou a data diferente com "Usar os valores da foto"). Achado: Data invadia Combustível e Hora invadia Posto (data e hora nativas do Safari ignoram a largura da coluna). Correção no Design System (`css/rac.css`, data e hora sem a aparência nativa), teste em `tests/veiculos.test.mjs`, versão `2026-12-14.2`; Chromium a 440 × 956, claro e escuro: campos dentro da coluna e sem invadir o vizinho.

- **PR #272** com CI verde e mesclado (`6e1a87d`); site conferido no ar com `VERSAO = "2026-12-14.2"` e a regra de data e hora no `css/rac.css` servido. **O dono conferiu no iPhone: Data e Hora cada um na sua coluna.**

### 2. O que estamos fazendo
- Nada em andamento: lote de Veículos e abastecimento concluído e validado pelo dono no iPhone.

### 3. O que vamos fazer
- Próximos passos de Veículos seguem em `docs/veiculos.md` (Manutenção).

## 14/12/2026 · Radar de Preços, Entrega 1

### 1. O que fizemos
- **Auditoria técnica do Radar** (só leitura) e **decisões do dono** numa sessão de perguntas (Grill Me): evoluir o Radar existente em 3 entregas; registro em `19-registro-de-decisoes.md` (seção 23) e em `docs/radar.md` ("Entrega 1").
- **Lote implementado na branch `claude/sleepy-wozniak-31x472`:**
  - núcleo: `rdiResumo`, `rdiIdentificar`, `rdiPrioridade`, `rdiAcabando`, `rdiEfetiva`, `rdiAlvoSugerido`, `rdiPagouMais`, `rdiPlano`, `rdiLista`, `rdiHoje`, `rdiValidar`; calibrado com as 299 compras reais (13 alta, 43 normal, 243 baixa; 28% "a conferir", então sem IA);
  - módulo `#radar` (`js/radar-precos.js`, dono e casa) com Hoje · Produtos · Alertas · Ajustes e a ficha do produto; `RACmercado.linhasCentral()` como única leitura da Central; nada grava compra;
  - migration `093_radar_entrega1.sql` (colunas de prioridade, preço-alvo e identificação; `radar_origens`, `radar_relacoes`), no backup e no catálogo;
  - teste técnico das 7 lojas: `scripts/radar_sondar_sites.mjs` + workflow `radar-sondar-sites.yml` (robots.txt, sem login, sem contorno);
  - versão do site `2026-12-14.3`.
- **093 aplicada em produção** (`apply_migration`, `20261214233404 093_radar_entrega1`) e conferida por leitura: 14 colunas, RLS, "casa" + "mfa" restritiva, sem anon, `service_role` só lê `radar_origens`, catálogo; os 4 produtos antigos preservados.
- **Erro achado pelo teste antes da produção:** a regra "valor e unidade da medida juntos" deixava passar valor sem unidade (CHECK com nulo passa); corrigida e registrada no RAC Knowledge (`erro/check-com-nulo-passa`).
- **Testes:** `radar_entrega1` (núcleo, 093 no PGlite, rota, desacoplamento, tela a 440 × 956 de dono e Fernanda nos dois temas, sondagem); testes que guardavam o estado antigo atualizados (versão, menu com 39 rotas, páginas da Fernanda com o Radar).
- **Validação visual** no Chromium a 440 × 956, claro e escuro: sem rolagem lateral nem erro no console; corrigidas as abas que quebravam em duas linhas, a aba atual sem destaque no tema RAC Tech e o valor em destaque com cor de alerta.

### 2. O que estamos fazendo
- **PR #274** com o CI completo verde (`372c04a`); **teste técnico das lojas rodado no GitHub:** Sam's Club e Atacadão leem preço (API pública VTEX, com EAN); Carrefour com desafio anti-robô; Pão de Açúcar, Confiança, Assaí e Chicarolli sem fonte por enquanto. **PR #274 mesclado por squash** (`bd88e2b`); "pages build and deployment" verde; **site conferido no ar:** `sw.js` e `js/app.js` com `2026-12-14.3`, `js/radar-precos.js` servido, rota `radar` em `js/rotas.js`, `<section id="radar">` no `index.html` e `rdiPlano` no `nucleo.js`. Falta só a validação do dono no iPhone.

### 3. O que vamos fazer
- Entrega 2: coleta nas lojas aprovadas, comparação por medida e embalagem, push (Urgente e preço-alvo) e religar o cron.
- Entrega 3: SerpApi, prova de conceito do Mercado Livre (depois que o dono criar o aplicativo) e a lista da semana por mercado.

## 15/12/2026 · Radar de Preços, Entrega 3

### 1. O que fizemos
- **Lista da semana por mercado** em Hoje (`rdiSemana` no núcleo; `rpzCartaoSemana`): produtos perto da recompra agrupados no mercado mais barato que o último preço pago (ofertas dos últimos 14 dias), com a economia estimada por mercado; o resto fica no local de costume. Só leitura.
- **Busca geral (SerpApi) sob demanda** na ficha do produto ("Outras lojas da internet", `rpzCartaoBusca`), reaproveitando a aba Descobrir do Radar clássico; só o dono busca; a rotina automática segue desligada.
- **Ajustes** lista o Google Shopping (SerpApi) e o Mercado Livre (aguardando o aplicativo do dono). Versão do site `2026-12-15.3`.
- **Testes:** `radar_entrega2` com o caso da lista da semana (agrupamento, economia, conferência, vazio) e a tela a 440 × 956 (dono no claro, Fernanda no escuro), sem rolagem lateral.

- **Publicado e conferido:** PR #279 (CI verde, squash `fec3d2c`); site no ar com `2026-12-15.3` (`sw.js`, `index.html`, `radar-precos.js` e `nucleo.js` servidos com a lista da semana e a busca). Sem migration e sem mudança na função.

### 2. O que estamos fazendo
- A busca SerpApi pela ficha não foi executada pelo agente em produção: o teste real depende do dono logado. A lista da semana só mostra mercado quando houver oferta recente mais barata que o último preço pago.

- **Ajuste pedido pelo dono (indicadores de Hoje clicáveis):** "Pagou mais caro que o normal" e "Perto da recompra" abrem Produtos com o filtro de mesmo nome e a lista completa; os cartões de Hoje ganham "Ver todos (N)"; seta nos indicadores que abrem lista. Versão `2026-12-15.4`; teste de tela cobre o clique.
- **Ajuste pedido pelo dono (busca desalinhada):** os cartões da busca no Google Shopping apareciam sem estilo no Radar novo, porque o CSS do Radar clássico só valia dentro da Central (`#mercado`). Os 94 seletores ganharam o par em `#radar-view`. O teste de tela passou a ter anúncios simulados e confere o estilo (falha com o arquivo antigo, passa com a correção). Versão `2026-12-15.5`.
- **Página pública do Radar para o cadastro do aplicativo do Mercado Livre:** `radar-precos.html` (estática, sem script, só dados fictícios, capturas em `demo/`), no mesmo modelo da `privacidade.html`. Versão `2026-12-15.6`.

### 3. O que vamos fazer
- Prova de conceito do Mercado Livre quando o dono criar o aplicativo e guardar as credenciais nos Secrets da função.

## 15/12/2026 · Radar de Preços, Entrega 2

### 1. O que fizemos
- **Confiança investigado** (o dono informou que a loja online é o próprio `www.confianca.com.br`): Oracle Commerce, busca proibida no `robots.txt`, sitemap vazio, nenhum link de produto e a lista pública do catálogo respondeu 400. Fica **sem fonte**, com o histórico das notas; o CEP não foi enviado em nenhum teste (PR #276).
- **Entrega 2 implementada na branch `claude/sleepy-wozniak-31x472`:**
  - função `radar`: `catalogo.ts` (lojas aprovadas, frequência pela prioridade, busca, casamento só por regras, preço por kg, decisão do aviso, silêncio 22h–7h) e `consulta.ts` (rodada que grava loja, oferta, preço e alerta e manda o push na hora; resumo das 8h); `lerJson` em `ssrf.ts`; a rotina chama o catálogo e aceita `{tipo:"resumo"}`; o aviso antigo ignora as lojas de catálogo;
  - migration `094_radar_entrega2.sql`: `radar_alertas` (só o servidor escreve; casa só lê; "mfa"), grants mínimos do servidor, crons `radar-rotina` a cada 3 horas e `radar-resumo` às 8h;
  - tela: "Abaixo do que você pagou" em Hoje, "Ofertas nas lojas" na ficha (É este produto / Não é / Abrir na loja), histórico de Alertas e lojas consultadas em Ajustes; núcleo `rdiOfertas`, `rdiAbaixo`, `rdiTextoAlerta`;
  - publicação manual da função: workflow `radar-publicar.yml`; Monitor com o novo horário do Radar; versão do site `2026-12-15.1`.
- **Testes:** `radar_entrega2` (catálogo, rodada com banco falso, travas do `lerJson`, 094 no PGlite com os grants de produção, tela a 440 × 956 de dono no claro e Fernanda no escuro, workflow), `monitor` atualizado.

- **Publicado e conferido:** PR #276 (CI verde, squash `d6703bd`); **094 aplicada** e conferida por leitura (políticas "casa" só leitura e "mfa", grants, crons `radar-rotina` `20 */3 * * *` e `radar-resumo` `3 11 * * *` com o segredo do Vault, catálogo); função `radar` **versão 23 ativa** pelo `radar-publicar.yml` (CLI 3.6.0); site no ar com `2026-12-15.1`. O Monitor passou a usar a regra de 13 h da view para o Radar (a tela divergia com o cron a cada 3 h).
- **1ª rodada real (09:49 UTC):** Atacadão leu 55 anúncios e gravou 4 preços; Sam's Club leu 65 e gravou 7; sem falhas. A leitura dos dados mostrou três erros, corrigidos no PR #277: (1) preço por kg dividido pelo multiplicador da loja (limão a R$ 79/kg em vez de R$ 7,90); (2) a API pública devolve só o preço padrão do site, mesmo com a região do CEP, então a função deixou de ler o CEP (`095_radar_sem_cep.sql`) e a tela avisa; (3) mussarela fatiada casada com peça de 4 kg (regra de forma do produto). Nos dados: 5 preços corrigidos por linha de correção (`corrige_id`; o histórico só aceita acréscimo), a oferta da peça recusada e o alerta falso apagado; o alerta legítimo da manteiga (R$ 9,50 contra R$ 11,59 pagos) ficou. Nenhum push saiu (as ofertas eram "prováveis"). A tela passou a ignorar observações corrigidas.

- **Correções publicadas e conferidas:** PR #277 (CI verde, squash `3249c99`); **095 aplicada** (o servidor não lê mais o CEP: `has_column_privilege` = false); função `radar` **versão 24 ativa**; site no ar com `2026-12-15.2`.
- **2ª rodada real (10:13 UTC), conferida:** Atacadão leu 86 anúncios e gravou 7 preços; Sam's Club leu 78 e gravou 8; 15 produtos consultados, sem erro, 2 alertas só na tela (cebola R$ 8,99/kg contra R$ 12,98 pagos; fórmula infantil 800 g) e nenhum push (ofertas "prováveis"). Preços por kg plausíveis (cebola R$ 8,99, pão francês R$ 16,90, presunto R$ 35,90). O resumo das 8h respondeu "nada novo para o resumo".

### 2. O que estamos fazendo
- A Entrega 2 está no ar; os crons `radar-rotina` (a cada 3 h) e `radar-resumo` (8h) seguem sozinhos. Limitação conhecida: a marca não é exigida no casamento por nome (ex.: pão de queijo de outra marca pode virar "provável"); por isso o push só sai para oferta confirmada pelo dono ou por EAN.

### 3. O que vamos fazer
- Entrega 3: SerpApi, prova de conceito do Mercado Livre (depois que o dono criar o aplicativo) e a lista da semana por mercado.

## 15/12/2026 · Central de Compras: fila de possíveis repetidos

### 1. O que fizemos
- **Pedido do dono:** juntar produtos iguais com nomes diferentes dava trabalho (marcar, subir até "Juntar selecionados", voltar), com mais de 300 produtos. Decisões numa sessão de perguntas, todas pela recomendação: fila de revisão + barra fixa, nome mais completo, categoria que não é "Outros", confirmação antes de juntar, dono e casa, "talvez" para tamanho em um só nome e erro de digitação, "Não são iguais" lembrado na conta, pedidos online na mesma fila.
- **Núcleo:** `ccrTokens`, `ccrComparar`, `ccrParecidos`, `ccrParChave`, `ccrNomeFinal`, `ccrCategoriaFinal`, `cmDistintos`, `cmDistinguir`, `cmJuntarVarios` (substituem `ccrNomeChave`/`ccrSugerirJuntar`, que só achavam nome idêntico: zero pares na base real). Na base real (316 produtos): 6 pares prováveis e 17 "talvez", nenhum de tamanho ou variante diferente, em menos de 0,1 s.
- **Tela (aba Produtos):** fila "Possíveis repetidos" com selo e motivo, confirmação com nome e categoria editáveis, barra fixa "N selecionados · Limpar · Juntar" (notas e pedidos online), quadro "Pedidos online juntados" para separar, aviso flutuante. Sem migration (a chave `mercado-equivalencias` já é da casa). Versão do site `2026-12-15.7`.
- **Testes:** novo `repetidos.test.mjs` (pares reais certos, talvez e nunca; ordem; dispensados; nome e categoria finais; `cmJuntarVarios`); `central_mercado_tela` com a fila, a confirmação e a barra; o caso antigo de `central_resumo` foi levado para o novo teste. Chromium a 440 × 956 (dono claro e escuro, Fernanda) e 1440: sem rolagem lateral, sem texto cortado, botões de 44 px, barra acima da barra inferior e dos botões flutuantes.

- **Publicado e conferido:** PR #283 (CI completo verde: Grupos 1 e 2, Gitleaks; squash `0ce2f03`); o site no ar serve `2026-12-15.7` em `sw.js`, `js/app.js` e `index.html`, com `ccrParecidos` no `nucleo.js`, a fila no `mercado.js` e a barra em `css/rac.css`. Sem banco nem função.

### 2. O que estamos fazendo
- Nada pendente do lote no ambiente técnico.

### 3. O que vamos fazer
- Conferência do dono no iPhone com a base real (os 23 pares da fila).

## 16/12/2026 · Radar de Preços, Entrega 4

### 1. O que fizemos
- **Leitura de produção (16/12):** 16 rodadas em 24 h, sem erro, 64 preços novos; 103 ofertas ativas (101 prováveis, 1 confirmada, 1 recusada); 31 alertas e nenhum push (só oferta confirmada vai para o celular); 2 buscas SerpApi no mês.
- **Fila "Confirmar ofertas"** (`#radar/confirmar`, `rpzConfirmar`; núcleo `rdiFilaConfirmar` e `rdiTituloDoLink`): uma oferta por vez, seu produto × anúncio, É este / Não é / Pular e Desfazer; aviso de entrada na aba Hoje. Versão `2026-12-16.1`.
- **Testes:** núcleo (título do link, quem entra na fila e a ordem) e tela 440 × 956 (dono no claro, Fernanda no escuro) com o fluxo completo; captura também a 1280 px.

- **Publicado e conferido:** PR #284 (conflito com o PR #283 resolvido por merge da main; CI completo verde: Grupos 1 e 2, Gitleaks; squash `0b4334c`); o site no ar serve `2026-12-16.1` em `sw.js`, `js/app.js` e `index.html`, com `rpzConfirmar` em `js/radar-precos.js` e `rdiFilaConfirmar` (junto de `ccrParecidos` da Central) no `nucleo.js`.

### 2. O que estamos fazendo
- O efeito real depende de o dono ou a Fernanda confirmarem as ofertas.

### 3. O que vamos fazer
- Mercado Livre: aplicativo "RAC Radar de Preços" em revisão no portal (criado em 15/12/2026; redirect `https://raynercarvalho.com.br/`). Quando aprovado e com as credenciais nos Secrets, um teste único de leitura de anúncio e de busca decide se o Mercado Livre entra (há relatos atuais de 403 para aplicativos que não vendem).

## 17/12/2026 · Inbox: imagens dos e-mails carregam sempre

### 1. O que fizemos
- **Pedido do dono:** todo e-mail já deve abrir com as imagens, sem tocar em "Mostrar imagens".
- **Site (`js/inbox.js`):** `inboxCorpoHtml` monta a moldura sempre com as imagens liberadas (`NUCLEO.inbHtmlDocumento(html,true)`); o botão "Mostrar imagens", o aviso "Imagens da internet bloqueadas" e o estado `INBX.imagens` saíram. Scripts, formulários e o resto do isolamento do Lote 12 não mudaram. Versão `2026-12-17.1`.
- **Testes:** `inbox_lote` (moldura já com `img-src data: https: http:`, sem o botão), versões nos testes de versão; módulo Inbox + estrutura: 441 aprovados, 0 falhas. Chromium (`validacao_visual_inbox.mjs`) a 440 × 956 e 1440, claro e escuro: imagens pedidas sozinhas, nenhum script do e-mail roda, sem rolagem lateral.
- **Correção (relato do dono no iPhone):** alguns e-mails (Mercado Livre) abriam só pela metade: a moldura ficava presa nos 240 px do CSS porque a altura só era medida no `load`, que espera todas as imagens. Agora `inboxMolduraAltura` mede sem esperar (texto pronto, cada imagem, `ResizeObserver`, tempos até 12 s) e o documento da moldura força `height:auto` no `html`/`body`. Reproduzido no Chromium antes (4 de 4 falhas, 240 px) e aprovado depois (1263 a 1318 px); e-mail com `height:100%` + `overflow:hidden` medido certo (3030 px). Testes: 520 aprovados, 0 falhas.
- **Documentação:** `docs/inbox.md` (Lote 12), `19-registro-de-decisoes.md`, RAC Knowledge (novo `erro/inbox-moldura-do-email-presa-em-240px`, nova `decisao/inbox-imagens-dos-e-mails-carregam-sempre`, a do Lote 12 marcada como substituída).

- **Publicado e conferido:** PR #285 (CI completo verde: Grupos 1 e 2, Gitleaks; squash `8118abd`); o site no ar serve `2026-12-17.1` em `sw.js`, `js/app.js` e `index.html`, com `inboxMolduraAltura` no `js/inbox.js` e `inbHtmlAltura` no `nucleo.js`. Sem banco nem função.

### 2. O que estamos fazendo
- Nada pendente do lote no ambiente técnico.

### 3. O que vamos fazer
- Conferência do dono no iPhone com e-mails reais (o do Mercado Livre que abria pela metade).


## 17/12/2026 · Ajustes, Etapa A: Central de Notificações

### 1. O que fizemos
- **Pedido do dono:** tornar o site gerenciável sem pedir código. Sessão de perguntas e decisões: página única **Sistema → Ajustes** com abas (Notificações e Histórico agora; Menu, Módulos e Barra do celular na Etapa B; Pedidos ao RAC depois); e-mail como canal "não disponível"; sem horário de silêncio; **a Fernanda nunca recebe notificação**.
- **Banco (`096_central_notificacoes.sql`):** carteiro `notif_destinos` (preferência geral → categoria → tipo, casa bloqueada, registro no histórico sem conteúdo de e-mail, aparelhos só se o push vale), `notif_permitido`, `notif_entregue`, tabela `notif_registro` (90 dias, só o dono, trava mfa, no catálogo da auditoria); limpeza da casa (inscrições, `resumos-casa`, política "casa sem push").
- **Funções:** `garmin` (resumos por seção conforme a Central, alertas de preço, teste; sem resumo da casa), `radar`, `rac-newsletter`, `rac-inbox` e `monitor-alerta` pedem os aparelhos ao carteiro; nenhuma lê mais `push_inscricoes` direto (teste).
- **Site:** `js/ajustes.js` (Central e Histórico), sino no cabeçalho com contagem de não lidos, `NUCLEO.ntf*`, Sistema aponta para a Central, Segurança da casa sem painel de notificações. Versão `2026-12-17.2`.
- **Testes:** `notificacoes.test.mjs` (17: catálogo site × banco, carteiro no PGlite, funções, tela no Chromium dono/casa e iPhone 440 × 956 escuro) e os antigos ajustados (`radar_lote3`, `inbox_automatico`, `monitor_alerta`, `assistente_captura`, `remedios`, `areas_consumo`): 122 aprovados nos módulos tocados. Capturas no Chromium (440 × 956 escuro, 1440 claro) conferidas.
- **Documentação:** `docs/notificacoes.md`, `docs/mapa.md`, `19-registro-de-decisoes.md` (seção 28), Documento 26 (Entrega 5 substituída), RAC Knowledge (decisões `central-de-notificacoes-carteiro-unico` e `fernanda-sem-notificacoes`; a da Entrega 5 marcada como substituída).

### 2. O que estamos fazendo
- **Publicado e conferido (18/12, madrugada):** 096 aplicada e conferida por leitura; PR #286 mesclado com CI verde (`4edc937`); funções publicadas pelos workflows da `main` (garmin v41, radar v25, rac-inbox v36, rac-newsletter v19, monitor-alerta v9); site servindo `2026-12-17.2`; primeiro aviso real no histórico (resumo da noite, 18/12 00:20 UTC, entregue em 1 aparelho).

### 3. O que vamos fazer
- Etapa B: menu lateral personalizável, módulos (ligar, pausar, ocultar) e barra do celular, em Ajustes.
- Depois: Pedidos ao RAC (fila de pedidos de mudança dentro do site).

## 18/12/2026 · Ajustes, Etapa B: Menu, Módulos e Barra do celular

### 1. O que fizemos
- **Menu (`#ajustes/menu`):** arrastar com mouse e dedo (e setas do teclado), mover entre grupos, grupos próprios (criar, renomear, ordenar, apagar), ocultar e mostrar, grupo aberto ou fechado ao entrar, prévia ao vivo no menu lateral, Salvar, Cancelar e Restaurar original; sair sem salvar desfaz a prévia. Guardado em `pessoal.menu`.
- **Módulos (`#ajustes/modulos`):** pausar e retomar (sai do menu e da barra; a página abre pela Busca e por links, com aviso e botão para retomar). Vagas segue pausada por padrão e agora se retoma pelo site. Guardado em `pessoal.modulos`.
- **Barra do celular (`#ajustes/barra`):** os 4 atalhos escolhidos, prévia, e o + volta a flutuar quando o Capturar sai da barra. Guardado em `pessoal.barra`.
- **Busca:** acha as páginas do RAC pelo nome (provedor `js/prov-paginas.js`), inclusive ocultas e pausadas.
- **Fernanda:** menu, barra e permissões sem mudança nenhuma (teste no Chromium). Sem migration. Versão `2026-12-18.1`.
- **Testes:** `ajustes_menu.test.mjs` (13) e os arquivos ligados (rotas, design_system, central, inbox_barra, captura_contextual, menu_lateral, mobile, busca, timeline, notificações): verdes localmente. Visual conferido por captura no iPhone 440 × 956, escuro.
- **Documentação:** `docs/ajustes.md`, `docs/mapa.md`, `19-registro-de-decisoes.md` (seção 29), RAC Knowledge.

### 2. O que estamos fazendo
- **Publicado e conferido (18/12):** PR #287 com os 6 jobs do CI verdes, mesclado (`16d151a`); GitHub Pages publicou e o site serve `2026-12-18.1` (sw.js, app.js com `prov-paginas` e `rotasAjustesAplicar`, `js/ajustes.js` com as abas novas, `js/prov-paginas.js`). Validação no iPhone real fica com o dono.

### 3. O que vamos fazer
- Pedidos ao RAC (fila de pedidos de mudança dentro do site).
- Depois: escolher os cartões do Início e do RAC Hoje pelos Ajustes.

## 18/12/2026 · Ajustes: Pedidos ao RAC

### 1. O que fizemos
- **Pedidos (`#ajustes/pedidos`, só o dono):** escrever um pedido de mudança (texto, tipo, página de origem já escolhida, urgente), editar ou cancelar enquanto está na fila, ver a resposta e o link da mudança no GitHub, pedir de novo e apagar; aviso de pedido respondido. A Fernanda não tem a aba e o banco recusa pedido dela.
- **Banco:** migration `097_pedidos_rac.sql` (tabela `pedidos_rac`, RLS, trava de MFA, catálogo da auditoria, backup do site; gatilho que só deixa o agente responder). A fila fica no banco e não numa issue do GitHub, porque o repositório é público (`19`, seção 30).
- **Procedimento do agente** em `docs/pedidos.md` e referência no `CLAUDE.md`. Versão `2026-12-18.2`.
- **Testes:** `pedidos.test.mjs` (7: regras, SQL, PGlite com o ciclo inteiro, Chromium do dono, a casa, iPhone 440 × 956 claro e escuro) e os arquivos ligados (central, banco_lote3, seguranca, seguranca_catalogo, estrutura, design_system, rotas, nucleo, ajustes_menu, notificacoes, planejamento): verdes localmente.

### 2. O que estamos fazendo
- **097 aplicada em produção (18/12, `apply_migration` 20261218115032) e conferida por leitura:** RLS, políticas "so o dono" e "mfa", anon sem acesso, colunas do site, catálogo e gatilho.
- **Publicado e conferido (18/12):** PR #288 com os 6 jobs do CI verdes, mesclado (`86b7bad`); GitHub Pages publicou e o site serve `2026-12-18.2` (sw.js, app.js, `js/ajustes.js` com `ajPedidos`, `nucleo.js` com `pedidos_rac`, `js/rotas.js` com `RAC_PAG_ANTERIOR`). Validação no iPhone real fica com o dono.

### 3. O que vamos fazer
- Depois: escolher os cartões do Início e do RAC Hoje pelos Ajustes.

## 18/12/2026 · Ajustes: Hoje e Início (cartões e tela de abertura)

### 1. O que fizemos
- **Aba Hoje e Início (`#ajustes/inicio`, só o dono):** tela de abertura (vale na hora; página pausada volta ao RAC Hoje); cartões do RAC Hoje (16) e do Início (12) com ordem (arrastar, teclado, subir/descer) e ocultar, Salvar, Cancelar e Restaurar original. Guardado em `pessoal.abertura` e `pessoal.cartoes`, sem migration.
- **RAC Hoje e Início seguem a lista:** a ordem de antes virou o padrão do catálogo; cartão oculto não é montado; com a Análise da IA oculta a automática não roda. Fernanda sem mudança. Versão `2026-12-18.3`.
- **Testes:** `ajustes_cartoes.test.mjs` (8) e `hoje.test.mjs` (123, com a ordem padrão pelo catálogo): verdes localmente. Visual por captura no iPhone 440 × 956 (claro e escuro) e no computador.

- **Publicado e conferido:** PR #289 com CI verde (6 verificações), merge `be523bb` na `main`; o site serve `2026-12-18.3` com `ajInicio`, `CRT_HOJE`, `HJ_LARGOS` e `rotasAberturaOpcoes`.

### 2. O que estamos fazendo
- Nada pendente desta etapa.

### 3. O que vamos fazer
- As etapas combinadas dos Ajustes estão completas (A, B, Pedidos e esta). Próximo passo a combinar com o dono.

## 18/12/2026 · Nota no RAC Hoje (a nota fixa saiu da Minha Casa)

### 1. O que fizemos
- **Cartão Nota no RAC Hoje (pedido do dono):** primeiro cartão, logo abaixo da faixa azul do tempo; título e texto editáveis no próprio cartão (Salvar/Cancelar), guardados em `pessoal["nota-hoje"]` (só do dono, sem migration). Entra no catálogo de Ajustes → Hoje e Início como "Nota" (pode ser movida ou oculta). Versão `2026-12-18.4`.
- **Testes:** `ajustes_cartoes.test.mjs` (9, com o novo teste da Nota no iPhone 440 × 956, claro e escuro), `hoje.test.mjs`, `timeline_tela.test.mjs` e `inbox_notificacao_abrir.test.mjs` verdes localmente. Visual por captura Chromium no iPhone 440 × 956.

- **Publicado e conferido:** PR #290 com CI verde (6 verificações), merge `1b0ebb2` na `main`; o site serve `2026-12-18.4` com `hjNotaPintar` e o cartão `nota` no catálogo.
- **Dados mudados e conferidos por leitura:** o texto da nota fixa foi para `pessoal["nota-hoje"]` (título "Memórias") e o widget saiu da página Minha Casa do dono (versão 15 da página, sem nenhum `nota.fixa`).

### 2. O que estamos fazendo
- Nada pendente desta etapa.

### 3. O que vamos fazer
- Conferência do dono no iPhone real.


## 18/12/2026 · Saúde: redesenho Lote 1 (limpeza e 4 abas)

### 1. O que fizemos
- **Entrevista com o dono (grill) e plano em 3 lotes aprovado:** menos repetição e nenhum alerta na Saúde, mais IA e mais uso do relógio (Garmin fēnix 6S Pro; objetivo principal: desempenho na musculação, depois sono, descanso e as caminhadas). Decisões em `docs/saude.md` ("As abas") e no RAC Knowledge.
- **Lote 1 implementado (`js/saude-hub.js`, `nucleo.js`, `css/rac.css`, `css/rac-tech.css`, `js/saude.js`):** 4 abas (Hoje, Sono e recuperação, Treinos, Evolução) e a engrenagem ⚙ dos Ajustes; endereços antigos continuam abrindo a área nova. Saíram a frase de prontidão do topo, a Recomendação do dia, os Sinais persistentes e todos os cartões de alerta, o selo duplicado de data (um selo só, que vira aviso discreto com mais de 24 h sem sincronizar), o "Origem: banco" e a meta de treinos repetida; subtítulos e origens dos quadros foram para o ⓘ; o aviso médico ficou só no rodapé; VO₂ máx, eficiência e idade do condicionamento só aparecem com dado. Novo: caminhadas do mesmo dia numa linha só na lista de treinos (`NUCLEO.sauAgruparCaminhadas`) e km de caminhada na semana (`NUCLEO.sauKmCaminhada`). Versão do site `2026-12-18.5`.
- **Testes:** `saude_tela`, `saude_regras` e `saude_recomendacao` reescritos para o novo desenho, mais os testes novos das funções do núcleo.

- **Publicado:** PR #292 com CI verde (6 verificações), squash `9168b00` na `main`; o workflow "pages build and deployment" desse commit terminou com sucesso. A versão servida pelo domínio não foi lida desta sessão (o domínio está fora da rede permitida da nuvem e o navegador do dono não estava conectado).

### 2. O que estamos fazendo
- Nada pendente do Lote 1 além da conferência do dono no iPhone.

### 3. O que vamos fazer
- Lote 2: séries de força por exercício guardadas a partir do .FIT, peso opcional no RAC, progressão por exercício, mapa de calor e km das caminhadas.
- Lote 3: IA (resumo das 6h30 com uma linha na notificação da manhã, análise de cada treino de força, perguntas livres com as últimas 10 guardadas; teto de US$ 5/mês).
- Conferência do dono no iPhone real. *(Feita: validado pelo dono no iPhone em 19/12/2026.)*

## 18/12/2026 · Saúde: dois ajustes pós-redesenho (versão 2026-12-18.6)

### 1. O que fizemos
- **Revisão com o dono (grill) das redundâncias da tela inicial da Saúde.** A maior parte já tinha saído no Lote 1 (PR #292): frase de prontidão do topo, selos "Último dado"/"Origem"/"Última atualização" juntos num só, Recomendação do dia e Sinais persistentes. Restaram dois pontos, feitos agora em `js/saude-hub.js`:
  - O quadro Prontidão da aba Hoje diz a data quando a nota não é de hoje ("Prontidão em dd/mm/aaaa"); antes isso só aparecia na frase do topo, que saiu.
  - O subtítulo do Resumo da semana não repete mais a explicação da IA, que já está no rodapé do cartão (e o "texto acima" estava errado).
- **Testes:** `saude_tela` (asserções novas para os dois pontos) e os testes de versão; arquivos `saude_*`, `inbox_notificacao_abrir` e `timeline_tela` verdes localmente. Sem banco, função ou IA. Visual: só troca de texto, sem mudança de layout.

### 2. O que estamos fazendo
- **Publicado:** PR #294 com os 6 jobs do CI verdes, squash `6fd33bd` na `main`; o workflow "pages build and deployment" desse commit terminou com sucesso. A versão servida pelo domínio não foi lida daqui (a rede da sessão não alcança o domínio); falta a conferência do dono no iPhone.

### 3. O que vamos fazer
- Lotes 2 e 3 da Saúde, como no item anterior.

## 18/12/2026 · Saúde Lote 2, parte 2a: séries de força guardadas (banco e função)

### 1. O que fizemos
- **Leitura do estado real:** 165 treinos de musculação desde 24/01/2026, só com o total de séries em `garmin_ativ`; exercício, repetições e peso só existiam no .FIT (lidos na hora ao abrir o treino). 884 caminhadas, 853 com rota em `garmin_rotas` (base do mapa de calor da parte 2b).
- **Migration 098 (`garmin_series`)** aplicada em produção e conferida por leitura: RLS, "so o dono" + "mfa" restritiva, sem anon, `service_role` com insert, linha no catálogo da auditoria. Entrou no backup (`NUCLEO.SEG_TABELAS`) e nos testes de segurança.
- **Função `garmin`:** `sincSeries` (só acrescenta, `ignoreDuplicates`; nunca grava `ajustes`), tipo `series` para o site, passo `garmin_series` na rotina diária e na repescagem, e `{"tipo":"garmin_series"}` à parte pela rotina para recuperar os treinos antigos. Módulo puro `series.ts` com teste (`tests/garmin_series.test.mjs`, também no workflow de publicação). Versão do site `2026-12-18.7`.
- **Testes:** `garmin_series`, `fit`, `garmin_rotas`, `seguranca_catalogo`, `nucleo`, `nucleo_fase2`, `estrutura`, `inbox_notificacao_abrir` verdes localmente; `seguranca` (banco real) e `timeline_tela` não rodam nesta rede (o segundo trava também na `main`): ficam com o CI.

### 2. O que estamos fazendo
- Publicar a função pelo workflow `garmin-publicar` depois do merge e recuperar as séries dos 165 treinos.

### 3. O que vamos fazer
- Parte 2b (tela): progressão por exercício, peso digitado por série, mapa de calor das caminhadas e km das caminhadas na Evolução.

## 18/12/2026 · Saúde Lote 2, parte 2b: telas de força, peso digitado, mapa de calor e km das caminhadas (versão 2026-12-18.8)

### 1. O que fizemos
- **Treinos:** cartão **Exercícios de força** (só o dono), lido de `garmin_series` sob demanda: chips por exercício, sessões, última data, séries, maior peso, gráfico das 12 últimas sessões e tendência (`NUCLEO.sauForca`). O cartão de musculação passou a apontar para ele.
- **Página do treino de força:** **Pesos e exercícios**, para digitar o peso e corrigir o nome do exercício por série; grava só a coluna `ajustes` (a função nunca a toca).
- **Mapa geral:** modo **Calor** (`leaflet.heat` 0.2.0 do jsDelivr, versão exata com SRI em `NUCLEO.SRI_LIBS`), além das Linhas.
- **Evolução:** **Caminhadas: km por semana** (12 semanas; `NUCLEO.sauKmSemanas`).
- **Registros:** decisão 32 em `19-registro-de-decisoes.md`, `docs/saude.md` e registro no RAC Knowledge.
- **Testes:** `saude_tela`, `saude_lote2` (novo), `nucleo`, `sri_cdn` (parte estática), `estrutura` e os de versão verdes localmente. Visual no Chromium (iPhone 440 × 956, tablet e PC, claro e escuro) com `scripts/validacao_visual_saude_lote2.mjs`: sem rolagem lateral, texto cortado ou elemento fora do cartão.

### 2. O que estamos fazendo
- **Publicado:** parte 2a no PR #295 (squash `15bbc76`); função `garmin` publicada pelo workflow `garmin-publicar` (CLI 3.6.0) e conferida ativa na versão 42. Parte 2b no PR #296, com os 6 jobs do CI verdes (duas correções no caminho: o cartão Pesos e exercícios foi para `saude-hub.js`, porque `saude.js` não pode depender do kit, e a leitura da linha ficou em `saude.js` como `saudeSerieLer`); squash `9be0fc6`, "pages build and deployment" com sucesso. A versão servida pelo domínio não foi lida daqui (a rede da sessão não alcança o domínio).
- **Séries antigas recuperadas:** 166 treinos em `garmin_series` (job temporário `garmin-series-carga` de 1 em 1 minuto, já removido e conferido). O relógio reconheceu o exercício em cerca de 40% das séries (Remada, Tríceps, Elevação lateral, Supino, Agachamento, Rosca, Levantamento terra…); o resto ficou "Musculação". Peso quase nunca veio do relógio (18 séries): os gráficos usam repetições até o dono digitar pesos.

### 3. O que vamos fazer
- Conferência do dono no iPhone real; Lote 3 (IA). *(Feitos: Lote 3 publicado e validado pelo dono no iPhone em 19/12/2026.)*

## 19/12/2026 · Saúde Lote 3: IA da Saúde (versão 2026-12-19.1)

### 1. O que fizemos
- **Função `rac-ia`:** ações `saude.dia`, `saude.treino` e `saude.pergunta` (só REAL, só dono), com validação de que todo número da resposta está nos fatos; `saude.dia` e `saude.treino` entram na porta da rotina.
- **Banco (migration 099):** tabela `saude_ia` (só do dono, mfa, backup para exportar), gatilho que confere `ia_uso` e recusa alteração, poda das perguntas em 10; as três ações liberadas em REAL e teto de US$ 5/mês para `saude`.
- **Função `garmin`:** na rotina horária dos resumos, o resumo do dia (6h a 12h, assim que o sono chega) com uma linha na notificação da manhã e a análise dos treinos de força recentes (módulo puro `saude_ia.ts`).
- **Site:** na aba Hoje, **Resumo da manhã** e **Pergunte à IA** (últimas 10); na página do treino de força, **Análise do treino**. Notificações: tipo "Resumo do dia com IA" na Saúde.
- **Registros:** decisão 33, `docs/saude.md`, `docs/rac-intelligence.md` (quarta exceção do dono) e RAC Knowledge.
- **Testes:** `saude_ia` (novo, inclui o banco no PGlite), `saude_tela`, `ia`, `newsletter`, `resumos`, `notificacoes`, `seguranca_catalogo`, `central`, `banco_lote3`, `nucleo`, `estrutura` e os de versão verdes localmente. Visual no Chromium (iPhone 440 × 956, tablet e PC, claro e escuro) com `scripts/validacao_visual_saude_lote3.mjs`: sem rolagem lateral, texto cortado ou elemento fora do cartão.

### 2. O que estamos fazendo
- **Publicado:** PR #297 (squash `ca5b1bf`) com o CI verde; migration 099 aplicada e conferida (tabela, RLS, políticas, gatilhos, ações e teto); `rac-ia` v32 e `garmin` v43 publicadas pelos workflows e conferidas ativas; "pages build and deployment" com sucesso. O dono conferiu as telas no iPhone ("ficou bom").
- **Primeira rodada real (7h20):** as duas análises de treino foram feitas e cobradas (cerca de R$ 0,002 cada), mas recusadas pela validação de números (a IA somou repetições) e não guardadas; o resumo do dia não saiu porque o sono de hoje ainda não tinha chegado da Garmin às 6h (sai na rodada seguinte à repescagem). Correção: o validador aceita soma e diferença entre dois números dos fatos, os fatos do treino trazem o total de repetições por exercício e a recusa passa a ficar registrada em `erros` (erro registrado no RAC Knowledge). As duas análises recusadas não são repetidas (regra de nenhuma repetição paga automática). Correção publicada no PR #298 (squash `450e96f`): `rac-ia` v33 e `garmin` v44. Às 8h20 o resumo ainda não saiu: o sono de hoje continuava sem chegar, porque a repescagem não buscava de novo quando a rotina das 6h já tinha gravado o dia; a repescagem passou a buscar os dias de novo enquanto o sono de hoje faltar. Publicado no PR #299 (squash `65912a8`, `garmin` publicada pelo workflow); uma repescagem disparada às 9h30 trouxe o sono (7.4 h) e a rodada do resumo gerou e guardou o **primeiro resumo do dia** (`saude.dia` concluída, cerca de R$ 0,0015), conferido em `saude_ia`, sem erros.

### 3. O que vamos fazer
- Conferir o primeiro resumo da manhã e a primeira análise guardada depois da correção; acompanhar o custo do mês em `ia_custos`. *(Primeiro resumo do dia gerado e conferido em 19/12/2026; a análise automática vem com o próximo treino de força.)*

## 19/12/2026 · Lote Saúde: PRONTO

### 1. O que fizemos
- **Lote Saúde concluído.** Implementação concluída, publicação concluída e **validação em iPhone real concluída** (o dono: "Conferi no iPhone, ficou bom"). **Status: PRONTO.**
- Entregas: Lote 1 (PR #294, limpeza e 4 abas), Lote 2 (PRs #295 e #296, séries de força, peso digitado, mapa de calor, km das caminhadas; migration 098), Lote 3 (PR #297, IA da Saúde; migration 099) e os dois ajustes pós-publicação (PRs #298 e #299: validador de números e repescagem do sono). Primeiro resumo do dia com IA gerado e conferido em produção.
- Documentação atualizada para o estado PRONTO: `docs/mapa.md`, `docs/saude.md`, `06-roadmap.md`, `07-decisoes-e-pendencias.md`, `09-auditoria-saude-garmin.md`, `19-registro-de-decisoes.md` e RAC Knowledge (registro de estado).

### 2. O que estamos fazendo
- Nada em andamento no módulo.

### 3. O que vamos fazer
- Próximo lote a definir com o dono. Acompanhamento normal da Saúde: a análise automática aparece a partir do próximo treino de força; custo do mês em `ia_custos`.

## 19/12/2026 · RAC Inbox: roteiro da evolução, Lote 1 (clareza das contas e gestos, versão 2026-12-19.2) e Lote 2 (busca, contato, duplicadas e PDF, versão 2026-12-19.3)

### 1. O que fizemos
- **Auditoria do estado real do Inbox em produção:** 4 contas conectadas sincronizando a cada 2 min; aviso instantâneo ativo nas 2 contas Gmail e no Outlook; função `rac-inbox` v36; pastas de Arquivo nunca sincronizadas. Causa da confusão relatada pelo dono: na Caixa unificada a mensagem nova saía pela primeira conta que envia, sem escolha, e as linhas não mostravam a conta.
- **Entrevista de produto com o dono:** nomes (Pessoal, Profissional, Antigo, Outlook), conta padrão Pessoal, De pela última conversa (nunca a Antigo), resposta pela conta que recebeu, gestos curto e longo, e o roteiro dos Lotes 1 a 5 cobrindo todo o pedido (`docs/inbox.md`, "Evolução 2026-12").
- **Lote 1 (só site):** nome e cor por conta, marca da conta na Caixa unificada, pílulas de caixa no iPhone, Arquivadas unificada, De inteligente, gestos com Desfazer. Testes: `inbox_contas_gestos` (novo) e todos os `inbox_*` verdes localmente (434); visual no Chromium (iPhone 440 × 956 e 1440, claro e escuro) com `scripts/validacao_visual_inbox_contas.mjs`.

- **Publicação confirmada:** PR #300 com CI completo verde (Grupo 1 em 3 partes, Grupo 2 PGlite, Gitleaks), mesclado na `main` (357dd63); Pages servindo `sw.js` com VERSAO 2026-12-19.2 (conferido por leitura).
- **Produção (dados, conferido por leitura):** apelidos das contas trocados para Profissional (iCloud), Antigo (Gmail antigo) e Pessoal (Gmail); Outlook mantido. Preferência `inboxContas` gravada em `pessoal`: conta padrão Pessoal e Antigo fora da sugestão do De.

- **Lote 1 validado pelo dono no iPhone real** ("deu tudo certo").
- **Lote 2 (site `2026-12-19.3`, função `rac-inbox@i4.13`, sem migration nem Worker):** busca em todas as pastas e nas 4 contas (cache na hora; Gmail e Outlook no provedor depois de uma pausa, pela operação nova `buscar_mensagens`, que grava só o cabeçalho dos achados, em silêncio), histórico por contato (tocar no remetente), duplicadas marcadas ("Também em") e PDF da mensagem, da conversa, das selecionadas e do histórico. Testes: `inbox_busca_contato_pdf` (novo), busca no Gmail e no Outlook com Postgres de verdade, todos os `inbox_*`, núcleo, estrutura e segurança verdes localmente (693); visual no Chromium (iPhone 440 × 956 e 1440, claro e escuro) com `scripts/validacao_visual_inbox_busca.mjs`.

### 2. O que estamos fazendo
- Validação do dono no iPhone (vídeo): e-mail HTML largo arrastava a leitura para os lados, a folha do PDF mostrava a leitura por cima e Salvar PDF não fazia nada (window.print não funciona no app da tela de início). Correção na versão `2026-12-19.4`: e-mail reduzido para caber na largura, folha do PDF esconde a tela de trás também no RAC Tech e o PDF passa a ser gerado no aparelho e entregue pelo Compartilhar (Salvar em Arquivos). Publicado e conferido: PR #302 com CI verde, mesclado (`49b0d5b`); Pages servindo `sw.js`, `index.html` e `nucleo.js` em `2026-12-19.4`. Falta a validação do dono no iPhone (Salvar PDF pelo Compartilhar).
- Lote 2 publicado e conferido: PR #301 com CI verde, mesclado (`51c67ec`); função `rac-inbox@i4.13` publicada pelo workflow `funcoes-publicar.yml` (run 50509767953, versão ativa 37, conferida pela leitura da função); Pages servindo `sw.js` e `index.html` em `2026-12-19.3`. Falta a validação do dono no iPhone.

### 3. O que vamos fazer
- Validação do Lote 2 no iPhone real; busca no provedor do iCloud (comando novo no Worker, com revisão do dono); depois o Lote 3 (Contatos, modelos, assinatura por conta, IA com teto de US$ 5/mês).

## 19/12/2026 · RAC Inbox: Lote 3 da evolução (Contatos, modelos de resposta, assinatura por conta e IA, versão 2026-12-19.5)

### 1. O que fizemos
- **Lote 2 validado pelo dono no iPhone real** depois da correção `2026-12-19.4` ("Deu certo agora").
- **Lote 3 implementado e testado localmente:** tela de Contatos (das mensagens guardadas; favoritos, grupos, observações, remover da lista; possíveis duplicados só unidos com confirmação), Modelos de resposta com variáveis e inserção no escrever, assinatura por conta (novas e respostas) que acompanha a troca do De, e a IA na leitura (resumo da mensagem ou da conversa, extração com conferência antes de guardar na Caixa de entrada, resposta sugerida com tom que só entra no editor). Preferências na conta do dono (`PESSOAL`); cache da IA na tabela nova `inbox_ia` (migration 100, só do dono, com a trava "mfa"); ações `inbox.resumo`, `inbox.extrair` e `inbox.resposta` na `rac-ia` (Haiku, só REAL, teto de US$ 5/mês do módulo).
- **Testes locais:** `tests/inbox_lote3.test.mjs` (17, com a migration no PGlite) e todos os `inbox_*` verdes; validação visual `scripts/validacao_visual_inbox_lote3.mjs` sem rolagem lateral, sem texto cortado e alvos ≥ 34 px (iPhone 440 × 956 e 1440, claro e escuro).

- **Publicado e conferido (SQL → função → site):** migration 100 aplicada em produção e conferida por leitura (ações reais, teto `inbox` de US$ 5, RLS com "mfa", gatilhos e catálogo); PR #303 com CI completo verde e mesclado na `main` (commit `6e449fa`); `rac-ia` publicada pelo workflow `rac-ia-publicar` (execução 50530962249, sucesso), versão ativa 34 com `inbox.resumo`, `inbox.extrair` e `inbox.resposta`; o site serve `2026-12-19.5` com a barra da IA no `js/inbox.js`.

### 2. O que estamos fazendo
- Aguardando a validação do Lote 3 pelo dono no iPhone real.

### 3. O que vamos fazer
- O Lote 4 numa sessão nova (central de anexos, EML, assinatura em HTML, marcadores e "Importante" do provedor).

## 19/12/2026 · RAC Inbox: Lote 4 da evolução (central de anexos, original .eml, assinatura formatada, marcadores e Importante do provedor, versão 2026-12-19.6)

### 1. O que fizemos
- **Lote 3 conferido publicado** antes de começar (PR #303 mesclado, `rac-ia` com as ações `inbox.*`, site servindo `2026-12-19.5`).
- **Lote 4 implementado e testado localmente:** marcadores do Gmail (rótulos e abas), categorias do Outlook e "Importante" guardados na sincronização (migration `101`, colunas `marcadores` e `importante`) e mostrados na lista, na leitura e no filtro, só leitura; "Baixar original (.eml)" no Gmail e no Outlook (operação `baixar_eml`, até 10 MB, entregue no aparelho e não guardada; iCloud explica que ainda não há); Central de anexos nas Ferramentas (filtros por conta, período e busca; arquivos lidos na hora); "O que cada conta faz" em Gerenciar; assinatura formatada (negrito, itálico, link, logotipo por endereço https) enviada como texto + HTML só pelo Gmail e pelo Outlook. Função `rac-inbox@i4.14`; sem mudança no Worker nem na `rac-ia`.
- **Testes locais:** `tests/inbox_lote4.test.mjs` (9) e os `inbox_*` atualizados (Gmail e Outlook com marcadores, `.eml` e MIME alternativo; HTML nunca vai ao Worker do iCloud); validação visual `scripts/validacao_visual_inbox_lote4.mjs` sem rolagem lateral, sem texto cortado e alvos ≥ 34 px (iPhone 440 × 956 e 1440, claro e escuro). Os testes acharam e corrigiram um caso: assinatura em texto com algo a mais na última linha não pode levar o HTML.

- **Publicado e conferido (SQL → função → site):** migration 101 aplicada em produção e conferida por leitura (colunas `marcadores` jsonb e `importante` boolean, índice `inbox_ref_importante`, RLS mantido, 595 linhas intactas); PR #304 com CI completo verde e mesclado na `main` (commit `a5e79c2`); `rac-inbox` publicada pelo workflow `funcoes-publicar.yml` (run 50538496687, sucesso) e a versão ativa (v38) traz `rac-inbox@i4.14` e `baixar_eml`; site servindo `2026-12-19.6` (sw.js e app.js conferidos em raynercarvalho.com.br, com `inboxAnexosTela` no inbox.js).

- **Lote 4 validado pelo dono no iPhone real** ("Rodando perfeito").

### 2. O que estamos fazendo
- Nada em andamento no Inbox.

### 3. O que vamos fazer
- Lote 5, depois de revisar com o dono (classificação e prioridade sugerida, busca em linguagem natural, acompanhamento, contexto de outros módulos, importação de contatos).

## 19/12/2026 · RAC Inbox: Lote 5 da evolução (prioridade sugerida e busca em linguagem natural, versão 2026-12-19.7)

### 1. O que fizemos
- **Escopo revisado com o dono** antes de começar: só prioridade sugerida (regras + IA no clique, selo na linha, "corrigir e o RAC aprende") e busca em linguagem natural (regras + IA no Enter); "aguardando resposta" descartado; contexto de outros módulos e importação de contatos ficam para depois.
- **Lote 5 implementado e testado localmente:** prioridade por regras gratuitas com motivo (selo "Alta" na linha, motivo ao tocar), correção na leitura por mensagem ou "sempre assim para este remetente" (guardada só no RAC), regras por remetente em Gerenciar, análise com IA só no clique que só vale com "Usar esta prioridade"; busca que entende datas, contas, anexo, não lidas, estrela, importantes, prioridade e contatos conhecidos, com chips removíveis, e IA só no Enter quando as regras não entendem (recebe só a frase). Migration `102` (tipo `prioridade` no cache `inbox_ia` e as ações `inbox.prioridade`/`inbox.busca` só do dono); ações novas na `rac-ia` (Haiku, só REAL); sem mudança na `rac-inbox` nem no Worker.
- **Testes locais:** `tests/inbox_lote5.test.mjs` (núcleo, ações, migration no PGlite, telas, nenhuma chamada automática) e os `inbox_*` verdes; validação visual `scripts/validacao_visual_inbox_lote5.mjs` sem rolagem lateral, sem texto cortado e alvos ≥ 34 px (iPhone 440 × 956 e 1440, claro e escuro). A captura mostrou que "Nada encontrado" repetia a frase inteira com filtros ativos: agora diz para tocar num filtro.
- **Publicado e conferido (SQL → função → site):** migration 102 aplicada em produção e conferida por leitura (`acoes_reais` com `inbox.prioridade` e `inbox.busca`, casa proibida, `inbox_ia` aceita `prioridade`); PR #305 com CI completo verde e mesclado na `main` (commit `f5e87b3`); `rac-ia` publicada pelo workflow `rac-ia-publicar` (execução 50550262514, sucesso), versão ativa 35 com as duas ações; site servindo `2026-12-19.7` (sw.js, app.js e inbox.js conferidos em raynercarvalho.com.br).

- **Lote 5 validado pelo dono no iPhone real** ("Rodando perfeito").

### 2. O que estamos fazendo
- Nada em andamento no Inbox.

### 3. O que vamos fazer
- Validação do Lote 5 pelo dono no iPhone real; depois decidir o lote seguinte (contexto de outros módulos, importação de contatos).

## 20/12/2026 · RAC Inbox: Lote 6 da evolução (contexto de outros módulos, "No RAC", versão 2026-12-20.1)

### 1. O que fizemos
- **Lote 5 validado pelo dono no iPhone real** e escopo do Lote 6 decidido com o dono: só o contexto de outros módulos, por regras e sem IA, num cartão na leitura, só mostrando; importação de contatos adiada.
- **Lote 6 implementado e testado localmente:** cartão "No RAC" abaixo da prioridade, só quando há algo, com o que a Central Fiscal, compras, Agenda, lembretes, Captura, memórias, registros e Biblioteca têm ligado ao e-mail (origem, data e motivo; tocar abre a tela do item). Consultas por regras (números do assunto, remetente, organização do domínio) pela busca global dos provedores, uma vez por mensagem; nada gravado. Só site, sem migration nem função.
- **Testes locais:** `tests/inbox_lote6.test.mjs` e os `inbox_*` verdes; validação visual `scripts/validacao_visual_inbox_lote6.mjs` sem rolagem lateral, sem texto cortado e itens ≥ 44 px (iPhone 440 × 956 e 1440, claro e escuro).
- **Publicado e conferido:** PR #306 com CI completo verde e mesclado na `main` (commit `e2020a4`); site servindo `2026-12-20.1` (sw.js, app.js, inbox.js com `inboxContextoCartao` e nucleo.js com `inbContextoConsultas` conferidos em raynercarvalho.com.br). Sem migration nem função.
- **Lote 6 validado pelo dono no iPhone real** depois da publicação ("Rodando perfeito").
- **Evolução do Inbox encerrada pelo dono:** a importação de contatos do provedor foi descartada ("não são tão importantes"); os Lotes 1 a 6 estão publicados e validados. Decisão registrada em `docs/inbox.md` e no RAC Knowledge.

### 2. O que estamos fazendo
- Nada em andamento no Inbox.

### 3. O que vamos fazer
- Nada planejado no Inbox; melhorias novas entram como pedido novo do dono.

## 20/12/2026 · Central de Compras: auditoria de integridade e prevenção de duplicidade (migration 103, versão 2026-12-20.2)

### 1. O que fizemos
- **Auditoria completa do histórico** (pedido do dono, motivada por duas compras da Raia Drogasil com R$ 47,78, 1 item e desconto R$ 8,43 em 16 e 19/12): 79 compras do Mercado (813 itens), 41 notas fiscais (285 itens fiscais, 43 documentos, 40 tentativas), 38 entradas e 3 pedidos online lidos no banco.
- **Causa-raiz do caso Raia (duplicidade confirmada):** a mesma foto (`IMG_8597.jpeg`, mesmo tamanho) confirmada duas vezes com 36 min de intervalo, mesma nota 69655. Passou porque o iPhone muda os bytes da foto a cada escolha (SHA-256 diferente), a leitura não trouxe chave nem CNPJ (a regra pelo número exigia CNPJ), a data saiu diferente (o índice do Mercado inclui a data) e a conferência do site não lia notas fiscais sem chave ou CNPJ. Não foi duplo clique, rede, rascunho, importação nem sincronização (essas portas já eram idempotentes).
- **Outros achados:** 1 nota fiscal repetida só na Central Fiscal (Tauste 65541, 08/11, duas fotos; só uma virou compra, gasto não dobrou). Nenhum total ≠ soma dos itens, nenhuma compra sem itens, nenhuma nota fiscal com valor ou data diferente da compra, nenhum item impossível, nenhuma data futura; os itens repetidos dentro de uma compra (24 compras) batem 1 a 1 com o cupom. Limite latente documentado: duas compras sem número no mesmo lugar e dia apareceriam como uma (soma certa); nenhum caso hoje.
- **Migration 103 aplicada em produção e conferida por leitura:** `nf_existente_numero`/`nf_emit_parecido`, `nota_fiscal_confirmar` com a conferência pelo número sob trava por casa + número e a tentativa registrada como `duplicada`, tabela `compras_revisoes` (só leitura para o site, trava mfa, catálogo) e as funções de revisão (`compras_repetida_arquivar`, `compras_repetida_legitima`, `compras_nf_repetida`, `compras_revisao_desfazer`).
- **Histórico tratado pelas próprias funções:** a compra repetida da Raia (registrada às 21:14) arquivada com cópia, mantida a de 16/12; a nota fiscal repetida da Tauste ligada à mesma compra. Dezembro em itens: R$ 1.474,29 → R$ 1.426,51.
- **Site 2026-12-20.2:** ⋯ Mais → "Conferir repetidas e inconsistências" (`#mercado/integridade`, Design System, dono e casa), aviso no Resumo, conferência pelo número antes de enviar na Central Fiscal, mensagem nova quando o banco barra pelo número.
- **Testes:** `tests/banco_compras_integridade.test.mjs` (PGlite: o caso real, compras legítimas parecidas, concorrência, arquivar/desfazer com os mesmos ids, nota fiscal repetida) e `tests/central_integridade.test.mjs` (núcleo e tela), mais os de segurança e catálogo atualizados.

### 2. O que estamos fazendo
- **Publicado:** PR #307 com CI completo verde (Grupo 1 nas 3 partes, Grupo 2 PGlite e Gitleaks), mesclado na `main` (ec9e1bf); GitHub Pages publicou e o site real serve 2026-12-20.2 (`sw.js`, `js/app.js`, `index.html`) com a tela de integridade em `mercado.js`. Suíte completa na nuvem antes do PR: 3454 + 73 testes, 0 falhas. Validação visual no Chromium (440 × 956, claro e escuro, dono e casa): sem rolagem lateral nem texto cortado.
- Pendente do dono: validar no iPhone 16 Pro Max (⋯ Mais → Conferir repetidas e inconsistências; Decisões tomadas mostra a Raia arquivada).

### 3. O que vamos fazer
- ~~Conferir a data da Raia no cupom~~: resolvido em 20/12/2026, o dono confirmou 16/12 (a compra mantida está certa).

## 20/12/2026 · Auditoria completa do site, grill com o dono e Lotes 1 e 2 (segurança invisível e menu enxuto, versão 2026-12-20.3)

### 1. O que fizemos
- **Levantamento completo** (só leitura) de segurança, design e UX, e funcionalidades módulo a módulo, com linter do Supabase, registro de erros de produção e capturas no Chromium. O relatório ficou fora do repositório, porque é público.
- **Grill com o dono:** roteiro de 10 lotes aprovado (`docs/planejamento/19-registro-de-decisoes.md`, seção 36). Sem MFA e sem passo extra. Cartões e finanças ficam fora. A Minha Casa vira o construtor de telas.
- **Lote 1 (segurança invisível):**
  - **CSP no `index.html`:** script só do site, das CDNs e do Google; o tema entra pela hash. Novo `tests/csp.test.mjs`, com a política, as hashes, nenhum `on*` embutido e as telas do dono e da casa no Chromium sem violação. Conferido à parte que pdf.js, sql.js, Leaflet, Tesseract e o login do Google funcionam, e que um script injetado é bloqueado.
  - **Função `garmin`:** recusa membros da casa (as notificações seguem).
  - **Actions dos workflows `noticias`, `vagas`, `testes` e `segredos`:** fixadas por SHA, com teste novo.
  - **`route()` (`js/app.js`):** não quebra mais quando o HTML guardado é mais velho que o app.js. Era o erro de 19/12, que agora recarrega uma vez.
  - **Proteção contra senha vazada:** impossível no plano Free do Supabase (só existe no Pro).
- **Lote 2 (menu enxuto):** Carreira, Rede, Estudos e Conexões entraram na pausa do dono (Ajustes → Módulos), junto com Vagas, Caixa, Finanças e Minha Casa, que já estavam lá. A gravação foi feita em produção e conferida por leitura. Os dados continuam guardados, o menu da casa não muda, e tudo é reversível em Ajustes.

### 2. O que estamos fazendo
- **Publicado e conferido:** PR #310 com o CI completo verde (Grupo 1 nas 3 partes, Grupo 2 e Gitleaks), mesclado na `main` (fa5cb6a). A função `garmin` foi publicada pelo workflow `garmin-publicar.yml` (execução 50647117020, CLI 3.6.0, sucesso); a versão ativa é a 46. O site serve 2026-12-20.3 com a CSP no `index.html`, conferido em raynercarvalho.com.br.
- Pendente do dono: validar os Lotes 1 e 2 juntos no iPhone (abrir as telas de sempre, fazer login, conferir o menu).

### 3. O que vamos fazer
- Lote 3: construtor de telas na Minha Casa (widgets de todos os módulos, menos finanças; página própria no menu e como página inicial). A Minha Casa precisa sair da pausa quando o lote for ao ar.

## 20/12/2026 · Lote 3 da auditoria: construtor de telas na Minha Casa (versão 2026-12-20.4)

### 1. O que fizemos
- O dono validou os Lotes 1 e 2 no iPhone.
- **13 widgets novos na Minha Casa**, todos só de leitura (`js/widgets-modulos.js`): E-mail, Newsletter, Fiscal, Pedidos online, Memórias, Família, Veículos, Lembretes e Biblioteca pelos provedores da Timeline (`wmFeed`); Remédios (validade), Radar (alertas de preço), MBA (próximas aulas e entregas) e Esportes (o cartão do Início). Nenhum widget de Finanças, Minhas Finanças ou cartões (decisão do dono). E-mail, Newsletter, Lembretes, Biblioteca, Remédios e MBA são privados.
- **Página no menu e como abertura:** no ⋯ da página, "Mostrar no menu lateral" (atalho recuado sob a Minha Casa, guardado em `pessoal.menuPaginas`) e "Abrir o RAC nesta página" (página inicial da Minha Casa + abertura do RAC). O endereço `#workspace/<página>` abre a página no espaço dela.
- Testes: novo `tests/minha_casa_construtor.test.mjs` (catálogo, privacidade, só leitura, dados reais, menu e abertura no Chromium a 440 × 956); `workspace_casa_nucleo`, `workspace_tela`, `ajustes_menu`, `rotas`, `menu_lateral`, `csp` e os demais da Minha Casa passam. Validação visual no Chromium a 440 × 956, claro e escuro, sem rolagem lateral, e no computador com o atalho no menu.

### 2. O que estamos fazendo
- **Publicado e conferido:** PR #312 com o CI completo verde (Grupo 1 nas 3 partes, Grupo 2, Gitleaks e testes), mesclado na `main` (97efd64); GitHub Pages publicou e o site serve 2026-12-20.4 (`sw.js`, `js/app.js` e o novo `wmFeed` em `js/widgets-modulos.js`). A Minha Casa saiu da pausa do dono (gravado em produção e conferido por leitura: seguem pausados Vagas, Caixa, Finanças, Carreira, Rede, Estudos e Conexões).
- Pendente do dono: validar o Lote 3 no iPhone (adicionar widgets, pôr a página no menu e abrir o RAC nela).

### 3. O que vamos fazer
- Lote 4: nota fiscal do e-mail entrando sozinha e a Lista dando baixa.

## 20/12/2026 · Lote 4 da auditoria: notas do e-mail e baixa na Lista (versão 2026-12-20.5)

### 1. O que fizemos
- O dono validou o Lote 3 no iPhone.
- **Notas que chegaram por e-mail** (Central Fiscal, só o dono, `js/fiscal-email.js`): o RAC procura no Inbox os e-mails dos últimos 120 dias com cara de nota. O XML anexo é baixado e lido sozinho, e a nota aparece pronta para o "Estou de acordo". O PDF (DANFE) é lido pela IA só com o toque. O e-mail sem anexo vira atalho para a mensagem, e o que foi resolvido sai da lista.
- **Não grava sozinho:** a nota gravada é imutável (sem desfazer), e a regra aprovada só deixa a automação gravar com desfazer. Decisão registrada (`docs/planejamento/19-registro-de-decisoes.md`, seção 36).
- **A Lista dá baixa sozinha:** depois do "Estou de acordo", os itens a comprar que a nota comprou são marcados como comprados, com "Desfazer" (`NUCLEO.lstBaixaDaNota`, regra conservadora). Vale para o dono e para a casa.
- Testes: novo `tests/fiscal_email_lista.test.mjs` (regras puras, quadro do e-mail, baixa e desfazer, escopo). Os testes da Central Fiscal passam. Visual no Chromium a 440 × 956, claro e escuro, sem rolagem lateral.

- Publicado: PR #314 (merge 7a4761a), depois de corrigir no CI as dependências declaradas (`fiscal-email` usa `inbox-servico`; a Central Fiscal carrega as notas do e-mail sob demanda, como a Família faz com o Bebê). CI completo verde, Pages publicado, site conferido servindo 2026-12-20.5 (`sw.js`, `js/app.js` e `js/fiscal-email.js`).

### 2. O que estamos fazendo
- O dono validou o Lote 4 no iPhone e decidiu manter o toque em "Estou de acordo" também para as notas XML do e-mail.

### 3. O que vamos fazer
- Lote 5: estoque da casa e remédios na Lista.

## 20/12/2026 · Lote 5 da auditoria: estoque da casa e remédios na Lista (versão 2026-12-20.6)

### 1. O que fizemos
- **Estoque da casa** (Lista, sessão do dono): o que o dono compra com ritmo regular (4 compras ou mais, intervalos entre metade e 1,5 vez a mediana) e já passou do intervalo de sempre entra sozinho na Lista, uma vez por ciclo, com o aviso "O RAC pôs na Lista" e **Desfazer**; o item ganha a marca "pelo RAC". O resto continua como sugestão em "Possivelmente acabando" (`NUCLEO.estoqueAutomaticos`, `estoqueMarcar`; marcas em `pessoal.estoqueAuto`).
- **Remédios na Lista** (dono e casa): o "Acabou" da tela Remédios, quando não sobra outra caixa boa em casa, põe o remédio na Lista com Desfazer; a Lista ganhou o cartão "Remédios para repor" (acabou nos últimos 60 dias ou venceu em casa), com "+ Lista" por clique (`NUCLEO.remediosParaRepor`).
- Decisão registrada (`docs/planejamento/19-registro-de-decisoes.md`, seção 36): supera o "nada é adicionado sozinho" da Entrega 2 do assistente.
- Testes: novo `tests/estoque_casa.test.mjs`; `tests/assistente_semana.test.mjs` atualizado para a regra nova. Visual no Chromium a 440 × 956, dono e casa, claro e escuro, sem rolagem lateral e sem erro.

- Publicado: PR #316 (merge 57e06b0), CI completo verde, Pages publicado e site conferido servindo 2026-12-20.6 (`sw.js`, `js/app.js` e `js/lista.js`).

### 2. O que estamos fazendo
- Validação do dono no iPhone.

### 3. O que vamos fazer
- Lote 6: experiência (⌘K, número no ícone, offline, transições e login RAC Tech).

## 20/12/2026 · Lote 6 da auditoria: experiência (versão 2026-12-20.7)

### 1. O que fizemos
- O dono validou o Lote 5 no iPhone.
- **Paleta de comandos** (`js/comandos.js`, dono e casa): ⌘K ou Ctrl+K e "/" no computador, e a lupa do topo no celular, abrem uma caixa que filtra as páginas do menu (sem acento, por começo de palavra, `NUCLEO.cmdFiltrar`), ações rápidas (Anotar rápido, tema, Atualizar o RAC, "Pôr na Lista de compras") e, só para o dono, a busca no conteúdo pelos provedores. Teclado completo; no celular o gesto de voltar fecha. A única escrita é a Lista, pela fila de sempre; sem IA.
- **Número no ícone do app:** o total de não lidas da Entrada do Inbox, posto no login e a cada volta ao app (antes só quando o Inbox abria).
- **Sem internet:** aviso discreto no rodapé enquanto o aparelho está fora do ar; o que for salvo vai para a fila e sobe sozinho.
- **Entrada da página:** esmaecer curto ao trocar de página (nada no redesenho automático nem com movimento reduzido).
- **Login RAC Tech:** a marca "rac." no lugar do cadeado, cartão, campos de 48 px e botões nos tokens `--rac-gate-*`, claro e escuro.
- Decisão registrada (`docs/planejamento/19-registro-de-decisoes.md`, seção 36).
- Testes: novo `tests/experiencia_lote6.test.mjs`; `tests/graficos.test.mjs` declara a Busca sob demanda na paleta. Visual no Chromium a 440 × 956 e 1280 × 800, dono e casa, claro e escuro: sem rolagem lateral e sem erro.

- Publicado: PR #318 (merge dd82892), depois de trocar no CI a cor escrita do véu da paleta pelo token `--rac-veu-janela`. CI completo verde, Pages publicado e site conferido servindo 2026-12-20.7 (`sw.js`, `js/app.js` e `js/comandos.js`).

### 2. O que estamos fazendo
- O dono validou o Lote 6 no iPhone.

### 3. O que vamos fazer
- Lote 7: assinaturas e viagens pelo e-mail, documentos e garantias.

## 20/12/2026 · Lote 7 da auditoria: assinaturas e viagens pelo e-mail, garantias pelas notas (versão 2026-12-20.8)

### 1. O que fizemos
- **Do seu e-mail** (Agenda, só o dono, `js/assinaturas.js`): as assinaturas saem dos recibos do Inbox (agrupadas por serviço, com ritmo, renovação provável e o valor lido do texto do recibo); o preço que sobe vira aviso. "Lembrar 3 dias antes" põe o lembrete na Agenda com Desfazer. Banco, cartão e compra avulsa ficam de fora.
- **Viagens:** reserva, check-in ou embarque no e-mail aparece com "Ler as datas"; o dono confirma a data e põe na Agenda ou cria o álbum em Memórias, com Desfazer.
- **Garantias nas notas** (Documentos, dono e casa, `js/garantias.js`): eletrônicos e eletrodomésticos das notas da Central Fiscal sem garantia guardada; "Guardar garantia" cria o registro com o fim da garantia (1 ano, ajustável), que entra na Agenda, com Desfazer.
- Sem migration, sem função nova e sem IA. Decisão registrada (`docs/planejamento/19-registro-de-decisoes.md`, seção 36).
- Testes: novo `tests/email_documentos_lote7.test.mjs`; `tests/graficos.test.mjs` declara os dois módulos sob demanda. Visual no Chromium a 440 × 956 e 1280 × 900, dono e casa, claro e escuro: sem rolagem lateral e sem erro.
- Publicado: PR #320 (merge 0e06959). No CI, um teste de navegador estourou o tempo de carregar a página no runner (passa aqui no mesmo commit); uma re-execução passou. CI completo verde, Pages publicado e site conferido servindo 2026-12-20.8 (`sw.js`, `js/app.js`, `js/assinaturas.js` e `js/garantias.js`).

### 2. O que estamos fazendo
- Validação do dono no iPhone.

### 3. O que vamos fazer
- Lote 8: Pergunte ao RAC (teto de US$ 10/mês) e a revisão da semana.

## 20/12/2026 · Lote 8 da auditoria: Pergunte ao RAC e revisão da semana (versão 2026-12-20.9)

### 1. O que fizemos
- **Pergunte ao RAC** (página `#pergunte`, só o dono, `js/pergunte.js`): a pergunta vira palavras de busca (`NUCLEO.perTermos`), o site procura nos provedores (e-mail, notas, compras, saúde, agenda, lembretes, família e casa, memórias, Caixa de entrada) e nos últimos 14 e próximos 30 dias, e manda à IA só a pergunta e até 60 fatos curtos, sem cartão nem finanças (`NUCLEO.perFatos`). A resposta mostra de onde veio (links para o original) e o que foi enviado; nada é gravado. A paleta (⌘K, "/" ou a lupa) ganhou "Pergunte ao RAC" e "Perguntar ao RAC: “texto”".
- Ação nova `rac.pergunta` na `rac-ia` (Haiku, só REAL, só dono, sem demonstração): fontes só entre os fatos enviados, sem links, número fora dos fatos recusado. Migration `104_pergunte_ao_rac.sql`: ação aceita e ligada em REAL, proibida para a casa, teto de US$ 10/mês no módulo `pergunta`.
- **Revisão da semana** (cartão "Sua semana" do RAC Hoje, sem IA): o sono desta semana contra a anterior (`NUCLEO.retroSono`) e os e-mails importantes ou sinalizados, com quantos ainda não foram lidos (o provedor do Inbox passa a marcar prioridade 2 neles).
- Testes: novo `tests/pergunte_lote8.test.mjs`; listas de ações REAL (`alimentacao`, `newsletter`) e rotas (`rotas`) atualizadas. Visual no Chromium a 440 × 956, claro e escuro: sem rolagem lateral e sem erro.

- Publicado, nesta ordem e conferido por leitura: migration 104 aplicada (ação ligada, fora da casa, `limites_modulo_usd.pergunta` = 10); PR #322 (merge 2aec5ea) com CI completo verde depois de corrigir dois testes que o lote desatualizou (a 104 é a migration mais recente; um registro novo do RAC Knowledge tirava o procedimento de SQL da busca); função `rac-ia` publicada pelo workflow `rac-ia-publicar.yml` (CLI 3.6.0), versão 36 ativa com os 9 arquivos iguais à `main`; site servindo 2026-12-20.9 (`sw.js`, `js/app.js`, `js/pergunte.js`).
- Limite geral da IA: o dono decidiu subir de R$ 50 para R$ 110 por mês (teto interno ≈ US$ 14,73), aplicado em `ia_config.limite_brl` e conferido.

### 2. O que estamos fazendo
- Validação do dono no iPhone.

### 3. O que vamos fazer
- Lote 9: anomalias, Siri e metas de saúde.

## 21/12/2026 · Lote 9 da auditoria: anomalias, Siri e metas de saúde (versão 2026-12-20.10)

### 1. O que fizemos
- **Anomalias nos Sinais** (regra fixa, sem IA, nada gravado): preço acima do habitual e compra fora do padrão (pelas notas do Mercado, contra a mediana das compras anteriores de cada produto) e e-mail importante ou sinalizado sem resposta há 2 a 14 dias (só o dono, remetentes automáticos fora). Ligados por padrão. "Sono caindo" é o sinal de saúde que já existia, desligado até o dono ligar em Sinais → Ajustes.
- **Briefing pela Siri** (`tipo = briefing` na função `garmin`, Atalho 5 na Lista → Siri): o resumo da manhã em frases para ouvir, sem contas, boletos nem finanças.
- **Metas de saúde e hábitos**: quadro "Metas da semana" na Saúde (sono, treinos, minutos de intensidade e passos, este opcional), metas novas nos Ajustes da Saúde e widget `saude.metas` na Minha Casa. Nenhuma meta de dinheiro.
- Sem migration. Testes: novo `tests/lote9.test.mjs`; `tests/saude_regras.test.mjs` e `tests/saude_tela.test.mjs` com as preferências novas; `financas`, `intelligence_tela` e `mercado_alertas_push` ajustados ao lote.

- Publicado e conferido: PR #324 (merge 68b0839) com CI completo verde; função `garmin` versão 47 pelo workflow, os 10 arquivos iguais à `main`; o atalho com chave inválida responde 401 com a mensagem certa; site servindo 2026-12-20.10.

### 2. O que estamos fazendo
- Validação do dono no iPhone (autorizada para depois dos lotes 9 e 10).

### 3. O que vamos fazer
- Lote 10: telas antigas no Design System, inclusive as da casa.

## 21/12/2026 · Lote 10 da auditoria: telas da casa no Design System (versão 2026-12-20.11)

### 1. O que fizemos
- Família (Olivia, Eddie, Veículos, Documentos), Lista, Alimentação, Pedidos online, Central Fiscal (com as notas do e-mail) e Segurança trocaram o `panel()` e o `ghostbtn` pelo cartão do Design System (`rkPainel`, novo em `js/kit.js`) e pelos botões `rac-btn`; os estados antigos de carregando e de erro (`loading()`, `failed()`) de todas as telas passam a ter o desenho do `rkEstado`.
- Ficaram como estavam, de propósito: a Central de Compras da casa (decisão do dono de 29/11/2026) e o Radar, que aparece dentro dela. As telas só do dono ainda no padrão antigo (Sistema, Painel, Newsletter, MBA e as pausadas) seguem na consolidação contínua.
- Sem SQL e sem função. Testes: novo `tests/lote10_design_system.test.mjs`; testes que simulavam o `panel()` ou liam as dependências ajustados. Visual (`scripts/validacao_visual_lote10.mjs`) no iPhone 16 Pro Max (440 × 956), casa e dono, claro e escuro: sem rolagem lateral, sem texto cortado e sem cartão antigo.

- Publicado e conferido: PR #325 mesclado com CI verde (a parte 1 do Grupo 1 estourou os 15 min numa execução lenta do GitHub; rodada de novo, passou, e a mesma parte passou inteira na nuvem: 1250 testes, 0 falhas); o site serve 2026-12-20.11 com o `rkPainel` no `js/kit.js`.

### 2. O que estamos fazendo
- O dono validou os lotes 9 e 10 no iPhone.

### 3. O que vamos fazer
- Nada pendente do roteiro.

## 21/12/2026 (2) · Roteiro da auditoria de 20/12/2026 concluído

### 1. O que fizemos
- O dono testou os lotes 9 (anomalias, Siri e metas de saúde, 2026-12-20.10) e 10 (telas da casa no Design System, 2026-12-20.11) no iPhone e deu o roteiro por concluído ("Tudo testado").
- Os 10 lotes da auditoria estão publicados e validados pelo dono: 1 segurança invisível, 2 menu enxuto, 3 construtor de telas na Minha Casa, 4 notas do e-mail e baixa na Lista, 5 estoque da casa e remédios, 6 experiência, 7 assinaturas, viagens e garantias, 8 Pergunte ao RAC e revisão da semana, 9 anomalias, Siri e metas de saúde, 10 telas da casa no Design System (PRs #310 a #325).

### 2. O que estamos fazendo
- Nada em andamento.

### 3. O que vamos fazer
- Fora do roteiro, sem data: telas só do dono ainda no padrão antigo (Sistema, Painel, Newsletter, MBA e as pausadas) na consolidação contínua do Design System; a Central de Compras só se o dono pedir (decisão de 29/11/2026).

## 21/12/2026 (3) · Todo quadro de indicador leva ao resultado (versão 2026-12-21.1)

### 1. O que fizemos
- Pedido do dono: os quadros de indicador de todas as telas viraram clicáveis e levam ao lugar onde o número é detalhado. No kit, `rkKpi` ganhou `alvo` e `acao` além do `href`, e `rkIrPara` rola até o destino e o destaca por um instante; seta no canto, toque e teclado.
- Ligados: Veículos (gasto do mês → o mês no histórico; último abastecimento → a linha; consumo → o trecho medido; preço médio → o histórico), Agenda (cada quadro → o seu grupo), Contas do mês, Minhas Finanças (visão geral → Contas, Compromissos e Movimentações já filtradas; Movimentações, Compromissos e Relatórios → o cartão certo), Remédios (aplica o filtro), Saúde (sono, prontidão e atividades → o cartão do detalhe), Radar (o que você pagou → o histórico) e os números do Painel de Produtividade (→ módulo ou quadro).
- Sem SQL e sem função. Teste novo `tests/kpi_destino.test.mjs` (regra estática + clique no Chromium em 440 × 956, temas claro e escuro).

### 2. O que estamos fazendo
- Publicação pelo PR do lote e conferência da versão servida.

### 3. O que vamos fazer
- Validação do dono no iPhone.

## 21/12/2026 (4) · Central de Ações do botão + (versão 2026-12-21.2)

### 1. O que fizemos
- Pedido do dono, com grill: o + virou uma central que entende a tela. Catálogo único em `js/acoes.js`, escolha por regra pura no núcleo (`acEscolher`, sem IA), registro aberto como alvo com o nome no rótulo (veículo, Olivia/Eddie, pedido online, delivery, momento, mensagem), 6 ações globais reordenadas pelo uso e "Todas as ações" por módulo. A Fernanda passa a ter as ações das páginas da casa, nunca de finanças.
- Só fluxos que já existiam; entradas novas neles (Remédios, Biblioteca, Minhas Finanças, Finanças, Mapa, Inbox, Família/Veículos). Rascunho em Família/Veículos, Remédios e Delivery. Corrigidos: Caixa → Fiscal sem o arquivo, "Nova mensagem" sem efeito com o Inbox não carregado, link do Radar para `#fiscal`.
- Testes: `captura_contextual.test.mjs` reescrito (10), `captura_tela.test.mjs` (14), ajustes em `central_radar_tela` e `experiencia_lote6`. Validação no Chromium 440 × 956, claro e escuro, dono e casa (`scripts/validacao_visual_captura_acoes.mjs`) e 11 ações abrindo o formulário certo. Sem SQL e sem função. Documento `docs/captura-acoes.md`.

### 2. O que estamos fazendo
- Publicação pelo PR do lote e conferência da versão servida.

### 3. O que vamos fazer
- Validação do dono no iPhone (roteiro curto no relatório). Lacunas listadas em `docs/captura-acoes.md`.

## 21/12/2026 (5) · Central Fiscal: nota lida junto do envio, com itens e valores à vista (versão 2026-12-21.3)

### 1. O que fizemos
- Pedido do dono: a nota lida aparece logo abaixo da escolha do arquivo (antes ficava depois de "Tenho só a chave" e das notas do e-mail), e o cartão mostra os itens sem abrir nada: descrição, quantidade × valor unitário, desconto e total. Nota com mais de 15 itens mostra 12 e recolhe o resto.
- "Ver os N itens do Mercado" virou "Como os itens entram no Mercado" (só o produto de cada item). Os atalhos de entrada desceram para depois da nota, e o aviso de como a leitura funciona subiu. As abas em duas linhas não cortam mais o item ativo.
- Sem SQL e sem função. Teste novo `tests/fiscal_nota_no_topo.test.mjs` (Chromium em 440 × 956, dono escuro e casa claro).

### 2. O que estamos fazendo
- Publicação pelo PR do lote e conferência da versão servida.

### 3. O que vamos fazer
- Validação do dono no iPhone.

## 21/12/2026 (6) · Orquestração automática de modelos e agentes (sem mudança no site)

### 1. O que fizemos
- Pedido do dono: descrever o resultado e deixar o Opus escolher agentes, modelos e paralelismo. Criados `Explore` (Haiku), `rac-investigador`, `rac-dev`, `rac-ux`, `rac-revisor` (Sonnet) e `rac-seguranca` (Opus) em `.claude/agents/`; Opus fixado como coordenador no `.claude/settings.json`.
- `CLAUDE.md`: seção "Orquestração", grill interno em "Antes de codificar" e duas contradições corrigidas. `docs/nuvem.md` com a equipe, os motivos e os limites; aviso de superado no roteiro antigo de `docs/radar.md`.
- Conferido no Claude Code 2.1.354 (`scripts/agentes_conferir.mjs`): os seis carregam com o modelo, o esforço e as ferramentas definidos (`Grep` e `Glob` não existem nessa versão; a busca vai pelo shell), e a promoção a Opus pela chamada funciona. Teste cego de escolha com dez pedidos típicos; as ambiguidades apontadas foram corrigidas.
- Revisão independente do diff e investigação de instruções antigas: ferramentas dos agentes viraram lista fechada (o `rac-dev` herdaria o merge do GitHub) e saíram ordens superadas ("o dono roda o SQL", "só com autorização") do README, do Inbox, do planejamento e de dois registros.
- Teste novo `tests/agentes.test.mjs`; sem SQL, sem função e sem mudança na versão do site.

### 2. O que estamos fazendo
- Publicação pelo PR do lote.

### 3. O que vamos fazer
- Observar a delegação automática na primeira sessão nova aberta no repositório.

## 22/12/2026 · Central de Ações validada no iPhone (versão 2026-12-21.2)

### 1. O que fizemos
- A Central de Ações do + (PR #329, mesclado com CI verde em 21/12/2026; site servindo `2026-12-21.2`, conferido) foi validada pelo dono no iPhone: tudo funcionando.

### 2. O que estamos fazendo
- Nada pendente deste lote.

### 3. O que vamos fazer
- Lacunas da Central de Ações (`docs/captura-acoes.md`) só quando o dono pedir o fluxo correspondente.

## 22/12/2026 (2) · Agenda no iPhone: urgente primeiro, grupos que recolhem e Desfazer (versão 2026-12-21.4)

### 1. O que fizemos
- Pedido do dono: analisar a Agenda no iPhone e corrigir. Medida no Chromium em 440 × 956 com dados fictícios: página de 7742 px, próxima ação só em 1618 px, três ações sem confirmação nem Desfazer, marca de prioridade atrás do ícone, formulário a 6800 px do topo e abertura direta rolada 136 px.
- Agora: próxima ação antes do calendário, grupos que recolhem, item e botões num bloco só, aviso com Desfazer, lembrete na folha do + (com a data do dia escolhido) e página que relê ao salvar, leitura parcial sem "nada atrasado", abertura no topo (vale para todas as páginas).
- A revisão independente achou uma falha antiga em `pessoalGravar`: em rede ruim, uma gravação já substituída voltava pela nova tentativa. Corrigida para todas as páginas.
- Testes novos `tests/agenda_iphone.test.mjs` e `tests/pessoal_gravar.test.mjs`. Sem SQL e sem função.

### 2. O que estamos fazendo
- Publicação pelo PR do lote e conferência da versão servida.

### 3. O que vamos fazer
- Validação do dono no iPhone.

## 22/12/2026 · Números das telas antigas também levam ao resultado (versão 2026-12-22.1)

### 1. O que fizemos
- Pedido do dono: depois dos quadros do Design System (21/12), os números em linha das telas antigas também viraram clicáveis. O rolar-e-destacar (`rkIrPara`) foi para o app.js, com o ligador comum `kLigar`.
- Ligados: Resumo (cada número → a seção dele), Saúde (números dos gráficos → o gráfico; semana → Treinos; musculação e esforço → histórico; estatísticas do treino → Gráficos), Painel (Alimentação e Compras online), Olivia (Agora e Médias → o gráfico Por dia já na métrica), medidas de peso e altura → o gráfico, Gastos da família/veículos → a lista, MBA (financeiro → todas as parcelas), Custos de IA, Sistema (IA → Custos de IA; sincronização → conflito ou Sincronizar agora), Vagas (compatibilidade → histórias STAR), Mercado (produto e preço → gráfico ou histórico de compras) e Radar (histórico de preço → a tabela).
- Sem SQL e sem função. `tests/kpi_destino.test.mjs` passou a reprovar caixa de números antiga sem destino.

### 2. O que estamos fazendo
- Publicação pelo PR do lote e conferência da versão servida.

### 3. O que vamos fazer
- Validação do dono no iPhone.

## 22/12/2026 · Plano de excelência: lotes 1 e 2 (versão 2026-12-22.2)

### 1. O que fizemos
- O dono decidiu o que fazer e o que não fazer; o plano ficou em `27-plano-de-excelencia.md`.
- Código do Lote 1: papel seguro sem rede, fila que não descarta em silêncio, registro arquivado que não avisa mais no servidor, backup pelo catálogo (105), falhas do aparelho da casa em Sistema e testes só com dados fictícios.
- Código do Lote 2: arquivo do Napper pelo atalho, aba Dia a dia fora da Olivia, aviso de domingo da Fernanda (106) e a regra de gasto do servidor gerada do núcleo.
- Revisão de segurança independente dos dois lotes, com os achados corrigidos.

### 2. O que estamos fazendo
- Publicação na ordem PR → 105 e 106 → função `garmin` → conferência do site e do backup.

### 3. O que vamos fazer
- Lote 3 (Personalizar dentro do RAC Hoje) e os seguintes, na ordem do plano.
- O dono manda um arquivo Medidas do Napper pelo atalho para confirmar o formato; a Fernanda ativa o aviso no aparelho dela.

## 22/12/2026 · Lotes 1 e 2 em produção e Lote 3 do plano de excelência (versão 2026-12-22.3)

### 1. O que fizemos
- Lotes 1 e 2 publicados e conferidos: PR #335, 105 e 106 aplicadas, função `garmin` v48, site 2026-12-22.2. O backup novo rodou em produção: 61 tabelas, 8.490 linhas, nenhuma falha, conferido (eram 11 tabelas).
- Código do Lote 3: "Personalizar esta tela" dentro do RAC Hoje (ordem, ocultar e componentes da Minha Casa com opções), Concluir, Adiar e Desfazer em Itens do dia e a contagem de uso das telas em Ajustes → Módulos.
- Testes novos em `tests/hoje_personalizar.test.mjs`. Telas conferidas no Chromium em 440 × 956, claro e escuro. Sem SQL e sem função.

### 2. O que estamos fazendo
- Publicação do Lote 3 pelo PR e conferência da versão servida.

### 3. O que vamos fazer
- O dono escolhe as opções dos Lotes 4 a 8 numa rodada só; depois eles seguem em lotes grandes.
- O dono manda um arquivo Medidas do Napper pelo atalho; a Fernanda ativa o aviso no aparelho dela.

## 22/12/2026 · Lote 3 no ar, escolhas dos Lotes 4 a 8 e lembrete com hora

### 1. O que fizemos
- **Lote 3 publicado**: PR #336 mesclado com o CI verde; site 2026-12-22.3 conferido no ar.
- **Escolhas do dono** para os Lotes 4 a 8 registradas em `docs/planejamento/27-plano-de-excelencia.md`.
- **Conferido em produção (só leitura)**: um arquivo de Registros do Napper chegou pelo atalho e entrou; o de Medidas ainda não foi testado. O atalho da nota "Lista de compras" nunca tinha rodado.
- **Lembrete com hora e confirmação do Napper publicados**: PR #337 mesclado com o CI verde; migrations 107 e 108 aplicadas, função `garmin` v49 e site 2026-12-22.4, conferidos por leitura. Falta ver o primeiro aviso real no iPhone.

### 2. O que estamos fazendo
- **Lista de compras pela nota do iPhone**: depende do teste do dono no iPhone, para saber se o atalho entrega o que está marcado.

- **Menu em cinco lugares e limpeza das telas** (site 2026-12-22.5, sem SQL e sem função): código e testes prontos na branch; publicação pelo PR.

### 3. O que vamos fazer
- Seguir com o resto do Lote 5 (núcleo por assunto, regra única da Agenda, leituras em páginas, teste diário de segurança).

## 22/12/2026 · Agenda única, leituras em páginas e segurança diária (Lote 5)

### 1. O que fizemos

- PR #338 (menu em cinco lugares e limpeza das telas) com CI verde, mesclado e publicado; site conferido na versão 2026-12-22.5.
- Lote novo implementado na branch: `NUCLEO.agendaAviso` é a regra da Agenda dos avisos e a função `garmin` usa a cópia gerada (`nucleo_agenda.js`). Diferenças corrigidas: aula do MBA que já
  passou não conta mais como atraso; candidatura com resultado não pede follow-up; fim de garantia e IPVA entram no resumo; falha de leitura estoura em vez de virar agenda vazia.
- Registros, produtos e notas passam a ser lidos em páginas de 1.000; há teste para as tabelas que só crescem.
- Workflow `seguranca-diaria.yml`: as conferências de produção sem login todo dia, às 6h23, com linha no Monitor.

### 2. O que estamos fazendo

- PR do lote (site 2026-12-22.6, sem SQL): falta CI, merge, publicar a função `garmin` e conferir.

### 3. O que vamos fazer

- Núcleo dividido por assunto, depois de medir o ganho no celular; Lote 6 (itens preparados a partir dos e-mails e prazo de devolução).

## 22/12/2026 · Lote 5 publicado e "Preparado para você" (Lote 6)

### 1. O que fizemos

- PR #339 mesclado com CI verde; função `garmin` v50 ativa e site 2026-12-22.6 conferidos. A conferência diária de segurança rodou em produção: 111 de 111.
- No CI do #339 um teste travou sem nome e o grupo foi cancelado aos 15 minutos; a repetição passou. Causa não identificada. O CI ganhou limite de 7 minutos por teste, para quem travar aparecer.
- Lote 6 implementado na branch: "Preparado para você" na Caixa de entrada (devolução, renovação, viagem, notas e garantias), a linha no RAC Hoje e a garantia oferecida junto do "Estou de acordo".

### 2. O que estamos fazendo

- PR do Lote 6 (site 2026-12-22.7, sem SQL e sem função): falta CI, merge e conferência do site.

### 3. O que vamos fazer

- Lote 7: calendário do iPhone por assinatura, preparador de consulta, livro do primeiro ano da Olivia e Pergunte ao RAC que calcula.

## 22/12/2026 · Lote 6 publicado e integrações e memória (Lote 7)

### 1. O que fizemos

- PR #340 mesclado com CI verde; site 2026-12-22.7 conferido no ar.
- Lote 7 implementado na branch: calendário do iPhone (`NUCLEO.agendaCalendario`, `GET ?cal=` na função `garmin`, cartão na Agenda), Preparar consulta, livro do primeiro ano e contas no Pergunte ao RAC.
- Revisão de segurança do calendário: a impressão digital do endereço entraria no backup e poderia ressuscitar um endereço desligado; corrigido no site e no servidor (migration 109, aplicada e conferida).
- Conferindo com as notas reais, "leite" somaria bolo de leite; agora só conta o produto que começa com a palavra e o resto é dito à parte.

### 2. O que estamos fazendo

- PR do Lote 7 (site 2026-12-22.8 e função `garmin`): falta CI, merge, publicar a função e conferir. A assinatura no Calendário do iPhone real ainda não foi testada.

### 3. O que vamos fazer

- Lote 8: cópia cifrada no Cloudflare R2, ensaio de restauração e folha de continuidade sem senhas.

## 22/12/2026 · Lote 7 publicado e continuidade (Lote 8)

### 1. O que fizemos

- PR #341 mesclado com CI verde; site 2026-12-22.8 e função `garmin` conferidos no ar (endereço de calendário errado responde 404).
- Lote 8 implementado na branch: cópia cifrada do backup no Cloudflare R2, chave de recuperação criada no aparelho, ensaio de restauração em Segurança e a folha "Se eu não puder ajudar".
- Os nomes de segredo pensados primeiro (`R2_*`) já são das Memórias; a cópia passou a usar `COPIA_R2_*` para não desviar as fotos.

### 2. O que estamos fazendo

- PR do Lote 8 (site 2026-12-22.9 e função `garmin`, sem SQL): falta CI, merge, publicar a função e conferir. A cópia real só sai depois de o dono criar o balde, os dois segredos e a chave.

### 3. O que vamos fazer

- Primeira cópia real e ensaio com o arquivo da chave.
- Lista de compras: espelho da nota do Notas ou retirada, conforme o teste no iPhone do dono.

## 22/12/2026 · Compromisso na Agenda (pedido do dono)

### 1. O que fizemos

- O dono assinou o calendário no iPhone real: a prévia trouxe os eventos, então o endereço funciona. Mas a ferramenta não se explicava: ele queria criar compromissos com título, hora e alerta, e o cartão ficava no fim da página.
- A Agenda ganhou "+ Novo compromisso" dentro do calendário, no dia escolhido, com hora, duração, alerta e anotação; tocar num compromisso edita ou exclui. A assinatura do iPhone foi para logo abaixo do calendário, recolhida e explicada.
- CI: os testes de tela buscavam fontes, escudos e o script do Google na internet; um site lento lá prendia a abertura da página e reprovava um teste ao acaso (PR #342). Agora esses endereços nem são procurados nos testes.

### 2. O que estamos fazendo

- Publicado no mesmo dia pelo PR #342, com o Lote 8: site 2026-12-22.10, migration 110 e função `garmin` conferidos. Falta o primeiro alerta real no iPhone.

### 3. O que vamos fazer

- Conferir com o dono o primeiro alerta real no iPhone.

## 23/12/2026 · Lista de compras espelha a nota do iPhone

### 1. O que fizemos

- O dono provou no iPhone que o Atalhos entrega a nota com o que está marcado; a Lista fica no site. Ele também cadastrou os segredos da cópia externa e criou a chave de recuperação.
- O que já existia só acrescentava itens e poria na Lista linhas que não são compra. Agora a nota manda: entra, marca, desmarca e sai conforme ela, por seção; o que é só do RAC fica à parte.

### 2. O que estamos fazendo

- CI: a parte 3 travou 15 minutos na `main` depois do merge (nada reprovou). O limite por teste não encerra o arquivo quando o navegador fica preso ao fechar; agora um vigia encerra só o arquivo preso aos 10 minutos e diz o nome dele.
- Publicado pelo PR #343 (site 2026-12-23.1, migration 111 e função `garmin`, conferidos) e provado no iPhone do dono: o atalho deixou a Lista igual à nota.
- Duplicar o "RAC guarda" para montar o atalho não funcionou para o dono: nenhum pedido chegou ao servidor. Montar a partir da leitura da nota funcionou, só com o cabeçalho da chave.

### 3. O que vamos fazer

- O dono liga a automação "Notas está Fechado". Conferir a primeira cópia externa, o ensaio e o primeiro alerta de compromisso.

## 24/12/2026 · Caixa de entrada inteligente e local das fotos

### 1. O que fizemos

- O dono provou o "RAC guarda" no iPhone e aprovou o desenho: a foto que chega já oferece criar uma memória ou entrar numa existente, com data, hora e local; o documento vem identificado e preenchido para conferir.
- O dono autorizou guardar o GPS exato das fotos; a regra antiga foi trocada nos documentos. Foto de casa ou do trabalho não aparece no mapa.
- Código, migration 112, testes e revisões de segurança e de defeitos feitos na branch `claude/vigilant-cerf-p8mq7x`.

### 2. O que estamos fazendo

- Publicado no mesmo dia pelo PR #345 e conferido: migration 112, funções `rac-ia` v39, `garmin` v56 e `rac-arquivos` v10, site 2026-12-24.1.
- Local das fotos que já estavam em Memórias: a rotina leu os arquivos sem falha, e quase todos vieram sem GPS (2 com local). O local só existe quando o iPhone o envia.
- O dono mandou duas fotos juntas e o atalho recusou: sem "Repetir com Cada", o Atalhos junta os arquivos e os nomes num campo só. O servidor passa a separar e a reconhecer o tipo pelo conteúdo, sem mudar o atalho; o grupo de fotos também ganha "É um abastecimento" (site 2026-12-24.2, função `garmin`).

### 3. O que vamos fazer

- O dono manda várias fotos de novo pelo atalho, liga a Localização nas opções de compartilhar, marca a casa e confere no iPhone.

## 24/12/2026 · Caixa de entrada sem arquivo repetido

### 1. O que fizemos

- Pedido do dono pela fila do site: garantir que fotos e arquivos enviados do celular não fiquem duplicados. Memórias já recusava o mesmo arquivo; a Caixa de entrada não.
- Código, migration 113 e testes: o mesmo conteúdo não entra de novo pelo atalho nem pelo botão +, e a foto com a mesma data e hora de outra aparece como "Pode ser repetida".

### 2. O que estamos fazendo

- Site 2026-12-24.3, migration 113 e função `garmin`: revisão e publicação em andamento.

### 3. O que vamos fazer

- O dono envia as fotos pelo atalho e confere no iPhone a resposta de foto já guardada.

## 25/12/2026 · Caixa de entrada sem arquivo repetido: revisão e banco

### 1. O que fizemos

- Lote de 24/12 retomado (o PR anterior tinha parado com o CI reprovado). As revisões acharam uma perda possível: item cujo arquivo não chegou ao armazenamento fazia o reenvio ser recusado. A 113 passou a exigir que o arquivo exista.
- A Caixa também avisa documento repetido e o que foi guardado sem internet; o aviso se atualiza ao reabrir; no envio de vários, um arquivo com problema não segura os outros.
- Migration 113 aplicada e conferida em produção.

### 2. O que estamos fazendo

- Merge, função `garmin` e site 2026-12-24.3, nesta ordem.

### 3. O que vamos fazer

- O dono envia as fotos pelo atalho e confere no iPhone a resposta de foto já guardada.

## 25/12/2026 · Atalho RAC guarda sem limite de quantidade

### 1. O que fizemos

- Pedido do dono pela fila do site. Os registros da função mostraram a causa: acima de 40 MB o envio era recusado, e perto de 100 MB a função caía por memória.
- A função `garmin` passa a ler o envio em fluxo: qualquer quantidade de arquivos, até 150 MB por vez e 25 MB por arquivo, sem mudar o atalho do iPhone. Medido no Deno local, com o conteúdo conferido por hash.

### 2. O que estamos fazendo

- Site 2026-12-25.1 e função `garmin` v59 publicados (PR #350). A conferência em produção achou um defeito com chave inválida (envio pendurado); correção em publicação.

### 3. O que vamos fazer

- O dono manda um grupo grande de fotos pelo atalho e confere a resposta no iPhone.

## 26/12/2026 · Central de Notificações: três correções da revisão independente

### 1. O que fizemos
- **Correções (achados da revisão de 18/12, cujo PR #291 o dono fechou; refeitas sobre a `main` atual, a pedido dele):**
  - O Telegram da rotina das 6h (`garmin`) obedece à Central e só roda com o bot configurado.
  - A tela dos bancos deixou de dizer "por importação, sem conexão": a conexão pelo Open Finance existe, o que não existe é o aviso do banco. A tela continua sem ler `mf_*`.
  - O Histórico marca os avisos que saíram com o sino desligado.
- **Testes:** `notificacoes`, `minhas_financas`, `inbox_notificacao_abrir`, `timeline_tela`, `design_system`, `rac_tech`, `resumos`, `garmin_repescagem`, `monitor_alerta` e `estrutura` passaram (149 de 149). A checagem de tipos da `garmin` dá os mesmos 82 erros antigos antes e depois. Versão `2026-12-26.1`.

### 2. O que estamos fazendo
- **Publicado e conferido (26/12):** PR #352 com os 6 jobs do CI verdes, mesclado (`98398ca`). Função `garmin` v61 publicada pelo workflow `garmin-publicar` (CLI 3.8.0, testes da função antes) a partir da `main`. O site serve `2026-12-26.1`, com `js/ajustes.js` e `sw.js` iguais aos da `main`.

### 3. O que vamos fazer
- Nada pendente desta correção.


## 26/12/2026 · Memórias: marcar qualquer pessoa nas fotos (Etapa 1)

### 1. O que fizemos
- Pedido do dono, com o plano fechado em perguntas: antes só dava para marcar os quatro nomes fixos no código.
- Seletor novo (`js/pessoas.js`) em Adicionar, foto aberta, momento e Caixa: casa, mais marcados e "＋ Pessoa", que acha ou cria. O filtro da busca usa a mesma lista. Dono e Fernanda igual.
- Tela Pessoas: contagem, fotos de cada um, renomear, juntar (com confirmação) e tirar, pela função `mem_pessoa_trocar`. Migration 114 aplicada em 26/12/2026 e conferida (mesmo hash do arquivo, sem acesso anônimo).
- A revisão independente achou sete pontos, todos corrigidos; os dois graves perdiam marcação com rede ruim. Corrigido também o aviso de sucesso que sumia antes de ser lido.
- **Testes:** `memorias_sql`, `memorias_nucleo`, `memorias_tela` e `caixa_tela` passaram; validação visual por simulação em 440 × 956, 820 e 1440 px, claro e escuro. Versão `2026-12-26.2`.

### 2. O que estamos fazendo
- **Publicado e conferido:** PR #353 com o CI verde, mesclado (`d68cff2`); o site serviu `2026-12-26.2`, com os arquivos iguais aos da `main`.

### 3. O que vamos fazer
- Etapa 2, já aprovada: selecionar várias fotos e marcar todas de uma vez.
- O dono confere no iPhone.

## 27/12/2026 · Memórias: marcar pessoas em várias fotos de uma vez (Etapa 2)

### 1. O que fizemos
- "Selecionar" nas telas com fotos: escolhe foto, dia ou momento inteiro, e "Quem aparece" marca ou tira de todas numa chamada só (`mem_pessoas_marcar`, migration 115, aplicada em 27/12/2026 e conferida pelo hash).
- A revisão independente achou sete pontos, todos corrigidos. O principal: duas pessoas marcando ao mesmo tempo perdiam uma marcação; a correção foi provada com duas conexões num Postgres 16 temporário.
- **Testes:** `memorias_tela` e `memorias_sql` passaram; validação visual por simulação em 440 × 956, 820 e 1440 px, claro e escuro. Versão `2026-12-27.1`.

### 2. O que estamos fazendo
- PR, CI e publicação do site `2026-12-27.1`.

### 3. O que vamos fazer
- O dono confere as duas etapas no iPhone.

## 27/12/2026 · Viagens: preço das passagens e custo da viagem inteira

### 1. O que fizemos
- Pedido do dono, com o escopo fechado em três rodadas de perguntas; todas as entregas num lote só.
- Módulo `#viagens`, dono e Fernanda: criar (ou contar numa frase), veredito contra os últimos 12 meses, melhor voo e o do seu jeito, custo total com "falta cotar", avisos, parecer da IA, print de cotação, Comprei e datas vizinhas (`docs/viagens.md`).
- Histórico de um ano com os microdados públicos da ANAC: 2.182 rotas domésticas, 17,9 milhões de linhas lidas, resumidas em 2,3 MB. Um robô atualiza duas vezes por mês.
- Achado no caminho e corrigido: a ação `caixa.identificar` devolvia o resultado num campo que o servidor não lia, então cada identificação de documento era paga e voltava vazia (4 usos).
- Revisões independentes de segurança (nada crítico nem alto) e de código (18 pontos), corrigidas antes de publicar. As principais: aviso de menor preço que se perdia numa queda lenta, página aberta com preço velho, consulta em dobro ao criar, custo trocado que não valia e cota do dia que zerava ao apagar a viagem.
- Migration 116 aplicada em 27/12/2026 e conferida por leitura.
- **Testes:** regras, função, banco (PGlite) e tela (Chromium, 440 × 956, claro e escuro) do módulo passaram; suíte do site em partes. Versão `2026-12-27.2`, seguida da `2026-12-27.3`.
- **Publicado:** PR #355 mesclado com o CI verde, funções `viagens` (v3) e `rac-ia` (v40), site conferido no ar, 117 aplicada.
- **Prova real em produção** com uma viagem de teste (apagada em 28/12, com o aceite do dono): preço lido, veredito, parecer da IA (US$ 0,0037) e quatro consultas. Ela mostrou que o Google só manda os 60 dias com um aeroporto de cada lado; corrigido na `2026-12-27.3` (PR #356, função `viagens` v4) e conferido em produção: dois aeroportos de saída, 61 dias. A rotina de hora em hora rodou sozinha com sucesso.

### 2. O que estamos fazendo
- Nada em andamento: módulo publicado.

### 3. O que vamos fazer
- O dono confere no iPhone e liga as notificações nos aparelhos.

## 29/12/2026 · Viagens: tela refeita com o retorno do dono

### 1. O que fizemos
- O dono criou a primeira viagem real e achou a tela confusa e incompleta. Causa: dez blocos com o mesmo peso, a resposta (compro ou espero?) fora do topo, o preço em três unidades, a volta escondida e gráficos sem dizer trecho e período.
- Página refeita: resposta e faixa normal das datas no topo, tudo no total do grupo, abas Voos, Custo total e Histórico, volta e vendedores buscados sozinhos ao criar.
- Gráficos com trecho, período e número de pessoas escritos em cima; datas, horários e passageiros num cartão só; preço-alvo com o preço de hoje, o normal e valores prontos para tocar.
- **Testes:** regras, função e tela do módulo passaram; tela vista em 440 × 956 (claro e escuro) e em 1280 px. O teste da releitura passava por engano (o banco simulado não ordenava as leituras) e foi corrigido. Versão `2026-12-29.1`.

### 2. O que estamos fazendo
- Publicado no mesmo dia: PR #358 mesclado, site `2026-12-29.1` e função `viagens` v5.

### 3. O que vamos fazer
- O dono confere no iPhone e liga as notificações nos aparelhos.

## 29/12/2026 · Viagens: companhias na tela, detalhe do voo, compra e ida ao aeroporto

### 1. O que fizemos
- Pedido do dono, com seis decisões aprovadas numa rodada: trocar de companhia na própria tela, ver os preços antes de criar a viagem, detalhe do voo e das tarifas, botão que leva à companhia, e carro, ônibus e Uber lado a lado com a conta aberta. Guarulhos entrou nas referências e o carro usa 12 km/l.
- Pedágio pesquisado praça a praça: o de Congonhas estava R$ 7,50 abaixo do real (faltava a Castelinho na volta).
- A compra passa por uma página separada (`comprar.html`), para não afrouxar a proteção do site.
- Migration 118 (prévia sem viagem), aplicada em 29/12/2026 e conferida por leitura.
- Revisões independentes: segurança (nada crítico nem alto) e código (12 pontos), todos corrigidos antes de publicar. Os principais: o voo consultado sumia da lista, o preço não contava a volta mais cara e a viagem comprada esquecia a companhia escolhida.
- **Testes:** regras, função, banco (PGlite) e tela do módulo passaram; tela vista em 440 × 956 (claro e escuro) e 1440 px. Versão `2026-12-29.2`.

### 2. O que estamos fazendo
- Publicado em 29/12/2026: PR #359 mesclado com o CI verde, função `viagens` v6 e site `2026-12-29.2` conferidos no ar.

### 3. O que vamos fazer
- O dono abre um link de compra de cada companhia no iPhone: é a única parte que não dá para provar sem o login dele.
- Revisar o pedágio da Castello Branco no fim de março de 2027, quando passa a ser eletrônico.

## 29/12/2026 · Viagens: calendário de preços, hotel, mala no total, milhas, frente a frente e depois da compra

### 1. O que fizemos
- Pedido do dono ("pode seguir com todas as ideias"): as sete ideias do relatório anterior num lote só, sem contratar nada.
- **Antes de comprar:** calendário com o preço do grupo em cada dia de ida (1 consulta), hotéis da cidade ou do bairro, mala despachada dentro do total, frente a frente de até 3 companhias, conta de milhas e uma faixa que fica no topo ao rolar.
- **Depois de comprar:** código da reserva, aviso quando o check-in abre e na véspera, prazo de desistência, mudança de horário e lista do que levar.
- Migration 119 (aplicada em 29/12/2026 e conferida por leitura): coluna `bilhete`, gravação de um pedaço por vez (`viagens_bilhete`) e cópia de segurança sem o código da reserva.
- **Prova real da fonte:** o calendário só responde com um aeroporto de cada lado e devolve 90 dias já no preço do grupo; hotéis funciona.
- Três revisões independentes (segurança, código e tela), com todos os pontos corrigidos. Os principais: a cópia de segurança levava o código da reserva; marcar um item no celular de um podia apagar o que o outro gravou; o calendário não acompanhava uma mudança grande de data; e um total incompleto aparecia como o menor.
- **Testes:** regras, função, banco (PGlite) e as 15 provas de tela do módulo passaram; tela vista em 440 × 956. Versão `2026-12-29.3`.

### 2. O que estamos fazendo
- Publicado em 29/12/2026: migration 119, PR #361 mesclado com o CI verde, funções `viagens` e `rac-ia` e site `2026-12-29.3` conferidos no ar (arquivos servidos iguais aos da `main`).

### 3. O que vamos fazer
- O dono abre um link de compra de cada companhia e confere a faixa do topo no iPhone: são as duas partes que não dá para provar daqui.
- Revisar o pedágio da Castello Branco no fim de março de 2027, quando passa a ser eletrônico.

## 29/12/2026 · Viagens: a conta aberta do total e o mês de cada valor do ano

### 1. O que fizemos

- Pedido do dono: não dava para entender como R$ 1.442 virava R$ 2.042, nem quando foram o menor e o preço do meio do ano. O total de cada companhia agora abre a conta item por item (passagens com taxas, mala, combustível, pedágio e estacionamento), com a soma exata, no "Ver os preços agora" e na página da viagem.
- O painel do ano diz o mês da compra do menor preço, os meses mais barato e mais caro para comprar e traz o gráfico mês a mês. O "Menor em 60 dias" diz o dia. A fonte (ANAC) só publica o mês da venda, e a tela diz isso.
- Testes: núcleo e tela de Viagens, com a soma das parcelas conferida contra o total, 440 × 956. Só site (2026-12-29.4), sem banco nem função.

### 2. O que estamos fazendo

- Levantamento da passagem mais barata nos feriados do ano para os destinos cadastrados (pedido do mesmo dia; muda a decisão de deixar feriados de fora).

### 3. O que vamos fazer

- Publicar o levantamento dos feriados e conferir a primeira leitura real.

## 29/12/2026 · Viagens: a passagem mais barata em cada feriado do ano

### 1. O que fizemos

- Pedido do dono: cadastrar só os destinos e receber o levantamento dos feriados do ano. Sete perguntas respondidas por ele fecharam a proposta (releitura a cada 15 dias; o resto como recomendado).
- Página nova `#viagens/feriados`: o feriado mais barato do ano, a lista por destino ou por feriado, o mais barato saindo depois das 17h, a conta com mala e aeroporto no toque e "Acompanhar este feriado", que abre a viagem já preenchida.
- A função `viagens` lê 3 feriados por vez com a tela aberta e o resto pela rotina de hora em hora, sem tirar a vez das viagens acompanhadas, e avisa quando a passagem de um feriado baixa 10% ou mais.
- Banco: migration 120 (tabela `viagens_destinos` e o tipo de leitura "feriado").
- Testes: datas dos feriados, fila, quedas, função, banco (PGlite) e tela (440 × 956 e computador).
- Duas revisões independentes (segurança e código). Corrigido antes de publicar: o levantamento podia tirar a vez da viagem acompanhada, gastar a cota do mês inteiro em poucos dias e chamar a função sem parar quando a lista mudava em outro aparelho.

### 2. O que estamos fazendo

- Publicação: migration 120, função `viagens` e site 2026-12-29.5, nesta ordem.

### 3. O que vamos fazer

- O dono cadastra os destinos; a primeira leitura real acontece nessa hora.
- O Natal de 2027 entra sozinho quando as vendas abrirem, por volta de 30/01/2027.

## 30/12/2026 · Viagens: acompanhar com um toque e a lista com os 12 meses

### 1. O que fizemos

- O lote dos feriados foi publicado em 29/12: PR #364 mesclado, migration 120, função `viagens` versão 8 e site 2026-12-29.5. A primeira leitura real funcionou.
- Pedido do dono: "Acompanhar" parecia sumir com a viagem e as telas estavam desconexas. Causa: o botão só abria um formulário preenchido, e sem salvar no fim nada era criado.
- Agora o toque cria a viagem, consulta o preço e leva para Acompanhando. Nova navegação fixa entre Acompanhando, Feriados e Nova viagem.
- Acompanhando mostra, em cada viagem, o preço de hoje, o que fazer e o gráfico dos últimos 12 meses da rota, sem precisar abrir.
- Só site, sem banco nem função. Testes de tela em 440 × 956 (claro e escuro) e no computador.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.1 pelo PR deste lote.

### 3. O que vamos fazer

- O dono confere no iPhone o toque em Acompanhar e os links de compra.

## 30/12/2026 · Rotina da Olivia pelo CSV do Napper e pendências que se resolvem

### 1. O que fizemos

- Dois pedidos do dono: receber o CSV do Napper para trazer a rotina da Olivia, e poder dizer se uma pendência do Hoje foi resolvida.
- Causa do primeiro: os registros já entravam no banco, mas nenhuma tela mostrava a rotina; pelo + ou junto com outros arquivos, o CSV parava na Caixa.
- Causa do segundo: o item levava só ao início da página da pessoa e não havia como responder. Por isso ele continuava aparecendo.
- Implementado: aba Rotina na Olivia, leitura do CSV em todas as entradas e a folha que pergunta se a pendência foi feita, com Desfazer. Corrigido também o dia dos registros feitos depois das 21h, que caíam no dia seguinte.
- Testes novos em `tests/rotina_pendencias.test.mjs`, no núcleo e no navegador em 440 × 956. Conferido em tema claro e escuro.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.2 e da função `garmin` pelo PR deste lote. Sem migration.

### 3. O que vamos fazer

- O dono importa um arquivo novo do Napper e confere a Rotina e a folha da pendência no iPhone.
- O arquivo de Medidas do Napper segue sem teste com um arquivo real.

## 30/12/2026 · Validação de design e Lote 1 de acabamento

### 1. O que fizemos

- Pedido do dono: validar o design do site com a skill frontend-design. Foram abertas 44 telas do dono e 14 da Fernanda no Chromium com dados simulados, no tamanho do iPhone 16 Pro Max e no computador. O resultado foi um relatório com três lotes propostos.
- O dono aprovou o Lote 1, só defeitos: texto de botões e abas no centro, seta que segue o número em Produtividade e Resumo, "pediatra" na Olivia, unidade de peso sem repetição, cantos e dia da semana, contraste de etiquetas, letra dos gráficos, placar de Esportes numa linha e plurais do Radar.
- Correção do próprio relatório: em Aniversários, os dois botões acesos só apareciam com a lista vazia; com aniversários cadastrados já estava certo.
- Teste novo `tests/acabamento_lote1.test.mjs`: passa agora e reprova inteiro no código anterior.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.3 pelo PR deste lote. Só site, sem banco nem função.

### 3. O que vamos fazer

- O dono confere no iPhone e decide sobre os Lotes 2 (abas, espaçamento, indicadores, emojis) e 3 (topo do Hoje, nomes repetidos e textos de abertura).

## 30/12/2026 · Validação de design, Lotes 2 e 3

### 1. O que fizemos

- O Lote 1 foi publicado pelo PR 367 e conferido no ar (2026-12-30.3).
- O dono pediu para corrigir também os Lotes 2 e 3.
- Lote 2: um desenho só de aba e filtro, 16 px entre cartões, indicadores com o mesmo fundo e emojis de botões, títulos e selos trocados por ícone de linha, só na exibição.
- Lote 3: paisagem do RAC Hoje com a saudação, o tempo e o botão de atualizar dentro, mudando com a hora e a chuva; indicadores antes da nota; página das capturas chamada de "Capturas"; textos longos em "Como funciona"; tabela técnica do Inbox só em Gerenciar contas; voltar flutuante só com a página rolada; MBA começando por curso e próxima aula.
- Achado durante os testes: com a nota mais abaixo, a barra do celular cobria o Salvar. A edição agora abre no centro da tela.
- Teste novo `tests/acabamento_lote2.test.mjs`. Conferido no Chromium em 440 × 956 e no computador, claro e escuro, dono e Fernanda.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.4 pelo PR deste lote e, depois, da função `garmin`, que muda só o nome nas respostas dos atalhos e nos resumos. Sem migration.

### 3. O que vamos fazer

- O dono confere no iPhone o topo do Hoje em horários diferentes e o nome novo no menu.

## 30/12/2026 · Folha "Se eu não puder ajudar" retirada

### 1. O que fizemos

- Lotes 2 e 3 da validação de design publicados pelo PR 368 e conferidos no ar (site 2026-12-30.4, função `garmin` v63).
- Pedido do dono: tirar de Segurança o cartão "Se eu não puder ajudar", que ele considera inútil. O banco foi conferido antes: a folha nunca foi preenchida. Saíram a tela, o código e os testes dela. A cópia fora do RAC, no mesmo arquivo, continua igual.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.5 pelo PR deste ajuste. Só site.

### 3. O que vamos fazer

- O dono confere no iPhone o topo do Hoje em horários diferentes.

## 30/12/2026 · Página Assinaturas e nota sem entrada

### 1. O que fizemos

- A retirada da folha "Se eu não puder ajudar" foi publicada pelo PR 369 e conferida no ar (site 2026-12-30.5).
- Página **Assinaturas**, só do dono: confirma com um toque o que veio do e-mail, cadastra à mão, soma o gasto, mostra a previsão, busca recibos dos últimos 12 meses e separa as encerradas. A renovação entra na Agenda e no resumo da manhã 3 dias antes.
- Correções na detecção: mês sem recibo não quebra mais o ritmo, aviso de falha não conta como recibo e cada serviço cobrado pela Google ou Apple aparece separado.
- Central Fiscal: botão **Não dar entrada**, com Desfazer e a lista "Sem entrada".
- Suíte completa rodada; os testes que fixavam o comportamento antigo foram atualizados. Página conferida no Chromium em 440 × 956, claro e escuro, com dados fictícios.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.6 pelo PR deste lote e, depois, da função `garmin`, que passa a ler as renovações no resumo da manhã. Sem migration.
- Lista de compras para a nota do iPhone: levantamento feito, decisões com o dono. Nada construído.

### 3. O que vamos fazer

- O dono abre Assinaturas no iPhone, confirma as reais e toca em "Buscar recibos antigos" (a busca ainda não foi testada com a caixa dele).
- Construir o envio da lista para a nota depois das respostas do dono.

## 30/12/2026 · Lista de compras vai para a nota do iPhone

### 1. O que fizemos

- Assinaturas e "Não dar entrada" publicados pelo PR 370 e conferidos no ar (site 2026-12-30.6, função `garmin` v64). No caminho, os testes de tela deixaram de depender da internet.
- O dono aprovou as três decisões do envio da Lista para a nota.
- Servidor: o atalho manda o texto da nota e recebe só o que falta nela. Tela: botão no iPhone, "Pôr na nota" nas sugestões do estoque e o passo a passo do Atalho 6.

### 2. O que estamos fazendo

- Publicação do site 2026-12-30.7 pelo PR deste lote e, depois, da função `garmin`. Sem migration.

### 3. O que vamos fazer

- O dono testa no iPhone a ação do Notas que acrescenta item de lista e manda um print. Conforme o lugar em que o item cair, ajustar a leitura das seções.

## 30/12/2026 · Lista para a nota: teste no iPhone e leitura das seções

### 1. O que fizemos

- Envio da Lista para a nota publicado pelo PR 371 e conferido no ar (site 2026-12-30.7, função `garmin` v65).
- O dono testou no iPhone a ação "Afixar Item de Checklist": o item entra com caixinha, logo abaixo da última.
- Texto solto no fim da nota não vira mais nome de seção quando um item é acrescentado depois dele. O passo a passo do Atalho 6 usa o nome da ação como aparece no iPhone.

### 2. O que estamos fazendo

- Site 2026-12-30.8 publicado pelo PR 372 e conferido no ar. Função `garmin` publicada depois (v66). Sem migration.
- Um teste de tela que falhava só das 21h à meia-noite, por causa do fuso, foi corrigido.

### 3. O que vamos fazer

- O dono monta o Atalho 6 e roda uma vez; depois, liga a automação ao abrir o Notas.

## 31/12/2026 · Lista para a nota provada no iPhone

### 1. O que fizemos

- O dono montou o Atalho 6 e o envio funcionou: o item posto no site entrou na nota compartilhada e a leitura seguinte o confirmou.
- O passo a passo do Atalho 6 parte de uma cópia do "Nota para o RAC" e usa os nomes que aparecem no iPhone.
- Pedido do dono: o que acabou de ser posto na Lista e o botão "Mandar para a nota agora" subiram para logo abaixo do campo de adicionar; antes ficavam depois da nota inteira. Site 2026-12-31.1 publicado pelo PR 374 e conferido no ar.
- Pedido do dono: o item mandado pelo RAC entra no topo da nota, e não na última seção. Resolvido no atalho, com "Afixar à Nota" → Prefixar, e provado no iPhone dele. O primeiro teste entrou sem caixinha porque faltava o espaço entre os colchetes.

### 2. O que estamos fazendo

- Publicação do site 2026-12-31.2, que leva esses passos para o guia do Atalho 6. Sem migration e sem mudança de função.

### 3. O que vamos fazer

- O dono liga a automação ao abrir o Notas e usa por alguns dias.

## 31/12/2026 · Governança do agente e restrições que o dono não decidiu

### 1. O que fizemos

- Auditoria das sessões e revisão de regras, agentes, prompts, código, testes e documentos, a pedido do dono.
- `CLAUDE.md`: saiu o veto ao LinkedIn e entrou a seção GOVERNANÇA; quatro linhas repetidas saíram para manter o teto de 20 KB. Agentes de revisão, segurança e investigação ajustados.
- RAC Knowledge: regra e decisão novas precisam dizer quem decidiu (dono ou agente); o CI confere.
- Saúde: a IA pode explicar exames, remédios e sintomas; a informação geral sai separada dos números da pessoa; ficou um aviso médico só, no fim da página.
- Viagens: a busca de hotel aceita bairro, praça, avenida, endereço e CEP. Documentos: "Achar o manual" na nota e na garantia. Radar: a coleta liga sem o "conferi os termos".
- Fontes externas com avaliação própria no Documento 05, seção 7.

### 2. O que estamos fazendo

- PR do lote com o CI completo; depois do merge, publicação das funções `rac-ia` e `viagens` e do site 2026-12-31.3. Sem migration.

### 3. O que vamos fazer

- O dono testa no iPhone uma pergunta de saúde, uma busca de hotel por bairro e o "Achar o manual".

## 01/01/2027 · Adiar com calendário

### 1. O que fizemos

- Pedido do dono: Adiar abre um calendário para escolher o dia, no RAC Hoje, na folha do item, no follow-up da Agenda e nos Sinais. Antes o Hoje adiava direto para amanhã e a Agenda, 3 dias.
- Pedido do dono: aniversário não tem mais Adiar; um aniversário já adiado volta a aparecer.
- "N adiados · mostrar" ganhou Desfazer, para não perder os dias escolhidos.
- O CI achou a versão esquecida no `index.html` e testes que quebravam na virada do mês e do ano (três já falhavam na `main`); corrigidos. Consumo e Comparar usavam o dia em UTC e agora usam o dia local.
- Testes dos módulos tocados (208) passaram. Capturas no Chromium em 440 × 956 (claro e escuro) e 1280 × 800.

### 2. O que estamos fazendo

- PR do lote com o CI completo; depois do merge, publicação do site 2027-01-01.1. Sem migration e sem função.

### 3. O que vamos fazer

- O dono confere o calendário no iPhone.

## 01/01/2027 · Backup no Google Drive a cada 3 dias

### 1. O que fizemos

- O lote anterior (Adiar com calendário) foi mesclado pelo PR 377 e o site 2027-01-01.1 foi publicado e conferido.
- Pedido do dono: backup automático a cada 3 dias na conta dele do Google Drive. Implementado na função `garmin` (`drive.ts`), na migration 121 e na Segurança (quadro "Cópia no Google Drive"): arquivo cifrado com a chave que já existe, pasta própria, 30 cópias, aviso quando parar.
- Revisão de segurança do desenho antes do código. Ela achou que desconectar o Gmail no Inbox derrubaria também o Drive (o Google revoga o aplicativo inteiro); corrigido no `rac-inbox`.
- Revisão independente do código, com cinco ajustes: reconectar reaproveita a mesma pasta, conta errada não ganha pasta, tentativa interrompida aparece na tela, a atualização da página espera a cópia e a função solta memória antes de cifrar.
- Testes novos em `tests/copia_drive.test.mjs` (rede falsa, Postgres de verdade e tela em 440 × 956, claro e escuro). Política de privacidade atualizada.

### 2. O que estamos fazendo

- Migration 121 aplicada em produção e conferida por leitura, antes do merge (o CI confere o banco real).
- PR 378 com o CI completo; depois do merge, publicação das funções `garmin` e `rac-inbox` e do site 2027-01-01.2.

### 3. O que vamos fazer

- O dono liga a Google Drive API no Google Cloud e toca em Conectar, em Segurança. Até lá nenhuma cópia vai para o Drive.
- Decisão do dono em aberto: incluir Minhas Finanças nas cópias automáticas (hoje só saem no backup baixado).

## 01/01/2027 · Correção da primeira cópia no Drive

### 1. O que fizemos

- PR 378 mesclado; funções `garmin` v67 e `rac-inbox` v41 e site 2027-01-01.2 publicados e conferidos. O dono ligou a Drive API e conectou a conta.
- A primeira cópia falhou: a função `cifrar` importada tinha o mesmo nome de uma que já existia no `index.ts` da `garmin`. Corrigido, com teste que vale para todas as Edge Functions.
- Decisão do dono: a cópia no Drive passa a levar tudo, inclusive Minhas Finanças, Inbox, fotos e PDFs.
- Pedido do dono: em Segurança, o que tem ação fica no topo e o que é informação, embaixo.
- PR 379 (correção) mesclado e função `garmin` publicada; primeira cópia real no Drive feita e conferida (4,1 MB).
- PR 380 mesclado e site 2027-01-01.3 publicado e conferido: Segurança com as ações em cima e as informações e relatórios embaixo; no computador, dois quadros por linha.
- PR 381 mesclado, com o CI completo verde: migration 122 aplicada e conferida por leitura (permissões, RLS, agendamentos), função `garmin` publicada e site 2027-01-01.4 conferido. A revisão de segurança levantou quatro pontos, todos corrigidos antes de publicar.
- Cópia dos dados com Minhas Finanças e Inbox feita no Drive (4,3 MB, 85 tabelas). Primeiro envio das fotos, dos PDFs e dos vídeos completo em 28 minutos: 441 arquivos (453 partes, 1,45 GB), sem falha.

### 2. O que estamos fazendo

- Nada em andamento neste lote.

### 3. O que vamos fazer

- Conferir a próxima cópia automática, três dias depois da última.

## 01/01/2027 · Arquivos do celular primeiro em Capturas e aviso no RAC Hoje

### 1. O que fizemos

- Pedido do dono, com as decisões fechadas por perguntas antes de codificar (skill de grilling pedida por ele). Em Capturas, as fotos, os vídeos e os documentos pendentes abrem a lista; "Preparado para você", o aviso de mais de 3 dias e "Arquivar tudo" foram para depois deles. Uma linha no alto diz quantos itens vieram do e-mail.
- No RAC Hoje, cartão "N arquivos para organizar" logo abaixo da saudação, com miniaturas, Organizar agora e Depois (esconde até amanhã ou até chegar arquivo novo).
- O primeiro CI do PR #383 reprovou: o Hoje usava código de dentro de Capturas, o que a arquitetura proíbe. O cartão passou a ler da fonte leve `js/fonte-captura.js`. O teste da Agenda no iPhone falhou por corrida anterior ao lote (a folha do + cresce quando o formulário chega e o Fechar sobe 399 px); ele agora espera o formulário.
- Só site (versão 2027-01-01.5): sem migration, sem função, sem IA. Teste novo `tests/captura_topo.test.mjs`, com Chromium em 440 × 956, claro e escuro.

### 2. O que estamos fazendo

- Publicação pelo PR deste lote: o merge depende do CI verde, e a versão servida é conferida depois dele.

### 3. O que vamos fazer

- O dono confere no iPhone 16 Pro Max, com as fotos reais.
- Recomendação do agente: fixar a altura da folha "Novo compromisso" enquanto carrega, para o Fechar não sair do lugar.

## 01/01/2027 · Vídeo de Capturas em Memórias, com miniatura e álbum

### 1. O que fizemos

- O lote anterior (arquivos primeiro em Capturas e aviso no Hoje) foi mesclado pelo PR #383 com o CI verde, e o site servia a versão 2027-01-01.5 na conferência.
- Pedido do dono, com um vídeo da Olivia em Capturas: guardar em um álbum de Memórias, e não na Biblioteca, e ver a miniatura sem precisar abrir o vídeo.
- Causa: Capturas só reconhecia foto e PDF (`cxiCuida`); vídeo caía no cartão genérico, que sugere a Biblioteca. O vídeo agora usa o cartão da foto, com data e local do arquivo, Criar memória, Memória existente e o novo **Pôr num álbum** (vale também para fotos), com quem aparece e Desfazer.
- Miniatura com o quadro do vídeo em Capturas, no cartão do Hoje e em Memórias, inclusive para vídeo antigo guardado sem capa. O envio ganhou mais tempo para fazer a capa.
- Corrigido o aviso "guardado em…", que sumia no redesenho seguinte.
- Só site (versão 2027-01-01.6): sem migration, sem função, sem IA.

### 2. O que estamos fazendo

- Lote na branch `claude/awesome-fermi-ap7zmb`; PR, CI e publicação são conferidos depois deste registro.

### 3. O que vamos fazer

- Validação do dono no iPhone com os vídeos reais: o Chromium dos testes não lê o formato de vídeo do iPhone (HEVC).

## 01/01/2027 · Separar um conjunto de Capturas em memórias e álbuns diferentes

### 1. O que fizemos

- O lote anterior (vídeo em Memórias) foi mesclado pelo PR #384 com o CI verde, e o site 2027-01-01.6 foi conferido. O dono mostrou a miniatura do vídeo funcionando no iPhone.
- Pedido do dono: num conjunto de 15 arquivos do mesmo dia, guardar cada parte num lugar diferente. O cartão ganhou **Selecionar**, com blocos por horário e uma barra que acompanha a rolagem; o que não foi escolhido continua no cartão.
- Corrigido no mesmo cartão: o horário mostrava só a primeira e a última foto da lista ("08:20" num conjunto de 08:20 a 20:48); o mesmo vídeo enviado duas vezes não era avisado; "+7" agora abre o resto das miniaturas.
- Só site (versão 2027-01-01.7): sem migration, sem função, sem IA.

### 2. O que estamos fazendo

- Lote na branch `claude/awesome-fermi-ap7zmb`; PR, CI e publicação são conferidos depois deste registro.

### 3. O que vamos fazer

- Validação do dono no iPhone com o conjunto real de 31/12.

## 01/01/2027 · O Fechar de Novo compromisso não sai do lugar

### 1. O que fizemos

- Autorizado pelo dono depois da recomendação do agente. Na primeira abertura da folha, o formulário chegava depois e o Fechar subia cerca de 400 px no iPhone. Os mesmos campos, invisíveis, agora guardam o lugar desde o início (`.comp-espera`), para novo, editar e dia inteiro. A primeira versão reservava uma altura fixa e o CI reprovou: em outro sistema a fonte muda e o botão andava 9 px.
- O mesmo CI mostrou um teste dos Sinais que não esperava a leitura: procurava a marca `rac-estado--carregando`, que o site não usa (o carregando é `aria-busy`). Reproduzido com leitura lenta e corrigido no teste.
- O teste da Agenda no iPhone voltou a tocar em Fechar sem esperar o formulário, e um teste novo mede o deslocamento com rede lenta.
- Só site (versão 2027-01-01.8): sem migration, sem função, sem IA.

### 2. O que estamos fazendo

- PR próprio, depois do que separa conjuntos em Capturas (#385); CI e publicação são conferidos depois deste registro.

### 3. O que vamos fazer

- Validação do dono no iPhone.

## 02/01/2027 · Regras de e-mail no Inbox

### 1. O que fizemos

- Pedido do dono: filtrar e-mails dentro do RAC (mover para uma pasta, marcar como lido sozinho). Depois de uma rodada de perguntas, ele aprovou todas as recomendações; as decisões estão no Documento 07.
- **Regras:** criadas pelo e-mail (Criar regra) ou pela tela Regras; reconhecem remetente, domínio ou palavra do assunto; marcam como lida, põem estrela e categoria, movem, arquivam ou mandam para a Lixeira. Agem na conta de verdade, pela rotina de 2 minutos.
- **Nova pasta** nas contas dos três provedores, também nas listas de Mover.
- Migration 123 (duas tabelas), função `rac-inbox@i4.15`, Worker do iCloud `p9.7`, site 2027-01-02.1. Sem IA e sem custo novo.
- Revisões independentes (segurança e código) antes de publicar: a regra agora confere na conta se o e-mail ainda está na entrada, é relida antes de cada mensagem, não dispara em conta recém-ligada, não engole a notificação se a ação falhar e recusa domínio amplo demais (com.br).
- **Migration 123 aplicada** em produção e conferida por leitura (RLS, políticas "so o dono" e "mfa", permissões por coluna, catálogo).

### 2. O que estamos fazendo

- **Publicado e conferido:** PR #387 (CI verde, squash `0204084`); função `rac-inbox@i4.15` ativa (versão 42), com a rotina das 4 contas sem falha; site no ar com 2027-01-02.1.
- **Worker do iCloud `p9.7`:** pacote verificado pelo workflow (execução 53235740936), esperando a aprovação do dono no Environment `cloudflare-production`. Até lá as regras funcionam nas contas do iCloud com o p9.6; só a Nova pasta do iCloud fica indisponível.

### 3. O que vamos fazer

- Validação do dono no iPhone: criar a primeira regra real e conferir no Mail.

## 02/01/2027 · Lista de memórias e álbuns ao guardar de Capturas

### 1. O que fizemos

- Pedido do dono: ao guardar fotos num álbum existente, a lista não aparecia e não dava para salvar. Causa: os botões eram separados, a casa tem memórias e nenhum álbum, e "Pôr num álbum" mostrava só um campo vazio.
- Agora há um botão, **Pôr em memória ou álbum**, com uma lista das memórias e dos álbuns e a opção Novo álbum. Nada vem escolhido, e "Quem aparece" vale também para memória existente. Site 2027-01-02.2, sem migration, função ou IA.

### 2. O que estamos fazendo

- **Publicado e conferido:** PR #389 (CI verde, squash `43da233`); site no ar com 2027-01-02.2.
- **Worker do iCloud `p9.7` publicado** em 02/01/2027, depois da aprovação do dono (execução 53235740936; versão e saúde confirmadas pelo workflow). Com isso o lote das regras de e-mail está todo no ar.

### 3. O que vamos fazer

- Validação do dono no iPhone com as capturas pendentes.

## 02/01/2027 · Pessoas novas nas fotos não se perdem mais

### 1. O que fizemos

- O dono escreveu nomes novos em "Quem mais aparece?", guardou, e eles não apareceram depois. Causa: o nome só valia ao tocar em Criar; Guardar e Fechar jogavam fora o que estava escrito, sem aviso. Esses nomes nunca chegaram ao banco.
- Agora a vírgula já marca cada nome, e Enter, sair do campo, "Pronto" ou tocar em Guardar marcam o resto. Vale em Capturas e em todo o Memórias. Depois de guardar, o nome aparece para marcar com um toque na próxima foto.
- Corrigido junto: pessoas marcadas em Capturas numa foto que já estava em Memórias eram ignoradas; agora somam, e o Desfazer tira só as postas.
- Site 2027-01-02.3, sem migration, função ou IA.

### 2. O que estamos fazendo

- **Publicado e conferido:** PR #391 (CI verde, squash `8451026`); site no ar com 2027-01-02.3. O dono já guardou uma foto com pessoas novas, e elas foram gravadas.

### 3. O que vamos fazer

- O dono marca de novo as pessoas nas fotos já guardadas (Memórias → Selecionar → Quem aparece).

## 02/01/2027 · Capturas só com memória, e aviso durante o envio

### 1. O que fizemos

- **Decisão do dono:** em Capturas só existe memória (criar ou pôr em uma existente). Para ele memória e álbum eram a mesma coisa, e a lista com os dois o fez criar um álbum sem querer. Álbum continua em Memórias → Álbuns, como coleção.
- **Banco, só dados (sem migration):** o álbum criado sem querer virou memória, com data e cidade das fotos. Conferido por leitura: 11 fotos na memória, 11 capturas apontando para ela (o Desfazer continua valendo) e nenhum álbum restante.
- **Aviso durante o envio** em Capturas, no botão de capturar e em Memórias → Adicionar: pode usar o RAC, só não feche o site nem bloqueie o celular.
- **Dois riscos corrigidos:** a troca automática para uma versão nova podia recarregar a página no meio de um envio; e, ao terminar o envio em Adicionar, o site puxava de volta quem já estava em outra página.
- Site 2027-01-02.4, sem função ou IA.

### 2. O que estamos fazendo

- **Publicado e conferido:** PR #392 (CI verde, squash `e944cec`); site no ar com 2027-01-02.4.

### 3. O que vamos fazer

- Validação do dono no iPhone.

## 02/01/2027 · Resumo do RAC Hoje com uma informação por linha

### 1. O que fizemos

- Pedido do dono, com print: o resumo da IA era um parágrafo só, com datas no formato do banco. Agora é uma lista, uma informação por linha, com datas em dia/mês, no topo e na análise completa.
- A ação `hoje.analise` da `rac-ia` passou a devolver o resumo em lista (mesma chamada, sem chamada a mais). O site também separa as análises já guardadas no aparelho.
- Tema claro: o link e as últimas linhas perdiam leitura sobre a paisagem; corrigido e medido nas cinco cenas, nos dois temas.
- Site 2027-01-02.5, sem migration.

### 2. O que estamos fazendo

- PR próprio; CI, publicação do site e da `rac-ia` são conferidos depois deste registro.

### 3. O que vamos fazer

- Conferir a primeira análise automática no formato novo.

## 02/01/2027 · Vigia de preços no Radar, e o estudo da ferramenta para sites sem API

### 1. O que fizemos

- **Ferramenta estudada** (`kalil0321/reverse-api-engineer`, v0.23.0): código e documentação lidos; instalada fora do repositório e só ensaiada (`--dry-run`). A geração completa não foi executada; o método foi aplicado à mão.
- **Confiança deixou de ser "sem fonte":** preço, promoção, Clube e EAN de Sorocaba, iguais à tela em 60 de 60 produtos, e resposta 200 também a partir do Supabase (`docs/radar-fontes.md`).
- **X (Twitter):** a ferramenta não resolve sem usar a sessão do dono; caminhos no Documento 05, seção 7.
- **Vigia de preços** (pedido do dono no mesmo dia: avisar da mudança de preço do que ele compra e das maiores mudanças dos mercados, com o mínimo de IA): leitura diária do catálogo do Confiança e das maiores promoções do Atacadão e do Sam's Club, aba Mudanças no Radar e novidades no resumo das 8h. Sem IA e sem consulta paga. Detalhe em `docs/radar.md`; motivos no registro de decisões, seção 50.
- Duas revisões independentes (segurança e código). Corrigido antes de publicar: um código de barras com zeros à esquerda faria o banco recusar a página e travaria o vigia em todas as lojas; o resumo cheio cortava o aviso do mercado; oferta confirmada podia ganhar uma "provável" no lugar.
- Migrations 124 e 125, função `radar` e site 2027-01-02.6 publicados, com a autorização do dono.

### 2. O que estamos fazendo

- **Publicado e conferido em 02/01/2027:** 124 e 125 aplicadas; PR #394 (CI verde, squash `8bba5a3`); função `radar` v28 (execução 53347968201); site no ar com 2027-01-02.6; primeira leitura das três lojas completa e comparada, sem falha.

### 3. O que vamos fazer

- Conferir em 03/01/2027 a primeira leitura automática (5h) e o resumo das 8h, o primeiro que pode trazer mudanças.
- Recomendação do agente, à espera do dono: farmácias (fralda e higiene), cinema em Sorocaba e ração na Cobasi (Documento 05, seção 7).
