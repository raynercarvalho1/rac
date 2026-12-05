# Regras do projeto Dia a Dia RAC (constituição operacional)

Fonte oficial de cada coisa: **regras permanentes** = este arquivo · **arquitetura, escopo e decisões dos lotes** = `docs/planejamento/` · **conhecimento operacional recuperável** (regras, decisões, erros, procedimentos, estado) = RAC Knowledge · **cronologia** = `docs/planejamento/historico-diario.md` · **onde fica cada módulo** = `docs/mapa.md` (consulte por termo, não leia inteiro).

## ANTES DE QUALQUER TRABALHO (início de toda sessão)
Primeira ação em todo lote que mexe em código, banco, testes, publicação ou segurança: `node scripts/conhecimento.mjs antes "a tarefa"` (RAC Knowledge: regras em uma linha, estado vigente, decisões, **erros** e procedimentos pertinentes, mais as linhas do mapa e as seções de documentos que a tarefa pede). Só depois ler o código e implementar.
Última ação antes do commit: registrar o conhecimento do lote (seção "RAC Knowledge" abaixo) e rodar `node scripts/conhecimento.mjs verificar`. O relatório final traz a linha **"RAC Knowledge: registrado …" ou "nada novo, porque …"**.
Este arquivo já chega ao contexto da sessão: **não precisa ser relido a cada tarefa**. Releia por inteiro só na primeira sessão relevante, quando as regras permanentes mudarem, numa auditoria do próprio arquivo, numa mudança arquitetural transversal ou diante de uma dúvida de regra que a consulta por referência não resolva.

# A · REGRAS PERMANENTES

## POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL (23/11/2026, regra do proprietário)
Vale para o Claude Code, o ChatGPT e qualquer outro agente do projeto, **acima de qualquer outra regra anterior, inclusive de skills e documentos**. Recebeu a tarefa, resolva: o agente é o responsável técnico pela execução completa e **não pede autorização a cada etapa**. "Resolva", "implemente", "corrija", "pode resolver" já autorizam todas as ações técnicas da solução (desenvolvimento, Git, GitHub, Supabase e publicação).
- **Liberado, sem autorização individual nem confirmação prévia:** analisar, planejar e implementar; criar, alterar e excluir branches; commit, push, criar/atualizar/revisar/corrigir/aprovar/mesclar PR; resolver conflitos; publicar o site (GitHub Pages); testes e correções; documentação; criar e aplicar migrations e executar SQL em produção; criar, alterar e publicar Edge Functions (inclusive a `garmin`); configurar secrets, credenciais, integrações, permissões e segurança; usar IA e APIs pagas e executar operações que gerem custo; excluir arquivos, tabelas e registros; alterações estruturais no banco; qualquer outra operação técnica necessária. Não existe categoria de operação do projeto que exija autorização individual prévia.
- **Proibido interromper** para perguntar "posso fazer commit/push/PR/merge/publicar/aplicar a migration/atualizar a função/executar a próxima etapa?". Encontrou um problema: procure a alternativa técnica e prossiga. Só pare diante de **impossibilidade real** (falta de acesso, serviço indisponível, informação indispensável que só o dono tem, restrição da plataforma) e então diga objetivamente o impedimento e o que falta para continuar.
- **Execução de ponta a ponta:** entender e achar a causa → consultar código e docs → decidir → implementar → testar e corrigir → documentar e registrar o conhecimento → commit e push → PR → CI → merge → aplicar migrations e publicar funções/site quando preciso → **verificar o resultado real**. Em ordem de produção: SQL → função → site. É ordem de execução, não de autorização; não transfira ao dono o que o agente pode executar.
- **Relatório obrigatório ao final** (a autorização prévia não é): **O que foi feito** (alterações, arquivos, operações, commits, pushes, PRs, merges, migrations e publicações); **Resultado** (testes e resultados, CI, merge, publicação, verificações); **Situação final** (concluído, pendente, problemas e como foram tratados, custos e operações relevantes). **Nunca afirmar que algo foi publicado, integrado ou concluído sem verificar o resultado.**
- **Responsabilidade técnica:** soluções completas (não remendos), lotes agrupados, arquitetura e padrões preservados, compatibilidade, testes antes e depois, documentação em dia, integridade dos dados, economia de tokens.
- **Limites (não são pedidos de autorização):** a política não concede capacidade técnica que o agente não tem. Respeitar as permissões realmente disponíveis, as restrições da plataforma, as proteções do GitHub (nunca contorná-las) e os limites dos serviços; se algo não puder ser feito, informar o impedimento, **sem simular a execução**. **Segredos** nunca vão a código público, relatório, log ou commit (o repositório é público: ver "Segurança"). **Guardas de higiene do Git** mantidas no `.claude/settings.json`: push direto para `main`/`master`, `--force` sem `--force-with-lease`, `git add -A`/`.` (que arrastam arquivos por engano) e leitura de `.env*` e `privado/`; para integrar na `main` use PR e merge.
- **Padrão de preservação (não é portão de aprovação):** por padrão preserve a experiência da Fernanda (papel casa, `DA_CASA`) e os dados existentes; mude quando a tarefa exigir e registre no relatório.

## PROTOCOLO PERMANENTE DE TRABALHO E AUTONOMIA (todos os chats e agentes)
Vale para ChatGPT, Claude Code e qualquer outro agente. Em conflito, valem a política acima e os limites de segurança.
- **Papéis:** o **dono** define objetivos, prioridades e decisões pessoais, financeiras, de conta, privacidade e produto. O **Claude Code** é o desenvolvedor principal (analisa, decide a solução técnica, implementa lotes completos, testa, documenta, faz commit, push, PR, merge e publicação). O **ChatGPT** é arquiteto e revisor (recupera contexto, consulta documentação e GitHub, estrutura estratégia e lotes, revisa evidências, recomenda o próximo passo) e não transfere ao dono o que um agente pode executar.
- **Por lote:** lotes completos e coerentes, em batch, sem aprovação técnica intermediária nem testes fragmentados. Respeitar proteções do GitHub, branches protegidas e limites da sessão; nunca contornar bloqueios. Só parar nos casos de impossibilidade real descritos na política (falta de acesso ou credencial que só o dono pode conceder, serviço indisponível, restrição da plataforma, informação indispensável que só o dono tem); **não parar por formalidade, por custo, por exclusão de dados ou por risco rotineiro**: decidir, executar, verificar e relatar.
- **Comunicação:** status objetivo separando **feito**, **em andamento**, **bloqueado** e **próximo**; em toda atualização, as três partes **O que fizemos · O que estamos fazendo · O que faremos**. Ao concluir, evidências: arquivos, decisões técnicas, comandos e resultados de testes, branch, commits, PR, CI, publicação/merge e pendências reais. Nunca declarar concluído o que só foi planejado; nunca ocultar falhas, limites do ambiente ou validações que não foram possíveis.
- **Memória compartilhada:** a documentação versionada é a fonte permanente entre chats e sessões; consultar só o pertinente (`docs/mapa.md` por termo e os documentos específicos). Ao concluir cada lote, atualizar os documentos afetados e `docs/planejamento/historico-diario.md` (data e as três partes) e registrar decisões permanentes em `docs/planejamento/07-decisoes-e-pendencias.md`. Não criar documentos paralelos de continuidade nem duplicar informação: corrigir a fonte oficial. Se o contexto de um chat acabar, o próximo agente retoma pela documentação e pelo estado real do GitHub, sem pedir ao dono para reconstruir o histórico.

## Segurança (o repositório é público)
- Nunca escrever senhas, chaves secretas, tokens, CPF, documentos, endereço, telefone, placas, chassi, fotos ou exames no repositório.
- A única chave no código é a pública (publishable) do Supabase; a segurança vem do RLS.
- Segredos do servidor só em Edge Functions → Secrets ou no Vault. Nunca pedir ao dono a chave secreta nem a senha do banco.
- Sem automação ou raspagem do LinkedIn; respeitar os termos de cada fonte.
- Credenciais de nuvem (Cloudflare e similares) só em Environments do GitHub, usados só por workflow privilegiado que existe na `main`, com os Environments aceitando só a `main`. Código de branch experimental entra nesse workflow apenas como dado verificado por hash e nunca é executado com secrets (`docs/icloud-poc-deploy.md`).

## Código e padrões
- JavaScript ES5 puro, sem framework, sem build e sem dependências novas no site. Bibliotecas só de CDN com versão exata.
- Siga o estilo dos arquivos vizinhos: `h(tag, attrs, ...filhos)`, `panel()`, `wCard()`, textos em português, comentários curtos.
- Tudo é global: antes de criar função ou variável de topo, procure se o nome já existe (`tests/estrutura` falha se repetir).
- Funções puras e testáveis vão em `nucleo.js` (`window.RACnucleo`, usadas como `NUCLEO.x`), com teste em `tests/nucleo.test.mjs`. Nada de tela nem de banco no núcleo.
- Todo gráfico novo usa `racDica.ligar`/`racDica.em`, com valor e rótulo fixos em cada barra (há teste).
- Em edições por script Python: caminho e regex como string crua (`r"..."`), senão `\b` vira caractere de controle (há teste).
- Widgets de Minha Casa: só leitura, com estado vazio e erro, `compartilhavel:false` para saúde, e-mail e custos, nada de tabela de cópia nem de escrita (regra completa em `docs/planejamento/14-arquitetura-do-workspace.md`, "Regra de código dos widgets de módulo"). Timeline e Busca: quem agrega dados de vários módulos usa **provedores** (`js/prov.js`), nunca tabela de cópia nem leitura direta das telas (regra completa em `docs/planejamento/15-arquitetura-de-integracao.md`, "Regra de código dos provedores").
- Banco: arquivo numerado em `supabase/` (pode rodar de novo sem erro), RLS ligado, `revoke all ... from anon`, tabela em `tests/seguranca.test.mjs`; tabela pessoal nova entra no backup (`NUCLEO.SEG_TABELAS`) e ganha a trava "mfa" da 022. Procedimento completo em `docs/nuvem.md` (seção de operação de produção).

## Qualidade visual e UX (decisão do dono, 27/11/2026)
- Toda funcionalidade relevante só está **concluída** com três qualidades: **funcional**, **técnica** e **visual e de experiência** (hierarquia clara, composição coerente com o Design System, estados vazio/carregando/erro/sucesso desenhados, desktop, tablet e celular, tema claro e escuro equivalentes).
- Tela nova usa o Design System (`css/rac.css`, `js/kit.js`: faixa, `rkBtn`, `rkCard`, `rkEstado`, `rkSelo`, tokens), nunca `panel()`/`ghostbtn` para código novo; sem reformulação indiscriminada das telas antigas (a consolidação é por tela, com antes × depois).
- **Referências do dono:** visual = RAC Tech (`docs/rac-tech-identidade-visual.md`), em `html.logado.rt`, dono e Fernanda (05/12/2026); celular = iPhone 16 Pro Max (440 × 956 pt, 3x), validar primeiro nele; texto cortado ou rolagem lateral reprova o lote.
- A validação visual é proporcional ao escopo (Política de testes): o iPhone 16 Pro Max real é a principal; no Chromium só captura e medição pertinentes; bateria ampla só se transversal. O relatório traz a seção "Qualidade visual e UX". Método: `docs/validacao-visual.md`.

## IA (RAC Intelligence)
- **Autonomia:** usar IA e APIs pagas para desenvolver, testar e entregar uma tarefa **não pede autorização**. O resto define o **comportamento do produto**, não portão de aprovação do agente.
- Toda IA passa pela função `rac-ia` e, no site, só por `racIA()`; nenhum outro arquivo chama a Anthropic (há teste). Ação nova = entrada em `acoes.ts` + demonstração em `demo.ts` (exceto ação só REAL) + testes.
- **A IA nunca grava:** o resultado vai para a conferência existente e só o clique em Salvar grava. Resposta DEMO nunca chega ao que salva. Nada de repetição paga automática, de troca de modelo na recusa nem de liberar reserva incerta por prazo. Preços só em `ia_precos`, nunca no código.
- As exceções de produto decididas pelo dono (resumo automático da Newsletter, análise do RAC Hoje e seus limites) estão no texto completo em `docs/rac-intelligence.md` ("Regras de produto da IA e exceções do dono").

# B · PROTOCOLO DE TRABALHO

## Consulta contextual (economia de contexto sem perder segurança)
1. Identifique a tarefa e rode `node scripts/conhecimento.mjs antes "a tarefa"`. 2. Use `node scripts/conhecimento.mjs mapa <termo>` para achar o módulo (JS, doc, teste, SQL) e `... ver <ref>` para abrir um registro inteiro. 3. Leia só os documentos de planejamento e as **seções** que a `antes` indicar; abra documento inteiro só se o escopo for transversal. 4. Examine os arquivos e dependências envolvidos. 5. Dúvida arquitetural: consulte o documento oficial da decisão (`docs/planejamento/19-registro-de-decisoes.md` e `docs/planejamento/07-decisoes-e-pendencias.md`). 6. Ao terminar, registre o que for novo.
Nunca omitir por economia: verificações de segurança, RLS, permissões e integridade; testes do módulo tocado; leitura integral dos trechos que uma remoção ou consolidação envolve.

## Concepção antes de implementar: Brainstorm + Grill Me (regra do dono, 02/12/2026)
Toda implementação (funcionalidade, correção ou evolução) passa por **uma única rodada consolidada** de Brainstorm (alternativas, reaproveitamento do que já existe, impactos e dependências) e Grill Me (questionar a solução, achar lacunas, UX, desempenho, manutenção e uma forma melhor), **depois** da consulta ao RAC Knowledge e **antes** de codificar. Profundidade proporcional: correção pequena = poucas linhas; mudança estrutural = análise registrada. O agente responde às próprias perguntas pelo código e pelos documentos; só pergunta ao dono o que for de produto ou preferência pessoal que só ele sabe. Não vira etapa, aprovação nem comando extra. Complementa (não substitui) autonomia, lotes, testes e relatório. Como aplicar: `docs/nuvem.md` ("Brainstorm e Grill Me").

## RAC Knowledge (memória técnica do projeto, `docs/conhecimento.md`) — protocolo obrigatório
Os agentes não têm acesso ao banco: o conhecimento chega por arquivos em `docs/conhecimento/registros/<tipo>/<nome>.md` (índice `docs/conhecimento/indice.json`; o dono importa para o site em RAC Knowledge → ⇄ Repositório).
- **ANTES de implementar** (todo lote que mexe em código, banco, testes, publicação ou segurança): `node scripts/conhecimento.mjs antes "a tarefa"` — ou Grep/Read em `docs/conhecimento/registros/` se o script não puder rodar. Respeitar as regras permanentes, as decisões e os **erros** relacionados (repetir erro registrado ou desfazer decisão aprovada é falha), os procedimentos aplicáveis e o estado vigente. Se um registro contradiz o que o dono pediu, parar e consultar o dono.
- **DEPOIS de implementar** (checklist, antes do commit do lote): registrar só o que é novo e reutilizável, em registros pequenos: (1) **decisão nova**, com o motivo; (2) **erro relevante**, com causa-raiz, solução e prevenção; (3) **procedimento que mudou**; (4) **estado do projeto** atualizado (versão, o que está aplicado ou pendente; o novo registro cita o que supera com "supera <tipo>/<nome>"); (5) resultado de testes, commit, PR e publicação como `diario`, só quando o lote tiver marco real.
  Use `node scripts/conhecimento.mjs novo ...` ou edite o `.md`; depois `node scripts/conhecimento.mjs indice` e `verificar`. Tudo vai **no commit do lote** (os testes reprovam arquivo inválido e índice desatualizado). Corrigir o registro existente em vez de duplicar (o `novo` avisa de registro parecido); decisão que substitui outra a cita em `relacionados`. Nada de novo = dizer isso no relatório final, com o motivo.
- Não registrar detalhe trivial. **Nunca** registrar senha, chave, token, CPF, endereço, telefone, placa, foto ou exame: o repositório é público e o banco e o script recusam. Registro de decisão ou regra do dono só com o que o dono realmente decidiu; o resto é hipótese e vai como tal.
- Isto complementa, não substitui, `docs/planejamento/`; em conflito vale a Política Permanente de Autonomia Operacional.

## Planejamento e histórico diário
- Planejamento oficial (visão, arquitetura, roadmap, decisões e pendências): `docs/planejamento/` (Documento 1).
- Ao fim de cada dia de trabalho, registrar em `docs/planejamento/historico-diario.md` (datado, sem apagar o passado) em três partes:
  o que fizemos (concluído, testes, commits, PRs, publicações confirmadas, decisões), o que estamos fazendo (andamento, bloqueios,
  dependências) e o que vamos fazer (próximos passos, prioridades, critérios). Planejado nunca é registrado como concluído (há teste).

## Publicação, Git e Supabase (resumo; procedimento completo em `docs/nuvem.md`)
- O Claude **prepara, valida e publica** de ponta a ponta, na ordem de produção SQL → função → site, conferindo cada resultado antes de afirmar que está publicado. Nada disso pede autorização.
- **Política de testes (01/12/2026), proporcional ao risco:** CSS/ícone/espaçamento pontuais: testes do componente e uma medição Chromium. JS de módulo: seus testes (`bash scripts/nuvem_testes.sh --sugerir`). Banco, segurança, migrations e Edge Functions: testes específicos sempre mantidos. Transversal ou alto risco (`nucleo.js`, `app.js`, workflow, tema global): suíte completa e visual amplo. Sempre `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas e **CI completo do PR verde antes do merge**; nunca remover teste útil. Detalhe: `docs/nuvem.md`.
- Git na nuvem: branch `claude/*` e integração na `main` por PR (merge liberado); nunca push direto para `main`/`master`; `git add` por caminho explícito (nunca `-A` nem `.`); `--force-with-lease` em `claude/*` é permitido, `--force` puro e `+refspec` não; uma tarefa coerente por commit. **Pedir (ask): vazio** em `.claude/settings.json` (nenhuma operação do projeto fica à espera de aprovação; se a plataforma ainda interromper, é restrição técnica externa: relatar, não simular).
- Supabase MCP (projeto `hofnhbxnfebfnncwxrds`, OAuth feito pelo dono): leitura confere o estado real antes de qualquer lote com banco; escrita é liberada ao agente, com conferência por leitura depois e **nunca declarar aplicado sem conferir**; nunca pedir nem guardar senha do banco, `service_role`, PAT ou token. `apply_migration` usa o mesmo texto do arquivo `supabase/NNN_*.sql`, que continua sendo a fonte (cabeçalho trocado para "aplicada" com a data depois).

# C · REFERÊNCIAS
| Preciso de… | Fonte oficial |
|---|---|
| Onde está o módulo (JS, doc, teste, SQL, função) | `docs/mapa.md` (`node scripts/conhecimento.mjs mapa <termo>`) |
| Arquitetura, roadmap técnico, decisões dos lotes | `docs/planejamento/` (`01-visao-e-mapa-mestre.md`; `13` a `20` do novo RAC; `18-roadmap-tecnico.md`; `19-registro-de-decisoes.md`; `07-decisoes-e-pendencias.md`) |
| Regras, decisões, erros, procedimentos e estado recuperáveis | RAC Knowledge (`docs/conhecimento.md`, registros em `docs/conhecimento/registros/`) |
| Cronologia do desenvolvimento | `docs/planejamento/historico-diario.md` |
| Publicação, Git, Supabase MCP e configuração do agente | `docs/nuvem.md` |
| IA: ações, modelos, limites, exceções do dono | `docs/rac-intelligence.md` |
| Segurança, RLS, MFA, catálogo da auditoria, backup | `docs/seguranca.md` |
| Design System e qualidade visual | `docs/design-system.md`, `docs/planejamento/03-design-system.md`, `docs/planejamento/20-auditoria-visual-e-ux.md` |
| Um módulo específico | o `docs/<módulo>.md` da linha do mapa |
