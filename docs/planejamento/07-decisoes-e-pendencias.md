# RAC · 07 · Decisões e pendências

Registro das decisões tomadas, das questões que dependem do dono, das pendências e das alternativas descartadas.
Criado em 13/11/2026. **Regra**: nada é apagado; uma decisão que muda ganha uma linha nova com a data, e a antiga fica marcada
como substituída. Convenções: ver o [Documento 1](01-visao-e-mapa-mestre.md#como-ler-este-conjunto).

## Decisões tomadas

| Data | Decisão | Fonte |
|---|---|---|
| (permanente) | **SUPERADA em 23/11/2026 pela POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL (linha própria nesta tabela):** **Protocolo de autonomia do RAC**: dono define objetivos e decisões restritas; Claude Code executa lotes completos; ChatGPT arquiteta e revisa; sem aprovações técnicas microetapa; commit/push/PR dentro do lote autorizado; merge/publicação somente se incluídos; consulta ao dono apenas para custos, credenciais/permissões sensíveis, perdas irreversíveis, mudanças relevantes de produto/privacidade ou fora de escopo | pedido explícito do dono em 13/11/2026; `CLAUDE.md` § Protocolo Permanente |
| 14/11/2026 | **SUPERADA em 23/11/2026 pela POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL (linha própria nesta tabela):** **Política permanente de permissões do Claude Code** (`.claude/settings.json`, escopo do projeto): Git não destrutivo, commit, branch de trabalho, push só de `claude/*`, PR, testes, edição no escopo e leitura do GitHub passam sem pedir; `reset`, `rebase`, `stash`, force push, apagar branch, migrations/produção, secrets e permissões continuam com autorização explícita; **o merge de PR foi liberado pelo dono no mesmo dia** (só com CI verde, sem conflito, dentro do escopo e sem tocar em `.claude/`, workflows, `CODEOWNERS`, secrets ou permissões); sem Bash irrestrito | pedido do dono; `CLAUDE.md`, `tests/permissoes.test.mjs` |
| 23/11/2026 | **POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL** (regra do proprietário, substitui as regras anteriores que exigiam autorização intermediária): recebeu a tarefa, resolva. Livre, sem autorização individual: implementar, branches, commit, push, PR (inclusive merge), publicar o site, migrations e SQL em produção, Edge Functions (inclusive a `garmin`), secrets, integrações, permissões, IA e APIs pagas, custos, exclusões e alterações estruturais. Proibido interromper para pedir permissão de etapa; só para em impossibilidade real. Relatório final obrigatório; nunca afirmar publicado sem verificar. Efetivada em `CLAUDE.md`, `.claude/settings.json` (ask vazio, Bash liberado, só guardas de higiene), `.mcp.json` (`functions`), RAC Knowledge e `tests/permissoes.test.mjs` + `tests/politica_autonomia.test.mjs`. Supera o protocolo de 14/11/2026 e as autorizações anteriores abaixo. | `CLAUDE.md` |
| (permanente) ~~Autorizações do proprietário~~ **SUPERADA em 23/11/2026 pela política acima:** sem commit, push, SQL em produção, deploy de função, publicação, segredos, cobrança ou IA paga sem autorização explícita; a experiência da Fernanda é preservada; a função `garmin` é intocável sem autorização expressa | `CLAUDE.md` |
| (permanente) | JavaScript ES5 puro, sem framework, sem build, sem dependências novas; bibliotecas só de CDN com versão exata | `CLAUDE.md` |
| (permanente) | Toda IA passa pela `rac-ia` e, no site, só por `racIA()`; a IA nunca grava; resposta DEMO nunca chega ao que salva | `CLAUDE.md` |
| 30/10/2026 | Plano do RAC Intelligence aprovado (v2) | `docs/rac-intelligence.md` |
| 31/10/2026 | Resumo da Newsletter automático (Haiku, 6h, 12h e 18h), única exceção à regra "IA só a pedido" | `CLAUDE.md`, `docs/newsletter.md` |
| 31/10/2026 | Ações da Central Esportiva só em DEMO nesta fase | `supabase/functions/rac-ia/acoes.ts` |
| 02/11/2026 | RAC Hoje (`hoje.analise`) só REAL, sem demonstração, só do dono, nunca automático | `CLAUDE.md`, `docs/hoje.md` |
| 02/11/2026 | Limitações aceitas da atualização global (Resumo, Esportes e Lista pelo caminho padrão; a aba Hoje da Newsletter pode gravar a edição de regras) | `README.md` |
| 12/11/2026 | Desenvolvimento pelo Claude Code na nuvem: só branches `claude/*`, commit e push só com "autorizo", PR só a pedido, merge do dono | `CLAUDE.md`, `docs/nuvem.md` |
| 12/11/2026 | A casa vê as páginas de categoria, produto e estabelecimento da Central de Compras; Radar e junção continuam só do dono | commit `fd9796f` (PR #5) |
| 16/11/2026 | **SUPERA o "congelamento" da Central Fiscal e a decisão sobre a `040` (D-03).** Confirmação única "Estou de acordo" grava a nota e lança a compra no Mercado; situação fiscal independente da entrada (pendente e contingência entram; cancelada e rejeitada não); correspondência de produto com corte de 70% (Jaccard simétrico, sem bloquear); nota antiga pede confirmação individual; XML autorizado confirma também confere; cancelamento posterior marca a compra para revisão; sem fluxo de recusa; a `040` é substituída pela `059`. Consulta automática à SEFAZ continua **fora** (sem viabilidade comprovada) | pedido do dono em 16/11/2026 (`docs/fiscal.md`, "Confirmação única") |
| 20/11/2026 | **RAC Knowledge** (memória técnica permanente, `#conhecimento`, só do dono): Supabase guarda (tabelas `conhecimento` e `conhecimento_historico`, migration 062 **aplicada em 20/11/2026**), o repositório (`docs/conhecimento/`) é a ponte com os agentes, que não têm acesso ao banco; importação só por toque do dono; protocolo antes/depois no `CLAUDE.md`; nenhuma Edge Function nova | pedido do dono; `docs/conhecimento.md` |
| 13/11/2026 | **Funcionalidades fiscais, OCR, SEFAZ e acompanhamento fiscal saem do planejamento.** A Central Fiscal existente não evolui | — *superado em 16/11/2026 (linha acima)* pedido do dono (esta etapa) |
| 13/11/2026 | **Central da Família e da Casa** passa a integrar o escopo oficial (pessoas e animais, medicamentos, contas domésticas, condomínio e encomendas) | pedido do dono |
| 13/11/2026 | **Central de Compras** continua no roadmap, com o objetivo preservado, mas sua implementação fica para uma etapa posterior | pedido do dono |
| 13/11/2026 | **A IA é proativa e transversal, não um chatbot**: detecção determinística → interpretação → apresentação, sempre com justificativa | pedido do dono |
| 13/11/2026 | **n8n** só como possibilidade futura; não introduzir agora | pedido do dono; [Documento 05](05-integracoes-e-automacoes.md#6-n8n-avaliar-depois-não-agora) |
| 13/11/2026 | A arquitetura atual (HTML, CSS, ES5) é a premissa; mudança só com justificativa técnica, ganho mensurável e custo analisado | pedido do dono |
| 13/11/2026 | **Registro diário obrigatório** em [historico-diario.md](historico-diario.md), em três partes (o que fizemos, o que estamos fazendo, o que vamos fazer), datado e sem apagar o passado | pedido do dono |
| 13/11/2026 | Localização do Garmin só com privacidade: nada sensível em notificação ou tela pública; retenção, visibilidade e ativação voluntária | pedido do dono |
| 13/11/2026 (revisão do PR #6) | **Central Fiscal, decisão final**: OCR, SEFAZ, emissão e acompanhamento fiscal estão fora do planejamento; nenhuma funcionalidade fiscal nova; a Central Fiscal **não volta ao roadmap**; o código existente pode continuar no ar, **congelado, sem evolução**; a migration `040` **não é pendência de desenvolvimento** (o arquivo fica no repositório como está, sem aplicar e sem plano de aplicação). Resolve a questão D-03 | decisão do dono, revisão final do PR #6 |
| 13/11/2026 (revisão do PR #6) | **Proteção da `main`**: a ruleset que protege a `main` foi criada pelo dono e está ativa. Resolve a questão D-11. Continua pendente só a comprovação de que os robôs de Notícias e Vagas seguem gravando na `main` depois dela (ver "Pendências técnicas") | informado pelo dono; a API do GitHub mostra a `main` como protegida (consulta de 13/11/2026) |
| 13/11/2026 (início da Fase 2) | **A Fase 1 está encerrada para fins de planejamento**; as validações de fora que restavam (teste no iPhone e o push dos robôs depois da ruleset) não bloqueiam a Fase 2 e, se houver observação, são registradas e tratadas à parte. A Fase 2 (A1 a A6) foi autorizada com branch `claude/*`, commits, push e PR; merge, SQL em produção, deploy de função e publicação continuam dependendo de autorização explícita | pedido do dono (início da Fase 2) |

## Como ler as questões abaixo

- **Decisão tomada**: está na tabela acima, com data e fonte. Só o dono decide.
- **Questão em aberto**: depende do dono; nada foi decidido.
- **Recomendação do Claude**: sugestão técnica para ajudar a decidir. **Não é decisão** e não muda nada sozinha.
- **Ação do dono**: não é uma escolha, é uma conferência que só o dono pode fazer (ex.: consulta no banco de produção).

## Situação das questões D-01 a D-14 (revisada em 13/11/2026)

O texto original de cada questão foi preservado. Nenhuma questão foi apagada: as resolvidas ficam registradas aqui.

| ID | Questão (texto original) | Situação em 13/11/2026 |
|---|---|---|
| D-01 | Qual tema é o padrão? | **Decidida pelo dono em 13/11/2026**: tema claro como padrão; escuro existente funcional; fundo e azul Dodger preservados (direção RAC Modern Workspace) |
| D-02 | O que a Fernanda vê e faz nas frentes novas (medicamentos, contas, encomendas, condomínio, integrantes)? | **Parcialmente decidida em 12/12/2026**: medicamentos = **vê e cadastra** (resposta do dono "3"; tela `#remedios`, tabela `medicamentos` da casa, migration 090); contas = não vê (Finanças só do dono). Encomendas, condomínio e integrantes seguem em aberto |
| D-03 | O que fazer com a Central Fiscal e a proposta `040`? | **Resolvida em 13/11/2026 e SUPERADA em 16/11/2026**: a Central Fiscal evolui (confirmação única); a `040` foi substituída pela `059` (proposta, não aplicada; depende do dono) |
| D-04 | Propostas `041` (categorias oficiais do Mercado) e `044` (IA do Radar)? | **Em aberto**, só na etapa própria da Central de Compras |
| D-05 | Para onde a notificação das 6h deve levar? | **Decidido em 11/12/2026** (pedido do dono "abrir diretamente o conteúdo relacionado"): o resumo da manhã abre o que gerou o aviso (Resumo no domingo, Agenda, Lista, Caixa de entrada; sem nada disso, RAC Hoje). Documento 26 |
| D-06 | Como enviar push dos sinais e alertas do monitor? | **Decidida em 26/11/2026**: opção (b), função nova e isolada `monitor-alerta` (pg_cron a cada 30 min), push só ao dono, sem Telegram, sem mexer na `garmin` |
| D-07 | A explicação dos sinais pela IA pode ser automática (uma vez por dia, com teto)? | **Regra vigente já decidida**: IA só a pedido; chamada automática só com autorização expressa do dono (`CLAUDE.md`). Só volta a ser questão se o dono quiser uma exceção na F6 |
| D-08 | Garmin: autorizar a investigação só de leitura dos dados extras? Ativar trajetos (L2/L3)? Qual retenção e quais zonas de privacidade? | **Em aberto**, para as etapas G4 e G5 (a `garmin` é intocável sem autorização) |
| D-09 | Guardar no servidor o texto das análises pagas (proposta P2 do RAC Hoje)? | **Em aberto**, para a F6 |
| D-10 | Versionar as skills `rac-publicar`, `rac-sql-novo` e `rac-acao-ia` no repositório (público, sem segredos), para valerem na nuvem? | **Resolvida em 09/12/2026**: não versionar como skills; os procedimentos já vivem nos registros `procedimento/*` do RAC Knowledge e em `docs/nuvem.md`, e as menções às skills saíram dos documentos |
| D-11 | Ativar a Fase 1 da proteção da `main` (bloquear force push e exclusão)? | **Resolvida** em 13/11/2026: a ruleset da `main` está ativa; fica pendente só a comprovação dos robôs (ver "Decisões tomadas") |
| D-12 | O RAC Hoje substitui o Início do dono? | **Em aberto**, para a F5 |
| D-13 | Que informações do condomínio podem ser guardadas? | **Em aberto**, antes da parte de condomínio da F4 |
| D-14 | Conferir o estado real das migrations 036, 038 e 039 e reconciliar a documentação | **Ação do dono**, não é decisão; serve só para a documentação dizer a verdade (as três são da Central Fiscal, que segue congelada) |
| D-15 | A atualização automática ao voltar ao site (Fase 1) vale também para a casa (Fernanda)? (questão aberta em 13/11/2026) | **Em aberto**. Implementada só para o dono; para a casa nada mudou |

## Questões abertas (dependem do dono)

### Para as próximas fases (F1 a F4)

| ID | Questão | Opções | Recomendação do Claude (não é decisão) |
|---|---|---|---|
| D-02 | O que a Fernanda vê e faz nas frentes novas? | Para cada parte (medicamentos, contas, encomendas, condomínio, cadastro de integrantes): não vê · vê · vê e lança | Nenhuma: depende só do dono. Até ele decidir, nada muda para ela |
| D-05 | Para onde a notificação das 6h deve levar? | Agenda (como hoje) · RAC Hoje · o item que gerou o aviso | **O item que gerou o aviso** (11/12/2026, Documento 26). Fato técnico: trocar o destino exige mexer na `garmin`; a correção do clique (F1) funciona com o destino de hoje |
| D-10 | Versionar as skills no repositório? | Sim, depois de revisar o conteúdo · Não, ficam só no computador do dono | Versionar, para valerem também na nuvem |
| D-13 | Que informações do condomínio podem ser guardadas? | Lista definida pelo dono | Só informação não secreta; nunca códigos de acesso, senhas ou credenciais |
| D-15 | A atualização ao voltar ao site vale também para a casa? | Só o dono (como está na branch) · dono e casa | Nenhuma: depende só do dono. Fato técnico: estender é trocar uma condição em `NUCLEO.atuVoltar` (e o teste) |

### Só quando a fase chegar (F5 em diante)

| ID | Questão | Opções | Recomendação do Claude (não é decisão) |
|---|---|---|---|
| D-01 | Qual tema é o padrão? | Tema atual · "Noite Dodger" (proposta do [Documento 03](03-design-system.md#2-direção-visual-noite-dodger)) · outro; e se a casa muda junto | Nenhuma: o Documento 03 só descreve a proposta visual |
| D-04 | Propostas `041` e `044` | Aplicar · adiar · descartar | Decidir na etapa da Central de Compras |
| D-06 | Push dos sinais e do monitor | (a) pelo resumo das 6h (exige mexer na `garmin`); (b) função nova só para avisos; (c) sem push, só no RAC Hoje | Nenhuma: notificações dependem só do dono. Fato técnico: (a) exige autorização para a `garmin`; (b) exige publicar uma função nova |
| D-08 | Dados extras e trajetos do Garmin | Investigar só leitura · ativar trajetos · não ativar | Investigar primeiro; trajetos desligados por padrão |
| D-09 | Guardar o texto das análises pagas no servidor | Sim · não | Sim, junto com a interpretação de sinais |
| D-12 | O RAC Hoje substitui o Início do dono? | Sim · não · os dois convivem | Sim, com os cartões atuais virando blocos alimentados por fontes |

### Ação do dono (não é decisão)

| ID | O que fazer | Para quê |
|---|---|---|
| D-14 | Rodar as conferências só leitura das migrations 036, 038 e 039 (`supabase/conferencias/038_conferir_producao.sql`, `supabase/conferencias/039_conferir_producao.sql` e uma consulta à constraint de `ia_config` para a 036) | Corrigir as inconsistências I-01 a I-03 da documentação. Não é desenvolvimento fiscal |

## Inconsistências de estado encontradas

Encontradas na auditoria de 13/11/2026. Nenhum documento de módulo foi alterado nesta etapa; a correção faz parte da Fase 1
do [roadmap](06-roadmap.md), depois da conferência do dono. I-01 a I-03 são da Central Fiscal: corrigi-las é só documentação
(dizer o estado real), não retoma o desenvolvimento fiscal.

| # | Divergência | Evidência | Como resolver |
|---|---|---|---|
| I-01 | A `036` (IA fiscal) aparece como "NÃO aplicada" no cabeçalho do arquivo e numa tabela do `docs/fiscal.md`, e como "aplicada" no `docs/mapa.md` e em outro trecho do `docs/fiscal.md` ("036 aplicado, `rac-ia` publicada, `fiscal.nota` liberada") | `supabase/036_ia_fiscal.sql` (linha 1); `docs/fiscal.md` linhas 139 e 259; `docs/mapa.md` | Consulta só leitura da constraint de `ia_config` |
| I-02 | A `038` aparece como "PROPOSTA · NÃO APLICADA" no cabeçalho e no `docs/fiscal.md`, e como "aplicada em 08/11/2026" no `docs/mapa.md` | `supabase/038_seguranca_estado_tentativas.sql`; `docs/fiscal.md` linha 286 | `supabase/conferencias/038_conferir_producao.sql` |
| I-03 | A `039` aparece como "PROPOSTA · NÃO APLICADA" no cabeçalho e no `docs/fiscal.md`, e como "aplicada em 08/11/2026" no `docs/mapa.md` | `supabase/039_nota_foto_sem_chave.sql`; `docs/fiscal.md` linha 288 | `supabase/conferencias/039_conferir_producao.sql` |
| I-04 | `docs/hoje.md` diz que as Etapas 2 a 5 estão "só na cópia local, ainda não publicada", mas esse código está na `main` (publicada pelo Pages) | `js/hoje.js` contém `sem_web_locks` (Etapa 5) na `main` | Atualizar a tabela de estado |
| I-05 | `docs/rac-intelligence.md` ("Estado atual (31/10/2026)") diz que nenhuma chamada paga foi feita e tudo está em DEMO; `docs/hoje.md` registra 3 chamadas reais em 02/11/2026 e a Newsletter está em REAL | os dois documentos | Nova linha de estado datada |
| I-06 | `docs/veiculos.md` diz que o banco só libera REAL para `newsletter.resumo`; a `028` liberou `hoje.analise` | `docs/veiculos.md` linha 44; `supabase/028_hoje.sql` | Atualizar a frase |
| I-07 | `docs/compras.md` mantém títulos "só no código local; nada publicado" para lotes que já estão na `main` | `docs/compras.md` linhas 212, 280, 306; `coResumo` em `nucleo.js` | Acrescentar "publicado em …" |
| I-08 | O `README.md` diz que o site com o RAC Hoje "ainda não foi publicado" e que nenhum arquivo está com `-- status: pendente`; o RAC Hoje está no ar e a `040` continua com essa marca (não aplicada; não é pendência de desenvolvimento) | `README.md` linhas 78 e 110; `supabase/040_nota_fiscal_entrada_mercado.sql` | **Resolvida em 11/12/2026** (faxina): README atualizado; as marcas de pendente das 051 a 063 saíram (todas aplicadas, conferidas por `list_migrations`); só a 040 mantém a marca |
| I-09 | `docs/mapa.md` cita as propostas `044` e `045` em `supabase/propostas/`; a `045` foi aplicada e movida para `supabase/` | `supabase/045_radar_rotina.sql`; commit `2885eb7` | Corrigir a linha do Radar |
| I-10 | `CLAUDE.md` e `docs/mapa.md` mandam usar as skills `rac-publicar`, `rac-sql-novo` e `rac-acao-ia`, que não existem na nuvem (só no computador do dono) | `.claude/` contém só `settings.json` | **Corrigida em 09/12/2026** (D-10) |

## Pendências técnicas

| Pendência | Origem | Situação |
|---|---|---|
| **Migration `059` (confirmação única da Central Fiscal)** | `supabase/059_central_fiscal_entrada_unica.sql` | **Pendência do dono (16/11/2026)**: aplicar no SQL Editor antes do site novo (ordem em `docs/fiscal.md`); conferir com `conferencias/059_conferir_producao.sql`. Substitui a `040`, que não deve ser aplicada. |
| **Migration `060` (Central Fiscal, rotinas)** | `supabase/060_central_fiscal_rotinas.sql` | **Pendência do dono (20/11/2026)**: aplicar a 060 no SQL Editor e depois publicar o site. **SEFAZ fica para um lote futuro (decisão do dono, 20/11/2026):** a função `supabase/functions/fiscal-consulta/` (desligada por padrão) e `supabase/propostas/061_fiscal_consulta_agendamento.sql` NÃO precisam ser publicadas nem aplicadas; só quando se decidir configurar certificado A1 e endereços. Conferência: `supabase/conferencias/060_conferir_producao.sql`. |
| Migration `040` (dar entrada da nota fiscal no Mercado) | `supabase/040_nota_fiscal_entrada_mercado.sql` | **Substituída pela `059` em 16/11/2026 (não aplicar).** Antes: deixou de ser pendência em 13/11/2026 (decisão do dono, D-03 resolvida): o arquivo fica no repositório como está, sem aplicar e sem plano de aplicação. Registro anterior: "pendente; a função não existe em produção" (conferido em 13/11/2026). O `tests/banco.test.mjs` continua a listá-la como "todo" por causa da linha `-- status: pendente` do arquivo; isso não é pendência de desenvolvimento |
| Comprovar que os robôs de Notícias e Vagas continuam gravando na `main` depois da ruleset | `.github/workflows/noticias.yml`, `.github/workflows/vagas.yml` | **Pendente**: comprovado quando cada robô tiver um push bem-sucedido na `main` depois da criação da ruleset (commit "Notícias atualizadas" e "Vagas atualizadas em …" de `github-actions[bot]`). Evidência registrada no [histórico diário](historico-diario.md) |
| Propostas `041` e `044` | `supabase/propostas/` | Não aplicadas; ver D-04 |
| P2 (recuperar análise paga perdida) e P5 (validar fato × inferência) | `docs/hoje.md` | Não resolvidas; dependem de servidor |
| Atualização global de Resumo, Esportes e Lista | `README.md` (limitações aceitas) | Aceitas até etapa própria |
| Primeiro teste REAL do abastecimento | `docs/rac-intelligence.md`, `docs/veiculos.md` | Ação em DEMO em produção |
| Agrupamento da Newsletter não junta línguas diferentes | `docs/newsletter.md` | Limitação conhecida |
| Busca lateral chama Esportes sem carregar (P-19) | [Documento 02](02-auditoria-arquitetural.md#6-problemas-encontrados-com-evidência) | Hipótese forte; corrigir na Fase 1 |
| Clique na notificação (P-17) e retorno à aba (P-16) | [Documento 08](08-frentes-funcionais.md#rac-hoje-painel-central) | Fase 1 |
| Busca lateral (P-19), atualização de 13/11/2026 | Fase 1 | **Corrigida na branch** `claude/fase-1-confiabilidade-rac-dhwm7a` (falta merge e publicação). Confirmado no código: sem `js/esportes.js` carregado, o foco na busca lançava `ReferenceError` (registrado como "página" em `erros`) e os times nunca entravam. Agora carrega o módulo antes; para a casa nada muda. Teste `tests/busca_lateral.test.mjs` |
| Clique na notificação (P-17), atualização de 13/11/2026 | Fase 1 | **Implementado na branch** (falta merge, publicação e o teste no iPhone: app aberto, fechado e recém-atualizado). Destinos iguais (D-05 em aberto). Teste `tests/notificacao.test.mjs` |
| Retorno à aba (P-16), atualização de 13/11/2026 | Fase 1 | **Implementado na branch**, só para o dono (falta merge e publicação; a casa é a questão D-15). Teste `tests/voltar_aba.test.mjs` |
| Monitor de integrações M1 e M2, 13/11/2026 | [Documento 05](05-integracoes-e-automacoes.md#44-conclusão-de-m1-e-m2-26112026) | **Concluído e publicado em 26/11/2026** (seção 4.4: 8 processos, `#monitor`, cartões e alertas só com evidência; PR #105, site `2026-11-26.1`; validado pelo dono no iPhone em 26/11/2026). Adiados: cartão no RAC Hoje (depois do contrato de fontes, A4, ou na F5) e M3/M4 (F6) |
| Monitor de integrações M3 e M4, 26/11/2026 | [Documento 05](05-integracoes-e-automacoes.md#45-m3-e-m4-tabela-sinais-visão-no-servidor-e-o-vigia-26112026) | **Aplicado em produção e publicado** (067, 068, 069; função `monitor-alerta` v1; PR #108, site `2026-11-26.2`; validado pelo dono no iPhone em 26/11/2026). Decisões do dono: tabela `sinais` genérica (Documento 04), função isolada, push só ao dono, só Rotina, Newsletter, Inbox e os dois robôs alertam, 30 min, 1 aviso por incidente, até 3 por dia, silêncio das 22h às 7h, sem push de recuperação; limite e silêncio nunca descartam incidente. Fora: RAC Hoje, IA, vigiar `testes.yml` |
| Migration `050` (catálogo da auditoria de segurança, Fase 2 · A6), 13/11/2026 | `supabase/050_seguranca_catalogo.sql`, `supabase/conferencias/050_conferir_producao.sql` | **Preparada e testada (PGlite), não aplicada** (marca `-- status: pendente`; `tests/banco.test.mjs` a lista como "todo"). Aplicar é passo do dono, com autorização própria; depois, tirar a marca e conferir a Auditoria no site. Procedimento de tabela nova em `docs/seguranca.md` (Catálogo da auditoria). Até a 050 ser aplicada, tabela nova continua exigindo recriar `seguranca_estado()` |
| Fase 2 (A1 a A5), 13/11/2026 | branch `claude/fase-2-fundacao-tecnica-rnfabm` | **Implementados e testados na branch**; falta merge (dono) e publicação. Sem SQL e sem Edge Function |
| Leituras paginadas com código próprio (Resumo, Painel, Sistema…) | Fase 2 · A1 | Passam a usar `dadosPaginar` (`js/dados.js`) quando o módulo for mexido; não é bloqueio |
| Duplicação da Agenda no servidor (`agendaServidor` na função `garmin`) | P-08; Fase 2 · A5 | A regra do site está no núcleo (`NUCLEO.agendaItens`); unificar com o servidor é a A7 e depende de autorização para a `garmin` |
| Robôs depois da ruleset, situação em 13/11/2026 (Fase 1) | `.github/workflows/noticias.yml`, `.github/workflows/vagas.yml` | **Continua pendente, sem evidência**. Investigação: o de Notícias só faz commit e push quando um dos 4 JSON muda (as rodadas completas sempre mudam o `coletado`; as rodadas só da Newsletter quase nunca); o de Vagas muda o `coletado` todo dia. Os dois fazem push normal (avanço rápido) com o `GITHUB_TOKEN`, que uma ruleset que só bloqueia force push e exclusão não barra; se a ruleset também exigir PR, o push falha e o monitor mostra "falhou". O de Vagas faz push sem `git pull --rebase` (se a `main` mudar durante os ~45 s da execução, o push é recusado): risco antigo, sem relação com a ruleset; workflows não alterados |

## Alternativas descartadas

| Alternativa | Por que não |
|---|---|
| Migrar para um framework (React, Vue, Svelte), TypeScript ou bundler | Custo alto de migração e de teste, sem ganho mensurável; os problemas encontrados são de organização, resolvidos com contratos e extração de peças ([Documento 02](02-auditoria-arquitetural.md#10-o-que-manter-refatorar-e-não-mexer)) |
| Microserviços ou backend próprio | O Supabase cobre banco, regras, funções e agendamento |
| Reescrever `mercado.js` | Funciona e é muito testado; só sai dele a parte de plataforma |
| n8n agora | Servidor e segredos a mais, sem necessidade atual ([Documento 05](05-integracoes-e-automacoes.md#6-n8n-avaliar-depois-não-agora)) |
| Chat de IA como interface principal | Decisão do dono: inteligência proativa e contextual |
| IA calculando números | O banco e o núcleo calculam com precisão e sem custo |
| OCR, SEFAZ, emissão e acompanhamento fiscal | Retirados do planejamento em 13/11/2026 |
| Evoluir a Central Fiscal ou aplicar a migration `040` | Decisão de 13/11/2026 **superada em 16/11/2026** (a Central Fiscal evolui; a `040` é substituída pela `059`). Continuam fora: OCR local, consulta automática à SEFAZ, emissão |
| Rastrear localização continuamente ou guardar rotas sem pedido | Invasivo; trajetos só com ativação voluntária e zonas de privacidade |
| Robô dentro da conta do LinkedIn | Não é regra do dono: é o resultado da avaliação da fonte (sem API de busca de vagas aberta). O caminho em uso são os alertas por e-mail e a página Rede ([Documento 05](05-integracoes-e-automacoes.md#7-fontes-externas-avaliadas-caso-a-caso)) |
| Guardar códigos de acesso, senhas ou credenciais do condomínio | Risco de segurança sem benefício que justifique |
| Tabelas separadas para pessoas e para animais | Uma tabela de integrantes com `tipo` evita redundância |

## Atualização de 13/11/2026 · Fase 3 (Design System)

- **D-01 (tema padrão) — decidida pelo dono**: tema **claro** como padrão; escuro existente funcional, sem regressões; fundo atual e azul Dodger preservados; identidade própria. Direção oficial: **RAC Modern Workspace**
  (produtividade moderna para estrutura e navegação, analytics minimalista para acabamento, dashboard analítico para gráficos). Guia em [`docs/design-system.md`](../design-system.md#direção-aprovada-rac-modern-workspace).
  A recomendação anterior ("escuro Dodger como opção primeiro") foi **superada** por esta decisão.
- **Decisões técnicas tomadas na implementação (reversíveis)**: o CSS do Design System mora em `css/rac.css` (não no `index.html`); o shell novo vale só para o dono (`html.logado:not(.casa)`); a Central de Compras não é tocada;
  o menu por área é CSS sobre o registro de rotas (campo `area`), sem reordenar o registro; a barra inferior do celular sai do mesmo registro (campo `curto`); `js/kit.js` guarda os componentes (sem tela, sem banco).
- **Pendente, depende do dono**: aprovar o piloto no iPhone (critério da F3); D-12 (o Início convive com o RAC Hoje ou é substituído); autorizar DS-5 (telas da casa) quando chegar a hora; merge e publicação.

## Atualização de 13/11/2026 · RAC Inbox (POC iCloud)

- **Decisão do dono:** a POC iCloud é publicada por workflow manual do GitHub Actions, com credenciais Cloudflare em secrets de um Environment protegido; nenhum token Cloudflare é entregue à sessão do Claude. `PROBE_TOKEN` aleatório por execução, nunca persistido. Remoção do Worker só em atividade futura autorizada. Detalhes: [guia](../icloud-poc-deploy.md).
- **Pendente, depende do dono:** token Cloudflare só com `Account → Workers Scripts → Edit`; Environment `cloudflare-poc` (aprovador e branches `main` e `poc/icloud-cloudflare-connectivity`); secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`; merge desta PR e da PR #17 (Worker).
- **A confirmar no primeiro uso:** que o botão "Run workflow" só aparece com o arquivo na `main`; se o deploy não interativo exige subdomínio `workers.dev` já registrado.

## Decisão de 13/11/2026 · Desenho B: workflow privilegiado só na main

- **Decisão do dono (aprovada):** o workflow que acessa os secrets da Cloudflare existe **só na `main`**, é disparado a partir dela e recebe o commit da POC como **entrada de dados**; nada da branch é executado, com ou sem secrets. Os Environments `cloudflare-poc` e `icloud-auth-poc` devem aceitar **só a `main`**. Supera a recomendação anterior de restringir os Environments à branch da POC, que não fechava o risco de workflow privilegiado vindo de branch controlada.
- **Implementado e testado (não executado):** workflow de três jobs (`verificar` sem secrets; `provisionar` com `cloudflare-poc`, sem baixar a branch; `executar` com `icloud-auth-poc`, só `id-token: write`); Wrangler pelo lockfile da `main` (`npm ci --ignore-scripts`, integridade conferida); pacote inspecionado, com `sha256` conferido entre os jobs e publicado sem novo empacotamento; SHAs das actions conferidos nos repositórios oficiais. Guia: `docs/icloud-poc-deploy.md`.
- **Workflow antigo `icloud-probe-deploy.yml`:** retirado na mesma mudança (um único caminho de publicação privilegiada). Até o merge, procedimento manual do dono para neutralizá-lo: *Actions → o workflow → Disable workflow*. O Worker de conectividade continua publicado, sem uso; sua remoção da Cloudflare é atividade futura com autorização específica.
- **Regra permanente registrada no `CLAUDE.md`** (seção Segurança): credenciais de nuvem só em Environments, usados só por workflow privilegiado da `main`, com Environments restritos à `main`.
- **Limite registrado (replay):** o token OIDC pode ser reutilizado dentro da validade; uso único exige persistência, **não implementada** e dependente de autorização específica, a decidir antes de qualquer operação que altere a caixa ou envie e-mail.
- **Pendente, depende do dono (nada foi configurado):** mesclar esta PR; Environments com aprovador obrigatório e só a `main`; desativar o workflow antigo até o merge; token Cloudflare de permissão mínima com prazo; mesclar a PR #17 (Worker e política OIDC da `main`); só então autorizar o primeiro ensaio OIDC, sem credencial Apple. A fase I0 não está concluída.

## Decisão de 14/11/2026 (noite) · RAC Inbox (portão do pin e suporte do workflow à P2)

- **Decisão do dono:** integrar à `main` **somente** o suporte necessário no workflow confiável (operação `p2_imap`, entrada `uid_mensagem`) e um **portão de pin por conteúdo SHA-256**, sem incorporar a PR #17 (que permanece em Draft, sem merge). O código do Worker da P2 fica na branch da P2.
- **Pin:** `experimentos/icloud-auth-probe-ferramenta/aprovados.json`, com dois pins (`p1` e `p2`, preservando rollback) e a tabela operação → pin: `p1_imap` só aceita o conteúdo P1; `p2_imap` só o P2; `validar_oidc` e `validar_uso_unico` aceitam os dois. Hash determinístico (manifesto `rac-pin-v1` com caminhos e conteúdos, ordem bytewise), lista fixa validada (ausente, extra, renomeado, link, submódulo, executável), `wrangler.jsonc` incluída; hashes lidos dos objetos do Git. **O hash do bundle não entra no pin** (decisão do dono).
- **Onde falha:** no job `verificar` (sem secrets e sem Environment), antes de montar e empacotar e antes de qualquer job privilegiado; a aprovação humana do Environment não substitui esse controle.
- **Node do CI fixado:** `setup-node` com a versão exata `24.22.2` no workflow da POC. O `testes.yml` não foi alterado (o script da nuvem lê dele a versão principal do Node).
- **Regra de revisão obrigatória** em `.github/workflows/**` e na pasta da ferramenta: **documentada** em `docs/icloud-poc-deploy.md`; a configuração no GitHub (ruleset e `CODEOWNERS`) fica para execução posterior do dono.
- **Estado:** implementado e testado localmente em branch local; **sem push, sem PR, sem merge, sem publicação, sem execução da P2 real.** P2 não concluída; I0 não concluída; I1 não iniciada.
- **Pendente, depende do dono:** autorizar push e PR para a `main`; configurar a regra de revisão; depois do merge, atualizar a branch da P2 com a `main` e autorizar publicação e **uma** execução de `p2_imap`.

## Atualização de 14/11/2026 (noite, 3) · RAC Inbox (revisão da PR #22, CODEOWNERS e limites da regra de revisão)

- **Revisão técnica da PR #22 concluída com correções** (dono autorizou revisar, corrigir e, atendidos os critérios, mesclar; sem tocar na PR #17, na branch da P2 antes do merge, no Worker, nos secrets ou no iCloud):
  - **Node:** o log da execução real da P1 (43599209307) mostra que o runner usou o Node `24.22.2` (cache do runner); o pin passou de `24.22.3` (versão da máquina de desenvolvimento) para **`24.22.2`**, a versão comprovadamente usada e presente no runner.
  - **Tamanho do pacote:** o pacote segue ao job `provisionar` em variável de ambiente (limite do Linux: 131072 bytes por variável); o bundle P2 (74 KB, ≈99 mil caracteres em base64) está a ~25% do limite. O `verificar` agora recusa, **antes de qualquer aprovação**, pacote acima de 120000 caracteres em base64.
  - **Textos desatualizados** (cabeçalho do workflow e guia ainda falavam em "lista fixa" e em aprovador como única barreira) e contagem do lockfile (92 entradas com a raiz, 91 pacotes) alinhados.
  - **Checkout esparso:** a reprodução local do `actions/checkout` (mesmos comandos do log real: `--filter=blob:none --depth=1`, sparse-checkout) confirmou que os blobs da pasta do Worker existem localmente e o `git cat-file` funciona (inclusive sem rede).
  - **P1 pin = código provado:** o log real confirma que a execução 43599209307 publicou o commit `68403f5221ed3d371e5786ed8cbca6a7b5492b6e`, o mesmo do pin P1.
- **`CODEOWNERS` implementado** (`.github/CODEOWNERS`: workflows, pasta da ferramenta e o próprio arquivo). **Ruleset na `main`: não configurado** por falta de ferramenta e de permissão administrativa na sessão; o que falta e dois riscos (conta única: o autor não aprova o próprio PR, e robôs que gravam direto na `main`) estão no guia (seção "Portão do pin").
- **Defeito encontrado e NÃO corrigido (fora do escopo desta PR; fica para decisão do dono):** o Worker da P2 trata como erro (`resposta_inesperada`) uma segunda resposta FETCH não solicitada para o mesmo UID, o que um servidor real pode enviar (ex.: atualização de flags por outro cliente). É falha fechada e segura, mas pode derrubar a execução real por motivo benigno; corrigir exige novo commit no Worker e novo pin.

## Atualização de 14/11/2026 (noite, 5) · RAC Inbox (correção da correlação de respostas FETCH da P2 e novo pin P2)

- **Defeito corrigido no Worker da P2:** o Worker exigia exatamente uma resposta `* n FETCH` por comando (três pontos de uso) e sobrescrevia em silêncio chaves repetidas; qualquer FETCH adicional, inclusive uma atualização de flags legítima do servidor, derrubava a execução com `resposta_inesperada`, e dado sem UID ou seção não pedida eram aceitos.
- **Correção:** as respostas são acumuladas e correlacionadas item a item, com limites e validação determinística: respostas só de metadados (FLAGS, MODSEQ e afins) são toleradas e nunca guardadas; toda resposta com dado exige o UID pedido (dado sem UID ou de outro UID é `resposta_inesperada`); item repetido idêntico é idempotente e diferente é `resposta_conflitante` (nunca sobrescreve); só itens pedidos são aceitos; novo limite `maxRespostasFetch` (8). Nenhum comando novo, nenhuma escrita, limites de tamanho, tempo e MIME inalterados; novo erro fechado `resposta_conflitante`.
- **Pin:** o pin P2 mudou (commit `2e1055e34a253e896b27d2319f10cc90414338f9`, manifesto `a3d8311861ca36a4c63db9c69589dad85bb567ff7943c875a250308d4715c997`; só `mensagem.mjs` e `politica.mjs` mudam); o pin **P1 foi preservado integralmente** (rollback), e o pin P2 anterior (`7653915`) deixou de ser aceito. A atualização chega à `main` por PR própria, sem alteração direta.
- **Pendente, depende do dono:** revisar e mesclar a PR do pin; depois, os itens já registrados para a P2 real (ruleset, mensagem de teste em `RAC-TESTE`, autorização específica para publicar e executar **uma** `p2_imap`). A P2 **não** está concluída.

## Atualização de 14/11/2026 (noite, 6) · RAC Inbox (PR #23 mesclada; branch da P2 integrada com o pin novo)

- **PR #23 mesclada na `main`** (commit de merge `58054fe4b5c1f51e499323504520f76e60454969`, CI `testes` verde na execução 43612801378): pin P2 novo (commit `2e1055e34a253e896b27d2319f10cc90414338f9`, manifesto `a3d8311861ca36a4c63db9c69589dad85bb567ff7943c875a250308d4715c997`); **pin P1 inalterado, byte a byte** (`e9c2acc74e0dd82074f96f03de523ac9fae0c9e57991bd0637e2d35794cb5f82`); o pin P2 anterior (`7653915`) deixou de ser aceito.
- **Branch da P2 integrada à `main` por merge** (sem rebase, sem force push), com os dois conflitos documentais resolvidos mantendo as entradas das duas branches; workflow, teste do portão, `aprovados.json` e `CODEOWNERS` idênticos aos da `main`; o Worker P2 corrigido corresponde ao pin (teste de desvio).
- **Validação integrada:** pins contra os blobs reais; passos reais do workflow e bundle com o Wrangler do lockfile para P1 e P2; checkout parcial (`--filter=blob:none`, sparse) com `git cat-file` offline; negativos (byte alterado, arquivo extra, modo executável, pin antigo, operação cruzada); rollback P1 funcional; nenhum comando IMAP de escrita no bundle. Detalhes no relatório da entrega.
- **Guia:** as duas linhas "comprovado / não comprovado" da `main` estavam desatualizadas (o uso único e a P1 já foram provados); corrigidas por PR docs-only própria.
- **Pendente, depende do dono:** ruleset de revisão obrigatória (o `CODEOWNERS` já existe); uma mensagem de teste em `RAC-TESTE`; **autorização específica** para publicar o Worker e executar **uma** `p2_imap`; a primeira execução real do portão no Actions. A P2 **não** está concluída.


## 14/11/2026 · RAC Inbox I0 — P2: pasta de teste e descoberta do UID

- **Fato (Run 43616823166):** a primeira `p2_imap` real falhou por a pasta `RAC-TESTE` não existir; criada pelo dono (1 mensagem de teste, sem conteúdo pessoal).
- **Fato (Run 43618431506):** o servidor da Apple recusou `FETCH * (UID)`. **Decisão:** o UID da última mensagem é pedido por número (`FETCH N (UID)`, N = EXISTS) e a recusa devolve só `motivo`/`detalhe` de vocabulário fechado. Novo pin P2 `b88240b1…28e9` (commit `abc5251`).
- **Pendente:** nova execução real; `somente_leitura_confirmado` veio `false` no EXAMINE real e precisa ser investigado se persistir. A P2 **não** está concluída.

## 14/11/2026 · RAC Inbox I0 — P2 comprovada

- **Fato:** a P2 foi executada com sucesso no runtime real (Run 43620523689): uma mensagem de `RAC-TESTE` lida em somente leitura, só indicadores, nenhum conteúdo no resumo. A P2 está **concluída**; a I0 **não** (P3 a P5, sincronização e substituição do Spark não comprovados).
- **Pendente:** `somente_leitura_confirmado` veio `false` (o `OK` etiquetado do EXAMINE do iCloud não traz `[READ-ONLY]`); decidir se a verificação muda (ex.: aceitar a ausência do código) antes de qualquer P3. P3 exige autorização específica. O Worker de POC continua publicado; remoção exige autorização futura.

## 14/11/2026 · RAC Inbox I0 — `somente_leitura_confirmado: false` investigado

**Fatos (código e evidência):**
- O campo é `r.somente_leitura = /\[READ-ONLY\]/i.test(exame.resto)` (`mensagem.mjs`): verdadeiro só se a linha **etiquetada** de resposta ao `EXAMINE` contiver `[READ-ONLY]`. Não examina linhas não etiquetadas (`* OK [...]`), não é condição de sucesso e já tinha teste ("EXAMINE sem o código READ-ONLY não é falha").
- No Run 43620523689 veio `false`, com a execução toda bem-sucedida. O texto bruto do servidor é descartado por desenho; portanto **não sabemos** se o iCloud não enviou o código, enviou outro, ou o enviou fora da linha etiquetada.

**Hipóteses (não confirmadas):** o iCloud omite `[READ-ONLY]` na resposta ao EXAMINE; ou o envia em linha não inspecionada. Pelo conhecimento do RFC 3501, `EXAMINE` abre a caixa somente leitura e o código é informativo (não pude conferir o texto do RFC aqui: o proxy bloqueou o acesso a `rfc-editor.org`).

**Conclusão:** a confirmação do modo somente leitura **pelo servidor não é obtenível de forma confiável** com a evidência atual. A garantia que de fato vale é **por construção**: verbos fechados e conferidos a cada envio (`comandoPermitido`) e na inspeção do pacote a cada publicação (sem `STORE`, `COPY`, `MOVE`, `EXPUNGE`, `APPEND`, `SELECT`, `RFC822` além do tamanho, nenhum `BODY[` sem `PEEK`); `EXAMINE` somente leitura por definição do protocolo; leitura só com `BODY.PEEK`. Risco avaliado: **baixo**; não bloqueia provas somente leitura (P6); **tratar antes de qualquer prova que altere a caixa (P3)**.

**Recomendações (nada foi implementado; o Worker publicado não foi alterado):**
1. Na próxima alteração do Worker que já seja necessária (por exemplo, a P6), acrescentar à resposta indicadores de vocabulário fechado: código da resposta etiquetada do EXAMINE (`READ-ONLY`/`READ-WRITE`/`NENHUM`) e se um `PERMANENTFLAGS ()` vazio foi anunciado; renomear o campo para refletir que ele mede "servidor anunciou `[READ-ONLY]`". Isso exige novo pin, PR e uma nova execução (autorizações próprias).
2. Verificação de efeito, sem custo: o dono compara no Mail do iCloud o estado lida/não lida da mensagem de `RAC-TESTE` antes (captura de tela anterior à P2) e agora; igual = a leitura não marcou `\Seen`. Esta prova é auxiliar, não substitui a construção.

**Encerramento da I0 (decisão do dono pendente):** pelo critério vigente (P1 a P7 do iCloud, fluxo de credencial e revogação, decisão de runtime por medição e custos; "até lá não iniciar a I1"), a I0 **não pode ser encerrada**: P3 a P7 não foram executadas. Provado: P0, P1, OIDC, uso único e P2.

## 14/11/2026 · RAC Inbox I1 — fundação (decisões técnicas e pendências)

**Direção visual (pedido do dono):** desktop com três áreas (lateral com contas, pastas e categorias; lista com remetente, assunto, prévia e horário; leitura à direita); iPhone com lista em tela cheia, leitura em tela própria, ações por toque e áreas seguras; acabamento limpo, temas claro e escuro do RAC, poucas bordas e cores; referência "organização do Spark com a clareza do Apple Mail", mantendo a identidade do RAC. Implementado com os tokens do Design System (sem cor nova).

**Decisões técnicas tomadas (reversíveis; ver [docs/inbox.md](../inbox.md)):**
- Inbox **só do dono** (a casa não vê; Documento 10, seção 6, item 7); a política do banco exclui membros da casa.
- Provedor validado **por formato** (precedente da 048): provedor novo não exige migration; só o iCloud é cadastrável nesta fase.
- Banco **sem coluna** de credencial ou de conteúdo de e-mail; erro e uso de pasta são **códigos fechados** (nunca texto do provedor).
- **Dados de exemplo** só no módulo isolado do exemplo da interface, rotulados "DEMONSTRAÇÃO" e nunca gravados.
- Backup do site: as tabelas do Inbox são **só-exportar** (o estado de sincronização é reconstruível; restaurar um cursor antigo perderia mensagens). **A confirmar pelo dono.**
- Catálogo da auditoria: a 051 se inclui nele **se a 050 existir** (senão avisa e segue).
- Serviço de e-mail: contrato só de leitura e só com IDs; nada é simulado. **Atualização 15/11/2026:** função publicada (v1) e `INBS.publicado = true` no código (ver o registro de 15/11/2026 abaixo).
- O iCloud respondeu `[READ-WRITE]` ao `EXAMINE`: a garantia de somente leitura é do Worker, não do servidor; nenhum comando de escrita foi adicionado.

**Pendente, depende do dono:**
1. **Custódia da credencial do iCloud** (bloqueia a I2): "credencial por operação, nunca persistida" e "nenhum segredo no navegador" não se cumprem juntas se a senha for digitada a cada uso; opções A (cofre do servidor, P7) e B (digitada por operação) em docs/inbox.md. Nenhuma foi escolhida.
2. Autorizar a **aplicação da migration 051** (e, se quiser, da 050) no SQL Editor.
3. Confirmar o backup só-exportar das tabelas do Inbox.
4. Autorizações próprias para a P7, a Edge Function `rac-inbox` e o segredo do canal com o Worker (nada disso foi criado).
5. Remoção do Worker de POC e dos Environments segue como atividade futura autorizada.

## 14/11/2026 · RAC Inbox — custódia persistente de credenciais no Vault (decisão do dono)

**Decisão do dono (14/11/2026):** as credenciais de provedores de e-mail **podem ser guardadas de forma persistente no Supabase Vault**, para manter as contas conectadas sem pedir a senha a cada uso. **Substitui** a regra de 14/11/2026 ("credencial por operação, nunca persistida") e resolve a pendência "custódia da credencial do iCloud (bloqueia a I2)" do registro "RAC Inbox I1 — fundação" acima, **que fica preservado**: a opção A daquele registro (cofre do servidor) foi a escolhida, com ressalvas.
**Mantido:** só a senha **específica de app** da Apple (nunca a principal); nenhuma credencial em tabela comum, no navegador depois do envio, em resposta, erro, log, telemetria, teste, fixture, captura de tela ou documentação; credencial só descriptografada em operação autorizada e nunca em variável global ou cache; falha do Vault interrompe a operação, sem alternativa insegura; sem envio, exclusão, movimentação, arquivamento ou marcação de mensagens; Worker experimental e pins P1/P2/P6 intocados; sem migration em produção, secret ou publicação sem autorização.

**Decisões técnicas tomadas (reversíveis; ver [docs/inbox.md](../inbox.md)):**
- Segredo no Vault com nome `inbox_conta_<conta>`; tabela comum só com o **ponteiro** e metadados (migration `supabase/052_inbox_cofre.sql`), sem coluna de senha, chave composta com dono e conta, fora do backup do site.
- **Schema privado `inbox_cofre`**, sem RPC e sem privilégio para `anon`, `authenticated` nem `service_role`; a função `rac-inbox` conecta direto ao Postgres (`SUPABASE_DB_URL`) e **não usa a chave de serviço**. Alternativa descartada: RPC em `public` restrita ao `service_role` (mais simples, mas deixa uma função de descriptografia na Data API).
- Login do ID Apple guardado **dentro** do segredo (JSON), não em coluna.
- Substituir = `vault.update_secret` no mesmo registro (sem órfão); remover/apagar conta/apagar usuário apagam o segredo por gatilho.
- O formulário de conexão só aparece com o serviço publicado (`INBS.publicado`).

**Pendente, depende do dono:**
1. Aplicar as migrations **051 e 052** (002 e 022 antes; 050 opcional) e conferir: `select inbox_cofre.conferir();` (zeros), os privilégios do rodapé da 052 e `show log_parameter_max_length_on_error;` / `show log_statement;` (parâmetros de erro não devem ser registrados).
2. Autorizar a **publicação da função `rac-inbox`** e, depois, a troca de `INBS.publicado` no site.
3. Canal assinado com o Worker (**P7**): um Worker de produto e a assinatura da tarefa; sem ele a credencial guardada não é usada.
4. Aceitar ou não o risco residual: a função conecta como `postgres`, e o administrador do Supabase pode ler o Vault.
5. Ao desconectar uma conta, **revogar também a senha de app na Apple** (o RAC não consegue).

## 15/11/2026 · RAC Inbox — função `rac-inbox` publicada e cliente habilitado

- **Informado pelo dono:** a Edge Function `rac-inbox` está publicada no Supabase de produção, versão 1, `verify_jwt=true`. Código conferido: a branch está no SHA de referência `4587f7e`.
- **Decisão técnica (reversível):** `INBS.publicado` passa de `false` para `true` em `js/inbox-servico.js`. Nada mais no código do produto muda; função, secrets, migrations, Worker e sincronização não foram tocados. A chamada `SB.functions.invoke("rac-inbox", …)` usa a sessão autenticada; sem sessão a resposta é `sem_login`; erros viram códigos fechados; nenhuma credencial fica no navegador (testes).
- **Pendente, depende do dono:** (1) confirmar que as migrations 051 e 052 estão aplicadas em produção (sem elas, guardar credencial devolve erro controlado); (2) primeiro cadastro real pela tela, só com senha **específica de app**, e conferir `inbox_cofre.conferir()`; (3) P7 (canal assinado com o Worker) e I2 (leitura de e-mail), cada um com autorização própria.

## 15/11/2026 · RAC Inbox — P7, Worker de produto e I2 (implementado em código; NÃO publicado)

- **Autorização do dono (15/11/2026):** implementar o P7, o Worker de produto e a I2 (leitura e sincronização reais do iCloud), sem envio nem escrita na caixa. Fica a exigir autorização específica: secrets, publicação do Worker e da função, SQL em produção, merge do Worker na `main`, workflows.
- **Confirmado pelo dono:** migrations 051 e 052 aplicadas; `inbox_cofre.conferir()` = credenciais 1, ponteiro_sem_segredo 0, segredo_sem_ponteiro 0; PR #32 (cliente habilitado) e #33 (teste de data) mesclados, CI e deploy do Pages verdes. A autenticação real com a Apple **ainda não foi testada**.
- **Decisões técnicas (reversíveis):** (1) canal Supabase → Worker por HMAC-SHA256 com instante, nonce, operação e hash do corpo, anti-replay em Durable Object, tempo limite e sem redirecionamento; (2) Worker de produto **novo** e isolado (branch `claude/inbox-p7-worker`), sem alterar o Worker de prova nem os pins; (3) cache de cabeçalhos **na tabela existente** `inbox_mensagens_ref` (migration 053), por autorização do dono de persistir metadados; (4) corpo e anexos **sob demanda**, nunca guardados, e HTML nunca entregue (convertido em texto); (5) travamento por conta com `pg_try_advisory_lock`; (6) o nome IMAP da pasta nunca vem do navegador; (7) o backup do site (só-exportar) passa a conter os cabeçalhos do cache.
- **Decisão que continua do dono:** retenção de **corpos e anexos** (Documento 10, seção 5.1) antes de guardar qualquer um; custo do Cloudflare Paid se o plano Free não bastar; forma de publicar o Worker (manual com `wrangler` ou workflow/pin novo em `.github/workflows/`).
- **Atualização 15/11/2026 (tarde):** 053 **aplicada em produção** (ChatGPT; colunas e índice conferidos). Publicação do Worker **não feita**: o ambiente do Claude não tem login Cloudflare (`wrangler whoami`: não autenticado) e não tem acesso aos secrets do Supabase; nenhuma chave foi gerada. Canal validado em runtime local (workerd) 17/17; sem prova ainda no Worker publicado. A marca `-- status: pendente` das 051, 052 e 053 continua nos arquivos (os testes de texto a exigem) e deve sair numa tarefa de higiene.
- **Pendente, depende do dono (ordem):** Worker → secrets (`RAC_CANAL_K1` nos dois lados, `RAC_INBOX_WORKER_URL`) → função v2 → PR do site → primeiro teste real. Depois do teste real: decidir envio (SMTP, etapa posterior), sincronização automática e `STATUS (UNSEEN)`.
- **Fora do escopo desta entrega:** SMTP, responder, encaminhar, excluir, marcar como lida, busca, categorias, Gmail e Outlook.

- **Atualização 15/11/2026 (noite) — autonomia técnica concedida pelo dono** para conduzir o Inbox até a validação funcional (limites mantidos: sem merge/fechamento do PR #34 sem autorização, sem escrita na caixa, sem expor segredos, sem regenerar secrets sem necessidade). Estado informado: Worker publicado em `https://rac-inbox-worker.raynercarvalho.workers.dev`, secrets cadastrados, função v4 ACTIVE, 053 aplicada. **Decisões técnicas:** (1) `ping` no Worker e `testar_canal` na função para provar o canal sem Vault, banco, credencial nem Apple; (2) carimbos de versão (`rac-inbox@i2.2`, `rac-inbox-worker@p7.2`) na resposta, para provar qual código está no ar sem acesso ao publicado; (3) o registro da função inclui o código fechado do Worker (`detalhe`) ou `http_NNN`; (4) botão **Testar conexão** no site (2 provas, nada lido). **Limite real do ambiente do Claude:** sem credencial Cloudflare, sem CLI/API do Supabase (política do projeto) e sem acesso de rede a `workers.dev`: as publicações e os testes contra a Apple ficam com o dono/ChatGPT, por roteiro em `docs/inbox.md`.

- **Incidente 15/11/2026 (noite) — persistência da sincronização:** a primeira `sincronizar_pasta` real (INBOX com 174 mensagens) falhou ao gravar os cabeçalhos: SQLSTATE 22023 *cannot call jsonb_to_recordset on a non-array*. Canal, login, listagem de pastas e estado da INBOX já estavam comprovados. **Causa raiz (reproduzida com o driver real `postgres@3.4.4` num PostgreSQL 16):** o driver descreve o statement e serializa o parâmetro `$5::jsonb` com `JSON.stringify`; o repositório já enviava uma string JSON, que foi codificada duas vezes (jsonb escalar do tipo string). O PGlite aceita a string crua e por isso não pegou. **Correção:** o lote vai como texto e vira jsonb no servidor (`$5::text::jsonb`); o adaptador do driver foi extraído para `sessao.ts` para ser testável. **Verificado sob o driver real:** text[] e bigint[] por literal, bigint, boolean, nulo, uuid e inteiros passam sem alteração; só o jsonb era afetado. Sem migration, sem mudança de tabela, RLS, MFA ou isolamento. **Regra permanente:** parâmetro jsonb nunca recebe string JSON direto (`$N::jsonb`); usar `$N::text::jsonb` (há teste de texto). A correção **não está publicada**: a função precisa ser republicada pelo ChatGPT/dono.

## 15/11/2026 · RAC Inbox — sincronização automática: agendador e notificações (decisão técnica; publicação pendente do dono)

- **Agendador:** Supabase `pg_cron` a cada 10 minutos chamando a função `rac-inbox` (modo rotina, senha `rac_rotina`), e não o Cron do Cloudflare. Motivos: padrão do RAC, cofre e cursor do lado do Supabase, Worker sem estado nem acesso ao banco, e sem o limite de CPU do Cron Free (10 ms). Reversível (`cron.unschedule('inbox-sync')`).
- **IDLE:** não usar (o iCloud não o oferece, conforme a P6; conexão permanente não cabe no Worker/Edge). Revisitar só com comprovação.
- **Notificação:** só a contagem ("N novas mensagens"), nunca remetente, assunto, corpo nem nome da conta; sem aviso retroativo na primeira leitura; a sincronização manual não avisa. Preferências por conta (`sync_auto`, `notificar`), padrão ligado.
- **Pendências do dono:** aplicar a 054; republicar a função v3 **com `verify_jwt=true`** (decidido em 15/11/2026: o agendamento manda a chave anon do Vault em `Authorization` além de `x-rac-rotina`; `--no-verify-jwt` não é o padrão); rodar a 055; avaliar o plano Paid do Cloudflare (US$ 5/mês) **só** se o teste real acusar estouro de CPU.
- Gmail (Gmail API + Pub/Sub, `users.watch` renovado todo dia) e Outlook (Graph change notifications, assinatura renovada todo dia) ficam documentados em `docs/inbox.md`, sem implementação até a fase I3.

## 15/11/2026 · RAC Inbox — notificação com assunto e remetente, abertura direta da mensagem (decisão do dono)

- **Conteúdo:** título = assunto, corpo = nome — endereço do remetente (nunca o corpo do e-mail). Isto **substitui** a regra de 15/11/2026 "só a contagem": o dono aceita assunto e remetente na tela de bloqueio; desligável por conta ("Avisar por notificação").
- **Destino:** `#inbox/<conta>/<pasta>/<id da mensagem>`; o id é o da linha em `inbox_mensagens_ref` (nunca assunto/remetente). Abre direto a leitura.
- **Agrupamento:** uma notificação por mensagem (tag própria); mais de 4 no ciclo = 3 individuais + 1 resumo. Reversível (constantes `MAX_INDIVIDUAIS`, `INDIVIDUAIS_NO_LOTE` em `rotina.ts`).

## 15/11/2026 · RAC Inbox I3 — envio por SMTP (decisões técnicas do lote)

- **Caminho:** navegador → `rac-inbox` → Worker → `smtp.mail.me.com:587` (STARTTLS). Credencial só no Vault; AUTH apenas após TLS. Nenhum novo armazenamento de credencial.
- **Resultados:** enviado (2xx), falha confirmada, incerto (HTTP 202 `envio_incerto`); incerto nunca é repetido automaticamente.
- **Anti-duplicidade:** `inbox_envios` (056) + `envio_id` do navegador; sem a tabela, não envia.
- **Escopo:** só texto, 20 destinatários, sem anexos de saída, sem encaminhar anexos, sem APPEND em Enviados (Worker continua somente leitura no IMAP).
- **Pendências (do dono):** aplicar 056; publicar Worker `p8.0` e função `i3.1`; rodar a prova SMTP real e o teste de ponta a ponta; confirmar se o iCloud grava a cópia em Enviados. O Worker de produto ainda está só na branch `claude/inbox-p7-worker`.

## 15/11/2026 (noite) · RAC Inbox — publicação do Worker de produto (decisão técnica)
- **Publicação só pelo GitHub Actions**, manual, na `main`, com Environment `cloudflare-production` (secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` cadastrados pelo dono). Workflow próprio; o Worker de prova iCloud não é reaproveitado.
- **Sem pin por hash** (diferente da prova iCloud): vale o commit da `main` com CI aprovado + lista fechada de arquivos + configuração fixa + inspeção do pacote + testes. A lista fixa do workflow precisa ser atualizada se o Worker ganhar ou perder arquivos.
- A saúde do deploy **não assina** pedido: 401 `cabecalhos_invalidos` sem assinatura prova Worker no ar e chave do canal configurada. A prova assinada de ponta a ponta é o botão "Testar conexão" do RAC.
- **Pendências do dono:** token Cloudflare (Workers Scripts: Edit), Environment `cloudflare-production` (só `main`, aprovação do dono), secrets, mesclar o PR e executar o workflow.

## Decisões — RAC Inbox I3.2 (16/11/2026)
- **Escrita na caixa só por `organizar_mensagem`**, uma mensagem por vez; comandos IMAP em lista fechada (`SELECT`, `UID STORE \Seen`, `UID MOVE`); nunca EXPUNGE, `\Deleted`, COPY, CLOSE nem exclusão definitiva (excluir = Lixeira).
- **Sem MOVE no servidor (depois do login), nada que move é feito** (`acao_indisponivel`); alternativa só por decisão futura do dono.
- **Resposta incerta nunca é repetida**; o estado real é verificado (`verificar_mensagem`) antes de concluir.
- **Pendências:** publicar Worker `p9.0` e função `i3.2` (dono); validar no iPhone; incluir `inbox_organizar_sql.test.mjs` no Grupo 2 do `testes.yml` (workflow: autorização do dono).

## 16/11/2026 · Fernanda com acesso igual em Finanças e compras (decisão do dono)
- **Decisão (pedido do dono, "os 2 juntos em 1 lote único"):** a Fernanda (papel casa) passa a ter acesso igual ao do dono em toda a área Finanças e compras. Isso **substitui** as regras anteriores "Radar só do dono" (docs/radar.md), "leitura fiscal por IA só do dono" (docs/fiscal.md, 036) e "a Fernanda não vê a lista de notas gravadas" (CLAUDE.md, "preservar a experiência da Fernanda" vale para o que o dono não pediu para mudar).
- **Escolhas do dono:** Radar e dados **compartilhados** (a mesma conta do dono, não cópia); leitura fiscal por IA **liberada** para a casa (consumo no mesmo orçamento de IA da casa); importar do **Gmail fica só do dono**.
- **Continua só do dono:** Gmail de Compras, custos de IA, Sistema, backup/restauração, RAC Hoje, Newsletter, aviso de preço por push (rotina só do dono), função `garmin` (intocada).
- **Como:** migration 057 (proposta), função `radar` (sem o 403, sempre na conta do dono), ação `fiscal.nota` com papel `casa`, site com `isDonoOuCasa()`. Ordem: SQL → `radar` → `rac-ia` → site; a 058 (`supabase/058_ligar_ia_fiscal_casa.sql`) liga a IA fiscal para a casa e é do dono (a 057 não liga nada). Detalhes em `docs/seguranca.md`.
- **Pendências do dono:** rodar a 057 e a conferência; republicar as funções `radar` e `rac-ia`; rodar a 058 depois do site, quando quiser a IA fiscal da Fernanda no ar; se a 039/040 forem aplicadas depois, rodar a 057 de novo; avaliar um teto de custo para as buscas pagas do Radar feitas pela Fernanda (hoje o limite é o mesmo do dono).

## 20/11/2026 · RAC Inbox — cartão E-mail do Início vem do Inbox (decisão do lote)
- O cartão E-mail do Início consome as tabelas do Inbox e sincroniza pela mesma função do Inbox; não há segundo sistema de e-mail no cartão. A leitura direta do Gmail no cartão foi removida a pedido do dono.
- As duas contas Gmail continuam identificadas como "Fora do Inbox" (sem número inventado) até o Gmail ter conexão no Inbox. O Gmail no Inbox depende de OAuth no servidor, projeto Google Cloud e secret (pendência do dono).
- Compras, Carreira e alertas de vagas ainda leem o Gmail pelo navegador (`gmApi`); migram junto com o Gmail no Inbox.

## 20/11/2026 · RAC Inbox I4 — Gmail e Outlook por OAuth (decisões do lote 1)
- Código do OAuth volta ao site e é entregue à função autenticada (JWT + MFA); nenhum endpoint público o recebe. Só o refresh token vai ao Vault; token de acesso nunca é guardado. A conta autorizada tem de ser a cadastrada (isolamento das duas contas Gmail).
- Gmail/Outlook usarão o mesmo contrato e cache do iCloud: `uid` sintético por pasta no servidor, ID do provedor em `id_externo`. Escopos: `gmail.modify` e Graph `Mail.ReadWrite` + `Mail.Send` (sem exclusão definitiva).
- Pendências do dono: apps no Google Cloud (modo Teste expira o refresh em 7 dias; produção exige verificação do escopo restrito) e no Entra, Secrets, migration 063, republicar a função.

## 20/11/2026 · Central de Compras — áreas de consumo (decisões do lote)
- **Decisão técnica:** cada item pertence a uma única área, pela categoria; a Central soma todas as áreas, os não classificados e os ajustes de pedidos (frete, taxas, desconto geral), que **não** são rateados entre áreas. Categorias fora da lista inicial **não** foram atribuídas por palpite: ficam "sem área" até o dono associar.
- **Persistência:** `PESSOAL["mercado-areas"]` (tabela `pessoal`, linha do dono, MFA, backup, igual entre aparelhos e entre dono e casa), em vez de tabela nova; só muda a política da `pessoal` (064).
- **Fernanda (corrigido pelo dono no mesmo dia):** acesso integral e igual ao do dono dentro da Central de Compras (ver, criar, editar, excluir áreas e categorias, alterar associações), com a configuração compartilhada. Não amplia módulos só do dono. A migration 064 foi aplicada e conferida em produção (ChatGPT, informado pelo dono); falta mesclar e publicar o site.
- **Pendência:** Preços, Consumo, Comparar e Produtos ainda mostram todas as categorias.
Detalhes: `docs/central-areas.md`.

## 22/11/2026 · Reestruturação visual: o Hoje é a tela inicial do dono (decisões do dono)

- **Critério:** na tela inicial só entra o que tem prazo, ação ou dado novo para o dono. Desenho e plano: [Documento 11](11-reestruturacao-visual.md).
- **Abertura:** o dono abre no **Hoje**; o **Início sai do menu** (a rota `#inicio` continua). Nenhum outro módulo é escondido ou removido. A Fernanda não muda (o Início nunca foi página da casa; ela continua no Mercado).
- **Atividades recentes (23/11/2026):** último bloco do Hoje, vindo do Painel; "treino" não conta caminhada no Painel e no Resumo.
- **Ordem do Hoje:** faixa fina de indicadores, Prioridades e Gastos, Saúde, E-mails, Newsletter, Esportes, Sorocaba, análise da IA (a pedido). Lote 2: MBA, Últimas compras e Saúde/Garmin no topo. Sem IA paga automática no Hoje (o resumo de esportes é o dos times e manchetes, não o da IA).
- **Barra de baixo:** Hoje, MBA, Saúde, Compras, Inbox (a Agenda sai da barra e continua no menu). **Botão +:** ações da própria tela, só para o dono (lote 3); a Fernanda mantém o dela.
- **Fora de escopo, por decisão do dono:** horário da newsletter e e-mails externos das 6h/9h (o RAC não envia e-mail; o selo "Atualizada às HH:MM" já mostra a hora da coleta).

## 27/11/2026 · RAC Inbox — iCloud sem MOVE: decisão pendente do dono

- **Fato (validação manual do dono, 27/11/2026, contas reais):** Gmail e Outlook completos (enviar, responder a todos, encaminhar, excluir, arquivar); iCloud faz enviar, responder a todos e encaminhar, e falha em excluir e arquivar. Não são testes automatizados.
- **Causa confirmada (função `rac-inbox`, registro `acao_indisponivel`, e `inbox_pastas`):** o iCloud não anuncia MOVE depois do login; e a pasta `Archive` chega sem atributo especial. Detalhes em `docs/inbox.md`, "Validação funcional do dono e iCloud sem MOVE".
- **Feito em código (`rac-inbox@i4.4`, não publicado):** classificação por nome de Archive, Junk e Deleted Messages quando o servidor não informa o uso; registro de `sem_move_com_uidplus` / `sem_move_sem_uidplus`.
- **Decisão que cabe ao dono:** a regra da I3.2 proíbe `COPY` + `\Deleted` + `EXPUNGE`. Uma alternativa segura existe **se** o iCloud anunciar UIDPLUS: `UID COPY` (conferindo o `COPYUID`), `UID STORE \Deleted` e `UID EXPUNGE` só daquele UID, nunca o EXPUNGE global; a cópia só é apagada depois de confirmada. Sem UIDPLUS não há caminho seguro e a opção é manter excluir e arquivar do iCloud indisponíveis (a tela já avisa). Recomendação: publicar a função `i4.4`, o dono tentar excluir uma mensagem de teste no iCloud uma vez, e o código fechado no registro decide qual dos dois caminhos vale. Nada disso foi alterado no Worker.

## 27/11/2026 (tarde) · RAC Inbox — decisão do dono: alternativa IMAP sem MOVE autorizada
- **Decisão do dono:** autorizada a alternativa para o iCloud sem MOVE: COPY confirmada, marcação da original como excluída e limpeza controlada só quando segura; sem EXPUNGE global, sem apagar outras mensagens, com UID e UIDVALIDITY, falha parcial recuperável, sem cópia duplicada em repetição, arquivar e excluir com semânticas distintas, Gmail e Outlook intocados. Isto **substitui** a regra da I3.2 que proibia o caminho (registrada em `docs/inbox.md`, I3.2; histórico preservado).
- **Decisões técnicas (reversíveis):** (1) a limpeza usa `UID EXPUNGE` de UM UID e só com UIDPLUS anunciado depois do login; sem UIDPLUS a original fica apenas marcada `\Deleted` (escondida da lista e da verificação) e **nada é expurgado**; (2) a cópia é detectada por busca do Message-ID no destino, antes (para não duplicar) e depois (para confirmar); (3) falha entre cópia e marca = `acao_parcial` (409); (4) o novo UID no destino fica para a próxima sincronização.
- **Encerramento (27/11/2026, tarde):** arquivar no iCloud **validado pelo dono**; excluir no iCloud **fora do escopo por decisão dele** ("tudo bem não excluir"), causa não identificada (a `i4.5`, que a mostraria, não foi publicada). Gmail e Outlook completos. Próximos: migração de Compras e Carreira do `gmApi` (não iniciada) e, concluído o Inbox, o RAC Financeiro Inteligente.
- **Pendente (estado anterior):** publicar função `rac-inbox@i4.4` e Worker `p9.1`; **validação real pelo dono** (arquivar e excluir no iCloud) antes de declarar corrigido; o iCloud pode, na prática, não esconder a mensagem marcada — a evidência sairá do teste real.

## 27/11/2026 · Novo RAC: decisões do Lote 0 (auditoria e arquitetura)

- **Decisões de produto aprovadas pelo dono** (conceito, cinco ambientes, Workspace sem código, Timeline sem cópia, Captura universal, espaços e permissões no banco, Intelligence em três níveis e opcional, Projetos, Descobrir e Mapa na arquitetura) e as **decisões técnicas do Lote 0** (N-03 a N-24, com alternativas e justificativa) estão em [19 · Registro de decisões](19-registro-de-decisoes.md).
- **Única mudança de sequência:** a fundação de espaços e permissões entra no **Lote 1**, junto do motor de Workspace (N-10), em vez de ficar só na consolidação familiar.
- **Pendências do Novo RAC:** (1) confirmar que o cadastro aberto está desligado em Authentication (o conector não lê esse ajuste); (2) aplicar a migration 050 (catálogo de segurança), ainda pendente em produção; (3) o dono decidir a barra do celular, a ordem entre o Lote 1 e as frentes paralelas, o que a Fernanda terá de personalização e os nomes visíveis dos ambientes ([19, seção 4](19-registro-de-decisoes.md#4-o-que-fica-explicitamente-em-aberto-para-o-dono)).
- **Inconsistências corrigidas:** números do Documento 01 (rotas, funções, tabelas) e a lista de migrations "pendentes" de `docs/mapa.md` estão superados pelo [diagnóstico](12-diagnostico-do-rac-atual.md#9-correções-ao-que-os-documentos-anteriores-diziam); `garmin` está na v25 em produção.

## Lote 4 do novo RAC (28/11/2026): decisões permanentes e pendências
- **Decisões** (detalhe e motivo em `19-registro-de-decisoes.md`, seção 9, N-44 a N-50): captura privada do autor e Biblioteca por espaço; uma fila só (com `upsert`, arquivos no aparelho e retenção de erro); classificação determinística que só sugere; confirmar usa a gravação do módulo e desfazer remove só o que foi criado; Share Target em GET; um anexo por captura; bucket `captura` próprio.
- **Pendências reais:** validação do dono no iPhone; arquivo compartilhado pelo sistema (Share Target em POST com service worker); migração com prévia de `pessoal.salvos`; provedores de Captura e Biblioteca na Timeline; teste `tests/monitor.test.mjs` dependente da hora do dia (anterior ao lote).

## Doctor RAC (Lote 4.1, 28/11/2026): decisões permanentes
- **Fonte oficial por tipo de informação:** regras permanentes = `CLAUDE.md` (constituição A·B·C); arquitetura e decisões dos lotes = `docs/planejamento/`; conhecimento operacional recuperável = RAC Knowledge; cronologia = `historico-diario.md`; localização de módulos = `docs/mapa.md`. Detalhe operacional de publicação, Git, Supabase MCP e IA mora em `docs/nuvem.md` e `docs/rac-intelligence.md`, com referência no CLAUDE.md. Registro: decisão `decisao/doctor-rac-...` no RAC Knowledge e `tests/doctor_rac.test.mjs`.
- **Consulta contextual:** `antes` compacto, `mapa` por termo e leitura só da seção pertinente; o CLAUDE.md não precisa ser relido a cada tarefa (só na primeira sessão relevante, ao mudar as regras, em auditoria do arquivo, em mudança arquitetural transversal ou diante de dúvida de regra). Segurança, RLS, permissões e integridade nunca são omitidas por economia.
- **Preservação:** nada do RAC Knowledge nem do histórico é apagado por parecer duplicado ou antigo; registro substituído sai do contexto da `antes`, mas continua guardado.

## Lote 5 do novo RAC (28/11/2026): decisões permanentes e pendências
- **Decisões** (detalhe em `19-registro-de-decisoes.md`, seção 10, N-51 a N-58): sinais calculados no navegador sobre as fontes existentes, sem tabela nem migration; catálogo de 9 tipos com saúde e finanças desligados por padrão; hipótese só de pares conhecidos; dispensar e adiar em `PESSOAL["sinais-prefs"]`; IA `sinais.explicar` só REAL, a pedido, com confirmação e pacote sem título; sugestão à Caixa só por clique; ação **não liberada** (proposta 072) e sem push.
- **Pendências reais:** decisão do dono sobre liberar a IA dos sinais (aplicar a 072, publicar a `rac-ia`, ligar a ação); Etapa B (rotina no servidor e push consolidado); "Sugerido agora" e página por contexto; tipos que dependem de Projetos, Descobrir e medicamentos; `espaco_id` em `sinais` com o primeiro sinal de espaço compartilhado; validação do dono com dados reais.

## Lote 5.1 (28/11/2026): validação real e preparação da IA dos sinais
- **Decisões** (`19`, seção 11, N-59 a N-62): id estável e teto "atenção" para prazo calculado; trava da 072 também em `acoes_casa`; ativação em 5 passos com reversão pronta; IA desligada até a confirmação final do dono.
- **Pendências reais:** a **confirmação final do dono** para aplicar a 072, publicar a `rac-ia` v22 e ligar a ação (procedimento em `docs/rac-intelligence.md`); validar com dados reais a página e o widget no app logado e os tipos sem dados (Caixa e Monitor com itens abertos).

## Consolidação Técnica · Fase 0 (29/11/2026): registro das propostas SQL (C4, decisão do dono)
Registro do estado real de `supabase/propostas/` (leitura dos arquivos; **nenhuma proposta foi aplicada nem alterada**; o MCP do Supabase não estava conectado nesta sessão, então o estado de produção citado vem dos cabeçalhos dos arquivos). A decisão de cada uma é do dono; a recomendação é só uma sugestão.
| Proposta | Estado | O que faz | Recomendação |
|---|---|---|---|
| `041_mercado_categorias_oficiais` | pendente | Junta "Limpeza/Descartáveis" em "Limpeza" nos dados (`produtos`, `itens`, `orcamentos`). O site já mostra igual sem ela. | Adiar: sem ganho funcional; se aplicar, rodar antes a conferência `supabase/conferencias/041_conferir_producao.sql`. |
| `044_ia_radar_equivalencia` | pendente | Permite a IA do Radar (equivalência de produto), paga por chamada. | Adiar até o dono decidir usar IA no Radar. |
| `055_inbox_agendamento` | **já aplicada** (agendamento ativo, conferido em 26/11/2026) | Sincronização do Inbox a cada 10 minutos. | Sem decisão: fica em `propostas/` porque os testes e o Monitor leem o horário dali. |
| `061_fiscal_consulta_agendamento` | reservada | Consulta oficial à SEFAZ (ainda não habilitada). | Adiar até haver certificado e decisão de habilitar. |
| `072_ia_sinais_explicar` | **aplicada em 28/11/2026** (versão `20261128165609`) | Autoriza a IA a explicar sinais (Haiku); a ligação em `acoes_reais` e a chamada paga continuam passos explícitos. | Arquivo de produção em `supabase/072_ia_sinais_explicar.sql`; procedimento atual em `docs/rac-intelligence.md`. |
| `072_reversao_…` e `073_reversao_lugares` | **rollback documentado** (não são pendências) | Desfazem a 072 e a 073. | Manter onde estão. |

**Correção de estado em 03/12/2026:** a 072 foi aplicada em produção; a `rac-ia` está na v25. A ativação paga de `sinais.explicar` não foi presumida por esta correção documental e continua separada da migration.

## 30/11/2026 · Fase 1 (medição e desempenho) encerrada: decisão do responsável
- **Decisão:** Fase 1 completa e bem-sucedida. S1 a S7 realizados no iPhone 16 Pro Max, com funcionamento normal e sem problemas percebidos (validação qualitativa, sem métricas quantitativas); **S8 dispensado**; resultados simulados e calculados preservados como tais; **nenhuma otimização é consequência automática**; investigações futuras partem de **um problema concreto observado**, não de repetir o protocolo.
- **Pendências de desempenho:** nenhuma. Próximo passo possível (Fase 2, decisões do dono) só com nova orientação.



## 01/12/2026 · Encerramento definitivo dos antigos Lotes 7 e 8

- **Decisão do proprietário:** retirar definitivamente do roadmap do Novo RAC o Lote 7 (Meus Projetos e Descobrir) e o Lote 8 (Consolidação da experiência familiar). Ambos ficam **encerrados sem implementação**; não são pendências, dependências ou próximos passos. Foram considerados desnecessários à evolução aprovada.
- **Efeito operacional:** o roadmap executável termina no Lote 6 (Mapa). Não criar telas, rotas, tabelas, migrations, automações ou projetos para os escopos cancelados. Preservar o modelo familiar atual, os dados, a experiência da Fernanda e o `PAPEL` legado. Qualquer reabertura exige nova decisão expressa do proprietário.
- **Fontes atualizadas:** Documentos 13, 16, 18, 19 e 21; este registro consolida a decisão e supera referências antigas que apresentavam os Lotes 7/8 como futuros ou pendentes. Menções no histórico anterior permanecem como registro cronológico, não como backlog.


## 02/12/2026 · Olivia: medicação por administração e Início como painel de atividades

- **Decisão (dono delegou a análise ao agente):** medicação é o tipo `medicacao` na tabela `registros` (sem tabela nem migration), um registro por dose dada, com hora, dose, unidade, via, motivo e quem orientou em `dados`. Receita e tratamento seguem como o que foi **prescrito** (`dados.meds`) e nunca contam como administração. Só a Olivia tem a opção.
- **Início da Olivia:** a aba Resumo passou a se chamar Início e abre com "Resumo de hoje" e "Atividades recentes" (um item por registro, nada agrupado, 20 por vez), seguido dos indicadores de saúde que já existiam. Caderneta, Dia a dia (Napper), Crescimento e vacinas, Mês a mês, Exames, Remédios e Linha do tempo foram preservados. Detalhes: RAC Knowledge `decisao/olivia-medicacao-e-um-registro-por-administracao-inicio-e-um`.
- **Fora do escopo (evoluções possíveis):** repetir uma dose com um toque, vincular a administração a uma receita, lembrete da próxima dose e eventos do Napper no Início.


## 02/12/2026 · Brainstorm e Grill Me obrigatórios em toda implementação (decisão do proprietário)
- **Decisão:** toda implementação do RAC (funcionalidade, correção ou evolução) passa por Brainstorm e Grill Me numa única rodada consolidada antes de codificar, com profundidade proporcional à complexidade. Metas: melhor solução, máximo reaproveitamento da arquitetura, menos retrabalho, comandos e tokens, sem reduzir a qualidade da análise.
- **Limites:** não cria etapa, reunião ou aprovação; decisões técnicas rotineiras não interrompem o dono; só produto, preferência pessoal ou informação que só o dono tem viram pergunta objetiva. Complementa a consulta ao RAC Knowledge, a autonomia, os lotes, a política de testes e o relatório final.
- **Fontes:** `CLAUDE.md` (protocolo B), `docs/nuvem.md` ("Brainstorm e Grill Me"), RAC Knowledge `regra/brainstorm-e-grill-me-em-toda-implementacao`. Sem alteração de código nem banco.


## 02/12/2026 (2) · Início da Olivia sem "Resumo de hoje"; barra inferior do iPhone

- **Decisão do dono:** remover por inteiro o "Resumo de hoje" (redundante com "Atividades recentes"); "Atividades recentes" é a primeira seção após as abas, com os atalhos de registro dentro dela. Cartões de atividade em grade fixa (ícone 32 px, título e data na mesma linha, descrição abaixo alinhada ao título).
- **Barra inferior fixa deslocada no iPhone:** causa identificada no código (ajuste `iosAjuste` sem efeito real e que desistia com `select`/data/hora em foco); registro e prevenção em RAC Knowledge `erro/barra-inferior-fixa-sobe-ate-o-meio-da-tela-no-iphone`. A confirmação no WebKit do aparelho é do dono.

## 02/12/2026 (3) · Início da Olivia só com a lista

- **Decisão do dono:** remover o quadro "Atividades recentes" (título, subtítulo e botões de atalho) do Início; fica só a lista de atividades. O cadastro segue no "+ Adicionar registro" do topo e, para medicação, na aba Remédios.

## 02/12/2026 · RAC Memórias (entrega 1, etapas 1 a 3)

- **Decisões do dono:** Memórias é espaço familiar compartilhado (a Fernanda vê, edita e os dois podem excluir de vez); armazenamento no Cloudflare R2 (bucket privado `rac-arquivos`); originais sempre preservados com versões leves à parte; mapa só com momentos escolhidos; entrega única das etapas 1 a 3 (opção C); envio direto do aparelho ao R2 por autorização temporária (caminho A); execução nativa com revisão independente no fim. Fora: IA de rostos e migração dos arquivos antigos.
- **Decisões técnicas:** espaço Casa (070) como permissão; GPS das fotos não gravado (**substituída em 24/12/2026**: o ponto exato é gravado); lugar do momento do mesmo espaço e nunca casa/trabalho; tabela `arquivos` compartilhada para a migração futura dos outros módulos; conclusão do multipart pela lista de partes do próprio R2; limite de 10 GiB por arquivo; lixeira de 30 dias limpa ao abrir a tela (sem cron); diagnóstico do R2 pela senha da rotina.
- **Revisão independente (02/12):** corrigidos no lote: exclusão no R2 só com papel de editor, envio concluído no R2 e não no banco, leitura paginada (limite de 1000), URLs vencidas no app aberto, erro 5xx do R2, repetido sem momento/pessoas, envios abandonados, lista de envios, extensão na retomada, data de vídeo (mvhd), capa de vídeo no iOS. **Pendente (migration futura 075):** `criado_por` de momentos e álbuns aceita o valor do cliente no INSERT (só dentro do mesmo espaço; precisa de gatilho). Prévia que falhar no envio não é refeita.
- **Validação no iPhone concluída pelo dono em 04/12/2026:** fotos, vídeos 4K, retomada de upload, Neste dia e localidades. Não há mais pendência de validação real para esses fluxos. **Pendências restantes:** cópia dos originais do R2 fora do backup do site; plano de migração dos outros arquivos (backups → Família/Compras/Captura → notas fiscais).

## 04/12/2026 · Identidade visual RAC Tech (fundação, protótipos e piloto RAC Hoje)

- **Decisão do dono:** a prancha RAC Tech (10 telas) é a referência visual da experiência do dono e substitui Metis 3.6.0, Dodger e Outfit como referência obrigatória; a Fernanda (`html.casa`) fica intacta. Especificação: `docs/rac-tech-identidade-visual.md`.
- **Decisões técnicas (onde a prancha não define):** camada única `css/rac-tech.css` depois de `css/rac.css` (sem alterar este); cor literal só no bloco de tokens; todo seletor com `html.logado:not(.casa)`; ilustração do horizonte própria em SVG, uma por tema; sino e avatar levam a `#sinais` e `#seguranca`; título de página 28 px; raio 8 em botões e campos e alvos de 44 px; protótipos como subpágina de `#componentes`, só com dados de demonstração.
- **Estado:** validado pelo dono e publicado em 05/12/2026 (PR #174, `dcea357`, versão 2026-12-05.1, conferida no site).
- **Pendências:**
  - Validação no iPhone 16 Pro Max real.
  - Etapa D, migrar por famílias as demais telas do dono para a composição dos protótipos (hoje só recebem tokens, shell e componentes).
  - ~~Decisão sobre os dois botões de atualizar do RAC Hoje~~ resolvida em 05/12/2026 (abaixo).

## 05/12/2026 · RAC Tech validado pelo dono; um botão de atualizar só no RAC Hoje

- **Decisões do dono:** a entrega RAC Tech (PR #174) foi validada e liberada para seguir (merge e publicação); no RAC Hoje fica **só o botão de atualizar do topo da tela** (`#atubtn`), e o ↻ "Reler as fontes" da abertura sai.
- **Por que nada se perde:** no RAC Hoje o botão do topo refaz a rota com `ATU.fresco`, que ignora a coleta guardada e refaz os blocos do dia (o mesmo efeito do ↻), com as proteções da atualização geral (sem conexão, tarefa de IA em andamento, campo alterado). Os textos que citavam "Reler as fontes" passam a citar o botão do topo; os testes do Hoje usam o caminho do topo.

## 05/12/2026 · RAC Tech Etapa D: Agenda com calendário do mês; Finanças pendente

- **Decisão técnica:** na Agenda, a faixa "Próximos 14 dias" é substituída pelo calendário do mês da prancha, com o painel do dia escolhido. As regras ficam no núcleo (`agdMes`, `agdDoDia`); trocar de mês não relê as fontes. Motivo: a prancha aprovada pelo dono traz o calendário mensal, que cobre os 14 dias e mostra o mês inteiro.
- **Pendente (decisão do dono):** não existe tela real "Finanças". Opções: criar uma tela Finanças do dono (funcionalidade nova) ou aplicar a composição do protótipo a uma tela existente (Central de Compras ou Central Fiscal, compartilhadas com a casa).

## 05/12/2026 · RAC Tech para os dois papéis (dono e Fernanda)

- **Decisão do dono:** "2, aplique a todas as telas, inclusive que Fernanda vê"; perguntado, confirmou que a Fernanda também vê o visual novo. Para Finanças vale a opção 2: a composição do protótipo vai para telas existentes.
- **Como foi feito:** o escopo `html.logado:not(.casa)` virou `html.logado.rt` em `css/rac.css` e `css/rac-tech.css`, com a mesma especificidade, e a classe `rt` vem no `<html>` do `index.html`. O dono ficou idêntico pixel a pixel (72 de 72 capturas). O shell novo (`shellMetis(true)`), os ícones SVG no lugar dos emojis e o texto recolhido da Central Fiscal passam a valer para os dois papéis.
- **O que continua só do dono:** `html.logado.rt.casa` esconde para a Fernanda a busca e o sino do topo, os itens de menu e os títulos de área do dono e a barra inferior. O menu, as permissões e os dados dela não mudam; o avatar mostra "F".
- **Efeito visível para ela:** sai a foto de fundo antiga e o seletor de fundo (são do visual antigo). A regra antiga de botão em degradê verde da casa foi retirada de `css/rac.css`.
- **Supera** a regra de escopo de 04/12/2026 ("RAC Tech só em `html.logado:not(.casa)`, Fernanda intacta").

## 05/12/2026 · RAC Tech Lote B: Finanças na Central de Compras e a Lista de compras

- **Decisão do dono (opção 2):** não se cria tela Finanças; a composição do protótipo vai para a aba Central da Central de Compras, para os dois papéis.
- **Decisões técnicas:** o bloco reaproveita as contas da Central (`cuFiltrar`, `cuResumo`, `cuComparar`) e regras puras novas (`finAcumulado`, `finCategorias`). Compras e Itens entram no lugar de receitas e saldo, que o site não tem. As classes `rtp-*` dos protótipos viram o kit de composição das telas reais, sem CSS duplicado. As abas internas (`.seg.famseg`) passam a ser pílulas em todas as telas.
- **Diferença conhecida (resolvida em 05/12/2026, versão 2026-12-05.5):** o total aparecia duas vezes na Central. Pedido do dono ("remover qualquer duplicidade"): o bloco Finanças absorve gasto, compras, itens e categorias com os mesmos cliques de antes (abrir as compras do mês, abrir os itens da categoria), e a fileira de indicadores fica com o total do histórico e o canal.

## 05/12/2026 · RAC Tech Lote C: sem duplicidade na Central e a prancha nas demais telas

- **Pedido do dono:** remover qualquer duplicidade e aplicar a composição dos protótipos nas telas que faltavam, até a entrega total, com autorização prévia para todos os lotes.
- **Central de Compras:** ver o bloco do Lote B acima ("Diferença conhecida", resolvida). Nenhuma função se perdeu: o detalhe do mês e o das categorias abrem dentro do bloco.
- **Saúde:** cartão "Atividade da semana" (colunas do protótipo) com os minutos de intensidade dos últimos 7 dias, na conta do relógio (moderados + 2 × vigorosos, a mesma de `sauMinutosSemana`); reaproveita `shColunas`/`rsColunas` (valor e dia fixos, dica do site).
- **Notícias (Newsletter):** abas em pílula e o primeiro destaque como cartão grande; os outros destaques viram linhas-cartão. Sem imagens inventadas: a foto só aparece quando a notícia tem.
- **Inbox:** o cabeçalho da caixa deixa o degradê azul antigo (Metis) e usa a superfície do RAC Tech.
- **Família e Veículos:** um só botão cheio por cartão; no veículo a ação principal é "Novo abastecimento" e "Adicionar registro" fica secundário (os dois papéis).
- **Memórias e Minha Casa:** já tinham a composição dos protótipos (foto grande do "Neste dia", grade de fotos, atalhos com ícone; capa da casa e cartões com ícone), por isso só seguem a identidade (tokens), sem reformulação.
- **Validação:** `rac_tech` com teste novo das telas (celular 440, dois temas; Veículos nos dois papéis), o de Finanças com alvos de 44 px e o gasto uma vez só; `tela_central` com o teste de duplicidade.

## 05/12/2026 · Inbox, Lote 1 do "substituir o Spark": lote pelo navegador e atualização enquanto aberto
- **Decisão técnica:** as ações em lote usam o verbo existente `organizar_mensagem`, uma mensagem por vez, a partir do navegador (o servidor já trava a conta, confere o estado real e confirma cada uma). Um verbo de lote no servidor só se o volume pedir. A espera curta com repetição só vale para a recusa "em andamento" (nada feito); incerto nunca se repete.
- **Decisão técnica:** com o Inbox aberto e à vista, o site sincroniza as contas a cada 2 min (e ao abrir/voltar). A rotina do servidor segue em 10 min (decisão de 21/11) até o lote que a revisar, agora que o dono pediu atualização mais rápida.
- **Pendências:** excluir no iCloud (decisão de 27/11 de deixar fora do escopo foi revista pelo pedido de paridade completa); busca no provedor; rotina do servidor mais curta.

## 05/12/2026 · Inbox: rotina do servidor a cada 2 minutos; excluir no iCloud validado
- **Decisão (revê a de 21/11, que mantinha 10 min):** pedido do dono por atualização mais rápida para substituir o Spark. `inbox-sync` em `*/2 * * * *` (migration 080). Motivo técnico: rodada ≤ 100 s < 120 s, trava por conta, custo dentro da cota.
- **Fato:** o dono validou em 05/12/2026 o excluir no iCloud e as ações em lote; a decisão de 27/11 (excluir no iCloud fora do escopo) está superada.

## 05/12/2026 · Inbox: conta sem autorização é falha visível (Lote 3, migration 081)
- **Decisão técnica:** conta em `erro_autenticacao` com a sincronização automática ligada deixa o processo do Inbox em "falhou" no Monitor (banco e site, mesmo motivo) e mostra um aviso com "Reconectar" no topo da lista do Inbox. Motivo: as contas Gmail ficaram 8 dias fora da rotina sem nenhum aviso. Conta desconectada de propósito ou com a automática desligada não acusa.
- **Pendência do dono:** publicar o app OAuth do Google (modo Produção) e reconectar as duas contas Gmail; até lá o Monitor fica em "falhou" e o vigia avisa, de propósito.



## 06/12/2026 · Auditoria de alinhamento entre repositório e produção

- **Conferido:** sw.js e js/app.js declaram 2026-12-06.2; Worker rac-inbox-worker@p9.6 publicado e confirmado no run [#47696620942](https://github.com/raynercarvalho1/rac/actions/runs/47696620942), deployment 73b4b2bb-3738-44c0-9965-ce73a7956d5a, version ID 8f35cc50-bd5d-4b03-b2a0-6fcae0f38992; RAC_CANAL_K1 preservado. Dono confirmou HTML iCloud funcional.
- **Divergência alta:** migrations 071b e 071c aparecem no histórico de produção, mas não há SQL correspondente na main. Recuperar a fonte exata; não reconstruir por suposição.
- **Exceção intencional:** 055_inbox_agendamento está aplicada, mas o SQL permanece em supabase/propostas/ porque testes do Inbox/Monitor leem explicitamente esse caminho. O agendamento foi substituído pela 080 (2 min). Não mover sem ajustar testes e histórico.
- **Edge Functions:** 9 ACTIVE. garmin-sonda v6 está ativa sem pasta na main (sonda encerrada/410); fiscal-consulta está no repositório e não está publicada, conforme decisão; radar está ACTIVE v20, embora o comentário da fonte diga “NÃO FOI PUBLICADA”. Corrigir o comentário na próxima manutenção e decidir desativação controlada da sonda.
- **Limites:** inventário não prova identidade byte a byte dos bundles. O domínio não pôde ser lido diretamente para confirmar sw.js.
- Fonte: [Documento 24 — Auditoria de alinhamento entre repositório e produção](24-auditoria-alinhamento-producao.md).


## 06/12/2026 · Aceite final do RAC Inbox e encerramento do RAC Tech

- **RAC Inbox — CONCLUÍDO:** o proprietário declarou que está totalmente pronto e atende ao que deseja. Encerrar a frente; não tratar itens antigos (OAuth, busca no provedor, rotina ou paridade) como pendências ativas. Só reabrir mediante novo pedido explícito.
- **RAC Tech — CONCLUÍDO:** o proprietário declarou a entrega visual integral como concluída. Encerrar a frente de redesign; não iniciar nova rodada ampla de reformulação. Correções pontuais futuras dependem de necessidade concreta ou pedido.
- **Próxima frente de exploração:** RAC Financeiro Inteligente. Ainda não é implementação aprovada: primeiro explorar necessidades, dados disponíveis, limites e proposta de valor; depois definir escopo com o proprietário.

## 08/12/2026 · RAC Mobile: PWA instalada + camada mobile (sem Capacitor por agora)

- **Decisão do dono (D-MOB-1):** a experiência de app no iPhone será feita na PWA instalada (ícone na Tela de Início, como os dois já usam), com uma camada mobile no mesmo código do site, em ES5 e sem build. Capacitor e Swift ficam fora; reabrir só pelos gatilhos de `docs/rac-mobile.md` (widget, compartilhar da Galeria, segundo plano, bloqueio por Face ID).
- **Também decidido:** zoom de pinça continua liberado; barras inferiores por papel (dono: Hoje · Inbox · ＋ · Compras · Mais; Fernanda: Compras · Lista · Família · Memórias · Mais), o que fecha a N-24.
- **Lotes:** 1 base iOS, 2 navegação e histórico e 3 barras e "Mais" (implementados em 08/12/2026); 4 formulários e fotos e 5 consolidação visual por tela a seguir. Detalhe: `docs/rac-mobile.md`.
- **Ajuste técnico (08/12/2026):** "Família" da barra da Fernanda virou "Olivia" porque não existe página que junte Olivia e Eddie; o Eddie fica no Mais. Pode trocar a pedido da Fernanda.

## 09/12/2026 · Harness do agente modernizado (decisão do proprietário)

- **Decisão:** autonomia total para desenvolvimento e configuração, sem as travas antigas de permissão que limitavam o agente sem proteger nada; conector completo do Supabase; menos processo e menos contexto. Base: o artigo da Anthropic "Unhobbling agent harnesses" e a auditoria de 09/12/2026.
- **O que mudou:** `CLAUDE.md` reescrito (a autonomia num lugar só; sem "Antes de qualquer trabalho" com linha obrigatória no relatório, sem cadência de relatório por atualização, sem a rodada obrigatória de Brainstorm e Grill Me, que virou a seção "Antes de codificar"); `.claude/settings.json` com 7 permissões amplas no lugar de ≈ 130 granulares e o plugin `superpowers` desligado no projeto; `.mcp.json` retirado (o conector Supabase do claude.ai é o completo); skill global `rac-otimizado` versionada e enxuta (`scripts/agente-rac-otimizado.md`, instalada por `scripts/agente_preparar.sh`); hooks do `impeccable` mantidos (medidos: baratos e silenciosos sem achado novo).
- **Substitui:** a decisão de 02/12/2026 "Brainstorm e Grill Me obrigatórios" (o conteúdo útil continua em "Antes de codificar") e a liberação do script do RAC Knowledge subcomando a subcomando (20/11/2026).
- **Mantido:** segurança do repositório público, RLS, regras de IA do produto, política de testes, CI verde antes do merge, conferência por leitura do que vai a produção, RAC Knowledge sob demanda, histórico diário.
- **Fontes:** `CLAUDE.md`, `docs/nuvem.md` ("Skills, plugins e hooks do agente", "Permissões do projeto", "Supabase"), `docs/planejamento/19-registro-de-decisoes.md` §14, RAC Knowledge `decisao/harness-do-agente-modernizado`.

## 12/12/2026 · Finanças: tela das contas da casa (decisão do dono)
- **Decisão do dono:** "pode seguir com a tela de Finanças". Nasce a rota `#financas`, só do dono, com as contas da casa (mês, vencimento, Paguei, cadastro) e os vencimentos na Agenda, no RAC Hoje, nos Sinais e no resumo da manhã.
- **Supera** a pendência de 05/12/2026 ("não existe tela real Finanças"); o bloco Finanças da Central de Compras continua onde está.
- **Mantido:** sem saldo e sem entradas (decisão de 11/12/2026, Doc 26, seção 3); a Fernanda não vê. Detalhe: `docs/financas.md` e `19-registro-de-decisoes.md`, seção 19.

## 13/12/2026 · Minhas Finanças (decisão do dono)
- **Decisão do dono:** criar o módulo **Minhas Finanças** (`#minhas-financas`), exclusivo dele, independente da Central de Compras, da Central Fiscal, de Minha Casa e de `#financas`, com Open Finance real.
- **Supera** a decisão de 11/12/2026 (Doc 26, seção 3) que adiava a Central Financeira e a integração bancária.
- **Mantido:** `#financas` e os dados antigos não mudam.
- **Pendências do dono:**
  - criar a conta na Pluggy e configurar os Secrets `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET`;
  - conectar as instituições pelo Meu Pluggy;
  - validar no iPhone.
- Detalhe: `docs/minhas-financas.md` e `19-registro-de-decisoes.md`, seção 21.

## 14/12/2026 · Veículos e abastecimento (decisão do dono)
- **Decisão do dono:** abastecimento rápido (obrigatórios: veículo, data, combustível, litros e total; km, tanque e fotos opcionais e completáveis depois), preço calculado sem gravar, consumo pela âncora "tanque cheio com km", repetido por km bloqueia e por valor pergunta, Apagar na edição, Informar km no histórico, atalho no "+" para os dois, C3 fora da frota.
- **IA real** da leitura do abastecimento para o dono e a Fernanda (092), sem modo demonstrativo e sem colar do Claude.
- **DS-5 autorizado só para Veículos**; Mercado, Lista e Família continuam dependendo de autorização.
- **Pendências do dono:** testar no iPhone e com foto real (o custo de cada leitura aparece em `ia_uso`).
- Detalhe: `docs/veiculos.md` e `19-registro-de-decisoes.md`, seção 22.

## 19/12/2026 · Lote Saúde concluído: PRONTO
- **Lote Saúde:** concluído. **Implementação:** concluída. **Publicação:** concluída. **Validação em iPhone real:** concluída (o dono, 19/12/2026). **Status: PRONTO.**
- Escopo: redesenho em 4 abas e Ajustes (Lote 1), séries de força, peso digitado, mapa de calor e km das caminhadas (Lote 2), IA da Saúde com teto de US$ 5/mês (Lote 3).
- Sem pendência aberta no módulo. Acompanhamento normal: a análise automática aparece a partir do próximo treino de força; custo do mês em `ia_custos`.
- Detalhe: `docs/saude.md`; decisões em `19-registro-de-decisoes.md`, seções 32 e 33.

## 21/12/2026 · Orquestração automática de modelos e agentes (decisão do proprietário)
- **Decisão do dono:** descrever só o resultado; o Opus coordena e decide sozinho agentes, modelos e paralelismo. O Grill Me volta como questionamento proporcional, sem etapa nem aprovação.
- **O que mudou:** seis agentes versionados em `.claude/agents/`, `"model": "opus"` no `.claude/settings.json`, seção "Orquestração" e "Grill interno" no `CLAUDE.md`.
- **Substitui** a orientação de 09/12/2026 de usar subagente só em partes grandes. **Mantido:** autonomia, segurança, política de testes, CI verde antes do merge, e nenhuma skill com portão de aprovação.
- **Limite conhecido:** o Claude Code não troca sozinho o modelo da sessão principal por tarefa; o que varia é o modelo e o esforço dos agentes.
- Detalhe: `docs/nuvem.md` ("Equipe de agentes e modelos") e `19-registro-de-decisoes.md`, seção 38.

## 24/12/2026 · Caixa de entrada inteligente e local das fotos (decisões do dono)
- **O RAC guarda o GPS exato das fotos** (autorização expressa; substitui a decisão de 02/12/2026). Fotos de casa e do trabalho guardam o ponto, mas não aparecem no mapa.
- **Foto comum** oferece criar memória ou pôr numa existente; **documento** é identificado e preenchido por IA, e a pessoa confere e salva. Nada é gravado sozinho.
- **Terceira exceção de IA automática:** só quando o aparelho acha que a imagem é papel com texto (ou é PDF), uma vez por item, dentro do limite mensal que já existe.
- **A Caixa continua só do dono.** Receita não oferece pôr remédio na lista de compras. A cópia da Caixa sai 30 dias depois de virar memória.
- Detalhe: `19-registro-de-decisoes.md`, seção 40; `docs/memorias.md`; `docs/rac-intelligence.md`.

## 27/12/2026 · Viagens (decisões do dono)
- **A Fernanda usa o módulo inteiro e recebe os avisos dele** (substitui, só neste ponto, "a Fernanda recebe um único aviso", de 22/12/2026). Cada um silencia os seus.
- **Preço-alvo avisa a qualquer hora**, inclusive de madrugada; novo menor preço e queda de 10%, só das 7h em diante.
- **IA desde o primeiro dia, com teto de US$ 5 por mês:** parecer automático (um por dia por viagem, só se o preço mudou), leitura de print e viagem por frase.
- **Só o plano grátis da SerpApi**, com 30 consultas por mês reservadas ao Radar. Plano pago só se o dono pedir.
- **Feriados do ano entram (29/12/2026, muda a decisão de 27/12):** o dono cadastra só a cidade e o RAC lê a passagem de cada feriado. Até 8 destinos; ida na véspera e volta no último dia de folga; emenda de até 2 dias; ordem pela passagem; o mesmo grupo para todos; releitura a cada 15 dias; aviso quando baixar 10% ou mais.
- **Fora:** viagem por terra até o destino, compra automática, robô em site que bloqueia robôs.
- **Pendente do dono:** validar no iPhone real e ligar as notificações nos aparelhos.

## 31/12/2026 · Governança do agente (decisão do dono)
- **Autonomia técnica total; decisão de produto é do dono.** O agente não cria proibição, limite nem aviso permanente que ele não decidiu. Recomendação não é decisão; a regra está no `CLAUDE.md` ("GOVERNANÇA").
- **Regras que o agente havia criado sozinho e saíram:** veto genérico a LinkedIn e a "termos de cada fonte"; bloqueio de rua, praça e número na busca de hotel; proibição de conselho ou explicação médica nos prompts da IA; avisos médicos repetidos; manuais fora do RAC; "conferi os termos" no Radar; palpite proibido na análise de jogos. Na Newsletter, o dono pediu para não usar o Firecrawl "inicialmente"; um teste do agente tornou isso permanente, e ele saiu.
- **Saúde:** a IA explica exames, remédios e sintomas; o que não vem dos registros sai separado, como "Informação geral". O único aviso médico fixo é o do fim da página Saúde (acordo de 18/12/2026).
- Detalhe: `19-registro-de-decisoes.md`, seção 48.

## 02/01/2027 · Regras de e-mail no Inbox (decisões do dono)
- **A regra mora no RAC e age de verdade na conta**, em até cerca de 2 minutos; nada de filtro nativo do provedor.
- **Reconhece** remetente ou domínio inteiro e, se quiser, uma palavra do assunto. **Faz**, em qualquer combinação: lida, mover, arquivar, estrela, categoria e Lixeira.
- **Não notifica** o que a regra marca como lido ou tira da entrada, salvo com "avisar mesmo assim" ligado naquela regra.
- **Nos que já estão na entrada**, a tela mostra quantos são e o dono escolhe se aplica.
- **Vale na conta do e-mail** ou em todas as contas, quando não há pasta específica. Duas regras no mesmo e-mail: a de cima decide o destino.
- **Nova pasta** pode ser criada pelo RAC nas contas dos três provedores.
- Detalhe: `19-registro-de-decisoes.md`, seção 49.
