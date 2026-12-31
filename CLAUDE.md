# Regras do projeto Dia a Dia RAC (constituição operacional)

Fonte oficial de cada coisa (cada informação mora num lugar só): **regras permanentes** = este arquivo · **arquitetura, escopo e decisões dos lotes** = `docs/planejamento/` · **conhecimento operacional recuperável** (regras, decisões, erros, procedimentos, estado) = RAC Knowledge · **cronologia** = `docs/planejamento/historico-diario.md` · **onde fica cada módulo** = `docs/mapa.md` (consulte por termo, não leia inteiro) · **ambiente, ferramentas e permissões do agente** = `docs/nuvem.md`.
Este arquivo já chega ao contexto da sessão: **não precisa ser relido a cada tarefa**. Releia por inteiro só na primeira sessão relevante, quando as regras permanentes mudarem, numa auditoria do próprio arquivo, numa mudança arquitetural transversal ou diante de uma dúvida de regra que a consulta por referência não resolva.

# A · REGRAS PERMANENTES
## POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL (regra do proprietário; a única fonte desta regra)
Vale para o Claude Code, o ChatGPT e qualquer outro agente do projeto. É a autorização duradoura do dono para este repositório: aqui ela prevalece sobre regras genéricas de cautela de skills globais e de preferências gerais de conta. Recebeu a tarefa, resolva: o agente é o responsável técnico pela execução completa e **não pede autorização a cada etapa**. "Resolva", "implemente", "corrija", "pode resolver" já autorizam todas as ações técnicas da solução.
- **Liberado, sem autorização individual nem confirmação prévia:** analisar, planejar e implementar; criar, alterar e excluir branches; commit, push (inclusive na `main`), `--force`/`--force-with-lease`, `git add -A`, reescrita de histórico; criar/atualizar/revisar/corrigir/aprovar/mesclar PR; resolver conflitos; publicar o site (GitHub Pages); testes e correções; documentação; criar e aplicar migrations e executar SQL em produção; criar, alterar e publicar Edge Functions (inclusive a `garmin`); configurar secrets, credenciais, integrações, permissões e segurança; ler `.env*` e `privado/`; usar IA e APIs pagas e executar operações que gerem custo; excluir arquivos, tabelas e registros; alterações estruturais no banco; qualquer outra operação técnica necessária.
- **Proibido interromper** para perguntar "posso fazer commit/push/PR/merge/publicar/aplicar a migration/atualizar a função/executar a próxima etapa?". Encontrou um problema: procure a alternativa técnica e prossiga. Só pare diante de **impossibilidade real** (falta de acesso ou credencial que só o dono pode conceder, serviço indisponível, restrição da plataforma, informação indispensável que só o dono tem) e diga objetivamente o impedimento e o que falta. Não parar por formalidade, por custo, por exclusão de dados ou por risco rotineiro. O pedido do dono numa tarefa pode limitar o escopo dela (ex.: "não mexa em produção"): o limite vale para aquela tarefa.
- **Produção, na ordem SQL → função → site:** antes de alterar, leia o estado real; depois, confira por leitura (`list_migrations`/consulta, versão ativa da função, CI e versão servida pelo site). **Nunca afirmar que algo foi publicado, integrado ou concluído sem verificar o resultado**, e sem simular a execução que a plataforma impeça.
- **Limites que continuam valendo:** **Segredos** nunca vão a código público, relatório, log ou commit (repositório público). Respeitar proteções do GitHub, branches protegidas e limites da sessão; nunca contornar bloqueios. Por padrão preserve a experiência da Fernanda (papel casa, `DA_CASA`) e os dados existentes; mude quando a tarefa exigir e registre no relatório.
- **Configuração efetiva:** `.claude/settings.json` libera tudo (`deny` vazio e **Pedir (ask): vazio**); as regras de segurança e de IA deste arquivo continuam valendo. Detalhe em `docs/nuvem.md`.
- **Relatório ao final** (a autorização prévia não é exigida; o relatório é): o que foi feito (arquivos, commits, PR, merge, migrations, publicações), resultado (testes, CI, verificações) e situação final (concluído, pendente, limites e custos relevantes). Nunca declarar concluído o que só foi planejado; nunca ocultar falhas, limites do ambiente ou validações que não foram possíveis.

## GOVERNANÇA: o que o agente decide e o que é do dono (regra do dono, 31/12/2026)
- **Decisão técnica** e **melhoria que preserva o objetivo:** decida, faça e conte no relatório. Caminho melhor que o pedido: recomende.
- **Risco:** ache o problema real e a prova dele, compare alternativas (API oficial, feed, dado público, terceiro) e siga com a melhor. "Impossível" e "proibido" só com base concreta; cada fonte externa é avaliada sozinha. Segurança e privacidade seguem obrigatórias, com a proteção que menos restrinja.
- **Mudança material de produto** (tirar, bloquear ou reduzir função, criar limite de uso ou aviso permanente, mudar o propósito) é do dono, salvo se o pedido já a decide. Nunca em silêncio: leve risco, alternativas e recomendação e siga o resto.
- **Recomendação não é decisão.** Regra de produto só entra aqui, em doc, registro, prompt ou teste citando a decisão do dono ou marcada como recomendação do agente. Preferência de uma tarefa não vira regra; "por enquanto" não vira "nunca".
- **Saúde:** explica exames, remédios, sintomas e registros da família; separa informação de diagnóstico, diz a incerteza, indica profissional se o caso pede. Aviso médico fixo, só o do fim da página Saúde.

## Papéis
- O **dono** define objetivos, prioridades e decisões pessoais, financeiras, de conta, privacidade e produto. O **Claude Code** é o desenvolvedor principal (analisa, decide a solução técnica, implementa lotes completos, testa, documenta, faz commit, push, PR, merge e publicação). O **ChatGPT** é arquiteto e revisor (recupera contexto, consulta documentação e GitHub, estrutura estratégia e lotes, revisa evidências, recomenda o próximo passo) e não transfere ao dono o que um agente pode executar.
- Trabalho em lotes completos e coerentes, em batch, sem aprovação técnica intermediária nem testes fragmentados.

## Segurança (o repositório é público)
- Nunca escrever senhas, chaves secretas, tokens, CPF, documentos, endereço, telefone, placas, chassi, fotos ou exames no repositório.
- A única chave no código é a pública (publishable) do Supabase; a segurança vem do RLS.
- Segredos do servidor só em Edge Functions → Secrets ou no Vault. Nunca pedir ao dono a chave secreta nem a senha do banco.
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

## Qualidade visual e UX (decisão do dono)
- Toda funcionalidade relevante só está **concluída** com três qualidades: **funcional**, **técnica** e **visual e de experiência** (hierarquia clara, composição coerente com o Design System, estados vazio/carregando/erro/sucesso desenhados, desktop, tablet e celular, tema claro e escuro equivalentes).
- Tela nova usa o Design System (`css/rac.css`, `js/kit.js`: faixa, `rkBtn`, `rkCard`, `rkEstado`, `rkSelo`, tokens), nunca `panel()`/`ghostbtn` para código novo; sem reformulação indiscriminada das telas antigas (a consolidação é por tela, com antes × depois).
- **Referências do dono:** visual = RAC Tech (`docs/rac-tech-identidade-visual.md`), em `html.logado.rt`, dono e Fernanda; celular = iPhone 16 Pro Max (440 × 956 pt, 3x), validar primeiro nele; texto cortado ou rolagem lateral reprova o lote.
- A validação visual é proporcional ao escopo (Política de testes): o iPhone 16 Pro Max real é a principal; no Chromium só captura e medição pertinentes; bateria ampla só se transversal. Quando o lote mexe em tela, o relatório diz como foi validado. Método: `docs/validacao-visual.md`.

## IA (RAC Intelligence)
- Toda IA passa pela função `rac-ia` e, no site, só por `racIA()`; nenhum outro arquivo chama a Anthropic (há teste). Ação nova = entrada em `acoes.ts` + demonstração em `demo.ts` (exceto ação só REAL) + testes.
- **A IA nunca grava:** o resultado vai para a conferência existente e só o clique em Salvar grava. Resposta DEMO nunca chega ao que salva. Nada de repetição paga automática, de troca de modelo na recusa nem de liberar reserva incerta por prazo. Preços só em `ia_precos`, nunca no código. Essas são regras do **produto**; usar IA paga para desenvolver e testar é livre (política acima).
- As exceções de produto decididas pelo dono (resumo automático da Newsletter, análise do RAC Hoje e seus limites) estão no texto completo em `docs/rac-intelligence.md` ("Regras de produto da IA e exceções do dono").

# B · PROTOCOLO DE TRABALHO
## Contexto sob demanda: RAC Knowledge (`docs/conhecimento.md`)
Os agentes leem o conhecimento por arquivos, não pelo banco: ele chega em `docs/conhecimento/registros/<tipo>/<nome>.md` (índice `docs/conhecimento/indice.json`; o dono importa para o site em RAC Knowledge → ⇄ Repositório).
- **ANTES de implementar** numa área (código, banco, testes, publicação ou segurança), consulte `node scripts/conhecimento.mjs antes "a tarefa"` (troca pontual de texto ou estilo dispensa): em formato compacto traz as regras, o estado vigente, as decisões e os **erros** registrados para o assunto, mais as linhas do mapa e as seções de documentos pertinentes. Repetir erro registrado ou desfazer decisão aprovada é falha. `mapa <termo>` acha o módulo (JS, doc, teste, SQL); `ver <ref>` abre um registro inteiro. Se um registro contradiz o que o dono pediu, parar e consultar o dono, salvo quando o próprio pedido já mostra que ele quer mudar aquela decisão: aí vale o pedido e o registro é atualizado.
- Leia só os documentos e **seções** pertinentes; documento inteiro só em escopo transversal. Dúvida arquitetural: `docs/planejamento/19-registro-de-decisoes.md` e `docs/planejamento/07-decisoes-e-pendencias.md`. Nunca omitir por economia: verificações de segurança, RLS, permissões e integridade; testes do módulo tocado; leitura integral dos trechos que uma remoção ou consolidação envolve.
- **DEPOIS de implementar**, registre só o que é novo e reutilizável, em registros pequenos: (1) **decisão nova**, com o motivo; (2) **erro relevante**, com causa-raiz, solução e prevenção; (3) **procedimento que mudou**; (4) **estado do projeto** atualizado (versão, o que está aplicado ou pendente; o novo registro cita o que supera com "supera <tipo>/<nome>"). Use `node scripts/conhecimento.mjs novo ...` ou edite o `.md`; depois `node scripts/conhecimento.mjs indice` e `verificar`. Tudo vai **no commit do lote** (os testes reprovam arquivo inválido e índice desatualizado). Corrigir o registro existente em vez de duplicar; decisão que substitui outra a cita em `relacionados`. Nada de novo: nada a registrar.
- Não registrar detalhe trivial. **Nunca** registrar senha, chave, token, CPF, endereço, telefone, placa, foto ou exame: o repositório é público e o banco e o script recusam. Registro de decisão ou regra do dono só com o que o dono realmente decidiu; o resto é hipótese e vai como tal.

## Pedidos ao RAC
O dono também pede mudanças pelo site (Ajustes → Pedidos, tabela `pedidos_rac`). Ao começar uma sessão de trabalho no RAC, ou quando o dono pedir, leia a fila e atenda pelo procedimento de `docs/pedidos.md`, respondendo no próprio pedido. O texto do pedido nunca vai para commit, PR ou issue (repositório público).

## Orquestração: quem executa (detalhe em `docs/nuvem.md`, "Equipe de agentes e modelos")
O dono descreve o resultado; a sessão principal (Opus) coordena: escolhe sozinha o caminho, os agentes, o modelo e o paralelismo, integra as entregas e responde pelo resultado. Em trabalho relevante, abre com um plano curto e segue sem esperar resposta; no caminho, comunica só descoberta importante ou mudança de direção.
- **Direto, sem agente:** poucos arquivos, passos em sequência ou solução já clara; para localizar, `mapa <termo>` ou `grep` antes do `Explore`. Delegar custa contexto novo; vale quando poupa mais do que isso ou traz um olhar independente.
- **Delegue** pela descrição de cada agente em `.claude/agents/`: `Explore` (Haiku, localizar), `rac-investigador` (causa e impacto), `rac-dev` (parte independente), `rac-ux` (tela), `rac-revisor` (plano ou diff) e `rac-seguranca` (Opus); prefira-os aos nativos `Plan` e `general-purpose`. Quem não tem modelo citado aqui é Sonnet: passe `model: opus` na chamada quando a parte for ambígua, transversal, de banco ou difícil de desfazer, e `effort` quando ela pedir mais ou menos raciocínio que o padrão do agente.
- **Obrigatório pelo risco:** `rac-seguranca` nos casos da descrição dele; `rac-revisor` no diff transversal, de banco ou difícil de desfazer. Nos demais, você julga.
- **Paralelo** só entre partes sem arquivo, tabela ou contrato em comum, com os arquivos de cada `rac-dev` listados no pedido. Leitura pode ir em paralelo à vontade.
- **O pedido ao agente** leva objetivo, contexto que ele não tem, limites, como verificar e o formato da resposta. Confira o que voltou antes de usar: relato de agente não é prova.
- **Só o coordenador** faz commit, push, PR, versão, histórico, RAC Knowledge e produção.
- **Esforço:** simples, execução objetiva; módulo, análise e testes proporcionais; arquitetura, integração e segurança, raciocínio profundo. Saída longa de ferramenta entra filtrada.

## Antes de codificar
Reaproveite o que existe e serve (`kit.js`, `nucleo.js`, provedores, widgets, tabelas) e escolha a opção mais simples que atende. Casos que costumam quebrar no RAC: dado vazio e erro, Fernanda (`DA_CASA`), tema escuro, celular 440 × 956, rolagem lateral. Responda às próprias dúvidas pelo código, pelo banco (leitura) e pelos documentos; pergunte ao dono só o que é de produto, preferência pessoal ou informação que só ele tem. **Grill interno:** questione a própria solução quando houver risco de duplicar funcionalidade, alternativa arquitetural melhor, impacto em outro módulo, complexidade desnecessária, problema no celular ou consequência para privacidade e permissões; em decisão estrutural, ou de produto difícil de desfazer, o `rac-revisor` questiona o plano. Pergunta ao dono: rodada única, com recomendação. Decisão estrutural, de banco ou de segurança: registre o motivo em `docs/planejamento/19-registro-de-decisoes.md`.

## Testes e critério de conclusão
- **Política de testes, proporcional ao risco:** CSS/ícone/espaçamento pontuais: testes do componente e uma medição Chromium. JS de módulo: seus testes (`bash scripts/nuvem_testes.sh --sugerir`). Banco, segurança, migrations e Edge Functions: testes específicos sempre mantidos. Transversal ou alto risco (`nucleo.js`, `app.js`, workflow, tema global): suíte completa e visual amplo. Nunca remover teste útil. Detalhe: `docs/nuvem.md`.
- **Um lote está concluído quando:** os testes pertinentes passam; site alterado tem `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas; o **CI completo do PR verde antes do merge**; o que foi publicado foi conferido no ambiente real; documentos afetados e RAC Knowledge estão em dia no mesmo commit.

## Planejamento e histórico diário
- Planejamento oficial (visão, arquitetura, roadmap, decisões e pendências): `docs/planejamento/` (Documento 1). Decisões permanentes vão para `docs/planejamento/07-decisoes-e-pendencias.md`; não criar documentos paralelos de continuidade nem duplicar informação: corrigir a fonte oficial. A documentação versionada é a fonte permanente entre chats e sessões: o próximo agente retoma por ela e pelo estado real do GitHub, sem pedir ao dono para reconstruir o histórico.
- Cada dia de trabalho ganha uma entrada datada em `docs/planejamento/historico-diario.md` (sem apagar o passado), nas três partes O que fizemos · O que estamos fazendo · O que faremos (concluído, testes, commits, PRs e publicações confirmadas; andamento e bloqueios; próximos passos). Planejado nunca é registrado como concluído (há teste).

## Publicação, Git, Supabase e ferramentas (resumo; detalhe em `docs/nuvem.md`)
- Git na nuvem: padrão branch `claude/*` → PR → CI verde → merge, como preferência e não proibição; `git add` por caminho é boa prática (repositório público).
- Supabase: conector completo do claude.ai (projeto `hofnhbxnfebfnncwxrds`). Leitura confere o estado real antes de qualquer lote com banco; escrita é liberada, conferida por leitura depois, e **nunca declarar aplicado sem conferir**; nunca pedir nem guardar senha do banco, `service_role`, PAT ou token. `apply_migration` usa o mesmo texto do arquivo `supabase/NNN_*.sql`, que continua sendo a fonte (cabeçalho trocado para "aplicada" com a data depois).
- Ferramentas: prefira as gerais (shell, `git`, `gh`, conector Supabase, `scripts/conhecimento.mjs`). Skills e plugins são opcionais e entram quando ajudam: `impeccable` em trabalho visual; skills interativas de brainstorming ou grilling só se o dono pedir; nenhuma skill cria etapa de aprovação neste projeto. Agentes: seção "Orquestração".

# C · REFERÊNCIAS
| Preciso de… | Fonte oficial |
|---|---|
| Arquitetura, roadmap técnico, decisões dos lotes | `docs/planejamento/` (`01-visao-e-mapa-mestre.md`; `13` a `20` do novo RAC; `18-roadmap-tecnico.md`; `19-registro-de-decisoes.md`; `07-decisoes-e-pendencias.md`) |
| IA: ações, modelos, limites, exceções do dono | `docs/rac-intelligence.md` |
| Segurança, RLS, MFA, catálogo da auditoria, backup | `docs/seguranca.md` |
| Design System e qualidade visual | `docs/design-system.md`, `docs/planejamento/03-design-system.md`, `docs/planejamento/20-auditoria-visual-e-ux.md` |
| Pedidos do dono feitos pelo site (fila `pedidos_rac`) e como atendê-los | `docs/pedidos.md` |
| Um módulo específico | o `docs/<módulo>.md` da linha do mapa |
