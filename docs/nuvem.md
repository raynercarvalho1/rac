# Desenvolvimento pelo Claude Code na nuvem

Como o RAC é desenvolvido pelo celular, numa máquina do Claude Code na nuvem, sem o computador. As regras de Git e a política de autonomia
estão no `CLAUDE.md` (seções "Política permanente de autonomia operacional" e "Git pelo Claude Code Cloud"); aqui fica o ambiente e a proteção da `main`.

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
**Estado em 12/11/2026: nenhum ruleset ativo.** A sessão do Claude não tem ferramenta para criar ruleset (só o dono, nas
configurações do repositório). Hoje a `main` é protegida só pelas travas do `.claude/settings.json` (o Claude não consegue
dar push na `main`, force push nem apagar branch) e pela regra de trabalhar por Pull Request.

### Quem grava direto na `main` hoje
| Quem | Como | Identidade no GitHub |
|---|---|---|
| Robô de Notícias (`noticias.yml`) | `git push` com o `GITHUB_TOKEN` do `actions/checkout` | `github-actions[bot]` (app GitHub Actions) |
| Robô de Vagas (`vagas.yml`) | `git push` com o `GITHUB_TOKEN` do `actions/checkout` | `github-actions[bot]` (app GitHub Actions) |
| Merge de Pull Request | botão de merge (pelo dono, ou pelo Claude a pedido dele) | conta do dono |
| Fluxo antigo do computador | `git pull --rebase` + `git push` | conta do dono |
| Claude Code na nuvem | push só em `claude/*`; usa a **conta do dono** no GitHub | conta do dono |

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

## Brainstorm e Grill Me (regra do dono, 02/12/2026)
**Regra:** toda implementação passa por Brainstorm e Grill Me antes de codificar, numa só rodada consolidada. Objetivo: a melhor solução com menos retrabalho, comandos e tokens. Não é cerimônia nem portão de aprovação.

**Quando e quanto:** depois do `conhecimento.mjs antes` e da leitura do código pertinente; antes da primeira edição. Correção pequena (CSS, texto, bug local): 3 a 5 linhas mentais, sem registro. Funcionalidade ou módulo novo: tabela curta de alternativas e perguntas no relatório. Estrutural, banco ou segurança: registro em `docs/planejamento/19-registro-de-decisoes.md` (padrão das seções "Brainstorm, Grill Me e decisões" dos lotes).

**Brainstorm (achar a melhor forma):** alternativas viáveis; o que já existe e serve (`kit.js`, `nucleo.js`, provedores, widgets, tabelas); a opção mais simples que atende; impactos e dependências; o que NÃO fazer para evitar duplicação.

**Grill Me (derrubar a própria solução):** o que está ambíguo? o que dá errado com dado vazio, erro, Fernanda (`DA_CASA`), tema escuro, celular 440 × 956? o que gera retrabalho depois? há um jeito melhor ou menor? o teste prova o risco real?

**Como responder:** o agente responde pelo código, banco (leitura) e documentos, com a resposta recomendada, e segue. O skill `grilling`, que entrevista o usuário em rodadas, **não se usa por padrão** (ver `19-registro-de-decisoes.md` §5.1); só se o dono pedir. Pergunta ao dono só para produto, preferência pessoal ou informação que apenas ele tem, de forma objetiva e única. Não repetir análise já feita, não reler documento inteiro, não criar etapa intermediária.

**Relatório:** uma linha "Brainstorm/Grill Me: escolhi X porque Y; descartei Z; risco coberto por W" (omitida só em ajuste trivial, dizendo isso).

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

### Texto anterior do CLAUDE.md (substituído em 01/12/2026; preservado aqui)
- A validação visual é parte do lote: capturas (computador, tablet, celular, claro e escuro, modo normal e de edição), medição (rolagem lateral, sobreposição, alvos de 44 px, contraste) e correção do que aparecer; o relatório traz uma seção "Qualidade visual e UX". Referência e método: `docs/planejamento/20-auditoria-visual-e-ux.md`, exemplo de teste: `tests/workspace_visual.test.mjs`.
- Durante o trabalho, rode só o teste do módulo (`node --test tests/x.test.mjs`); a suíte inteira só na preparação da publicação. Sempre: `node --test tests/*.test.mjs` passando e `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas (AAAA-MM-DD.N). Na nuvem: `bash scripts/nuvem_testes.sh tests/x.test.mjs` (módulo) e `bash scripts/nuvem_testes.sh` (tudo, como o CI); não rodar `npm install` dentro do repositório.
- Durante o trabalho, rode só o teste do módulo (`node --test tests/x.test.mjs`); a suíte inteira só na preparação da publicação.
- Sempre: `node --test tests/*.test.mjs` passando, e `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas.

### Pipeline do GitHub Actions (`.github/workflows/testes.yml`)
- **Antes (medido):** um job único `testes`, em série: instalação ≈ 55 s, Grupo 1 ≈ 414 s, Grupo 2 ≈ 32 s; 8 min 33 s a 12 min 1 s por execução (mediana 9 min 25 s).
- **Estrutura atual:** Grupo 1 em 6 partes paralelas (os mesmos arquivos, repartidos pela posição; `tests/ci_particao.test.mjs` prova que a união é exata e sem repetição), Grupo 2 em paralelo com só o PGlite (sem Chromium) e o job final **`testes`**, que só passa se tudo passou (nome mantido). Cada parte registra o seu tempo, o tempo de instalação e o resultado do cache no resumo da execução. A saída do `node --test` é transmitida em tempo real para que um cancelamento não esconda o arquivo/teste em execução.
- **Por que 6 partes:** após a mudança temporária do timeout de 15 para 30 minutos, as três partes do Grupo 1 ainda foram encerradas exatamente aos 30 minutos (run 576, 03/12/2026). Isso demonstra que o problema não era resolvido apenas ampliando o timeout. A carga foi repartida em seis runners para reduzir pela metade os arquivos por parte; o teste `tests/ci_particao.test.mjs` verifica que a união continua cobrindo todos os arquivos exatamente uma vez. A saída em tempo real permite identificar a última atividade se houver nova interrupção.
- **Instalação sem `apt` (correção de 01/12/2026):** o `playwright install --with-deps` baixava só pacotes de fontes dos espelhos da Ubuntu, que oscilaram (7 min 28 s numa execução, falha de conexão em outra). Agora: `npm install` + `npx playwright install chromium` (navegador do cache `~/.cache/ms-playwright` ou do CDN do Playwright) e uma checagem com `ldd`; **só se faltar biblioteca de verdade** roda `playwright install-deps` uma vez, sem repetição. Sem laço de tentativas. `tests/ci_particao.test.mjs` impede a volta do `--with-deps` e do laço.
- **Mantido:** `pull_request` e `push` na `main` (o `push` valida o resultado da integração e alimenta o selo da página Sistema; roda depois do merge, fora do caminho crítico do desenvolvimento: o deploy do Pages é independente e ninguém espera por ele; eliminá-lo só se houver como provar que a árvore da `main` é idêntica à testada no PR, e não foi feito para não reduzir proteção), `schedule`, `concurrency` (commit novo cancela o PR antigo), as regras do Grupo 2 (nenhum teste ignorado, pelo menos 20) e o ruleset da `main`.
- **Medições e causa raiz, inclusive as execuções lentas e a que falhou:** `docs/medicoes/2026-12-01-ci-playwright.md`.
- **Medição pós-correção (execução controlada, 01/12/2026):** parede **3 min 08 s** contra a mediana de 9 min 25 s da linha de base (≈ 67 % menos); instalação 2 a 3 s; cache do navegador restaurado (178 MB, restore-key hit); `apt` e `install-deps` não rodaram; Grupo 1 em 142 a 160 s por parte; Grupo 2 em 51 s. Uma execução saudável apenas; variação entre execuções saudáveis do dia: 3 min 08 s a 4 min 12 s.
- **Risco observado:** sem o `--with-deps` o runner não tem as 9 fontes (CJK, unifont, freefont); nenhum teste dependeu delas na execução controlada. Se um teste de layout passar a falhar por fonte, a solução é fixar a fonte no teste, não voltar o `apt` ao caminho normal.
- Só vale o que foi medido; os números ficam também no RAC Knowledge (`decisao/politica-de-testes-proporcional-ao-risco-e-ci-em-partes-para`) e no `historico-diario.md`.

## Operação de produção pelo agente: publicação, Git e Supabase (detalhe movido do CLAUDE.md em 28/11/2026, Doctor RAC)
O `CLAUDE.md` guarda só a regra curta; o procedimento completo, **sem nenhuma alteração de conteúdo**, está abaixo. Em conflito, vale a Política Permanente de Autonomia Operacional do `CLAUDE.md`.

### Publicação (skill `rac-publicar`)
- O Claude **prepara, valida e publica** de ponta a ponta (política de autonomia, 23/11/2026): SQL → função → site, conferindo cada resultado antes de afirmar que está publicado. Nada disso pede autorização.
- Testes proporcionais ao risco (política de 01/12/2026, seção "Política de testes", abaixo): durante o trabalho rode os testes do módulo; a suíte completa roda no CI do PR (portão do merge) e localmente só em alteração transversal.
- Sempre: CI completo do PR verde, e `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas.
- SQL novo (skill `rac-sql-novo`): arquivo numerado em `supabase/` (pode rodar de novo sem erro), com RLS ligado, `revoke all ... from anon`
  e a tabela incluída em `tests/seguranca.test.mjs`. O agente aplica em produção (Supabase MCP, `apply_migration`) e confere o resultado; depois troca o cabeçalho do arquivo para "aplicada" com a data. Tabela nova precisa dar `select, insert, update` à `service_role` quando a rotina diária da função grava nela (como `garmin_ativ` e `garmin_rotas`).
- Tabela pessoal nova: entra no backup (`NUCLEO.SEG_TABELAS`, com pk/fk) e ganha a trava restritiva "mfa" do 022 (há teste).
  Restauração nunca grava sem prévia e confirmação, e nunca sobrescreve sem o dono marcar (docs/seguranca.md).
- Edge Function: o agente publica (Supabase MCP `deploy_edge_function`, ou o workflow manual `garmin-publicar.yml` quando o token do Supabase estiver no Environment) e confere a versão ativa antes do site ir ao ar.
- Pelo computador do dono (fluxo antigo): commit na `main` como `github-actions[bot]`, e o dono roda `git pull --rebase` e `git push` (os robôs também publicam). Pela nuvem, vale a seção abaixo.

#### Git pelo Claude Code Cloud

Aplicar o **Protocolo Permanente de Trabalho e Autonomia** e a **Política Permanente de Autonomia Operacional** acima. Regras técnicas:
- Trabalhar em branch de tarefa `claude/*` e integrar na `main` por PR (merge liberado); nunca empurrar direto para `main`/`master`.
- Adicionar arquivos pelos caminhos explícitos; nunca `git add -A` ou `git add .` (arrastam arquivos por engano; o repositório é público). Uma tarefa coerente por commit.
- `--force-with-lease` em branch `claude/*` é permitido (necessário depois de `rebase` ou `commit --amend`); `--force` puro e `+refspec` ficam fora (use o `--with-lease`).
- Testes na nuvem (máquina preparada pelo ambiente "RAC", `docs/nuvem.md`): `bash scripts/nuvem_testes.sh tests/x.test.mjs` (módulo) e `bash scripts/nuvem_testes.sh` (tudo, como o CI). Não rodar `npm install` dentro do repositório.

Configuração técnica (`.claude/settings.json`, versionado; vale em sessão nova com um repositório só; o teste `tests/permissoes.test.mjs` mantém a política efetiva):
- **Liberado (allow):** edição de qualquer arquivo (inclusive `.claude/` e `.github/workflows/`), Git de rotina e de reescrita da própria branch (`add`, `commit`, `commit --amend`, `switch`, `checkout`, `merge`, `rebase`, `stash`, `reset`, `restore`, `rm`, `branch -d/-D`, `worktree`, `push origin claude/*` e `--force-with-lease` em `claude/*`, `push --delete` de branch `claude/*`), `gh` (PR, merge, API, runs, workflows), ferramentas do GitHub (inclusive `merge_pull_request`, `enable_pr_auto_merge`, `actions_run_trigger`), testes, o RAC Knowledge, a CLI `supabase`, `psql` e a API de gerenciamento do Supabase (precisam de credencial, que o agente nunca imprime), e as ferramentas do Supabase MCP.
- **Negado (deny), só as guardas de higiene:** push para `main`/`master`, `--force` sem lease, `+refspec`, `--all`, `--mirror`, `git add -A`/`.`, escrita direta de arquivo pela API do GitHub (`push_files`, `create_or_update_file`, `delete_file`, que escapam do Git e da PR), `rm -rf` na raiz ou no home, e leitura/edição de `.env*` e `privado/`.
- **Pedir (ask): vazio.** Nenhuma operação do projeto fica à espera de aprovação. Se a plataforma (modo de permissão da sessão, confirmação de um conector) ainda interromper, isso é restrição técnica externa: relatar, não simular.
- `.claude/settings.local.json` fica ignorado pelo Git; nenhum segredo vai em `settings.json`.

### Supabase MCP (acesso ao banco do RAC pelo Claude Code)
- Servidor remoto oficial, só do projeto `hofnhbxnfebfnncwxrds` (`.mcp.json`, sem segredo; `features=docs,database,debugging,development,branching,functions`: com `functions` para publicar Edge Functions, sem `storage` e sem ferramentas de conta). Autenticação **OAuth no navegador**, feita pelo dono (`/mcp` → supabase → Authenticate, ou conectar o Supabase em claude.ai → Connectors e abrir sessão nova). Nunca pedir nem guardar senha do banco, `service_role`, PAT ou token; nada disso vai para arquivo, commit ou chat.
- Os servidores MCP são lidos no início da sessão; sem a autenticação feita, as ferramentas `mcp__supabase__*` não aparecem. Não simular resultado. `psql`, a CLI `supabase` e a API de gerenciamento também estão liberados quando houver credencial; o agente nunca imprime nem guarda a credencial.
- Leitura (`list_tables`, `list_migrations`, `list_extensions`, `get_advisors`, `get_logs`, `execute_sql` com `select`) confere o estado real antes de qualquer lote com banco. **Escrita (`apply_migration`, `execute_sql` que altera, `deploy_edge_function`, branches) é liberada ao agente** (política de 23/11/2026): aplicar, conferir por leitura o resultado e registrar. Se o conector pedir uma confirmação na tela do dono e ela expirar, é restrição da plataforma: relatar, tentar o caminho alternativo (por exemplo, o dono ou outro agente rodar o SQL) e **nunca declarar aplicado sem conferir por leitura**.
- Antes de alterar produção: ler a migration inteira; conferir o impacto (tabelas, políticas, funções, dados); a sequência (`list_migrations` × arquivos de `supabase/`); rodar a conferência só leitura de `supabase/conferencias/`; preferir testar a mudança estrutural em PGlite (`tests/*_sql.test.mjs`) antes de produção. Depois de aplicar: rodar a conferência, trocar o cabeçalho da migration para aplicada (com a data) e registrar no histórico diário.
- `apply_migration` grava no histórico do Supabase com número próprio: o arquivo `supabase/NNN_*.sql` do repositório continua sendo a fonte; usar o mesmo texto, sem editar na hora.
