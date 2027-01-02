# RAC · 19 · Registro de decisões do Novo RAC

Documento 8 do conjunto Novo RAC (Lote 0, 27/11/2026). Consolida as decisões de produto **aprovadas pelo dono** e as decisões de arquitetura **tomadas neste lote** (com alternativas avaliadas e justificativa).
Convenção: **[Aprovada]** = decisão de produto do dono (não se reabre sem justificativa técnica relevante); **[Lote 0]** = decisão técnica tomada neste lote, revisável pelo dono.
Nada é apagado: decisões novas que substituírem estas citam a antiga. As decisões anteriores do RAC (D-01 a D-14 e as datadas) seguem em [07-decisoes-e-pendencias.md](07-decisoes-e-pendencias.md).

## 1. Decisões de produto aprovadas pelo dono (origem: briefing do Lote 0, 27/11/2026)

| Id | Decisão | Status |
|---|---|---|
| **N-01** | Conceito: **RAC — Seu espaço. Sua vida. Seu mundo.** Pilares **Casa, Descoberta, Utilidade** | [Aprovada] |
| **N-02** | Cinco ambientes: **Minha Casa, Minha Biblioteca, Meus Projetos, Descobrir, Minha Vida**; navegação coerente que **aproveita os módulos atuais**, **sem cinco sistemas independentes** | [Aprovada] |
| **N-06** | O Workspace permite **personalizar sem código nem pedir ao Claude**; **ocultar, remover da página, desativar e excluir o registro original são ações distintas**; mudar a composição **nunca apaga dado de negócio** | [Aprovada] |
| **N-07** | A **Timeline consulta e apresenta os dados originais, sem cópias desnecessárias** | [Aprovada] |
| **N-08** | **Captura universal** acessível em todos os ambientes (texto, ideia, link, foto, arquivo, tarefa, referência, observação) | [Aprovada] |
| **N-09** | **Privado, compartilhado entre autorizados e de espaço compartilhado** desde o início; propriedade e permissões **no banco**, não numa preferência de interface; nada privado vaza em widget, busca, Timeline ou inteligência | [Aprovada] |
| **N-11** | **RAC Intelligence em três níveis** (organização determinística, percepção, IA); a **IA é opcional** e não é requisito do funcionamento básico | [Aprovada] |
| **N-15** | Proposta de Meus Projetos e Descobrir: **retirada da arquitetura executável** por decisão do proprietário em 01/12/2026; ambientes não serão implementados | [SUPERADA; escopo cancelado] |
| **N-16** | Fases executáveis vigentes: 0 auditoria; 1 Workspace; 2 Minha Casa; 3 Timeline; 4 Captura; 5 Intelligence; 6 Mapa. As antigas fases 7 e 8 foram encerradas em 01/12/2026 | [SUPERADA; roadmap atualizado] |

## 2. Decisões técnicas tomadas no Lote 0

### N-03 · Sistema fica fora dos cinco ambientes [Lote 0]
- **Contexto:** Segurança, Monitor, Custos de IA, RAC Knowledge, backup e Componentes não são "ambientes" de vida.
- **Alternativas:** (a) forçar dentro de Minha Vida; (b) sexto ambiente; (c) acesso de configuração separado.
- **Decisão:** (c). Mantém a promessa dos **cinco** ambientes e a separação entre usar o RAC e operá-lo. A Fernanda continua acessando Segurança como hoje.

### N-04 · Layout de página como documento JSON versionado em tabela própria [Lote 0]
- **Alternativas:** `pessoal` (JSON por chave); tabela normalizada por widget; **tabela `workspace_paginas` com `layout` jsonb + `workspace_versoes`**.
- **Decisão:** a terceira. `pessoal` não conhece espaço nem compartilhamento e a casa só enxerga 7 chaves; normalizar por widget gera escritas pequenas e ordem difícil de manter atômica sem ganho, já que a permissão é da página.
  `pessoal` continua para preferências pequenas. Detalhe: [Documento 14](14-arquitetura-do-workspace.md#5-persistência-recomendação).

### N-05 · Grade em fluxo de 12 colunas, sem posição absoluta e sem biblioteca externa [Lote 0]
- **Alternativas:** grade livre x,y; biblioteca de arrastar via CDN; **fluxo ordenado com larguras (12 colunas) e reordenação por arrastar**.
- **Decisão:** a terceira. Um único documento serve a desktop (12), tablet (8) e celular (1 coluna em ordem); sem sistema de colisão; arrastar por Pointer Events com alternativa por teclado/menu; cumpre a regra "sem dependência nova".
  Reavaliar a biblioteca apenas se o motor próprio falhar na validação no iPhone.

### N-08b · A Captura universal **acrescenta** a caixa de pendentes e **preserva** os atalhos [Lote 0]
- **Contexto:** hoje a Captura grava direto no módulo (lista, lembrete, link, peso, gasto, km), o que é rápido para quem sabe o destino.
- **Decisão:** manter o caminho curto e acrescentar `captura_itens` para o que ainda não tem destino; classificação por regra e confirmação do usuário; nada vira registro de módulo sem confirmação ([Documento 15](15-arquitetura-de-integracao.md#3-rac-captura)).

### N-10 · A fundação de espaços entra no Lote 1, antes do Workspace [Lote 0]
- **Contexto:** o modelo atual é "dono + casa" (um espaço implícito). Persistir páginas e widgets antes de ter espaços criaria dívida de migração.
- **Alternativas:** (a) Workspace só para o dono em `pessoal` e espaços depois; (b) espaços na Fase 8; **(c) espaços mínimos no Lote 1**.
- **Decisão:** (c), mantendo as **tabelas legadas intactas** até o Lote 8 (seed do espaço "Casa" a partir de `membros`, sem tocar linhas). Isto **ajusta a ordem de referência** (Fase 1 inclui a fundação) e é a única mudança de sequência.

### N-12 · O Design System atual é evoluído, não reconstruído [Lote 0]
- **Contexto:** tokens `--rac-*`, tema escuro, kit `rk*` e componentes já existem.
- **Decisão:** o Workspace usa `rkCard`, tokens e quebras existentes; acrescenta contêiner de widget, grade e modo de edição. Unificar os tokens duplicados de `index.html` fica como limpeza oportuna, não como reconstrução.

### N-13 · Fernanda e dados existentes preservados até o Lote 8 [Lote 0]
- **Decisão:** nenhuma tabela legada, política ou tela da casa muda antes do Lote 8; a página da Fernanda é gerada por código a partir de `casa: true`; mudanças para ela exigem decisão do dono (regra permanente `regra/fernanda-papel-casa`).

### N-14 · Busca global por provedores, sem índice paralelo dos dados privados [Lote 0]
- **Alternativas:** índice central (tabela de busca); busca no navegador sobre cópias; **provedores por módulo com a sessão do usuário**.
- **Decisão:** a terceira: respeita o RLS por construção, não duplica dado sensível. Índice `tsvector` **por módulo** só se a medição exigir.

### N-17 · Timeline sem tabela de eventos no começo [Lote 0]
- **Alternativas:** tabela `eventos` alimentada por gatilhos; view/RPC de união; **composição por provedores no cliente**.
- **Decisão:** a terceira para começar (cumpre N-07 e evita gatilhos em tabelas em uso); evolução prevista para **view/RPC `security_invoker`** se a medição exigir. Nunca tabela de cópia.

### N-18 · Desativar ≠ Ocultar [Lote 0]
- **Decisão:** **Ocultar** afeta a exibição (por usuário em página compartilhada); **Desativar** pausa o comportamento (consulta, sinais e avisos da instância) e, no espaço, permite ao administrador desligar um **tipo**. Detalhe e tabela completa no [Documento 14](14-arquitetura-do-workspace.md#6-ocultar-remover-desativar-e-excluir-distinção-obrigatória-n-06).

### N-19 · Tipos de widget privados não entram em espaço compartilhado [Lote 0]
- **Decisão:** cada tipo e provedor declara `compartilhavel`; saúde, e-mail, custos de IA e conhecimento são `false`. O motor recusa e há teste (regra P-2, [Documento 16](16-arquitetura-de-identidade-e-compartilhamento.md#6-o-que-nunca-pode-vazar-regras-de-privacidade)).

### N-20 · Configuração de widget só guarda referências, nunca conteúdo privado [Lote 0]
- **Decisão:** a página é visível a todos os membros do espaço; a configuração (limite de 4 KB) guarda critérios (período, área, quantidade), não dados.

### N-21 · `sinais` é a única estrutura de percepção e ganha espaço [Lote 0]
- **Decisão:** reaproveitar a tabela genérica (067) com `espaco_id` e destinatário (Lote 5), em vez de criar outra; mantém ciclo de vida, `porque` e `regra_versao`.

### N-22 · Lugares como entidade própria; geocodificação só sob demanda [Lote 0]
- **Contexto:** compras e notas não têm coordenadas; coordenadas existem em `pessoal.saudeLugares` e em `garmin_rotas`.
- **Decisão:** tabela `lugares` + vínculo opcional; migração com prévia; sem geocodificação em lote automática (política do serviço e privacidade); precisão reduzida em widgets compartilhados.

### N-23 · Convites sem cadastro aberto [Lote 0]
- **Decisão:** novas pessoas entram por conta criada pelo administrador do projeto; o cadastro aberto permanece desligado (a verificar antes do Lote 1: [diagnóstico, seção 6](12-diagnostico-do-rac-atual.md#6-identidade-e-permissões-fato-salvo-onde-marcado)).

### N-24 · Navegação mobile: barra com ambientes e botão central de Captura [Lote 0, a validar]
- **Contexto:** a barra atual (Hoje, MBA, Saúde, Compras, Inbox) é escolha do dono.
- **Decisão:** **recomendação**, validada em protótipo no Lote 2 e aprovada pelo dono antes de trocar a barra.
- **Atualização 08/12/2026 (dono, RAC Mobile D-MOB-1):** barras por papel aprovadas: dono **Hoje · Inbox · ＋ Captura · Compras · Mais**; Fernanda **Compras · Lista · Família · Memórias · Mais**; o "Mais" lista todos os módulos por área. Implementação no Lote 3 do RAC Mobile (`docs/rac-mobile.md`).

## 3. Resultados do Brainstorm e do Grill Me (resumo)

**Brainstorm (alternativas exploradas):** grade livre × biblioteca × fluxo; layout em `pessoal` × tabela por widget × documento versionado; tabela de eventos × view × provedores; Timeline e Agenda como dois sistemas × Agenda como filtro; Captura direta × caixa de pendentes;
índice de busca central × provedores; espaço mínimo agora × só na Fase 8.

**Grill Me (lacunas encontradas e tratadas):**

| Lacuna | Tratamento |
|---|---|
| "Ocultar" e "desativar" ambíguos | N-18 |
| Página compartilhada vazando conteúdo por configuração ou título | N-19, N-20, S-1 |
| Layout diferente em cada dispositivo | N-05 (documento único + escala) |
| Exclusão acidental ao editar a tela | regra "o motor nunca escreve em tabela de negócio" + teste; histórico de 30 versões; arquivar antes de excluir |
| Dois aparelhos editando a mesma página | concorrência otimista por `versao` e refazer operações; escolha em conflito |
| Widget cujo tipo sumiu ou versão futura | cartão "indisponível" preservando configuração; "Atualize o app" |
| Último administrador sair do espaço | restrição no banco (sempre ≥ 1) |
| Membro removido continua vendo algo em cache | leitura sempre via RLS, "sem acesso" sem título; sem cache compartilhado |
| Eventos removidos ou atualizados na Timeline | leitura ao vivo; "removido ou sem acesso" |
| Duplicidade nota fiscal × compra na Timeline | `relacionados` e vínculos existentes |
| Captura enviada duas vezes (offline) | id no cliente, idempotência, `captura_id` no destino |
| Migração das tabelas legadas quebrar a Fernanda | Lote 8 isolado, por tabela, com rollback; N-13 |
| IA lendo dado de outro membro | P-1/P-5, teste de dois espaços |
| Geocodificação violando política do serviço | N-22 |
| Cadastro aberto transformando qualquer conta em "dono" | verificação antes do Lote 1; N-23 |
| Ambiguidade de quem é a regra de segurança | N-09: o banco decide, a tela só esconde |

## 4. O que fica explicitamente em aberto para o dono

Sem bloqueio para o Lote 1; decisões a tomar no momento certo:

1. **Barra do celular** (N-24): confirmar após o protótipo do Lote 2.
2. **Ordem entre o Lote 1 e as frentes paralelas** (migração de Compras/Carreira do `gmApi`; RAC Financeiro Inteligente).
3. **O que a Fernanda terá de personalização** no Lote 8 (hoje: nada muda).
4. **Nome visível** dos ambientes e da página padrão ("Minha Casa" × "Hoje") na interface.

## 5. Lote 1 (27/11/2026): Brainstorm, Grill Me e decisões de implementação

### 5.1 Como Brainstorm e Grill Me foram usados (e o que NÃO foi)
O skill de Grill Me do ambiente é **interativo** (entrevista o usuário em rodadas e espera as respostas), o que conflita com a política de autonomia do projeto para perguntas que o repositório e os Documentos 12 a 19 respondem. Por isso o **método** foi aplicado
(árvore de decisões, uma pergunta por ramo, resposta recomendada e verificação com evidência), mas **respondido pelo próprio agente com base no código, no banco de produção (leitura) e nos documentos aprovados**, sem entrevistar o dono; o skill interativo em si **não foi executado até o fim**,
e o Brainstorm foi feito do mesmo modo (alternativas comparadas por escrito). As decisões de produto aprovadas não foram reabertas. Cada lacuna abaixo virou **regra no banco ou na tela com teste**; as que dependem de decisão do dono ficaram na seção 4.

### 5.2 Brainstorm: alternativas comparadas
| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| Modelo de identidade | (a) estender `membros` com mais papéis; (b) tabelas novas de espaço **sem** relação com `membros`; (c) tabelas novas **derivando** a casa legada de `membros` | **(c)**: não cria uma segunda fonte de verdade para "quem é da casa" (a) nem abandona o que funciona e é usado por todo o legado (b) |
| Participação na casa legada | copiar linhas de `membros` para `espaco_membros` (com gatilho ou na entrada) × derivar ao vivo | **derivar ao vivo**: sem sincronismo, sem acesso velho depois de tirar a linha (testado) |
| Quem grava espaços e participações | DML direto sob RLS × funções `security definer` como única porta | **funções**: promover, rebaixar e remover têm regras que o RLS por linha não expressa bem (administrador × administrador, proprietário intocável, não alterar o próprio papel) |
| Papéis | 3 (administrador, editor, visualizador) × 4 (proprietário, administrador, editor, leitor) | **4** (pedido do dono): o proprietário é o `dono` do espaço e não depende de uma linha apagável |
| Persistência da página | 1 documento por página × 1 linha por widget | **1 documento** (decisão N-04 mantida): gravação atômica, uma versão por salvamento, validação única |
| Concorrência | último a gravar vence × bloqueio × otimista por versão | **otimista por `versao`** com tentativa automática quando só mudou título/ordem e escolha explícita no conflito real |
| Histórico | tabela de versões × sem histórico | **30 últimas por gatilho**, só leitura para o site; restaurar abre a edição já com o layout antigo |
| Tabelas do Lote | as 8 do desenho (com `concessoes`, `espaco_modulos`, `usuario_prefs`) × só as com consumidor hoje | **5**: o resto entra com o primeiro consumidor |

### 5.3 Grill Me: perguntas, respostas e onde está a prova
| Pergunta | Resposta (regra) | Prova |
|---|---|---|
| Um usuário que perde acesso a um espaço? | Perde na **mesma leitura**: o acesso é calculado a cada consulta (membros ao vivo na Casa; linha explícita nos demais); preferências e páginas somem da vista e não se recria preferência | `espacos_sql`: "a participação vem de membros AO VIVO", "preferências pessoais… sem acesso", "removido" |
| Como impedir acesso a registros de outro proprietário? | Toda política usa `rac_pode_no_espaco` com `auth.uid()`; "sem acesso" = "não existe" (null) | `espacos_sql`: "isolamento" |
| Escalada de privilégio? | Nenhum DML direto em `espacos`/`espaco_membros`; funções recusam: auto-promoção, administrador sobre administrador, papel "proprietario", proprietário alvo | `espacos_sql`: "espaço compartilhado: papéis… ninguém se promove", "acesso direto" |
| Contas existentes? | Seed idempotente: 1 espaço pessoal por usuário e a Casa de cada dono com linhas em `membros`; nenhuma linha legada é tocada | `espacos_sql`: seed e compatibilidade; produção: 2 pessoais e 1 Casa |
| Preservar os registros da casa atual? | Nenhuma tabela legada, política ou tela muda; `dono_da_casa()` e `membros` ficam iguais | `espacos_sql`: "compatibilidade"; `tests/rotas.test.mjs` (Fernanda igual) |
| Personalização alterando dado de negócio? | O motor só tem operações de layout; o banco só tem tabelas `workspace_*` aqui; a tela não escreve fora delas | `workspace_nucleo` (sem acesso a banco), `workspace_tela` (escritas só em `workspace_*`), `espacos_sql` (texto da migration) |
| Widgets que deixam de existir? | Cartão "indisponível"; a configuração fica no layout e sobrevive a salvar; versão futura é só mostrada | `workspace_nucleo` (wsVisao, wsMigrar), `workspace_tela` (tipo que sumiu) |
| Layouts incompatíveis com versões novas? | `schema` do documento e `v` de cada instância; documento de versão **mais nova** não é tocado nem gravado | `workspace_nucleo` (migrações) |
| Páginas duplicadas? | Índice único por espaço (`lower(btrim(titulo))`, só ativas) e a mesma regra na tela; ids de cliente em instâncias | `espacos_sql`, `workspace_nucleo` (wsTituloOk), `workspace_tela` |
| Exclusão de um espaço? | **Não existe exclusão por função**: arquivar (só o proprietário; nunca o pessoal nem a Casa) deixa só leitura; página só se exclui depois de arquivada e por administração | `espacos_sql`: "arquivar espaço" |
| Usuário em mais de um espaço? | Suportado: seletor de espaço, contexto sempre visível; cada espaço tem suas páginas e a pessoa, as suas preferências | `workspace_tela` (seletor), `espacos_sql` |
| Páginas compartilhadas? | Layout é do espaço; "ocultar só para mim" e "página inicial" são por pessoa; tipo privado não entra | `espacos_sql` (preferências), `workspace_tela` (leitor e Agenda bloqueada) |
| Preferências pessoais sobrescritas? | Tabela própria por `(user_id, pagina_id)`; salvar layout não toca nelas; ninguém lê nem escreve a de outro | `espacos_sql`: "preferências pessoais" |
| Isolamento em chamadas diretas à API e RPC? | `anon` sem privilégio em tabelas e funções; cada função confere login e MFA; hashes das 14 funções em produção iguais aos do arquivo | `espacos_sql`: "acesso direto" e "MFA"; `tests/banco.test.mjs` (real); conferência 070 |
| Falha de interface virando acesso indevido? | A tela só esconde; o banco recusa mesmo se a tela errar (os testes de banco não passam pela tela) | `espacos_sql` inteiro |

### 5.4 Decisões de implementação (Lote 1)
- **N-25 · Papéis:** proprietário (o dono do espaço), administrador, editor e leitor. Refina N-04/N-09; substitui o nome "visualizador" dos Documentos 14 e 16.
- **N-26 · Casa legada derivada de `membros` ao vivo** (`espacos.casa_de`); a Fernanda é editora enquanto tiver a linha. Substitui a ideia de "seed copiando membros".
- **N-27 · Espaços e participações só mudam por funções** `rac_*`, todas com login e MFA; o site não tem DML direto nessas tabelas.
- **N-28 · Tabelas adiadas** (`concessoes`, `espaco_modulos`, `usuario_prefs`) até haver consumidor.
- **N-29 · Backup:** `espacos`, `espaco_membros`, `workspace_paginas` e `workspace_pessoal` só **exportam** (`so:"exportar"`); o histórico de versões fica fora; restaurar espaços e permissões não é feito por backup.
- **N-30 · Conflito de edição:** otimista por `versao`; tentativa automática se só título/ordem mudaram; senão o usuário escolhe entre repetir as operações sobre a versão nova ou usar a do outro aparelho.
- **N-31 · Exclusão:** nada se apaga por função de espaço; página: arquivar antes de excluir, e excluir só por administração. `espacos.dono` e `criado_por` com `on delete restrict`.
- **N-32 · Ocultar:** no modo de edição afeta o layout; fora dele, "ocultar só para mim" é por pessoa (também para o leitor). Recolher seção na vista é local do aparelho.
- **N-33 · Cadastro público desativado** (informação confirmada pelo dono em 27/11/2026): sem convite por e-mail neste lote; participantes entram por `user_id`.
- **N-34 · Rota `#workspace` só do dono**; a experiência da Fernanda não muda (regra N-13).
- **N-35 · Limites de configuração:** 3000 caracteres no navegador contra 4096 bytes no banco, para o que passa no navegador sempre passar no banco.

### 5.5 Riscos residuais e acompanhamento
| Risco | Situação | Onde acompanhar |
|---|---|---|
| O `PAPEL` fixo do cliente ainda existe no legado | os widgets novos dependem só do RLS; remoção no Lote 8 | Lote 8 |
| Tela de membros e convite por e-mail não existem | participantes só por função/SQL com `user_id` | Lote 8 |
| Arrastar com toque no iPhone (toque longo de 350 ms) não foi validado em aparelho real | alternativa por menu e setas existe e está testada | validação do dono no iPhone (pendência) |
| Remover um usuário que é proprietário de espaço é recusado pelo banco | por desenho; precisa mover ou arquivar antes | Lote 8 (transferência de propriedade) |
| Widgets dos módulos ainda não existem | só 4 de referência | Lote 2 |
| `public.rls_auto_enable()` executável por `anon` (achado pré-existente dos advisors) | não é do RAC nem foi alterado; vale conferir | acompanhamento de segurança |

## 6. Adendo do Lote 1: padrão visual e de UX

Origem: adendo do dono ao Lote 1 (27/11/2026): a aparência atual ainda se mostra aquém do padrão profissional desejado; qualidade visual passa a ser **critério de conclusão**. Auditoria, princípios, Brainstorm, Grill Me, antes e depois e validação medida: [20 · Auditoria visual e UX](20-auditoria-visual-e-ux.md).

- **N-36 · Edição por barra fixa** (só no modo personalizar) + controles contextuais por componente; descartados os botões sempre visíveis em cada cartão, o botão flutuante e o editor em tela cheia. 5 controles na barra; o resto no menu ⋯.
- **N-37 · Catálogo visual** em folha: cartões com ícone, nome, descrição, categoria, tamanho padrão e o motivo quando um tipo não pode entrar; busca e categorias em chips; seção de destino.
- **N-38 · Feedback de movimento:** fantasma do componente, indicador do destino, rótulo "n de 12 colunas · altura", toast de salvamento; alternativas por teclado (setas na alça, Shift para o tamanho) e por menu continuam.
- **N-39 · O Workspace usa só o Design System existente** (faixa azul, `rkBtn`, `rkSelo`, `rkEstado`, tokens, tema escuro); sem reconstrução visual geral e sem mexer nas telas antigas (N-12 mantida).
- **N-40 · Todo widget recebe a configuração normalizada** com os padrões (o layout não é alterado): configuração incompleta de outro aparelho ou de uma versão antiga não quebra o widget.
- **N-41 · Validação visual é teste:** `tests/workspace_visual.test.mjs` mede rolagem lateral, sobreposição, alvos de 44 px, barra fixa e contraste WCAG nos dois temas e nas três larguras; as capturas ficam em `docs/planejamento/img/`.
- **N-42 · Critério permanente de conclusão:** funcional + técnico + visual/UX, com seção específica no relatório do lote (regra em `CLAUDE.md`).
- **N-43 · Consolidação das telas antigas fica em backlog** priorizado (seção 8 do Documento 20), tela a tela, sem reformulação indiscriminada.

## 7. Lote 2 (27/11/2026): Minha Casa, Brainstorm, Grill Me e decisões

### 7.1 Como foram usados
Mesmo método do Lote 1 (seção 5.1): o skill interativo não entrevistou o dono, porque o briefing dispensou a rodada ("resolver as lacunas tecnicamente e registrar"). Brainstorm e Grill Me foram feitos por escrito, com evidência do código, dos Documentos 12 a 20 e do banco de produção (só leitura). Cada lacuna virou regra com teste (`tests/workspace_casa_*.test.mjs`).

### 7.2 Brainstorm: alternativas comparadas
| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| O que é a Minha Casa | (a) tela nova e fixa montada com cartões do Hoje; (b) o Workspace do Lote 1 com widgets dos módulos e modelos; (c) copiar o RAC Hoje inteiro para um cartão | **(b)**: um motor só, nada paralelo; o Hoje continua no menu e na barra como módulo completo |
| Hierarquia da página | grade solta × seções com título | **seções com título** (Meu dia, Saúde, Compras, ou as do usuário); o resumo do dia abre a página em largura total, depois pares de cartões |
| Primeira utilização | página padrão criada sozinha × tela vazia × boas-vindas com escolha | **boas-vindas com três jeitos** (Meu dia, Casa completa, Em branco); nada é criado sem a escolha; a página nasce "Minha Casa" sem perguntar o nome |
| Modo de edição | edição sempre ligada × modo "Personalizar" explícito | **modo Personalizar** (Lote 1, Documento 20): a vista normal não mostra alça, chip de tamanho nem barra |
| Seções | prompt do navegador para o nome × campo no próprio título | **campo no título** com foco automático; seção vazia não aparece na vista normal |
| Navegação | trocar o menu inteiro para 5 ambientes × campo `ambiente` no registro e Minha Casa como entrada | **campo `ambiente`** no registro único (mapa do Documento 13, 3.1); só a Minha Casa aparece; os outros nomes entram quando existirem |
| Barra do celular | substituir um atalho × acrescentar a Casa | **acrescentar a Casa na frente** (7 itens com o Menu, medidos em 390 px); nenhum atalho saiu; decisão a validar pelo dono no iPhone |
| Widgets do Hoje | os 4 blocos do Hoje inteiros × peças com utilidade própria | **Resumo do dia** e **Tarefas da casa** (mais Agenda: próximos, do Lote 1); não copiam a tela, não chamam IA, Gmail nem Garmin |
| Dados | tabela de cópia/cache × leitura pelas fontes e tabelas que os módulos já leem | **leitura direta**, sem tabela nova e sem migration; memória curta de 60 s só em Compras |

### 7.3 Grill Me: perguntas, respostas e onde está a prova
| Pergunta | Resposta (regra) | Prova |
|---|---|---|
| A página transmite espaço pessoal? | Faixa com nome da página, saudação e data; seções do usuário; sem aparência de painel administrativo; abas só quando há mais de uma página | capturas `lote2-*` (Documento 20, seção 10) |
| O usuário entende como personalizar? | Botão "Personalizar" sempre à vista na faixa; na primeira vez a boas-vindas explica; aviso "Toque em Personalizar para mudar o que quiser" | `workspace_casa_tela` |
| Widgets independentes? | Configuração é do item (id próprio), nunca da posição; o mesmo tipo pode entrar várias vezes | `workspace_casa_nucleo` ("independência das instâncias"), `workspace_casa_tela` (duplicar e configurar) |
| Sem dados? | Cada widget devolve estado vazio com texto próprio; nunca "undefined"/"NaN" | `workspace_casa_nucleo`, `workspace_casa_tela` ("estados") |
| Integração falha? | O erro fica no cartão com "Tentar de novo"; os outros seguem; tempo-limite de 15 s | `workspace_casa_tela` (compras fora, tarefas funcionando) |
| Informação redundante? | Cada tipo tem uma finalidade; o modelo não repete tipo; Agenda: próximos e Resumo do dia contam coisas diferentes (lista × contagens) | modelos em `WS_MODELOS` |
| Saúde fora do espaço autorizado? | `compartilhavel:false` e `exige.dono`: o motor recusa **antes de ler** (nenhuma consulta a `garmin_*`); a mensagem explica e oferece o espaço pessoal; o catálogo mostra o motivo; os modelos nem trazem o tipo; no banco, `garmin_dia` e `garmin_ativ` só respondem ao próprio dono (RLS `so o dono` + `mfa`, lida em produção em 27/11/2026) | `workspace_casa_tela` (PRIVACIDADE ×2), `workspace_casa_nucleo`, `espacos_sql` |
| Administrador de espaço vê saúde alheia? | Não: o widget lê com a sessão de quem vê; a RLS devolve só as linhas do próprio dono; papel de espaço não existe nas políticas das tabelas de saúde | leitura de `pg_policies` (garmin_dia, garmin_ativ, garmin_rotas) |
| Configuração entre aparelhos? | Layout no banco (`workspace_paginas`), concorrência otimista (Lote 1); só o recolher da seção e o rascunho ficam no aparelho | `workspace_tela` (conflito), `workspace_casa_tela` (recarregar) |
| Widget que deixa de existir? | Cartão "não existe mais nesta versão"; a configuração fica guardada | `workspace_casa_tela` |
| Poucos widgets? | Seção vazia some da vista; página vazia mostra convite e botão "Adicionar componentes"; uma página só não mostra abas | `workspace_casa_tela` |
| Telas pequenas? | 1 coluna, menu em vez de arrastar, chip de tamanho escondido, barra de 7 itens com alvos de 44 px | `workspace_casa_visual` |
| Modo de edição atrapalha a leitura? | O conteúdo segue inteiro e legível (opacidade 1); controles só no modo Personalizar | `workspace_casa_visual` |
| Excesso de controles? | Na vista: "Personalizar" e "⋯"; seletor de espaço só dentro de espaço compartilhado | `workspace_casa_visual` |
| Excluir seção apaga dado? | Remove só o layout; os componentes vão para a seção vizinha; dados dos módulos não são tocados | `workspace_nucleo`, `workspace_casa_tela` |

### 7.4 Decisões do Lote 2
- **D-L2-1 · A Minha Casa é a tela inicial do dono.** `rotaInicial()` passa de `rachoje` para `workspace` (id técnico mantido; título "Minha Casa"). O RAC Hoje segue no menu, na barra e pelo endereço. A Fernanda não muda (entra pelo Início/Mercado, sem Minha Casa até o Lote 8).
- **D-L2-1b · O RAC Hoje volta a ser a tela inicial do dono (05/12/2026, pedido do dono; reverte D-L2-1).** `rotaInicial()` do dono volta a `rachoje` (site 2026-12-05.6): abertura após o login, botão Início, logo e Voltar apontam para `#rachoje`. A Minha Casa (`#workspace`) segue no menu, no ambiente Casa e pelo endereço, sem mudança. A Fernanda não muda.
- **D-L2-2 · Sem migration.** Os widgets leem as fontes (`agenda`, `saude`) e as tabelas `compras` e `lista` com a sessão de quem vê; nenhuma tabela de cópia. A migration 070 do Lote 1 basta.
- **D-L2-3 · Dez widgets em `js/widgets-modulos.js`** (Documento 14, "Minha Casa"). Saúde e Hoje são privados; Compras é dado da casa.
- **D-L2-4 · Ambientes.** `RAC_AMBIENTES` e o campo `ambiente` em toda rota (testado); só a Minha Casa aparece como ambiente pronto.
- **D-L2-5 · Barra do celular:** Casa acrescentada na frente (7 itens); aguarda validação do dono no iPhone.
- **D-L2-6 · Migration 058 reconciliada** (seção 8 do Documento 14, "Migration 058").
- **D-L2-7 · "Atividades recentes" da Saúde incluem caminhada**, como o RAC Hoje (decisão do dono de 23/11/2026: a caminhada não conta como *treino*, mas aparece nas atividades); o que `NUCLEO.TREINO_OCULTOS` esconde no Hoje fica fora também aqui.

## 8. Lote 3 (27/11/2026): Timeline e Busca global, Brainstorm, Grill Me e decisões

### 8.1 Como foram usados
O skill de Grill Me é interativo (rodadas de perguntas com resposta recomendada, árvore de decisões). O briefing do Lote 3 pediu para **não interromper** o trabalho por perguntas que a arquitetura e as evidências já respondem; por isso o método foi aplicado por escrito: árvore de decisões, uma pergunta por ramo, resposta recomendada e **prova** (código, banco de produção em leitura, teste). Nenhuma decisão de produto aprovada foi reaberta (sem tabela de eventos, provedores por módulo, RLS como autoridade). Limitação registrada: o proprietário não foi entrevistado; as escolhas de interface abaixo são propostas dele a validar no iPhone e no computador.

### 8.2 Brainstorm: alternativas comparadas
| Tema | Alternativas | Escolha e motivo |
|---|---|---|
| Fonte dos eventos | (a) tabela central de eventos; (b) view/RPC `security_invoker` unindo as tabelas; (c) composição no navegador por provedores | **(c)** (decisão N-07 mantida): sem cópia e sem migration; (b) fica como evolução só com medição que a exija (seção 10 do Documento 15) |
| Paginação | offset × keyset único × cursor por provedor | **cursor por provedor** `{quando, vistos}`: nada se perde nem se repete com gravações novas ou empates; offset repetiria ou perderia eventos |
| Unificar com a Agenda | segunda lista de eventos futuros × reaproveitar `agendaItens` | **reaproveitar**: o provedor `agenda` lê a fonte existente; o futuro vem de `lerProximos` e aparece à parte, marcado |
| Lembretes × Agenda | os dois contam o lembrete × um só dono | **provedor `lembretes` é o dono**; a Agenda deixa de fora os itens de lembrete (id único) |
| Deduplicação | por título/valor × por vínculo existente | **por vínculo** (`notas_fiscais_vinculos`): a nota fiscal (prioridade 1) é absorvida pelo pedido/nota do Mercado (prioridade 2) presente na lista; resolvido na lista acumulada, também entre páginas |
| Busca | índice no navegador × `tsvector` global × consulta aos provedores | **consulta aos provedores** com a sessão da pessoa; texto sem acento por **regex do Postgres** (`imatch`), sem extensão nem índice novo |
| Busca antiga | descartar × migrar | **migrar sem perder**: o conteúdo de memória (MBA, aniversários, projetos, guardados, vagas, notícias) segue pelo índice antigo (`buscaMontar` com `semBanco`), exposto como provedores |
| Interface | cartões iguais × linha do tempo com marcadores e agrupamento | **linha do tempo** (hora, marcador por categoria, resumo, origem) agrupada por dia/semana/mês/categoria/pessoa; busca agrupada por origem |
| Celular | barra nova × ícone de busca no cabeçalho + tela de pesquisa | **ícone no cabeçalho** (só dono) que abre `#busca` com o campo em foco; a barra inferior **não mudou** |
| Escala | cache global × leitura por página | **leitura por página** (40 eventos por provedor no máximo), sem cache entre usuários |

### 8.3 Grill Me: perguntas, respostas e onde está a prova
| Pergunta | Resposta (regra) | Prova |
|---|---|---|
| Um provedor lento bloqueia a Timeline? | Não: tempo-limite de 8 s por provedor (6 s na busca); o lento entra em `falhas` e os outros entregam | `timeline_prov` ("FALHA ou DEMORA"), `timeline_tela` (parcial) |
| Um erro esconde os outros? | Não: aviso com o nome de cada fonte ("sem acesso", "demorou demais", "sem conexão"), sem o texto do banco; "Tentar de novo" relê só as que falharam | idem |
| Como impedir duplicados? | Ids determinísticos; ids repetidos viram um; vínculo existente absorve a nota fiscal; o cursor não reentrega | `timeline_nucleo` (keyset, dedup), `timeline_prov` |
| IDs estáveis? | `<provedor>:<tabela>:<chave>[:<parte>]`; editar não muda; Agenda usa id do item ou tipo+data+título normalizado, nunca a posição | `timeline_prov` ("ids estáveis") |
| Datas sem fuso? | `quando` sempre ISO com `-03:00`; só-data vira dia inteiro 00:00; `timestamp` sem fuso (Garmin) é hora local; `timestamptz` converte para Brasília | `timeline_nucleo` (fuso, virada de dia), `timeline_prov` (23:30) |
| Resultado privado em espaço compartilhado? | Provedor privado nunca roda quando o espaço é compartilhado, nem se a chamada o pedir por nome; o widget usa o espaço da página | `timeline_prov`, `timeline_tela` (nenhuma consulta a garmin/inbox/newsletter) |
| Registro removido? | Sai da próxima leitura; a mensagem "Registro removido ou sem acesso" é para referências guardadas (Captura, Lote 4); nada a mais é gravado | `timeline_prov` |
| Registro alterado? | Leitura ao vivo: a edição aparece na próxima abertura; `versaoFonte` acompanha o evento | `timeline_prov` |
| O cursor perde eventos? | Não: `{quando, vistos}`; gravação nova mais nova que o cursor não desloca nem repete as páginas seguintes; filtro que descarta tudo ainda avança | `timeline_nucleo` (limites 1 a 200 e gravação no meio), `timeline_prov` (270 eventos) |
| Repetição entre páginas? | A tela junta a lista acumulada e deduplica de novo; nenhum id repete na tela | `timeline_tela` (130 eventos) |
| Acentos e termo parcial? | Termos sem acento, 2 letras ou mais; a regex do banco trata cada letra como classe acentuada; caracteres especiais escapados | `timeline_nucleo` (inclusive no Postgres real, PGlite), `timeline_prov` |
| A busca revela a existência de um registro privado? | Não: cada provedor consulta com a sessão; sem acesso, o banco devolve zero linhas e o provedor privado nem roda para quem não é o dono; "sem acesso" não é listado | `timeline_prov` (dois usuários, de fora, membro removido) |
| Resultados sem confundir origens? | Grupo por origem com contagem, marcador por categoria, espaço e data em cada linha, filtro por origem e por espaço | `timeline_tela`, capturas |
| Muitos módulos sem carregar tudo? | Módulos por demanda (`MOD_DEPS`): cada provedor é um arquivo leve; leitura por página com limite por provedor | `timeline_prov` (10 mil registros: 94 linhas na primeira página) |
| Alguns provedores indisponíveis? | A página continua útil com o resto e diz quem faltou | `timeline_tela` |
| Falha de sessão/MFA? | Erro de acesso vira "sem acesso", sem conteúdo | `timeline_prov` |

### 8.4 Decisões do Lote 3
- **D-L3-1 · Sem tabela e sem migration.** Plano medido em produção (seção 3 do Documento 15, "Estado de implementação (Lote 3)"): índices existentes cobrem os acessos; nenhuma necessidade demonstrada.
- **D-L3-2 · Contrato de provedor** (`provRegistrar`): `lerJanela`, `lerProximos`, `buscar`; o orquestrador impõe espaço e origem, valida o evento e aplica a privacidade.
- **D-L3-3 · Cursor `{quando, vistos}` por provedor**; eventos no mesmo instante podem trocar de ordem entre páginas, nunca somem nem repetem.
- **D-L3-4 · Timeline e Busca só do dono.** A casa (Fernanda) segue com a busca de antes; as rotas novas não são liberadas a ela.
- **D-L3-5 · Bug antigo corrigido:** o campo da busca lateral e a `<section>` `#busca` tinham o mesmo `id`; o roteador escondia/mostrava o campo e a página nunca aparecia. O campo virou `#buscalateral`.
- **D-L3-6 · Barra inferior intacta** (decisão do dono mantida): a Timeline entra no menu lateral (área Hoje); a busca no celular é um ícone no cabeçalho.
- **D-L3-7 · Cabeçalho do celular do dono:** o ícone de busca ocupa o lugar do botão Início (a barra inferior já traz a Casa, que leva ao mesmo lugar); no celular estreito o cabeçalho ficou compacto para o título caber inteiro (testes `navegador.test.mjs` ajustados: Voltar, ↻ e busca lado a lado). A casa (Fernanda) não muda: não tem a barra nem o Início.
- **D-L3-8 · A Saúde só é lida pela fonte única** (`js/fonte-saude.js`): ganhou o limite superior `ateAtiv` (cursor) e o filtro de texto `buscaAtiv` (a busca filtra no banco, sem trazer 1000 treinos); o teste de leitores continua valendo.
- **Risco residual:** a regex `imatch` não usa índice (varredura por tabela); aceitável nos volumes atuais (menos de 1000 linhas por tabela) e com limite por provedor; a evolução, se a medição exigir, é `unaccent` + índice trigram (migration aditiva) ou view `security_invoker`.

## 9. Lote 4 (28/11/2026): Captura universal, Caixa de entrada e Biblioteca básica, Brainstorm, Grill Me e decisões

### 9.1 Como foram usados
Como no Lote 3, o briefing pediu não interromper o trabalho com perguntas que a documentação já responde. Brainstorm e Grill Me foram aplicados sobre o código real (não só sobre os documentos) e **nenhuma dúvida dependia do dono**: tudo o que segue ficou decidido e registrado.

### 9.2 Conflitos entre documentação e código encontrados
| Achado | Resolução |
|---|---|
| A rota `#captura` já existe como **atalho do iPhone** (manifesto) e abre a folha | Mantida. A Caixa de entrada é `#caixa` |
| O botão `+` sumia onde a tela não tinha ação (decisão do Lote 3 da reestruturação visual) | **Muda de propósito**: o dono tem Captura universal em qualquer tela (Documento 15: "a um toque em qualquer ambiente"); a lista de atalhos por tela continua como era |
| `executarOp` só fazia `insert`/`update`/`delete`; erro que não era de rede **descartava** a operação | Estendida a mesma fila: `upsert` idempotente, arquivos do aparelho e retenção de operações `reter` (só a Captura e a Biblioteca usam) |
| O share target só aceita texto e link (GET) | Mantido; arquivo pelo sistema fica fora (ver N-48) |
| `pessoal.salvos` e `biblioteca_itens` seriam duas listas de links | A Biblioteca **lê** os antigos sem copiar; migração com prévia depois |

### 9.3 Decisões (N-44 a N-50)
| # | Decisão | Motivo |
|---|---|---|
| N-44 | Captura em `captura_itens`, privada do autor (RLS por `criado_por`), id gerado no aparelho; Biblioteca em `biblioteca_itens`, por espaço | Privacidade antes do envio; idempotência sem segunda fila |
| N-45 | **Uma fila só**: `bancoOuFila` ganhou `upsert`, `arquivos` e `reter`; blobs offline em IndexedDB | O pedido proíbe segunda fila; erro de regra não pode destruir a captura |
| N-46 | Classificação determinística que só sugere; a primeira regra vence e as demais viram alternativas; sem OCR | Previsível, testável em português, sem custo nem risco de privacidade |
| N-47 | Confirmar usa a gravação que o módulo já tem; Biblioteca usa o **mesmo id** da captura (um item por captura); Desfazer remove só o que foi criado; o item mantém o texto original enquanto está `classificado` (recibo para desfazer) | Movimento, não cópia; reenviar não duplica |
| N-48 | Share Target segue em GET; arquivo vindo do sistema fica fora | POST exigiria o service worker interceptar a página e poderia quebrar o compartilhamento de texto que funciona; o iOS não suporta |
| N-49 | Um anexo por captura na interface (o banco aceita até 10) | A Biblioteca guarda uma referência por captura |
| N-50 | Bucket `captura` próprio (política por espaço e autor, `mfa` próprio) em vez de reaproveitar `familia` | `familia` é pasta por dono da casa; o novo modelo é por espaço e por autor |

### 9.4 Grill Me: perguntas, respostas e prova
| Pergunta | Resposta | Prova |
|---|---|---|
| O mesmo item enviado duas vezes (offline + reenvio) duplica? | Não: `upsert` ignora repetido; a Biblioteca tem índice único por captura | `captura_tela` (reenvio), `captura_sql` |
| Um erro de regra do banco apaga o que a pessoa escreveu? | Não: a operação fica na fila com o motivo, para em 3 tentativas e a Caixa oferece tentar de novo | `captura_tela` ("ERRO que repetir não resolve") |
| O dono do espaço compartilhado lê a captura de outra pessoa? | Não, nem ele | `captura_sql` (privada do autor) |
| Uma referência da Biblioteca abre arquivo de outro espaço? | Não: `bib_ref_valida` e a política de Storage conferem o espaço do caminho | `captura_sql` |
| Apagar da Biblioteca apaga o arquivo? | Não; e arquivo apontado por item não se apaga no cofre | `captura_sql`, `captura_tela` |
| Foto grande no iPhone? | `encolher()` (2000 px, JPEG) antes de guardar; limite de 50 MB e formatos conferidos antes | `captura_nucleo`, `captura_tela` |
| A Fernanda perde alguma coisa? | Não: a folha dela é a de antes (sem campo de captura) e o formulário do compartilhar continua | `captura_tela`, `captura_contextual` |

## 10. Lote 5 (28/11/2026): RAC Intelligence (organização, percepção e IA opcional), Brainstorm, Grill Me e decisões

### 10.1 Como foram usados
Como nos lotes anteriores, o briefing pediu não repetir perguntas já respondidas. Brainstorm e Grill Me foram aplicados sobre o código real (provedores, fontes, `sinais`, `rac-ia`, Caixa) e **nenhuma dúvida dependia do dono**. Duas coisas ficaram fora por **impedimento real e por regra do briefing**, não por decisão técnica: o Supabase MCP não conectou nesta sessão (nada de banco ou função pôde ser aplicado) e liberar uma ação de IA em REAL exige autorização do dono (proposta `072`, não aplicada).

### 10.2 O que já existia, o que era parcial e o que foi criado
| Camada | Já existia | Parcial | Criado no Lote 5 |
|---|---|---|---|
| Nível 1 (organização) | `cpClassificar` (Caixa), régua `NUCLEO.pri*`, `mk*`, `sauClassificar`, dedupe da Timeline | espalhado, sem contrato comum | **reuso**: a classificação da Caixa vira o resumo de sugestões do sinal; `priId` e `priQuando` dão id e texto do prazo |
| Nível 2 (percepção) | tabela `sinais` (067, só Monitor), vigia `monitor-alerta`, detecções soltas em `NUCLEO.hoje*` e `saudeInsights` | formato comum só no servidor | `NUCLEO.sg*` (formato único, 6 regras puras, prioridade, limites, preferências, hipóteses) e `js/sinais.js` (coletor e página `#sinais`) |
| Nível 3 (IA) | `rac-ia`, orçamento, `ia_uso`, `saude.resumo` como molde | `hoje.analise` com pacote de fatos | ação `sinais.explicar` (só REAL, só dono, pacote mínimo) |
| Apresentação | widgets, `rkSelo`, `rkAlerta`, kit | — | widget `sinais.abertos` e página `#sinais` |

### 10.3 Conflitos entre documentação e código
| Achado | Resolução |
|---|---|
| Documento 17 (3.3) pede `espaco_id` e `visivel_para` em `sinais` | **Adiado de propósito**: enquanto os sinais são só do dono (a casa continua como está, N-13), não há sinal de espaço a filtrar; a coluna entra com o primeiro sinal de espaço compartilhado (Lote 8) |
| Documento 04 prevê "Etapa A no navegador" e "Etapa B no servidor" | O Lote 5 entrega a **Etapa A**; a B (rotina, push consolidado) depende de função e banco e fica como pendência |
| A tabela `sinais` não tem preferências nem adiar | Preferências e adiar ficam em `PESSOAL["sinais-prefs"]` (uma chave), sem migration |
| Documento 17 lista `captura.sugerir` e `espaco.resumo` | `captura.sugerir`: a Caixa já classifica por regras, sem ganho comprovado para IA. `espaco.resumo`: depende de sinais por espaço (Lote 8). Ficam fora |

### 10.4 Decisões (N-51 a N-58)
| # | Decisão | Motivo |
|---|---|---|
| N-51 | Percepção **no navegador**, sobre fontes e provedores existentes, com a sessão de quem vê; **nenhuma tabela, fila, migration ou Edge Function nova**. A tabela `sinais` segue do Monitor e é lida como fonte (`monitor.processo`) | Isolamento por construção (o RLS decide o que existe para a pessoa), nenhuma cópia de dado de negócio, custo zero |
| N-52 | Catálogo v1 de 9 tipos (Agenda, documentos e veículos, Caixa, Monitor, gasto do mês, sono curto, batimentos, carga de treino, relógio parado). **Saúde e finanças vêm desligados** (Documento 04, seção 7) e um tipo desligado **nem lê a fonte** | Privacidade e economia de leitura; o dono escolhe o que observar |
| N-53 | Sinal = regra + versão + fonte + período + números. Quatro categorias nunca misturadas: fato, sinal, hipótese e sugestão. Hipótese só de **pares enumerados** em `SG_RELACOES` (nunca inferida) e sempre com "pode haver relação" | Falso positivo e causalidade inventada são o maior risco de uma inteligência |
| N-54 | Dispensar, adiar e ligar tipos em `PESSOAL["sinais-prefs"]`. Sinal dispensado volta **só se o marco mudar** (a severidade sempre conta); adiar até 60 dias; no máximo 7 sinais e 3 por área; 200 estados | Sem ruído e sem alerta repetido |
| N-55 | IA `sinais.explicar` (Haiku, só dono, **só REAL, sem demonstração**), a pedido e **com confirmação**; o pacote tem só tipo, área, severidade e números (nunca título, texto da pessoa, data ou link); o servidor descarta número fora dos fatos, id inventado e link; a resposta **só aparece na tela** (não é guardada, sem P2) e nunca executa nada | Menor exposição possível; a IA explica, a regra calcula |
| N-56 | A Caixa recebe **sugestão só por clique** ("Guardar na Caixa" cria um item pendente de tarefa, origem `widget`), nunca encaminha, nunca com dado de saúde, e o sinal é dispensado depois | Cumpre "a Caixa pode receber sugestões, não encaminhar sozinha" |
| N-57 | A ação **não é liberada** em produção: a proposta `072` fica em `supabase/propostas/` (não aplicada). Sem ela, o botão avisa "IA indisponível" e todo o resto funciona igual | Briefing: não liberar REAL, não mexer em orçamento, sem chamada paga de teste |
| N-58 | **Sem push e sem notificação nova** neste lote | Exige Edge Function e banco (Etapa B); o limite de 3 push por dia segue como regra para quando vier |

### 10.5 Grill Me: perguntas, respostas e prova
| Pergunta | Resposta | Prova |
|---|---|---|
| Um sinal de saúde pode ser lido por quem não deve? | A página e o widget são do dono (`exige.dono`, `compartilhavel:false`); o motor recusa em espaço compartilhado; saúde só é lida se ligada; a Fernanda nem abre a rota | `intelligence_tela` (Fernanda, widget), `intelligence_nucleo` |
| Dados de um espaço vazam para outro por correlação? | Não há leitura entre espaços: tudo vem da sessão da pessoa (RLS) e a correlação é só entre tipos conhecidos, dentro do mesmo conjunto visível | `intelligence_nucleo` (hipóteses), revisão do coletor |
| O que a IA recebe? | `<fato id tipo area severidade>` com números; nunca título nem texto | `intelligence_nucleo` (pacote), `intelligence_tela` (corpo enviado) |
| A IA pode mandar executar algo? | Não: campos extras são descartados e a página só mostra texto | `intelligence_ia` |
| E se a IA cair ou responder DEMO? | Aviso, sinais intactos, nada cobrado quando falha antes de enviar; DEMO nunca vira interpretação | `intelligence_tela` |
| Gasto "anormal" em começo de mês? | Só a partir do dia 8, base de R$ 200 e diferença de R$ 200 | `intelligence_nucleo` |
| O mesmo aviso todo dia? | Id estável, dispensar até piorar, adiar com data, limite de 7 | `intelligence_nucleo` |
| Uma fonte lenta trava a página? | Tempo-limite de 9 s por fonte e falha isolada com aviso | `intelligence_tela` |

## 11. Lote 5.1 (28/11/2026): validação com dados reais e preparação da IA dos sinais

### 11.1 Como foi validado
O agente não tem a sessão autenticada do app. A validação usou o conector do Supabase **somente para leitura**: cada regra foi conferida contra os registros reais de produção (agenda, registros, candidaturas, Caixa, `sinais` do Monitor, Garmin e compras), com títulos substituídos por hash, e nada de valor pessoal foi gravado em log, teste ou documento (os testes usam números fictícios de mesmo formato). O que só se vê no app logado (a página e o widget com seus dados) não foi observado pelo agente.

### 11.2 Resultado por tipo
| Tipo | Dado real encontrado | Resultado |
|---|---|---|
| Agenda: prazo chegando | nenhum lembrete aberto; 7 candidaturas em "candidatei", todas já "sem retorno" (excluídas por desenho); backup de 2 dias | **sem sinal, correto**; achado: id e severidade de prazo calculado (abaixo) |
| Documentos e veículos | seguro com vigência a mais de 60 dias; garantia de bateria já vencida e fora da regra; revisões sem "próxima" no registro mais novo | **sem sinal, correto** (a Agenda só considera o registro mais novo de cada tipo) |
| Caixa | 0 pendentes | **sem dados suficientes** (só testes sintéticos) |
| Monitor | 6 incidentes, todos fechados | **sem dados suficientes** para abertos |
| Finanças | mês corrente acima do mesmo trecho do mês anterior, entre 25% e 50%, base e diferença acima dos mínimos, sem valor nulo | **correto e útil** (informativo); cálculo idêntico ao do widget de gasto |
| Saúde: sono, batimentos, carga, relógio | 329 dias de relógio; último dia = hoje; números dentro do normal | **sem sinal, correto** (conferido por conta manual independente da regra) |
O dono já tinha ligado saúde e finanças em Ajustes (preferência gravada em `sinais-prefs`, sem dispensados nem adiados); o padrão do código continua desligado e nada foi ligado pelo agente.

### 11.3 Problemas e decisões
| # | Achado | Classe | Decisão |
|---|---|---|---|
| N-59 | Prazo **calculado** sem id próprio (aviso de backup) leva a data no id: "vence hoje" todo dia, então o sinal dispensado ou adiado **voltava no dia seguinte** | incorreto | O id desses itens usa tipo e título, sem data. Teste de dispensar e adiar atravessando dias |
| N-60 | Atraso de prazo calculado (follow-up de candidatura) aparecia como "urgente" | correto, mas exagerado | Prazo calculado nunca passa de "atenção"; prazo de verdade atrasado segue "urgente" |
| N-61 | A trava `ia_config_sinais_so_dono` da 072 cobria só `acoes_reais_casa` | permissão | Passa a cobrir também `acoes_casa`; provado em PGlite |
| N-62 | A ativação ficou **dividida em 5 passos com conferência**, a IA continua desligada e a decisão de ligar é do dono | controle | Procedimento e reversão em `docs/rac-intelligence.md`; reversão em `072_reversao_ia_sinais_explicar.sql` |
Observação sem mudança (sem evidência real): itens de aula e aniversário também usam o texto "vence"; fica como possível ajuste de apresentação se virarem ruído.

## 12. Lote 6 (28/11/2026): Mapa e Lugares, decisões

Auditoria antes de implementar (fatos): `garmin_rotas` 1000 linhas (até 150 pontos, só do dono); `mercados` 10 linhas sem coordenada; `PESSOAL.saudeLugares` com 6 marcações válidas (todas com mercado de mesmo nome) e 5 entradas de cache de endereço (todas falhas); a Saúde guarda tudo em `pessoal` e desenha com Leaflet em `js/saude.js` (reaproveitado, sem segundo mapa); `lug*` do núcleo já cobria notas, mercados, sugestão pelo GPS e passeios (mantidos). Decisões:

| # | Decisão | Motivo |
|---|---|---|
| N-63 | A migração põe cada marcação no **espaço pessoal** do dono, não na Casa | Preserva a regra "só do dono" do cartão da Saúde (a Fernanda não ganha acesso a coordenadas); mover para a Casa é decisão futura do dono |
| N-64 | **Casa e trabalho:** na tabela só o **autor** lê, altera e apaga (nem o proprietário do espaço, nem editor, administrador ou leitor); os demais veem só o **centro da célula de 0,01°** pela função `lug_publicos`, sempre sem endereço. As colunas `lat_borrada/lon_borrada` são **geradas** pelo banco e `NUCLEO.lugBorrar` faz a mesma conta (um teste compara as duas) | A proteção precisa existir no servidor, não só na tela; uma conta só, testável |
| N-65 | O widget `mapa.percursos` é **privado** (`compartilhavel:false`, só dono), lê só pela `lug_publicos` e **corta o começo e o fim dos percursos a até 900 m** dos centros borrados | Um percurso que sai e volta de casa revelaria a casa mesmo com o ponto borrado |
| N-66 | Geocodificação **sob demanda** com **cache persistente de resultado e de falha** em `lugares_geocache` (falha vale 30 dias; "Tentar de novo" ignora), 1,1 s entre consultas ao Nominatim, mínimo de 5 caracteres, só o texto digitado sai; o resultado é só sugestão até **Salvar** | Política do Nominatim e privacidade (N-22); falha repetida não repete consulta |
| N-67 | **Transição da Saúde:** o cartão Lugares continua lendo e gravando `PESSOAL.saudeLugares` (a tabela `pessoal` não é alterada); marcações novas dele entram no Mapa por **Importar** (manual); edições do Mapa não voltam para a Saúde. A consolidação é lote próprio | Preservar o comportamento e permitir reverter sem perda |
| N-68 | Camada **Viagens** só reservada no registro de camadas (chip desligado e explicado); nada é inferido de treinos ou compras | Viagens são do Lote 7 |
| N-69 | Estabelecimento no mapa = mercado com **lugar confirmado**; lugar de tipo casa ou trabalho nunca vira estabelecimento; marcar grava só `lugares` e `mercados.lugar_id` | Marcar não pode alterar compra nem nota |
| N-70 | Busca global acha lugares **por nome** (privado, sem coordenada) e nunca casa ou trabalho | Nome basta para abrir o Mapa; nada sensível no índice |


## 13. Encerramento dos antigos Lotes 7 e 8 (01/12/2026)

Decisão expressa do proprietário: os Lotes 7 (Meus Projetos e Descobrir) e 8 (Consolidação da experiência familiar) estão **encerrados definitivamente, sem implementação**, e foram retirados do roadmap vigente por não serem necessários. Não são pendências, dependências ou próximos passos. A arquitetura executável vigente termina no Lote 6 (Mapa). Preservar o modelo atual de dados, permissões, `PAPEL` legado e a experiência da Fernanda; não iniciar migração estrutural, novas telas, tabelas ou rotas desses escopos. A proposta só pode ser reaberta por nova decisão explícita do proprietário. Este registro substitui as referências anteriores a Lotes 7/8 como etapas futuras; o histórico da proposta permanece para rastreabilidade.

## 14. Modernização do harness do agente (09/12/2026)

Decisão do proprietário, a partir da auditoria do harness segundo o artigo da Anthropic "Unhobbling agent harnesses" (instruções que limitam um modelo capaz: rituais de verificação, revisão redundante, processo fixo, ferramentas estreitas ou sobrepostas, delegação obrigatória, ênfase exagerada).

| Achado | Decisão | Motivo |
|---|---|---|
| Autonomia repetida em três lugares do `CLAUDE.md`, com trechos datados ("qualquer 'nunca' antigo está revogado") | uma seção só, sem datas | uma fonte; menos contexto; sem leitura de qual texto vale |
| "Antes de qualquer trabalho", relatório com "RAC Knowledge: registrado", cadência feito/em andamento/bloqueado/próximo | retirados; o protocolo do RAC Knowledge fica em "Contexto sob demanda" e o fim do lote num critério objetivo ("Um lote está concluído quando") | ritual de verificação e de relatório que não muda o resultado |
| Brainstorm e Grill Me obrigatórios, com linha no relatório | viram "Antes de codificar": reaproveitar, a opção mais simples, os casos que quebram no RAC | o pensamento útil fica; a cerimônia sai |
| `superpowers` (hook de início "use skill antes de qualquer resposta"; `brainstorming` com portão de aprovação; skills repetidas) | desligado no projeto (`enabledPlugins`) | contradiz a autonomia e repete ferramentas que ficam (mattpocock e nativas) |
| `rac-otimizado` global mandando usar `superpowers:brainstorming` e `grilling` e delegar toda busca ampla | versionada e enxuta, sem hook de início | sem portão; delegação só quando ajuda |
| ≈ 130 permissões granulares ao lado de `Bash`, `Edit`, `Write` | 7 permissões amplas, `deny` e `ask` vazios | as granulares eram redundantes e enganavam quem lia |
| `.mcp.json` com Supabase limitado, que não carregava na nuvem | retirado; vale o conector completo do claude.ai | uma ferramenta completa em vez de duas sobrepostas |
| Hooks do `impeccable` | mantidos | medidos: 8 a 48 ms, silenciosos sem achado novo, ao parar só os arquivos de interface tocados; não é auditoria completa a cada edição |
| Skills `rac-publicar`, `rac-sql-novo`, `rac-acao-ia` citadas e inexistentes | menções trocadas pelos registros `procedimento/*` | referência quebrada leva a decisão errada |

Mantido sem mudança: segurança do repositório público, regras de IA do produto, política de testes proporcional ao risco, CI verde antes do merge, conferência por leitura do que vai a produção, histórico diário e RAC Knowledge.

## 15. RAC Mobile · Lote 4: rascunho de formulário neste aparelho (11/12/2026)

| Questão | Decisão | Motivo |
|---|---|---|
| Onde guardar o rascunho de um formulário com fotos (Abastecimento, Central Fiscal, Memórias, Captura) | **Só neste aparelho:** texto em localStorage (`rac-rasc:<pessoa>:<formulário>`) e fotos em IndexedDB (`rac-rascunho`), por pessoa; vence em 7 dias; apagado ao sair da conta | A perda acontece neste aparelho, quando o iPhone recarrega o app com a câmera aberta. Uma tabela de rascunhos exigiria RLS, trava mfa, backup e limpeza, e levaria dado não confirmado ao banco |
| Quando guardar | No toque que vai abrir a câmera ou a galeria (`pointerdown`/`click`), a cada digitação (400 ms) e quando o app sai da frente | O recarregamento pode vir antes de qualquer outro evento |
| Quando apagar | Só com o Salvar confirmado pelo banco, Cancelar ou Descartar da pessoa (Central Fiscal: quando toda nota lida foi decidida) | "Não limpar o formulário antes da confirmação de salvamento" |
| Duplicidade | O id do lançamento vai no rascunho; o repetido atualiza o mesmo registro e completa as fotos | Repetir nunca cria registro nem anexo em dobro |
| IA | A recuperação nunca dispara leitura por IA; a pessoa toca em "Ler" | Regra do produto: nada de repetição paga automática |

Detalhe em `docs/rac-mobile.md` (Lote 4); motor em `js/rascunho.js`, regras puras em `nucleo.js` (`rasc*`).

## 16. Assistente pessoal · Entrega 1: resumos e captura por voz na função `garmin` (11/12/2026)
- **Os resumos moram na função `garmin`, rotina `resumo`, e não numa função nova:** ela já tem o push (VAPID), a agenda do servidor, o "acabando", a chuva e a semana; uma função nova repetiria tudo (segundo sistema de notificações, proibido pelo pedido). As regras ficam puras em `resumos.ts`, testadas por import.
- **Um job de hora em hora (`rac-resumos`, minuto 20) e a hora escolhida na preferência:** hora configurável sem mexer no cron; minuto 20 para a rotina das 6h ter gravado a Garmin. Tolerância de 2 h recupera uma hora perdida; marca diária em `pessoal.resumosEnviados` impede repetição.
- **O push da manhã saiu da rotina das 6h:** um só aviso de manhã; a rotina continua com Garmin, alertas de preço e backup.
- **Captura pelo atalho por função SQL estreita** (`cap_atalho_criar`, SECURITY DEFINER, só `service_role`) em vez de dar ao `service_role` acesso a `captura_itens` e `espacos`: a função só grava texto pendente no espaço pessoal de quem tem a chave.
- **Fernanda fica para depois:** não tem a tela de Sistema; ativar push e o conteúdo dela são decisão do dono (Documento 26, seção 3).

## 17. Assistente pessoal · Entrega 3: IA dos Sinais com teto por módulo (11/12/2026)
- **O teto de US$ 5/mês dos Sinais mora no banco (`ia_reservar`, migration 087), não no site nem só na `rac-ia`:** é o mesmo lugar que já trava o teto global, sob a mesma trava por dono (advisory lock), então duas chamadas ao mesmo tempo não passam juntas. Coluna nova `ia_config.limites_modulo_usd` (jsonb, por módulo; ausente = só o teto global; valor que não é número recusa). A `rac-ia` não precisou de nova versão: o `p_modulo` já vem da definição da ação.
- **Tendências de vários meses como regras puras** (`sgRegraTendMercado`, `sgRegraTendSaude`), desligadas por padrão como saúde e finanças; a IA só redige sobre os números (o pacote continua sem título nem texto). "Recorrentes" fica para depois: depende de identificar contas e assinaturas, que é a Central Financeira (adiada).
- **Cache de 7 dias no aparelho** (localStorage por usuário, chave = hash do pacote de fatos): o mesmo pacote não é pago de novo; "Explicar de novo" é escolha explícita e cobra.
- **Automática semanal no site, com a página aberta** (sem cron): desligada por padrão (`sinais-prefs.iaAuto`), marca local gravada antes de chamar, servidor sem chamada dos Sinais nos últimos 7 dias (qualquer origem) e, sem conseguir contar, não chama; nunca repete depois de erro. Mesmo padrão já aprovado no RAC Hoje.

## 18. Assistente pessoal · Entrega 5: Fernanda nos avisos, arquivos pelo Atalhos e e-mail para a Caixa (12/12/2026)
- **Preferência dos resumos da Fernanda na linha do dono (`pessoal.resumos-casa`), não numa tabela nova nem na linha dela:** é o padrão já aprovado das preferências da casa (política "casa compartilha", 057/064), a função lê tudo da linha do dono num lugar só e a Fernanda não ganha acesso a nenhuma outra chave. A marca de envio (`resumosEnviados-casa`) fica fora da política: só o `service_role` grava. Uma preferência para a casa toda (não por membro), porque hoje a casa tem um membro.
- **O que é "da casa" é marcado na origem (`Evento.casa`, só nos registros da família), e o resumo da casa é filtrado por lista de permissão:** tudo o que não está marcado fica de fora por padrão (MBA, lembretes, candidaturas, aniversários, Caixa, Sinais, saúde, valores), conforme o escopo aprovado pelo dono (Doc 26, seção 3, item 3).
- **Arquivos do atalho pela função `garmin` com a chave do atalho, gravados pelo `service_role` no bucket privado e registrados por função estreita (`cap_atalho_arquivo`):** o iOS não oferece Web Share Target ao site; reusar a chave e a função existentes evita novo segredo e nova função. A regra do caminho (`<espaço>/<autor>/<id>/`) é a mesma do site, conferida no banco.
- **E-mail para a Caixa como referência, sem copiar o corpo:** regra de não duplicar dados; o caminho de volta abre a mensagem no Inbox. O encaminhamento automático por regra fica para um lote do Inbox (risco no `rac-inbox`).

## 19. Finanças · Contas da casa (12/12/2026)
- **Pedido do dono:** "pode seguir com a tela de Finanças" (12/12/2026), depois da recomendação "contas recorrentes e alertas de vencimento". Supera a decisão de 05/12/2026 "não se cria tela Finanças" (a composição do protótipo continua na Central de Compras).
- **Só despesas registradas, sem saldo nem entradas:** respeita a decisão do dono de 11/12/2026 (Doc 26, seção 3: Central Financeira com salário, cartões e bancos adiada).
- **Dados na chave `contas` da `pessoal`, não em tabelas novas:** é pouco dado e só do dono; a `pessoal` já tem RLS, trava "mfa", backup, cópia no aparelho e conflito entre aparelhos, como os boletos do MBA. As tabelas `contas`/`contas_lancamentos` do Doc 08 ficam para quando houver anexos (fatura e comprovante) ou consumo.
- **Avisos pela Agenda, não por um motor novo:** `NUCLEO.ctAgenda` entra em `agendaItens`, que já alimenta RAC Hoje e Sinais; no servidor, a mesma regra em `garmin/contas.ts` entra na `agendaServidor` do resumo da manhã. O teste compara as duas regras.
- **Compras do mês como atalho, sem número próprio:** a view `compras` não desconta descontos nem traz os pedidos; um segundo número diferente do da Central confundiria.
- **Só do dono:** contas são informação financeira pessoal (escopo da Fernanda, Doc 26, seção 3).

## 20. Remédios em casa (12/12/2026)
- **Pedido do dono:** escolheu "Remédios em casa" como próxima entrega e respondeu "3" à pergunta sobre a Fernanda: ela **vê e cadastra** (D-02, medicamentos).
- **Tabela nova `medicamentos` (090), não a chave da `pessoal`:** o dado é da casa (dono e Fernanda gravam) e tem foto; a `pessoal` é do dono. Segue o padrão da Lista (009): `user_id = dono_da_casa()` por padrão, política "casa", trava "mfa", nada para anon, no backup e no catálogo da auditoria.
- **Fotos no cofre `familia` já existente** (pasta `<dono>/medicamentos/<id>/`), pelo mesmo envio da Família (`enviarArquivos`): a política do cofre já cobre dono e casa; nada de cofre novo.
- **O servidor só lê:** `service_role` tem só `select`, para o resumo da manhã; nenhuma escrita automática.
- **Avisos pela Agenda:** `NUCLEO.medAgenda` entra em `agendaItens` (RAC Hoje e Agenda do dono) e um sinal próprio `casa.remedio_vence` (`sgRegraRemedios`, 30 dias antes; urgente se vencido) substitui a regra genérica da Agenda para esse tipo. No servidor, o aviso vai com a marca `casa` e entra também no resumo da manhã da Fernanda, abrindo `./#remedios`.
- **Sem IA, sem dose e sem lembrete de horário:** é estoque e validade; posologia e receitas ficam para outra entrega, se o dono quiser.

## 21. Minhas Finanças (13/12/2026)
- **Pedido do dono:** "IMPLEMENTAÇÃO COMPLETA — MINHAS FINANÇAS" (13/12/2026), um centro financeiro pessoal com dados bancários reais, exclusivo dele e independente das outras áreas. **Supera** a decisão de 11/12/2026 (Doc 26, seção 3: "Central Financeira adiada, sem salário, cartões nem dados bancários").
- **Módulo novo em vez de evoluir `#financas`:**
  - o dono pediu independência total e que a estrutura antiga não seja a base;
  - `#financas` (contas da casa na `pessoal`) continua igual, com os dados preservados e sem migração automática.
- **Tabelas próprias `mf_*` (091), não a `pessoal`:** volume de extrato, deduplicação por id externo, histórico e integridade entre contas, cartões, faturas e transações pedem tabelas. Valores em `numeric(14,2)`; chave composta `(id, dono)` para isolar por construção.
- **Sem `service_role` nestas tabelas, nem para o servidor ler:**
  - assim nenhuma rotina automática (resumo, Monitor, backup semanal, IA) lê os dados por engano;
  - a função `minhas-financas` usa o JWT do dono;
  - consequência aceita: a sincronização automática é puxada pelo site (ao abrir, conforme a preferência), não por rotina no servidor; webhooks da Pluggy ficam fora.
- **Membro da casa excluído na política** (como a `pessoal`, 003), não só pelo menu. Minhas Finanças não entra na área compartilhada "Finanças e compras" (decisão de 16/11/2026).
- **Pluggy pelo Meu Pluggy:**
  - único caminho gratuito e permitido para uso pessoal (até 5 conexões); a Belvo exclui uso pessoal e não cobre o Neon;
  - a conexão é feita no site do Meu Pluggy e o dono cola o id do item, então não entra biblioteca nova (o widget exige build);
  - adaptador atrás da interface `Provedor` (`contrato.ts`): trocar de provedor não mexe em tela, banco nem serviço.
- **Brasilcard por importação (OFX/CSV) e cadastro manual:** no Diretório do Open Finance ela só tem APIs de pagamento e nenhum agregador tem conector. Sem scraping e sem senha.
- **Fatura calculada pelo ciclo quando a instituição não entrega** (cartão manual, ou a fatura aberta que o Open Finance só mostra depois de fechada): o ciclo atual e o que acabou de fechar, marcados "calculada".
- **Análise determinística, sem IA** nesta entrega: custo zero e nada sai do aparelho. A IA fica para uma decisão do dono, por `racIA()`.
- **Sem provedor, widget, Busca, Timeline, RAC Hoje, Sinais ou resumo:** qualquer um desses levaria dado financeiro a uma superfície que a casa ou o servidor vê. Há teste estático de não-vazamento.

## 22. Veículos e abastecimento (14/12/2026)

Decisões do dono numa sessão de perguntas e respostas sobre a tela de Veículos (detalhe em `docs/veiculos.md`).
- **Frota:** o C3 sai de `FAM` (zero registros e zero arquivos no banco); as listas de veículos (Resumo, "+", Busca, pendências) vêm de `FAM`, não de listas fixas.
- **Obrigatórios do lançamento novo:** veículo, data, combustível, litros e total. Quilometragem, tanque e fotos são opcionais e podem vir depois. **Motivo:** abastecer tem que ser rápido no celular; a km sem foto era o que mais travava o lançamento, e o consumo continua honesto porque só mede trechos com km.
- **Preço por litro calculado** (total ÷ litros) é mostrado e **não gravado**; o gravado é só o preço anotado da bomba. Assim nada inventado vira dado.
- **Consumo menos restritivo:** a âncora é o tanque cheio **com km**; o cheio sem km vira abastecimento do meio; o do meio só precisa dos litros. **Motivo:** com km opcional, a regra antiga descartaria quase todo trecho.
- **Repetido:** mesma km no mesmo dia bloqueia; só o mesmo valor pergunta ("Salvar mesmo assim").
- **IA real para o dono e para a Fernanda** (migration 092), sem modo demonstrativo e sem o colar do Claude; o botão só aparece quando a leitura é real; preenche só o vazio e mostra diferenças. As regras do produto continuam: a IA nunca grava.
- **DS-5 autorizado só para Veículos:** a tela ganha o topo do Design System (gasto do mês × anterior, último, consumo com base, gráfico de 12 meses). As outras telas da casa (Mercado, Lista, Família) seguem sem autorização.
- **Sem internet:** como antes (rascunho do aparelho, sem fila offline).
- **Publicação da `rac-ia` por workflow** (`rac-ia-publicar.yml`, só da `main`, versão exata da CLI, testes antes): a função tem 9 arquivos e ~120 KB; transcrever pelo conector arrisca erro de cópia.

## 23. Radar de Preços: retomada em 3 entregas (14/12/2026)

Decisões do dono numa sessão de perguntas e respostas (Grill Me) depois da auditoria do Radar (detalhe em `docs/radar.md`, "Entrega 1").
- **Evoluir o Radar existente** (043/045/047/048/057, função `radar`), não recomeçar. **Motivo:** banco, segurança, orçamento atômico e coletor já existem e foram testados.
- **Supermercado primeiro;** itens vendidos por kg também são buscados; se a comparação não for confiável, ficam só com o histórico.
- **A Central de Compras é a fonte de entrada:** todos os produtos comprados entram, com o resumo copiado para `radar_origens` (093). **Motivo:** o Radar funciona sem a Central e nunca grava compra (desacoplamento testado).
- **Prioridade manual × sugerida em campos separados;** a sugestão é por fórmula, sem IA, com o motivo, nunca Urgente nem Pausada, e nunca troca a escolha do dono. Frequência por prioridade (Entrega 2): Urgente a cada 2 dias com push imediato a partir de 5%; Alta semanal e Normal quinzenal no resumo das 8h; Baixa mensal só na tela; Pausada nunca.
- **Preço-alvo sugerido = o menor preço já pago,** só vale com "Usar".
- **Push** quando a oferta está ≥ 10% e ≥ R$ 1,00 abaixo do último preço pago, sempre abaixo do preço-alvo; silêncio das 22h às 7h; só para o dono. A Fernanda vê e mexe em tudo, sem push.
- **Preço comparado:** supermercado = preço no site ("entrega à parte"); marketplace = preço final com frete.
- **Fontes:** os mercados de sempre e as grandes redes com site (Confiança, Chicarolli, Pão de Açúcar, Sam's, Carrefour, Atacadão, Assaí), cada uma **só depois de teste técnico** (robots.txt, sem login, sem CAPTCHA, sem contorno); a que não puder ser lida fica "sem fonte". Mercado Livre só como prova de conceito do catálogo depois que o dono criar o aplicativo; Amazon e Shopee sem API.
- **IA:** identificação só por regras; IA em lote apenas se mais de 30% ficar "a conferir" (na calibração ficaram 28%: sem IA). Orçamento total do Radar: US$ 5/mês, começando no SerpApi gratuito (250/mês).
- **Módulo próprio `#radar`** com 4 abas (Hoje · Produtos · Alertas · Ajustes) e o histórico na ficha do produto.
- **Entregas:** 1 = banco 093, importação da Central, identificação, módulo e ficha, teste técnico das lojas; 2 = coleta, comparação, push e cron; 3 = SerpApi, prova de conceito do ML e lista da semana por mercado.

## 24. Radar de Preços, Entrega 2: catálogo das lojas, alertas e resumo (15/12/2026)

Decisões técnicas tomadas pelo agente dentro das decisões do dono da seção 23 (detalhe em `docs/radar.md`, "Entrega 2").
- **Fontes da Entrega 2 = Atacadão e Sam's Club,** pela API pública de catálogo VTEX, as duas aprovadas no teste técnico. **Motivo:** liberadas no `robots.txt`, sem login, com EAN. Confiança, Carrefour, Pão de Açúcar, Assaí e Chicarolli seguem sem fonte (nada contornado).
- **Preço padrão do site, sem CEP** (revisto na 1ª rodada real, 15/12/2026; a 1ª versão lia o CEP para achar o vendedor da região). **Motivo:** conferido que a API pública de catálogo devolve só o vendedor padrão, mesmo com `regionId`; o preço da loja da cidade só sairia pela simulação de carrinho, que não usamos. Sem uso, o servidor perdeu o acesso ao CEP (095) e a tela avisa que o preço da loja da região pode ser diferente.
- **Preço por kg = `Price` do anúncio por kg** (nunca dividido pelo `unitMultiplier`) e casamento exige a mesma **forma** do produto (fatiado, ralado, moído, cubos, pó). **Motivo:** erros reais da 1ª rodada (limão a R$ 79/kg; mussarela fatiada casada com peça de 4 kg).
- **Push só para equivalência confirmada** (EAN ou o dono); "provável" fica na tela. **Motivo:** nenhum produto vindo da Central tem EAN; um push de produto errado custa mais que um aviso a menos.
- **`radar_alertas` escrita só pelo servidor,** com um alerta por observação de preço; o site só lê. **Motivo:** histórico auditável e impossibilidade de aviso duplicado pelo banco.
- **O servidor nunca muda a equivalência** (grant de coluna em `radar_ofertas`: só vendedor, código e data). **Motivo:** confirmar ou recusar é decisão do dono.
- **Rodada a cada 3 horas com no máximo 15 produtos,** e o resumo às 8h num cron próprio. **Motivo:** caber no limite de tempo da Edge Function e ser educado com as lojas (uma pausa de 1,5 s entre produtos), dando conta de ~120 produtos por dia, bem acima dos ~13 devidos por dia.
- **O aviso antigo (`avisosRadar`) continua só para ofertas de outras lojas.** **Motivo:** não avisar duas vezes a mesma oferta.

## 25. Radar de Preços, Entrega 3: lista da semana e busca geral sob demanda (15/12/2026)

Decisões técnicas dentro das decisões do dono (Q18 e Q19 da seção 23; detalhe em `docs/radar.md`, "Entrega 3").
- **Lista da semana calculada na tela, sem tabela nova** (`NUCLEO.rdiSemana`): usa as ofertas disponíveis lidas nos últimos 14 dias e só conta economia quando a oferta é menor que o último preço pago; economia por unidade ou por kg. **Motivo:** é leitura de dados que já existem; oferta velha ou sem comparação daria economia falsa.
- **Só leitura, sem carrinho nem checkout.** **Motivo:** decisão do dono (sem compra automática); a simulação de carrinho VTEX não é usada.
- **SerpApi só sob demanda, na ficha, e só para o dono**, reaproveitando `rtMontarOfertas` e o orçamento atômico da 048; a descoberta da rotina segue desligada. **Motivo:** 93% de ruído em supermercado e a cota gratuita é da conta do dono; reaproveitar evita fluxo paralelo.
- **Mercado Livre fica para depois do aplicativo do dono** (credenciais só nos Secrets da função). **Motivo:** a API exige aplicativo e credencial que só o dono cria.

## 26. Radar de Preços, Entrega 4: fila "Confirmar ofertas" (16/12/2026)

Proposta do agente, aprovada pelo dono em 16/12/2026 (detalhe em `docs/radar.md`, "Entrega 4").
- **Fila uma oferta por vez, com Desfazer em vez de pergunta de confirmação.** **Motivo:** 101 ofertas "prováveis" e nenhum push; a pergunta a cada "Não é" deixaria a conferência lenta, e o Desfazer devolve exatamente os campos de antes.
- **Título do anúncio tirado do link, sem coluna nova.** **Motivo:** o link das lojas VTEX já descreve o produto; uma coluna exigiria migration e mudança na função só para isso. Se um dia uma loja tiver link sem descrição, a tela mostra "Anúncio sem nome no link" e o botão "Abrir na loja".
- **Ordem: mais baratas que o pago primeiro, depois quem você mais compra.** **Motivo:** as primeiras confirmações são as que mais podem gerar aviso útil.


## 27. Inbox: imagens dos e-mails carregam sempre (17/12/2026)
Decisão do dono em 17/12/2026 (detalhe em `docs/inbox.md`, "Lote 12"; substitui a parte das imagens da decisão do Lote 12).
- **Imagens da internet carregam sozinhas, sem o passo "Mostrar imagens".** **Motivo:** pedido do dono (um toque a mais em cada e-mail). Troca aceita: o remetente pode saber quando o e-mail foi aberto (pixel de rastreio). O isolamento continua: limpeza no núcleo, moldura sem scripts e CSP `default-src 'none'` liberando só imagens.


## 28. Central de Notificações (Etapa A dos Ajustes, 17/12/2026)
Pedido e decisões do dono em 17/12/2026 (sessão de perguntas: página única Sistema → Ajustes com abas; e-mail como canal "não disponível"; sem horário de silêncio; granularidade geral → categoria → tipo; contas externas à parte). Detalhe em `docs/notificacoes.md`.
- **Um carteiro só no banco (`notif_destinos`, migration 096) para todo aviso.** **Motivo:** desligar precisa parar o envio na origem e valer igual para as cinco funções; cada função continua com sua cópia de Web Push (decisão de 26/11), mas nenhuma lê mais `push_inscricoes` direto. O carteiro também grava o histórico do sino, sem o conteúdo de e-mails.
- **Os interruptores que já existiam nos módulos continuam a fonte deles** (resumos, newsletter, Radar, alertas de preço, `inbox_contas.notificar`). **Motivo:** não criar um segundo sistema; a Central lê e grava neles e guarda em `pessoal.notificacoes` só o que não tinha lugar.
- **A Fernanda nunca recebe notificação (substitui a Entrega 5 da seção 18).** **Motivo:** decisão do dono ("isso não se aplica a ela"). A 096 apaga as inscrições e as chaves de resumo da casa e impede inscrição nova; o carteiro recusa qualquer membro.
- **Sem e-mail como canal e bancos como "não suportado".** **Motivo:** não existe envio de e-mail pelo RAC nem integração bancária; a tela não promete o que não existe.

## 29. Menu, Módulos e Barra do celular (Etapa B dos Ajustes, 18/12/2026)
Pedido e decisões do dono em 17/12/2026 (os grupos atuais são o ponto de partida editável, com "Restaurar original"; módulo oculto some do menu, sem grupo "Ocultos", e continua abrindo pela Busca, por links e pelos Ajustes).
- **A personalização é uma camada por cima do menu de sempre, não um menu paralelo.** **Motivo:** o registro de rotas continua único e o HTML padrão não muda; a personalização só troca a ordem por CSS (`--o`), põe títulos próprios e esconde por classe. Os testes de "antes × depois" do menu seguem valendo e a casa nunca é tocada.
- **Preferências na tabela `pessoal` (`menu`, `modulos`, `barra`), só do dono, sem migration.** **Motivo:** valem em todos os aparelhos pelo mecanismo que já sincroniza e faz backup; nada novo no banco nem na segurança.
- **Pausar ≠ ocultar.** Ocultar só tira do menu lateral; pausar tira do menu e da barra e avisa na página. **Motivo:** dar ao dono os dois níveis sem apagar dado; rotinas do servidor continuam nas Notificações, para a tela não prometer o que não faz.
- **Vagas pausada vira o padrão de `pessoal.modulos`** (antes, `RAC_EMPREGOS_PAUSADOS` no código). **Motivo:** retomar passa a ser um clique, sem pedir código.

## 30. Pedidos ao RAC (Ajustes, 18/12/2026)
Pedido do dono em 17/12/2026 (sessão de perguntas: mudar o site sem pedir código; "Pode seguir com os Pedidos ao RAC" em 18/12). Detalhe em `docs/pedidos.md`.
- **A fila mora no banco (`pedidos_rac`, migration 097), não numa issue do GitHub como foi esboçado na sessão de perguntas.** **Motivo:** o repositório é público e o texto de um pedido pode trazer dado pessoal; no banco ele fica só na conta, com RLS, MFA e backup. O agente lê e responde pelo conector Supabase; o PR descreve a mudança sem copiar o pedido.
- **A resposta só é escrita pelo agente; o dono só escreve o pedido e muda o estado dentro de um ciclo curto** (novo → cancelado; atendido ou cancelado → novo). **Motivo:** o gatilho garante que a resposta e o link exibidos na página vieram de quem atendeu, e que o pedido não muda debaixo do agente depois de começado.
- **Sem atendimento automático por enquanto.** **Motivo:** cada pedido vira um lote completo (testes, PR, CI, publicação); o agente atende ao começar uma sessão ou quando o dono pede. Uma tarefa agendada que atenda a fila sozinha fica como opção do dono.

## 31. Cartões do RAC Hoje e do Início e a tela de abertura (Ajustes, 18/12/2026)
Pedido do dono (item "e" da sessão de perguntas de 17/12; "Pode ir pra próxima etapa" em 18/12). Detalhe em `docs/ajustes.md` ("Hoje e Início").
- **A ordem que estava no código vira o padrão de um catálogo (`NUCLEO.CRT_HOJE`, `CRT_INICIO`) e o dono guarda só a diferença (`pessoal.cartoes`).** **Motivo:** mesma camada da Etapa B (uma lista conferida por cima do comportamento de sempre); cartão novo no catálogo entra sozinho no lugar padrão, sem migração do que o dono salvou.
- **Cartões de meia largura são ordenados um a um, e os vizinhos formam a grade de duas colunas (`crtTrechos`).** **Motivo:** dar ordem livre sem quebrar o desenho do computador; os grupos fixos "foco" e "blocos do dia" deixaram de existir.
- **Oculto não é montado, e a Análise da IA oculta desliga a análise automática.** **Motivo:** o que o dono não vê não deve buscar dado nem gerar custo de IA; a regra só reduz chamadas (nenhuma chamada nova).
- **Tela de abertura escolhida pelo dono (`pessoal.abertura`), só entre páginas não pausadas; pausada depois, volta ao RAC Hoje sem apagar a escolha.** **Motivo:** a tela inicial já mudou duas vezes por código (22/11 e 05/12); agora é uma escolha do site.


## 32. Séries de força guardadas e progressão por exercício (Saúde, Lote 2, 18/12/2026)
Plano aprovado pelo dono no redesenho da Saúde (18/12; "Pode começar o Lote 2 da Saúde"). Detalhe em `docs/saude.md`.
- **As séries vão para uma tabela própria (`garmin_series`, migration 098), uma linha por treino de força, e não para `garmin_ativ.dados`.** **Motivo:** a sincronização de treinos reescreve `garmin_ativ.dados` a cada rodada; as séries vêm de outro arquivo (o .FIT) e no mesmo ritmo lento das rotas (`garmin_rotas`), e precisam conviver com o que o dono digita.
- **O que o dono digita (peso e nome do exercício por série) fica na coluna `ajustes` da mesma linha, que a função nunca grava; a função só acrescenta (`ignoreDuplicates`).** **Motivo:** o relógio quase nunca registra o peso e às vezes não reconhece o exercício; separar o dado do relógio da correção do dono evita que uma nova sincronização apague a correção.
- **Progressão por exercício pela regra pura `NUCLEO.sauForca`: tendência das 3 últimas sessões contra as 3 anteriores (a partir de 6), no maior peso quando há peso nas 6, senão nas repetições por série; "Musculação" (exercício não reconhecido) fica separado.** **Motivo:** regra simples, explicável e sem IA; com pouco dado não afirma tendência.
- **Mapa de calor com o plugin `leaflet.heat` 0.2.0 (jsDelivr, versão exata e SRI) sobre as rotas já guardadas.** **Motivo:** reaproveita as 150 posições por treino de `garmin_rotas` sem buscar nada novo na Garmin; o modo Linhas continua.

## 33. IA automática da Saúde com teto próprio (Saúde, Lote 3, 19/12/2026)
Plano aprovado pelo dono no redesenho da Saúde (18/12; "Pode seguir com o lote 3"). Detalhe em `docs/saude.md` e exceção em `docs/rac-intelligence.md`. **Estado (19/12/2026): Lote Saúde PRONTO** (implementado, publicado e validado pelo dono no iPhone real).
- **O resumo do dia e a análise dos treinos são feitos pela função `garmin`, na rotina horária dos resumos, e não pelo site.** **Motivo:** a linha do resumo precisa estar pronta antes da notificação da manhã, que sai dessa mesma rodada; o site não está aberto às 6h. A rodada já roda de hora em hora, então nenhum job novo foi criado.
- **Os resultados ficam numa tabela própria (`saude_ia`, migration 099) que o banco só aceita quando há chamada concluída da mesma ação e chave em `ia_uso`, e que não aceita alteração.** **Motivo:** o mesmo padrão da edição "ia" da Newsletter: a IA não grava nada que não tenha sido realmente pago e validado; as 10 perguntas mais recentes são mantidas por gatilho.
- **Teto rígido de US$ 5/mês para `saude.*`, no banco (`limites_modulo_usd`).** **Motivo:** decisão do dono; reaproveita a reserva por módulo da 087 em vez de criar contagem nova.
- **Os fatos enviados são números agregados e a resposta só pode citar números presentes neles.** **Motivo:** evitar números inventados e não mandar dado bruto de saúde além do necessário.

## 34. Contatos, modelos e IA do Inbox com teto próprio (Inbox, Evolução Lote 3, 19/12/2026)
Roteiro decidido com o dono em 19/12/2026 ("vamos pro lote 3"). Detalhe em `docs/inbox.md` ("Lote 3 da evolução") e a regra de IA em `docs/rac-intelligence.md`.
- **Contatos, modelos, assinatura por conta e interruptores da IA ficam na preferência do dono (`pessoal`), sem tabela nova.** **Motivo:** os contatos já estão nas mensagens do cache (só a edição do dono precisa ser guardada) e os modelos e assinaturas são poucos e pessoais; uma tabela de cópia duplicaria dado.
- **Os resultados da IA do Inbox ficam numa tabela própria (`inbox_ia`, migration 100), aceita só com chamada REAL concluída da mesma ação e chave em `ia_uso`, sem alteração e com as 400 mais recentes.** **Motivo:** o mesmo padrão da `saude_ia`: não pagar duas vezes pela mesma análise e nunca guardar resposta inventada ou de demonstração.
- **Teto rígido de US$ 5/mês para `inbox.*` no banco (`limites_modulo_usd.inbox`) e as três ações nunca liberadas para a casa (`ia_config_inbox_so_dono`).** **Motivo:** decisão do dono (US$ 5/mês); o Inbox é só do dono.

## 35. Integridade da Central de Compras: duplicidade pelo número na origem e revisão com arquivo restaurável (auditoria de 20/12/2026)
Pedido do dono (auditoria completa da Central de Compras depois de duas compras iguais da Raia Drogasil). Detalhe em `docs/central-compras.md` ("Integridade das compras").
- **A mesma nota é número + modelo + valor + emitente (CNPJ quando os dois têm; senão o nome), com série compatível e sem chaves divergentes; data e arquivo não entram.** **Motivo:** o caso real teve data lida diferente e hash diferente (o iPhone muda os bytes da mesma foto); estabelecimento + data + valor sozinhos confundem compras legítimas e por isso nunca confirmam.
- **A regra vale no banco (`nota_fiscal_confirmar` + `nf_existente_numero`, sob trava por casa + número) e no site (`nfMesmoNumero`).** **Motivo:** a prevenção precisa funcionar na origem, inclusive com duas abas ou dois cliques; a tela só antecipa o aviso.
- **Sem índice único pelo número.** **Motivo:** o número se repete legitimamente em outra série (outro caixa) ou com outro valor; o índice barraria compra verdadeira. A trava + conferência na função cobre o caso sem esse risco.
- **Duplicata do histórico sai das tabelas vivas com cópia integral em `compras_revisoes` (tabela nova, só leitura para o site), e volta com os mesmos ids em "Desfazer".** **Motivo:** cerca de 20 leitores usam `notas`, `itens` e a view `compras` (Central, Finanças, widgets, Radar, Hoje, Edge Function garmin); marcar a linha exigiria mudar todos e qualquer leitor esquecido voltaria a somar. Arquivar na origem corrige toda agregação de uma vez e preserva o registro original.
- **Nada é arquivado sozinho: o dono ou a casa decide, com segundo toque.** **Motivo:** pedido do dono (não excluir sem evidência suficiente); a casa tem os mesmos poderes na Central desde 20/11/2026.


## 36. Auditoria completa de 20/12/2026: roteiro de 10 lotes, sem MFA e sem finanças nas automações
Levantamento de segurança, design e funcionalidades pedido pelo dono, seguido de grill (20/12/2026). RAC Knowledge: `decisao/roteiro-10-lotes-auditoria-2026-12-20`, `decisao/sem-mfa-nem-passo-extra-no-login`, `decisao/cartoes-e-financas-fora-das-automacoes`.
- **Sem segunda etapa nem passo extra no login ou em ações.** **Motivo:** decisão do dono (uso sem fricção). A proteção sem passo extra vem da CSP, da função `garmin` fechada para a casa e das actions fixadas por SHA. O logout não apaga dados do aparelho e os links não são filtrados (o dono recusou as duas coisas).
- **Menu enxuto pela pausa que já existe (Ajustes → Módulos), não por código.** **Motivo:** é reversível pelo próprio dono e não mexe no menu da casa. Pausados: Carreira, Rede, Estudos, Conexões e Vagas (os dados ficam guardados); MBA e X seguem.
- **A Minha Casa vira o construtor de telas do dono (Lote 3).** **Motivo:** o dono quer montar as próprias telas sem pedir desenvolvimento; a estrutura (páginas, grade, catálogo) já existe e falta catálogo de widgets.
- **Lote 3 (construtor de telas): a página da Minha Casa vai para o menu pela preferência do dono (`pessoal.menuPaginas`), sem migration.** **Motivo:** `workspace_paginas.ambiente` já tem outro significado (com check) e o menu já é personalização pessoal; o menu da casa não muda. RAC Knowledge: `decisao/paginas-da-minha-casa-no-menu-pelo-pessoal`.
- **Lote 4: a nota que chega por e-mail vem lida e pronta, mas não grava sozinha; a baixa na Lista é automática com Desfazer.** **Motivo:** a nota fiscal gravada é imutável (sem desfazer), e a regra do roteiro só deixa automação gravar com regra exata e desfazer; o "Estou de acordo" segue como a única confirmação. O dono confirmou em 20/12/2026 que prefere manter o toque. RAC Knowledge: `decisao/nota-do-email-pronta-sem-gravar-sozinha`.
- **Lote 5: o estoque da casa põe sozinho na Lista só o que é regular e já passou do intervalo (com Desfazer); remédios que acabaram sem outra caixa entram pelo "Acabou".** **Motivo:** a regra do roteiro deixa a automação gravar com regra exata e desfazer. A regra é a de `previsaoCompras` com corte estrito ("acabando", 4 compras ou mais, intervalos regulares), uma vez por ciclo, só na sessão do dono; o resto continua sugestão. Supera o "nada é adicionado sozinho" da Entrega 2 do assistente. RAC Knowledge: `decisao/estoque-da-casa-poe-na-lista-com-regra-exata`.
- **Lote 6 (experiência): a paleta de comandos (⌘K, "/" e a lupa do topo) só navega e abre telas; a única escrita é "Pôr na Lista de compras", pela fila de sempre; a busca no conteúdo é só do dono e carrega sob demanda.** **Motivo:** um ponto de entrada rápido para tudo sem abrir caminho novo de gravação nem de IA; a casa vê só as páginas dela e a Lista. O número no ícone do app usa o mesmo total da Entrada do Inbox (erro na leitura não zera), o aviso de sem internet acompanha a fila que já existia e a entrada da página é só opacidade (transform deslocaria os elementos fixos), sem animar no redesenho automático nem com movimento reduzido.
- **Lote 7: assinaturas e viagens saem do e-mail (assunto, remetente e data no cache do Inbox; valor e datas lidos do texto), nunca do cartão; garantias saem das notas da Central Fiscal. Nada grava sozinho: lembrete, álbum e garantia só com o toque, com Desfazer.** **Motivo:** o dono tirou cartão e finanças das automações; o valor do recibo e a data da reserva são leitura de texto com dúvida (regra: com dúvida vira sugestão), e a garantia de 1 ano é uma estimativa que o dono confirma. O cartão do e-mail mora na Agenda (é tudo data) e é só do dono; as garantias ficam nos Documentos, para o dono e para a casa, com o "Não precisa" guardado só no aparelho (a casa não grava a preferência do dono). Manuais: ver a seção 48 (31/12/2026).
- **Lote 8: Pergunte ao RAC é uma página só do dono (`#pergunte`, aberta pela paleta), fora do RAC Hoje; a IA (`rac.pergunta`, Haiku, só REAL) responde só com até 60 fatos curtos dos provedores (e-mail, notas, compras, saúde, agenda, lembretes, família e casa, memórias, Caixa de entrada), cita as fontes e nunca grava; teto de US$ 10/mês no módulo `pergunta` (migration 104). A revisão da semana ganha o sono (média contra a semana anterior) e os e-mails importantes ou sinalizados, sem IA.** **Motivo:** decisão do dono (teto de US$ 10, sem cartão nem finanças); a decisão "Hoje sem perguntas à IA" continua valendo, por isso a pergunta mora numa página própria. Cartão, fatura, senha, Pix, extrato e boleto saem dos fatos antes de sair do aparelho (`NUCLEO.perFatos`) e o sistema da ação proíbe o assunto; número fora dos fatos é recusado. A resposta não é guardada (sem tabela nova). RAC Knowledge: `decisao/pergunte-ao-rac-pagina-propria-com-fontes`.
- **Lote 9: anomalias, Siri e metas viram regra fixa sem IA e sem gravar nada.** Três sinais novos (preço acima do habitual, compra fora do padrão, e-mail importante sem resposta) ligados por padrão; "sono caindo" é o sinal de saúde que já existia (sensível, desligado até o dono ligar). O briefing da Siri (`tipo = briefing` na função `garmin`) é o resumo da manhã em frases sem emoji, **sem contas nem boletos** (eventos marcados `financeiro`). As metas são só de saúde e hábitos (sono, treinos, minutos de intensidade e passos, este opcional), guardadas em `pessoal.saudePrefs`, com quadro na Saúde e widget na Minha Casa. **Motivo:** pedido do dono no grill (sem dinheiro); regra fixa é explicável e não custa IA; o nome do produto e o assunto do e-mail ficam fora dos fatos que vão para a IA.
- **Lote 10: as telas da casa saem do `panel()`/`ghostbtn` para o Design System; a Central de Compras e o Radar ficam como estão.** Família (Olivia, Eddie, Veículos, Documentos), Lista, Alimentação, Pedidos online, Central Fiscal e Segurança usam `rkPainel` (o cartão `rac-card` com o mesmo uso do `panel()`, em bloco: `rac-card--legado`) e `rac-btn`; os estados antigos `loading()`/`failed()` de todas as telas usam as classes do `rkEstado`. **Motivo:** roteiro aprovado pelo dono (lote 10, inclusive a casa); a troca é mecânica e preserva o conteúdo e o comportamento. A Central de Compras da casa segue a decisão de 29/11/2026 (só o dono a moderniza) e o Radar aparece dentro dela; as telas só do dono que ainda usam `panel()` (Sistema, Painel, Newsletter, MBA, Carreira e outras pausadas) ficam para a consolidação contínua.
- **Roteiro concluído em 21/12/2026:** os 10 lotes publicados e validados pelo dono no iPhone. O que sobrou (telas só do dono no padrão antigo) segue na consolidação contínua, fora do roteiro.
- **Cartões, Finanças e Minhas Finanças ficam fora das automações e das ideias novas; as duas telas de dinheiro não são fundidas.** **Motivo:** decisão do dono.
- **Automação grava direto só quando a regra é exata (com desfazer); com dúvida ou IA, vira sugestão.** **Motivo:** o dono não quer passos a mais, e a regra "a IA nunca grava" continua valendo.

## 37. Central de Ações do botão + (21/12/2026)
Pedido do dono, seguido de grill (21/12/2026). Detalhe em `docs/captura-acoes.md`. RAC Knowledge: `decisao/central-de-acoes-do-botao-mais`.
- **Um catálogo só (`js/acoes.js`), com a escolha das ações em regra pura no núcleo (`acEscolher`), sem IA.** **Motivo:** os módulos declaram o que oferecem num lugar só, sem condicionais espalhadas; a escolha é previsível e testável.
- **Na tela: até 4 ações em destaque, depois "Mais nesta tela", o campo da Caixa (só o dono) e "Todas as ações". Fora de contexto: 6 ações fixas reordenadas pelo uso no aparelho.** **Motivo:** decisão do dono (poucos toques no iPhone).
- **A Fernanda também recebe ações da tela, só nas páginas da casa e nunca de finanças.** Substitui a decisão do Lote 3 do RAC Hoje em que a folha da casa não tinha ações da tela. **Motivo:** decisão do dono.
- **Só fluxos que já existem viram ação; o registro aberto é o alvo, com o nome no rótulo; contexto ambíguo segue o fluxo normal.** O que não tem fluxo fica numa lista de lacunas. As ações de Finanças e Minhas Finanças só abrem os formulários de sempre (não são automação, mantendo a seção 36). **Motivo:** decisão do dono; evita gravar no registro errado.

## 38. Orquestração automática de modelos e agentes (21/12/2026)
Pedido do dono. Configuração, tabela da equipe e limites em `docs/nuvem.md` ("Equipe de agentes e modelos"). RAC Knowledge: `decisao/orquestracao-automatica-de-modelos-e-agentes`.
- **Antes:** nenhum agente do projeto (e o `.gitignore` impediria versionar), modelo da sessão sem definição no repositório, uma frase sobre subagentes no `CLAUDE.md`.
- **Opus coordena; Sonnet investiga, implementa parte independente, avalia tela e revisa; Haiku só localiza; segurança é Opus.** **Motivo:** o custo do erro decide o modelo: achar arquivo se confere num olhar, falha de RLS não.
- **`opusplan` recusado.** **Motivo:** ao sair do planejamento passa a sessão para o Sonnet, e a integração ficaria com ele.
- **Cinco papéis e o `Explore` do projeto no lugar do nativo; sem agente de documentação, de testes nem de Git.** **Motivo:** esses passos dependem do contexto do coordenador.
- **Commit, publicação, versão, histórico e RAC Knowledge são só do coordenador.** **Motivo:** os agentes recebem o `CLAUDE.md`, com a autonomia inteira; sem o limite, dois agentes poderiam publicar ao mesmo tempo.
- **Grill interno no lugar da entrevista:** o coordenador questiona a própria solução nos casos de risco e o `rac-revisor`, que não participou dela, questiona o plano estrutural. **Motivo:** o olhar de fora acha mais que a autocrítica, e o dono só recebe o que é dele decidir.
- **Ferramentas em lista fechada, achado da revisão independente deste lote:** com `disallowedTools`, o `rac-dev` herdava o merge do GitHub liberado no `settings.json`. **Motivo:** "só o coordenador publica" não pode depender só de instrução; no shell ainda depende.
- **Regras ajustadas por contradição:** pedido que já mostra a intenção de mudar uma decisão vale sobre o registro antigo; troca pontual de texto ou estilo dispensa a consulta ao RAC Knowledge.
- **Como foi testado:** a mecânica, no Claude Code 2.1.354 com `scripts/agentes_conferir.mjs`; a escolha, num teste cego em que um Opus sem contexto recebeu o `CLAUDE.md`, as descrições e dez pedidos típicos. A escolha dentro de uma sessão nova do repositório ainda não foi observada.

## 39. Plano de excelência, lotes 1 e 2 (22/12/2026)
Plano e situação em `27-plano-de-excelencia.md`.
- **O papel (dono ou casa) sai do último confirmado no aparelho quando a leitura falha; sem nenhum, não abre.** **Motivo:** uma falha de rede não pode mostrar as telas do dono à Fernanda.
- **O que o banco recusa fica na fila, à vista, e a mesma linha espera a sua vez.** **Motivo:** a fila descartava em silêncio depois de tentar.
- **O backup do servidor segue o catálogo por funções do banco com a senha das rotinas, sem Minhas Finanças nem Inbox.** **Motivo:** a lista fixa envelheceu; e copiar `mf_*` para o cofre daria à `service_role` o que a 091 fechou.
- **A Fernanda recebe um único aviso, semanal, do gasto em Compras** (106). Substitui a decisão de 17/12/2026 só nesse ponto. **Motivo:** decisão do dono.
- **A regra que o servidor usa é gerada do núcleo do site** (`scripts/nucleo_servidor.mjs`, conferida por teste). **Motivo:** duas cópias escritas à mão acabam dando totais diferentes.
- **O diário da Olivia saiu da tela; o histórico fica guardado. O arquivo do Napper entra pelo atalho.** **Motivo:** decisão do dono; o Napper não oferece exportação automática.

## 40. Caixa de entrada inteligente e ponto exato das fotos (24/12/2026)
Migration 112; `js/caixa.js`, `js/captura.js`, `js/memorias.js`, `nucleo.js`, funções `garmin`, `rac-arquivos` e `rac-ia`.
- **O ponto exato fica em `mem_midias`, e o mapa pede a `mem_pontos`, que esconde casa e trabalho no banco.** **Motivo:** o dono quer o dado preciso; esconder só na tela deixaria o endereço na resposta. Sem casa cadastrada nada sai, porque o banco não teria o que esconder.
- **Quem decide se é documento é o aparelho, sem IA** (`cpPareceDocumento`); a dúvida vira botão. **Motivo:** foto de família não vai à IA, e o custo fica só no papel.
- **Uma leitura automática por item, com a marca gravada antes da chamada.** **Motivo:** fechar o app no meio não pode cobrar duas vezes.
- **`caixa.identificar` usa o Sonnet.** **Motivo:** dose de remédio manuscrita não admite o erro do modelo menor; custa cerca de um centavo de dólar por leitura.
- **Várias fotos = o atalho repete o envio.** **Motivo:** cada arquivo tem o próprio item e o próprio limite (25 MB desde 25/12/2026, seção 42); uma falha não derruba as outras.
- **A observação escrita com a foto vira a legenda,** e a limpeza de 30 dias só apaga o que já foi copiado.

## 41. Caixa de entrada sem arquivo repetido (24/12/2026)
- **Igual é o conteúdo, com o mesmo hash de Memórias.** **Motivo:** o iPhone muda nome e data do arquivo; o mesmo hash deixa conferir na Caixa e em Memórias de uma vez, inclusive depois que a cópia da Caixa sai.
- **Conteúdo igual é recusado; foto parecida só é avisada.** **Motivo:** a mesma data e hora também acontece em fotos em sequência, e descartar sozinho perderia foto.
- **Quem decide é o banco, com trava por pessoa** (`cap_repetido`, 113). **Motivo:** dois envios ao mesmo tempo passariam por uma conferência feita fora dele.
- **Descartado e lixeira não contam.** **Motivo:** quem envia de novo quer o arquivo de volta.
- **Item sem o arquivo no armazenamento não conta.** **Motivo:** se o envio falhou no meio, recusar o reenvio perderia o arquivo.

## 42. Atalho RAC guarda: envio lido em fluxo (25/12/2026)
- **O pedido é lido aos poucos e cada arquivo sobe ao terminar** (`lerPedido`, `garmin/captura.ts`). **Motivo:** o Atalhos junta tudo num JSON só; lido inteiro, um envio de 95 a 100 MB derrubava a função por memória.
- **Sem limite de quantidade; 150 MB por envio e 25 MB por arquivo.** **Motivo:** a plataforma encerra a função com 256 MB de memória ou 2 s de processamento; medido no Deno local, 150 MB ficam com folga (100 MB quando o Base64 vem quebrado em linhas, que custa mais). O que passa do total é pulado e a resposta diz quantos foram lidos.
- **O item nasce só no fim do envio.** **Motivo:** o nome e a observação podem vir depois dos arquivos no JSON. Se a conexão cai, o que já terminou é guardado.
- **A chave é conferida antes de ler o corpo.** Sem chave válida, o corpo é só descartado. **Motivo:** quem não tem a chave não gasta o processamento da função; e responder sem ler o corpo deixa o envio pendurado até dar 502 (visto em produção).

## 43. Pessoas nas fotos com nome livre (26/12/2026)
Migration 114; `js/pessoas.js`, `js/memorias.js`, `js/caixa.js`, `nucleo.js`.
- **Pessoa é só um nome; a lista vem das marcações, sem cadastro.** **Motivo:** resolve o pedido do dono sem tabela nova e não impede um cadastro depois. Ficaram de fora parentesco, aniversário, marcar no rosto e reconhecimento facial.
- **Os quatro da casa ficam fixos na frente e não são renomeados nem retirados.** **Motivo:** o Crescimento da Olivia depende do nome.
- **Renomear, juntar e tirar são uma função do banco** (`mem_pessoa_trocar`, com o RLS de quem chama). **Motivo:** foto por foto, uma queda de rede no meio deixaria metade com o nome antigo.
- **Várias fotos de uma vez (Etapa 2, 27/12/2026, migration 115):** a função acrescenta ou tira nomes, em vez de gravar a lista pronta. **Motivo:** cada foto tem a sua lista, e gravar a lista inteira apagaria quem já estava ou quem o outro acabou de marcar.

## 44. Viagens: preço das passagens e custo da viagem (27/12/2026)
Migrations 116 e 117; `js/viagens.js`, `nucleo.js` (`vi*`), função `viagens`, `docs/viagens.md`.
- **Google Flights pela SerpApi, no plano grátis.** **Motivo:** foi a única fonte testada que aceita vários aeroportos e o grupo inteiro e devolve a série de 60 dias; a chave já existia no Radar.
- **O ano vem da ANAC, em arquivo estático no site.** **Motivo:** é dado público de venda real, com 12 meses de uma vez; guardar só os percentis dá 2,3 MB, sem tabela nem consulta.
- **Feriados numa tabela de destinos, com as leituras em `viagens_precos`** (migration 120, 29/12/2026). **Motivo:** o destino não é uma viagem (não tem data nem estado), mas a leitura é a mesma cotação, com a mesma reserva de cota e o mesmo limite do dia.
- **Uma consulta por rodada, escolhida por regra testada.** **Motivo:** 250 por mês divididas com o Radar; o horário do agendamento não decide gasto.
- **A mesma regra no site e no servidor** (`scripts/nucleo_servidor.mjs`). **Motivo:** o aviso e a tela não podem discordar.
- **Estacionamento, ônibus ou aluguel sem fonte aberta não é raspado.** **Motivo:** os sites testados recusam robôs, e o dono pediu para não violar termos nem proteção; entra por link, valor digitado ou print.
- **A viagem comprada entra na Agenda fora de `agendaItens`** (`viNaAgenda`). **Motivo:** o núcleo da Agenda é copiado para a função `garmin`, que não lê viagens.

## 45. Rotina da Olivia de volta e resposta das pendências (30/12/2026)

- **A rotina da Olivia volta como aba própria**, com os números típicos e o dia hora por hora. Substitui a decisão de 22/12/2026 só nesse ponto. **Motivo:** pedido do dono de ver a rotina que chega no CSV do Napper.
- **O CSV do Napper é reconhecido pelo conteúdo em qualquer entrada** (tela da Olivia, + e atalho, sozinho ou com outros arquivos); dúvida vai para a Caixa. **Motivo:** o nome do arquivo varia e o dono não deve precisar saber onde fica o botão.
- **A resposta de uma pendência fica no registro e vale para aquela data** (`registros.dados.pend`), não numa lista à parte nem no ciclo de vida do registro. **Motivo:** finalizar o registro inteiro esconderia a próxima data que a pessoa marcar depois; e assim o servidor respeita a resposta sem tabela nem migration nova.
- **Tocar na pendência abre a folha em vez de trocar de página.** **Motivo:** ir para o início da página da pessoa parecia não fazer nada; a folha responde ali e ainda leva ao registro exato.

## 46. Assinaturas em página própria e nota sem entrada (30/12/2026)
`js/minhas-assinaturas.js`, `js/fiscal-email.js`, `nucleo.js` (`ass*`), `docs/assinaturas.md`. Seis decisões do dono em 30/12/2026.
- **Página própria, só do dono, fora de Minhas Finanças.** **Motivo:** cartão e finanças ficam fora das automações; em Capturas continuam só as novas para confirmar.
- **O e-mail sugere e o dono confirma com um toque; também dá para cadastrar à mão.** **Motivo:** nem todo recibo é assinatura e nem toda assinatura manda e-mail.
- **O gasto soma só o que tem valor lido ou informado; a previsão fica separada.** **Motivo:** estimar o passado daria um total falso.
- **A renovação é calculada, sem gravar lembrete.** **Motivo:** o lembrete gravado valia para uma data só; calculada, avisa todo ciclo e para sozinha quando a assinatura é encerrada.
- **Sem tabela nova (`pessoal.assinaturas`).** **Motivo:** são poucas linhas, de uma pessoa só, e a chave já é fechada ao dono.
- **Nota lida pode ficar sem entrada na Central Fiscal, com volta.** **Motivo:** pedido do dono; a nota gravada é imutável, então a recusa precisa acontecer antes de gravar.

## 47. Lista de compras vai para a nota do iPhone (30/12/2026)
`js/lista.js`, `nucleo.js` (`notaFalta`), função `garmin` (`lista_para_nota`), `docs/atalhos-iphone.md`. Três decisões do dono em 30/12/2026; muda em parte a de 23/12/2026 ("nada do RAC muda a nota"). A nota continua mandando.
- **Envia ao abrir o Notas e por um botão no site.** **Motivo:** é quando a pessoa vai olhar a nota; o site não consegue escrever no Notas, só um atalho do iPhone.
- **O que a pessoa pôs vai direto; a sugestão do estoque espera o toque.** **Motivo:** não encher a nota compartilhada de palpite.
- **Só no iPhone do dono.** **Motivo:** a Fernanda já vê a nota compartilhada, e em dois aparelhos o item poderia repetir.
- **O servidor compara com o texto da nota, sem guardar o que enviou.** **Motivo:** marcar como enviado perderia o item se o iPhone falhasse no meio.

## 48. Governança: recomendação do agente não vira regra do produto (31/12/2026)
Pedido do dono, depois da auditoria das sessões. `CLAUDE.md`, `.claude/agents/`, `scripts/conhecimento.mjs`, `rac-ia`, `viagens`, telas de Saúde, Pergunte, Viagens, Documentos e Radar.
- **Quem decidiu passa a ser campo obrigatório.** A partir de 31/12/2026, regra e decisão no RAC Knowledge começam a `origem` com "dono, …" ou "agente, recomendação"; sem isso o CI reprova, e a consulta `antes` marca a do agente como revisável. **Motivo:** o veto ao LinkedIn virou regra permanente sem ninguém perceber que o dono nunca o pediu, e um teste ainda impedia apagá-lo.
- **Busca de hotel aceita qualquer lugar** (bairro, praça, avenida, endereço, CEP); só recusa vazio, link e marcação. A tela diz que o texto vai para a busca do Google. **Motivo:** o filtro recusava "Praça Seca" e "Avenida Paulista". É a pessoa que digita, como já acontece em Lugares.
- **Informação geral em campo próprio** (`geral`, em `saude.pergunta`, `rac.pergunta` e, na Caixa de entrada, na leitura de receita, exame ou vacina, onde nunca entra no registro salvo). **Motivo:** a conferência "todo número tem de estar nos fatos" protege contra número inventado sobre a pessoa, mas também recusava uma faixa de referência conhecida; separado e rotulado, os dois ganham.
- **Manual do produto por busca** ("Achar o manual", na nota e na garantia guardada), com o PDF anexado em Editar. **Motivo:** o dono aprovou manuais em 20/12/2026 e eles ficaram de fora por "não há fonte sem raspar sites". Só o nome do produto vai na busca. Baixar e anexar sozinho é um passo possível, a decidir pelo uso.
- **Continuam, porque o dono decidiu ou porque protegem dado:** cartões e finanças fora das automações e do Pergunte; nada de scraping que viole termos ou proteção em Viagens, Radar, Compras e Minhas Finanças; casa e trabalho escondidos no mapa; a IA nunca grava; tetos de gasto; RLS, MFA e segredos.

## 49. Regras de e-mail: quem age é o servidor, com o mesmo gerenciamento da tela (02/01/2027)
Pedido do dono, decidido numa rodada de perguntas. `supabase/123_inbox_regras.sql`, `rac-inbox` (`regras.ts`, `rotina.ts`), Worker `p9.7`, `js/inbox.js`, `nucleo.js`.
- **Regra no RAC, e não filtro nativo.** Alternativa descartada: criar o filtro no Gmail e no Outlook. **Motivo:** o iCloud não tem como criar filtro de fora, o Gmail exigiria uma permissão a mais na conta e o dono teria três listas diferentes. O preço é a demora de até 2 minutos.
- **Reaproveita `organizarPuro`.** Nenhum comando novo para lida, estrela e mover. **Motivo:** trava por conta, confirmação, cópia no iCloud sem MOVE e resultado incerto já estão resolvidos e testados ali.
- **Memória por Message-ID (`inbox_regras_feitas`), não por UID.** **Motivo:** o UID muda quando a mensagem volta à entrada; sem a memória, a regra desfaria o que o dono fez à mão.
- **O aviso sai antes da ação, e regra com problema não silencia.** **Motivo:** agir antes poderia consumir o tempo da rodada e perder a notificação; e silêncio só é aceitável quando a ação de fato acontece.
- **Casamento no banco, prévia no navegador.** As duas contas são iguais por teste. **Motivo:** a rotina filtra sem trazer a caixa inteira, e a prévia muda enquanto se digita.
- **`CREATE` no Worker só com nome validado** em três camadas (tela, função, Worker), em UTF-7 modificado e primeiro nível; a lista fechada e o inspetor do pacote continuam recusando renomear e apagar pasta.

## 50. Vigia de preços: foto diária do catálogo, comparada em casa (02/01/2027)
Pedido do dono: avisar da mudança de preço do que ele compra e das maiores mudanças na base dos mercados, com o mínimo de IA. `supabase/124_radar_vigia.sql`, `supabase/125_radar_vigia_agenda.sql`, `supabase/functions/radar/varredura.ts`, `js/radar-precos.js`.
- **Nada de ferramenta nova.** Avaliadas no GitHub: changedetection.io, PriceBuddy e PriceGhost. Gratuitas, mas exigem um servidor ligado o tempo todo, vigiam página por página e não sabem o que a casa compra. **Motivo:** o cron e a função que o RAC já tem fazem o mesmo sem custo, sem servidor e sem IA.
- **Ler o catálogo por categoria, e não produto a produto.** Cerca de 70 páginas por dia cobrem 13 mil produtos. **Motivo:** 224 dos 317 produtos vêm do Confiança; uma consulta por produto seria mais pedido, veria menos e contaria à loja o que a casa compra.
- **A mudança nasce no banco, no mesmo comando que grava a página.** **Motivo:** repetir uma página nunca cria mudança falsa.
- **Um push por dia.** **Motivo:** o mercado muda centenas de preços por dia; aviso por mudança viraria ruído. O resumo das 8h já existia.
- **Atacadão e Sam's Club só nas maiores promoções.** **Motivo:** a resposta deles é pesada (cerca de 530 KB por 50 produtos). Dá para ampliar se fizer falta.
