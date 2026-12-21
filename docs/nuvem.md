# Desenvolvimento pelo Claude Code na nuvem

Como o RAC é desenvolvido pelo celular, numa máquina do Claude Code na nuvem, sem o computador. A política de autonomia
mora só no `CLAUDE.md` ("Política permanente de autonomia operacional"); aqui ficam o ambiente, as ferramentas do agente (skills,
plugins, hooks, permissões, Supabase), o procedimento de produção e a proteção da `main`.

## Ambiente "RAC" (configurado em 12/11/2026)
- **Rede:** limitada; além dos registros de pacotes (npm, PyPI…), só o Supabase do RAC (para os testes que leem o banco real, só leitura).
- **Script de preparação** (gravado no ambiente; roda como root em cada máquina nova, depois do clone e antes do Claude começar):
  ```bash
  if [ -f rac/scripts/nuvem_preparar.sh ]; then bash rac/scripts/nuvem_preparar.sh || echo "RAC: a preparação dos testes falhou; rode bash scripts/nuvem_preparar.sh"; fi
  ```
  Se o arquivo não existir no que foi clonado (ex.: uma branch antiga), ele só pula, sem travar a sessão.
- **`scripts/nuvem_preparar.sh`** (idempotente):
  - lê as versões do próprio `.github/workflows/testes.yml` (hoje Node 24, Playwright 1.48.2, PGlite 0.5.10) e instala em
    `/opt/rac-nuvem`, só se faltar ou estiver diferente; a segunda vez não reinstala nada;
  - não troca o Node do sistema (o Claude Code usa o dele); o Node 24 entra só nos testes, pelo `PATH` do `env.sh`;
  - usa o Chromium que a máquina já tem (`/opt/pw-browsers/chromium`, via `RAC_CHROMIUM`); não baixa navegador;
  - aponta `python3` para o 3.12, como no CI;
  - cria o link `node_modules` na pasta ACIMA do repositório (fora do Git), para os testes acharem `playwright` e o PGlite;
  - grava `/opt/rac-nuvem/env.sh` com `NODE_USE_ENV_PROXY=1` (o Node 24 só passa pelo proxy da nuvem com isso),
    `PYTHONDONTWRITEBYTECODE=1` e `RAC_CHROMIUM`.

## Como usar numa sessão nova
- Durante o trabalho (teste do módulo): `bash scripts/nuvem_testes.sh tests/x.test.mjs`
- Na preparação da publicação (tudo, como o CI): `bash scripts/nuvem_testes.sh`
  (Grupo 1 e Grupo 2 com as regras do CI: Grupo 2 sem nenhum ignorado e com pelo menos 20 testes)
- Se a máquina não foi preparada (o script do ambiente falhou ou a sessão é antiga), o `nuvem_testes.sh` prepara sozinho;
  à mão: `bash scripts/nuvem_preparar.sh`.
- Os scripts não fazem commit, push, SQL nem deploy; só instalam o que o teste precisa e rodam os testes.

## Proteção da `main` no GitHub (ruleset)
**Estado:** em 12/11/2026 não havia ruleset; em 13/11/2026 o dono criou o da `main` (Fase 1 abaixo; D-11 em
`docs/planejamento/07-decisoes-e-pendencias.md`). As regras exatas não foram reconferidas em 09/12/2026 (a sessão não conseguiu
ler as regras do repositório). A sessão do Claude não tem ferramenta para criar ruleset (só o dono, nas configurações do repositório). Desde
06/12/2026 o `.claude/settings.json` não bloqueia nada (push na `main`, force push e exclusão de branch são liberados ao agente
pela política de autonomia): a proteção da `main` contra force push e exclusão depende só do ruleset, que é decisão do dono.

### Quem grava direto na `main` hoje
| Quem | Como | Identidade no GitHub |
|---|---|---|
| Robô de Notícias (`noticias.yml`) | `git push` com o `GITHUB_TOKEN` do `actions/checkout` | `github-actions[bot]` (app GitHub Actions) |
| Robô de Vagas (`vagas.yml`) | `git push` com o `GITHUB_TOKEN` do `actions/checkout` | `github-actions[bot]` (app GitHub Actions) |
| Merge de Pull Request | botão de merge (pelo dono, ou pelo Claude a pedido dele) | conta do dono |
| Fluxo antigo do computador | `git pull --rebase` + `git push` | conta do dono |
| Claude Code na nuvem | por padrão push em `claude/*` e merge por PR; push direto na `main` também liberado (política de autonomia); usa a **conta do dono** no GitHub | conta do dono |

### Fase 1, segura agora: bloquear force push e exclusão da `main`
Os robôs só fazem push normal (avanço rápido): esta fase não os afeta, nem o merge de PR, nem o fluxo antigo.
No GitHub (navegador, pois o app não tem essa tela): Settings → Rules → Rulesets → New ruleset → New branch ruleset:
- Ruleset name: `main protegida`; Enforcement status: **Active**;
- Target branches: Add target → **Include default branch**;
- Rules: deixar marcados só **Restrict deletions** e **Block force pushes** (vêm marcados); nenhum bypass; Create.

Equivalente em JSON (Settings → Rules → Rulesets → New ruleset → Import a ruleset):
```json
{
  "name": "main protegida",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [ { "type": "deletion" }, { "type": "non_fast_forward" } ],
  "bypass_actors": []
}
```

### Fase 2, NÃO ativar ainda: exigir Pull Request na `main`
Exigir PR barraria o push direto dos robôs de Notícias e Vagas. Pela documentação do GitHub (github/docs,
`data/reusables/repositories/rulesets-bypass-step.md`), podem ser exceção (bypass) num ruleset: administradores do repositório,
os papéis maintain/write, times, GitHub Apps e o Dependabot (deploy keys só no GitHub Enterprise Server). O `GITHUB_TOKEN`
(`github-actions[bot]`) **não aparece na lista**, e não foi possível confirmar que ele possa ser escolhido como exceção.
A exceção por papel de administrador não serve: ela vale para a conta do dono, que é a mesma que o Claude usa, e deixaria o
Claude gravar direto na `main`.

Caminhos para a Fase 2 (cada um é decisão do dono):
1. Na tela do ruleset, conferir se "GitHub Actions" aparece em Bypass list → Add bypass. Se aparecer, adicioná-lo como única
   exceção (modo Always) e ligar a regra "Require a pull request before merging" com 0 aprovações; depois conferir que a
   próxima rodada de Notícias e a de Vagas gravaram (a página Actions mostra verde e um commit novo na `main`).
2. Se não aparecer: criar um GitHub App só para os robôs (o token dele substitui o `GITHUB_TOKEN` no push), o que exige mudar os dois
   workflows e criar dois secrets: mudança nos robôs e em secrets (livre ao agente pela política de autonomia de 23/11/2026, desde que o valor do segredo seja fornecido pelo dono).
3. Ou fazer os robôs abrirem PR com merge automático, também mudando os robôs.

Regras recomendadas na Fase 2, além das da Fase 1: "Require a pull request before merging" (0 aprovações; métodos merge e squash)
e, se desejado, "Require status checks to pass" com o check `testes`. Atenção: um PR que mexa só nos JSON dos robôs não roda o
`testes` (paths-ignore) e ficaria travado com essa exigência.

## Skills, plugins e hooks do agente (revisão de 09/12/2026)
**Princípio:** ferramentas gerais primeiro (shell, `git`, `gh`, conector Supabase, `scripts/conhecimento.mjs`); skill ou
plugin entra quando ajuda a tarefa (agentes: "Equipe de agentes e modelos", abaixo). Nenhum cria etapa obrigatória, portão de aprovação ou linha fixa no relatório. Base: o artigo
da Anthropic "Unhobbling agent harnesses" e a auditoria do harness de 09/12/2026 (`docs/planejamento/19-registro-de-decisoes.md`).

| Peça | Onde mora | Situação no RAC | Por quê |
|---|---|---|---|
| `superpowers@synced` | plugin sincronizado da conta do dono | **desligado neste projeto** (`enabledPlugins` em `.claude/settings.json`) | o hook de início injetava "use uma skill antes de qualquer resposta"; o `brainstorming` tem portão de aprovação de design; as demais skills repetem as do mattpocock e as nativas (`code-review`, `simplify`, `skill-creator`) |
| `mattpocock-skills@synced` | conta | mantido, sob demanda | `tdd`, `diagnosing-bugs`, `code-review`, `research`; `grilling` (entrevista em rodadas) só se o dono pedir |
| `caveman@synced` | conta | mantido, só quando pedido | estilo de resposta curto |
| `octopus@synced` | conta | mantido, sob demanda | revisão de PR pelo Octopus; sem hooks |
| `impeccable` (motor em `~/.impeccable`) | global, instalado pelo script do ambiente | mantido, **com os hooks** | hooks determinísticos e baratos, medidos em 09/12/2026: início 15 ms e sem saída; depois de editar arquivo de interface, 8 a 10 ms e nenhum texto quando não há achado novo; ao parar, só os arquivos de interface tocados na sessão, no máximo 5 achados. Não é auditoria completa a cada edição. Silenciar numa sessão: `impeccable hooks off --local`; ignorar uma regra: `impeccable hooks ignore-rule <regra> --shared` |
| `rac-otimizado` | global (`~/.claude/skills/`), fonte versionada em `scripts/agente-rac-otimizado.md` | mantida, enxuta | estratégia e economia de contexto, sem mapear para skills com portão; as regras do projeto prevalecem; sem hook de início |
| `graphify` | global | sob demanda (`/graphify`) | grafo do código para perguntas amplas de arquitetura |

- **Instalação:** `bash scripts/agente_preparar.sh` (idempotente) copia a `rac-otimizado` versionada para `~/.claude/skills/` e retira
  o aviso antigo dela do `SessionStart` em `~/.claude/settings.json`, preservando os outros hooks. O script do ambiente chama esse arquivo
  (linha abaixo); os arquivos globais vivem só na máquina da sessão e são recriados a cada máquina nova.
  ```bash
  if [ -f rac/scripts/agente_preparar.sh ]; then bash rac/scripts/agente_preparar.sh || echo "RAC: a preparação do agente falhou; rode bash scripts/agente_preparar.sh"; fi
  ```
- **Hooks da plataforma** (`stop-hook-git-check.sh`, `launcher-settings.json`): são da nuvem do Claude Code, fora do controle do projeto.
- **Brainstorm e Grill Me:** a rodada obrigatória de 02/12/2026 (com linha fixa no relatório) foi substituída em 09/12/2026 pela seção
  "Antes de codificar" do `CLAUDE.md`: os mesmos casos de risco (dado vazio, erro, Fernanda, tema escuro, celular 440 × 956, rolagem
  lateral) viram critério de qualidade, sem etapa nem relatório próprio. Skills interativas só se o dono pedir. Desde 21/12/2026 a mesma
  seção traz o **grill interno**: o coordenador questiona a própria solução nos casos de risco e, em decisão estrutural, ou de produto difícil de
  desfazer, o `rac-revisor` questiona o plano; ao dono chega uma rodada única, só com o que é dele decidir.

## Equipe de agentes e modelos (21/12/2026)
O dono descreve o resultado; a sessão principal coordena. As regras de quando delegar moram no `CLAUDE.md` ("Orquestração") e o papel de
cada agente, no próprio arquivo em `.claude/agents/`. Aqui ficam a configuração, o motivo e os limites.

| Agente | Modelo · esforço | Papel | Acesso |
|---|---|---|---|
| Sessão principal | opus · o da sessão | coordena, decide, integra, publica | tudo |
| `Explore` | haiku · padrão | localizar código e referências (substitui o nativo de mesmo nome) | leitura |
| `rac-investigador` | sonnet · medium | causa de defeito, impacto, o que já existe | leitura e web |
| `rac-dev` | sonnet · medium | implementar parte independente, com lista fechada de arquivos | edição e shell; nenhum conector |
| `rac-ux` | sonnet · medium | celular 440 × 956, Design System, claro e escuro, com captura | cria roteiro de captura e shell; não edita; nenhum conector |
| `rac-revisor` | sonnet · high | questionar o plano; revisar o diff | leitura |
| `rac-seguranca` | opus · high | autenticação, RLS, permissões, segredos, privacidade | leitura, inclusive do Supabase |

**Como a escolha acontece:** o Opus lê a descrição de cada agente e as regras do `CLAUDE.md` e decide; não há roteador nem classificador. O modelo
sai nesta ordem: o que o coordenador passa na chamada (`model: opus` promove um Sonnet numa parte difícil), depois o do arquivo do agente. O esforço segue a mesma ordem.

**Motivos:**
- **Opus fixo por apelido** (`"model": "opus"` no `settings.json`): acompanha a versão nova sem edição. O modelo escolhido à mão vale sobre ele naquela sessão; a seguinte volta ao do projeto.
- **`opusplan` recusado:** troca para Sonnet ao sair do modo de planejamento, e a integração ficaria com o Sonnet.
- **Haiku só no `Explore`:** achar arquivo é barato de conferir; em causa, impacto e revisão um erro barato custa caro. O `Explore` não recebe o `CLAUDE.md` (`omitClaudeMd`); os outros recebem.
- **Esforço no arquivo do agente e na chamada:** aprofunda ou alivia uma parte sem mexer na sessão.
- **Lista fechada de ferramentas em cada agente:** com lista de exclusão, um agente herdaria os conectores liberados no `settings.json`, inclusive o merge do GitHub.
- **Sem `memory` nos agentes:** criaria uma memória paralela ao RAC Knowledge. **Sem agente chamando agente:** o coordenador vê tudo o que roda.

**Limites:**
- O Claude Code não troca sozinho o modelo nem o esforço da sessão principal por tarefa. A calibragem vem do raciocínio do próprio modelo, das regras e dos agentes.
- A delegação é julgamento do modelo, não garantia: pode delegar a menos ou a mais. Para exigir um agente, mencione-o com `@`.
- A lista fechada bloqueia edição e conectores; o shell (`git`, `gh`) continua disponível a todos, e ali o limite é a instrução.
- `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` e `CLAUDE_CODE_EFFORT_LEVEL`, se definidas no ambiente, passam por cima dos arquivos dos agentes; o conferidor avisa.
- Os agentes carregam quando a sessão é aberta no repositório `rac`. Numa conversa que anexa o repositório depois de começar, eles não apareceram (visto em 21/12/2026): use uma sessão de código com o repositório escolhido.
- Dois `rac-dev` dividem a mesma pasta; o que evita conflito é a lista de arquivos de cada um.

**Conferir:** `node scripts/agentes_conferir.mjs` abre o Claude Code instalado contra uma API falsa local (sem conta e sem custo) e mostra modelo, esforço e
ferramentas de cada agente; rode depois de mexer neles ou de atualizar o Claude Code. `tests/agentes.test.mjs` confere a grafia no CI.

## Política de testes (01/12/2026, decisão do dono)
**Princípio:** a intensidade da validação é proporcional ao risco e ao escopo. O iPhone 16 Pro Max real é a validação visual principal; o Chromium da nuvem complementa com o que for pertinente, não reproduz toda combinação de tela, resolução e cenário. O CI completo do PR continua sendo a proteção antes do merge.

| Tipo de alteração | Durante o trabalho | Chromium / visual | Antes do merge |
|---|---|---|---|
| CSS, ícone, espaçamento, dimensão, tipografia pontuais | testes do componente (`--sugerir`, ou `mapa <termo>`) + teste novo que reprove o erro | 1 medição ou captura do que mudou (440 × 956); desktop só se a mudança for de desktop; sem bateria completa nem várias resoluções | CI completo do PR |
| JavaScript de um módulo | testes do módulo | só se o módulo tem tela: o teste de tela dele | CI completo do PR |
| Banco, segurança, migrations, Edge Functions | os testes específicos (`seguranca*`, `*_sql`, Grupo 2 PGlite): nunca reduzidos | nenhum | CI completo do PR + conferência por leitura em produção (procedimento abaixo) |
| Transversal, estrutural ou alto risco (`nucleo.js`, `js/app.js`, rotas, `kit.js`, `sw.js` além da versão, workflow, tokens e tema globais) | suíte completa local (`bash scripts/nuvem_testes.sh`) | validação visual ampla (`docs/validacao-visual.md`) | CI completo do PR |

- `bash scripts/nuvem_testes.sh --sugerir [base]` só **sugere** (não roda): lê o Git, ignora alteração só de versão e diz "suíte completa" ou lista os testes que citam os arquivos alterados. É ponto de partida: em `css/rac.css` a lista é grande e a escolha do componente é do agente.
- Proibido: excluir teste útil, marcar como pulado, ou reduzir cobertura de segurança e regressão para ganhar velocidade. Bateria Chromium completa ou capturas em várias resoluções exigem justificativa técnica escrita no relatório.

### Pipeline do GitHub Actions (`.github/workflows/testes.yml`)
- **Antes (medido):** um job único `testes`, em série: instalação ≈ 55 s, Grupo 1 ≈ 414 s, Grupo 2 ≈ 32 s; 8 min 33 s a 12 min 1 s por execução (mediana 9 min 25 s).
- **Estrutura atual:** Grupo 1 em 3 partes paralelas (os mesmos arquivos, repartidos pela posição; `tests/ci_particao.test.mjs` prova que a união é exata), Grupo 2 em paralelo com só o PGlite (sem Chromium) e o job final **`testes`**, que só passa se tudo passou (nome mantido). Cada parte registra o seu tempo, o tempo de instalação e o resultado do cache no resumo da execução.
- **Por que 3 partes:** o tempo de parede ≈ instalação (9 a 29 s, em paralelo) + testes/3 (144 a 207 s por parte); com 1 runner seriam ≈ 414 s de testes, com 2 ≈ 230 s. O paralelismo extra não soma tempo de parede e, sem o `apt`, não acrescenta ponto de falha. Divisão por posição ficou equilibrada (partes de 144, 147 e 164 s na execução 3).
- **Instalação sem `apt` (correção de 01/12/2026):** o `playwright install --with-deps` baixava só pacotes de fontes dos espelhos da Ubuntu, que oscilaram (7 min 28 s numa execução, falha de conexão em outra). Agora: `npm install` + `npx playwright install chromium` (navegador do cache `~/.cache/ms-playwright` ou do CDN do Playwright) e uma checagem com `ldd`; **só se faltar biblioteca de verdade** roda `playwright install-deps` uma vez, sem repetição. Sem laço de tentativas. `tests/ci_particao.test.mjs` impede a volta do `--with-deps` e do laço.
- **Mantido:** `pull_request` e `push` na `main` (o `push` valida o resultado da integração e alimenta o selo da página Sistema; roda depois do merge, fora do caminho crítico do desenvolvimento: o deploy do Pages é independente e ninguém espera por ele; eliminá-lo só se houver como provar que a árvore da `main` é idêntica à testada no PR, e não foi feito para não reduzir proteção), `schedule`, `concurrency` (commit novo cancela o PR antigo), as regras do Grupo 2 (nenhum teste ignorado, pelo menos 20) e o ruleset da `main`.
- **Medições e causa raiz, inclusive as execuções lentas e a que falhou:** `docs/medicoes/2026-12-01-ci-playwright.md`.
- **Medição pós-correção (execução controlada, 01/12/2026):** parede **3 min 08 s** contra a mediana de 9 min 25 s da linha de base (≈ 67 % menos); instalação 2 a 3 s; cache do navegador restaurado (178 MB, restore-key hit); `apt` e `install-deps` não rodaram; Grupo 1 em 142 a 160 s por parte; Grupo 2 em 51 s. Uma execução saudável apenas; variação entre execuções saudáveis do dia: 3 min 08 s a 4 min 12 s.
- **Risco observado:** sem o `--with-deps` o runner não tem as 9 fontes (CJK, unifont, freefont); nenhum teste dependeu delas na execução controlada. Se um teste de layout passar a falhar por fonte, a solução é fixar a fonte no teste, não voltar o `apt` ao caminho normal.
- Só vale o que foi medido; os números ficam também no RAC Knowledge (`decisao/politica-de-testes-proporcional-ao-risco-e-ci-em-partes-para`) e no `historico-diario.md`.

## Operação de produção pelo agente: publicação, Git e Supabase (detalhe movido do CLAUDE.md em 28/11/2026, Doctor RAC)
O `CLAUDE.md` guarda só a regra curta; o procedimento completo está abaixo. Em conflito, vale a Política Permanente de Autonomia Operacional do `CLAUDE.md`.

### Publicação
- O Claude **prepara, valida e publica** de ponta a ponta (política de autonomia, 23/11/2026): SQL → função → site, conferindo cada resultado antes de afirmar que está publicado. Nada disso pede autorização.
- Testes proporcionais ao risco (política de 01/12/2026, seção "Política de testes", abaixo): durante o trabalho rode os testes do módulo; a suíte completa roda no CI do PR (portão do merge) e localmente só em alteração transversal.
- Sempre: CI completo do PR verde, e `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas.
- SQL novo: arquivo numerado em `supabase/` (pode rodar de novo sem erro), com RLS ligado, `revoke all ... from anon`
  e a tabela incluída em `tests/seguranca.test.mjs`. O agente aplica em produção (conector Supabase, `apply_migration`) e confere o resultado; depois troca o cabeçalho do arquivo para "aplicada" com a data. Tabela nova precisa dar `select, insert, update` à `service_role` quando a rotina diária da função grava nela (como `garmin_ativ` e `garmin_rotas`).
- Tabela pessoal nova: entra no backup (`NUCLEO.SEG_TABELAS`, com pk/fk) e ganha a trava restritiva "mfa" do 022 (há teste).
  Restauração nunca grava sem prévia e confirmação, e nunca sobrescreve sem o dono marcar (docs/seguranca.md).
- Edge Function: o agente publica (conector Supabase, `deploy_edge_function`, ou os workflows manuais `garmin-publicar.yml`, `rac-ia-publicar.yml`, `radar-publicar.yml` e `funcoes-publicar.yml` (escolha entre `rac-inbox`, `rac-newsletter` e `monitor-alerta`; desde 17/12/2026), que só rodam a partir da `main`, com a versão exata da CLI, os testes da função antes e o token do Supabase no Environment `supabase-producao`) e confere a versão ativa antes do site ir ao ar. A `rac-ia` tem muitos arquivos: prefira o workflow a transcrever o código pelo conector.
- Pelo computador do dono (fluxo antigo): commit na `main` como `github-actions[bot]`, e o dono roda `git pull --rebase` e `git push` (os robôs também publicam). Pela nuvem, vale a seção abaixo.

#### Git pelo Claude Code Cloud
- Vale a política de autonomia do `CLAUDE.md`: padrão preferido branch `claude/*` → PR → CI verde → merge; push direto na `main`, `--force`/`--force-with-lease`, `git add -A` e reescrita de histórico também são permitidos. Adicionar arquivos por caminho é boa prática (repositório público). Uma tarefa coerente por commit.
- Testes na nuvem: `bash scripts/nuvem_testes.sh tests/x.test.mjs` (módulo) e `bash scripts/nuvem_testes.sh` (tudo, como o CI). Não rodar `npm install` dentro do repositório.

#### Permissões do projeto (`.claude/settings.json`, versionado; `tests/permissoes.test.mjs` mantém a política efetiva)
- **Liberado (allow):** `Bash`, `Edit`, `Write`, `WebFetch`, `WebSearch` e os conectores `mcp__Supabase` e `mcp__github`, por inteiro. As antigas listas comando a comando (≈ 130 entradas, até 09/12/2026) foram retiradas: repetiam o que `Bash` já libera.
- **Negado (deny): vazio.** Nenhum comando, ferramenta ou arquivo é bloqueado pelo projeto; segredos continuam a nunca ser impressos, registrados ou commitados, por responsabilidade do agente.
- **Pedir (ask): vazio.** Nenhuma operação do projeto fica à espera de aprovação. Se a plataforma (modo de permissão da sessão, confirmação de um conector) ainda interromper, isso é restrição técnica externa: relatar, não simular.
- **Modelo:** `"model": "opus"` define o coordenador (seção "Equipe de agentes e modelos"); não é permissão.
- **Plugins:** `enabledPlugins` desliga o `superpowers@synced` só neste projeto (seção "Skills, plugins e hooks do agente").
- `.claude/settings.local.json` fica ignorado pelo Git; nenhum segredo vai em `settings.json`.

### Supabase (conector completo do claude.ai)
- Servidor remoto oficial, só do projeto `hofnhbxnfebfnncwxrds` usado pelo RAC: o **conector Supabase do claude.ai** (ferramentas `mcp__Supabase__*`), conectado pelo dono em claude.ai → Connectors com **OAuth no navegador**. É o conector completo: banco, migrations, logs, advisors, Edge Functions e seus secrets, branches e ferramentas de conta (criar, pausar e restaurar projeto). Conferido em 09/12/2026 por leitura (`get_project`: `ACTIVE_HEALTHY`, Postgres 17). Nunca pedir nem guardar senha do banco, `service_role`, PAT ou token; nada disso vai para arquivo, commit ou chat.
- O antigo `.mcp.json` (servidor do projeto com `features` limitadas, que exigia autenticar à parte e não carregava na nuvem) foi retirado em 09/12/2026: duplicava o conector. Sem o conector na sessão, as ferramentas `mcp__Supabase__*` não aparecem: não simular resultado. `psql`, a CLI `supabase` e a API de gerenciamento também estão liberados quando houver credencial; o agente nunca imprime nem guarda a credencial.
- Ferramentas de conta (`pause_project`, `restore_project`, `create_project`, `delete_branch`, `merge_branch`) agem fora do banco do RAC: use só quando a tarefa for exatamente essa.
- Leitura (`list_tables`, `list_migrations`, `list_extensions`, `get_advisors`, `get_logs`, `execute_sql` com `select`) confere o estado real antes de qualquer lote com banco. **Escrita (`apply_migration`, `execute_sql` que altera, `deploy_edge_function`, branches) é liberada ao agente** (política de 23/11/2026): aplicar, conferir por leitura o resultado e registrar. Se o conector pedir uma confirmação na tela do dono e ela expirar, é restrição da plataforma: relatar, tentar o caminho alternativo (por exemplo, o dono ou outro agente rodar o SQL) e **nunca declarar aplicado sem conferir por leitura**.
- Antes de alterar produção: ler a migration inteira; conferir o impacto (tabelas, políticas, funções, dados); a sequência (`list_migrations` × arquivos de `supabase/`); rodar a conferência só leitura de `supabase/conferencias/`; preferir testar a mudança estrutural em PGlite (`tests/*_sql.test.mjs`) antes de produção. Depois de aplicar: rodar a conferência, trocar o cabeçalho da migration para aplicada (com a data) e registrar no histórico diário.
- `apply_migration` grava no histórico do Supabase com número próprio: o arquivo `supabase/NNN_*.sql` do repositório continua sendo a fonte; usar o mesmo texto, sem editar na hora.
