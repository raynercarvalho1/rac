# RAC — Planejamento Mestre e Próximas Frentes

> **Documento central de planejamento do RAC.** Quando o proprietário pedir “planejamento”, esta é a referência principal a recuperar e apresentar.  
> **Revisão:** 05/12/2026  
> **Natureza:** consolidação de decisões e documentos existentes + propostas para discussão.  
> **Importante:** este documento não autoriza implementação. As frentes futuras dependem de priorização e decisão do proprietário.

## 1. Objetivo

Consolidar em um único lugar:
- o estado geral do RAC;
- os projetos e evoluções já registrados na documentação;
- as pendências que ainda precisam ser confirmadas;
- propostas novas para discussão;
- uma recomendação de sequência para o próximo ciclo.

O RAC deve evoluir em utilidade e integração, não apenas em quantidade de telas. Preservar a arquitetura atual, as funcionalidades existentes, os dados, as permissões e a experiência dos dois papéis (proprietário e Fernanda) continua sendo requisito.

## 2. Estado atual — entregas relevantes

### 2.1 Fundação do novo RAC

Os Lotes 0 a 6 foram concluídos conforme o histórico do projeto:
- **Lote 0 — Auditoria e arquitetura:** levantamento e definição da arquitetura do novo RAC.
- **Lote 1 — Fundação:** espaços, permissões e motor de Workspace.
- **Lote 2 — Minha Casa:** workspace configurável e navegação por ambientes.
- **Lote 3 — Timeline e Busca global:** fundação de linha do tempo e busca.
- **Lote 4 — Captura universal e Biblioteca básica:** estrutura de captura e organização.
- **Lote 5 — RAC Intelligence:** sinais, preferências e IA opcional.
- **Lote 6 — Mapa e Lugares:** estrutura de lugares e localização sob demanda.

Os antigos Lotes 7 e 8 foram encerrados definitivamente em 01/12/2026. Não os tratar como próximos projetos ativos sem nova decisão explícita.

### 2.2 RAC Tech

A identidade visual RAC Tech foi aplicada às experiências do proprietário e de Fernanda. As entregas incluíram:
- fundação visual e componentes compartilhados;
- Agenda com calendário mensal;
- evolução da Central de Compras e composição de Finanças;
- ajustes nas telas Saúde, Notícias, Inbox, Veículos, Memórias e Minha Casa;
- preservação de permissões, dados e funcionalidades de cada papel.

O proprietário validou a experiência no iPhone em 05/12/2026 e informou que o resultado está perfeito. **Diretriz:** considerar a reforma visual concluída e evitar novo redesign amplo. Fazer apenas correções pontuais justificadas.

### 2.3 Memórias

A primeira entrega de RAC Memórias foi integrada e validada no iPhone. A base inclui interface de memórias e fluxo de upload multipart/resumível. As expansões e a proteção dos arquivos originais continuam como oportunidades de trabalho descritas adiante.

### 2.4 Outras bases funcionais existentes

Já há bases funcionais para:
- RAC Hoje, Agenda e notificações;
- Central de Compras, produtos, listas, histórico, Radar e visão de Finanças baseada em compras;
- RAC Inbox e integrações de e-mail;
- Saúde e dados Garmin;
- Monitor de integrações e sinais;
- Minha Casa e experiência familiar;
- Captura, Biblioteca, Timeline, Busca e Mapa/Lugares;
- Memórias.

**Limite importante:** a visão atual de Finanças não é ainda um sistema financeiro completo. O que existe hoje é uma visão construída principalmente a partir dos dados de compras; receitas, saldo e fluxo de caixa completos exigem projeto próprio e fontes de dados.

## 3. Próximas frentes já documentadas

As seções abaixo refletem temas presentes nos documentos de planejamento e decisões. “Documentado” não significa automaticamente aprovado para começar agora.

### 3.1 RAC Inbox — conclusão e integração

**Situação:** base funcional publicada; evolução e consolidação continuam sendo uma frente relevante.

Objetivos registrados ou derivados diretamente das decisões de integração:
- consolidar o Inbox como caminho principal de acesso aos e-mails;
- reduzir dependências de leituras antigas do Gmail em módulos como Compras e Carreira, migrando-as para a integração central quando tecnicamente aplicável;
- melhorar filtros, organização e acompanhamento das mensagens;
- permitir transformar mensagens em itens de Agenda, Compras ou outras áreas, sempre respeitando confirmação e permissões;
- evoluir a experiência de múltiplas contas e provedores sem perder as capacidades já publicadas.

Possíveis incrementos a avaliar, sem tratá-los como compromissos já aprovados:
- classificação assistida por categorias;
- resumo de conversas;
- identificação de mensagens aguardando resposta;
- extração assistida de datas, pedidos, entregas e compromissos;
- regras sugeridas com confirmação explícita antes de qualquer ação.

Restrições: não executar ações destrutivas ou enviar mensagens automaticamente sem autorização clara. Respeitar limitações específicas de cada provedor, especialmente as decisões já registradas para iCloud.

### 3.2 RAC Financeiro Inteligente

**Situação:** evolução planejada após a consolidação do Inbox; a visão atual de Finanças na Central de Compras é apenas uma base inicial.

Objetivo: evoluir de histórico de compras para uma visão financeira pessoal mais abrangente.

Escopo possível:
- receitas e despesas;
- contas e compromissos recorrentes;
- vencimentos e fluxo de caixa;
- orçamento e comparação entre períodos;
- análise por categoria;
- previsão de compromissos futuros;
- patrimônio e bens duráveis;
- associação de compras a garantias, notas, pedidos e documentos;
- identificação de variações incomuns e oportunidades de economia.

Dependências e decisões:
- definir quais fontes de receitas, despesas e contas serão usadas;
- estabelecer modelo financeiro sem duplicar dados já existentes;
- definir importação manual, integração bancária ou outras fontes permitidas;
- estabelecer regras de conciliação e correção de dados.

Não apresentar previsões como saldo real nem inferir movimentações que não estejam registradas.

### 3.3 RAC Intelligence — Etapa B e evolução proativa

**Situação:** fundação de sinais e preferências entregue; etapas seguintes documentadas como pendentes.

O documento de arquitetura de inteligência aponta como próximos passos:
- consolidar o processamento de sinais no servidor;
- criar rotina de execução;
- evoluir a apresentação contextual, incluindo sugestões e página recomendada;
- avaliar a explicação de sinais por IA conforme as permissões e ações reais habilitadas;
- acrescentar novos tipos de sinais quando os módulos correspondentes existirem.

Exemplos registrados ou coerentes com o catálogo previsto:
- mudanças e pendências relevantes;
- compromissos e vencimentos;
- eventos do Monitor;
- alterações de preço;
- sinais de rotina e saúde;
- medicamentos, quando o módulo e os dados estiverem disponíveis.

Princípios:
- o RAC deve continuar funcionando sem IA;
- regras e cálculos determinísticos ficam no código/banco;
- IA interpreta e explica, não substitui cálculos;
- push deve ser útil, consolidado e controlado pelas preferências;
- não inventar fatos nem transformar inferências em certezas.

### 3.4 RAC Memórias — backup e integração

**Situação:** primeira entrega publicada e validada; expansão pendente.

Prioridades registradas:
1. definir e implementar uma cópia de segurança dos originais armazenados no Cloudflare R2;
2. planejar migração dos acervos antigos por grupos, começando por Backups, Família, Compras, Captura e Notas Fiscais;
3. integrar Memórias com Timeline e Busca;
4. avaliar melhorias de organização conforme o uso real.

Não considerar reconhecimento facial, importação automática de serviços externos ou outras funções avançadas como aprovadas. Exigem análise própria de privacidade, viabilidade e decisão.

### 3.5 Família e Casa

**Situação:** Minha Casa e a experiência de Fernanda já existem; novas capacidades podem ser construídas em etapas independentes.

Possíveis módulos/evoluções:
- medicamentos e administração registrada;
- contas domésticas;
- encomendas;
- ocorrências e informações do condomínio;
- tarefas e compromissos compartilhados;
- integração com Agenda, Inbox, Biblioteca e RAC Hoje.

Começar por uma necessidade específica, evitando criar um grande módulo genérico de uma só vez. Preservar dados, permissões e experiência de Fernanda.

### 3.6 Saúde e Garmin

**Situação:** coleta e painéis existentes; análises adicionais são possíveis.

Evoluções possíveis usando primeiro os dados já disponíveis:
- tendências de sono e VFC;
- consistência de atividade;
- carga e recuperação;
- comparações semanais;
- contextualização entre atividade e recuperação.

A investigação de novos dados Garmin e trajetos deve ser separada. Trajetos ficam desligados por padrão e dependem de ativação voluntária e salvaguardas de privacidade. O RAC não deve rastrear localização continuamente.

### 3.7 Mapa e Lugares

**Situação:** Lote 6 implementado.

Manter evolução incremental: lugares salvos, geocodificação sob demanda e integrações úteis com Agenda, Memórias e outros módulos. Não implementar rastreamento contínuo nem coleta de localização sem necessidade e autorização.

### 3.8 Central de Compras, Radar e patrimônio

**Situação:** base de compras, listas, histórico, produtos, Radar e visão de Finanças existente.

Possíveis evoluções:
- patrimônio e bens duráveis;
- garantias e documentos associados;
- manutenção e histórico dos bens;
- melhorias no Radar e equivalência de produtos;
- categorias e organização da Central.

As propostas SQL 041 e 044 aparecem em decisões anteriores como itens para avaliação. Conferir o estado atual e a decisão correspondente antes de qualquer aplicação. Não aplicar migrations apenas porque constam no backlog.

## 4. Propostas novas para discussão

Esta seção é de ideação. As propostas não são decisões aprovadas nem compromissos de implementação.

### 4.1 RAC como central de comando pessoal

Uma experiência que responda de forma objetiva:
- o que exige atenção hoje;
- o que está atrasado;
- o que mudou desde a última visita;
- quais compromissos estão próximos;
- quais processos ou integrações falharam.

Reaproveitar RAC Hoje, Agenda, Inbox, Monitor e Sinais, evitando duplicação de informações.

### 4.2 Segundo cérebro — informações conectadas

Conectar Captura, Biblioteca, Memórias, Timeline, Busca, Inbox, Compras e documentos. A pessoa deveria conseguir localizar uma informação sem precisar lembrar em qual módulo ela foi registrada.

### 4.3 Previsão financeira pessoal

Como extensão do RAC Financeiro, projetar compromissos e recorrências com base em registros confiáveis. Separar claramente valores confirmados, estimativas e dados ausentes.

### 4.4 Rotina compartilhada da família

Conectar agenda, contas, medicamentos, encomendas, documentos e tarefas em uma experiência compartilhada, com permissões claras para cada integrante.

### 4.5 Assistente contextual RAC

Uma interface de perguntas e respostas que consulte os dados e módulos existentes para responder, por exemplo:
- “O que mudou na minha semana?”
- “Quais compromissos estão pendentes?”
- “Quais compras estão relacionadas a esta garantia?”
- “O que preciso resolver hoje?”

A IA deve consultar fontes autorizadas, citar ou indicar de onde veio a informação e diferenciar fatos de inferências. Não deve ser um chatbot genérico desconectado do sistema.

## 5. Melhorias técnicas e manutenção contínua

Não são necessariamente projetos independentes; devem entrar no ciclo de manutenção conforme evidência:
- desempenho e carregamento inicial, especialmente no iPhone;
- atualização ao retornar ao app, sem perder formulários;
- confiabilidade de notificações e destinos;
- qualidade da Busca global;
- backup e recuperação de arquivos;
- segurança de dependências e integrações;
- consistência entre documentação, migrations e produção;
- testes direcionados por risco.

### Política de testes

Não executar a suíte completa automaticamente após toda alteração.

- Documentação/texto: conferir arquivos e testes documentais relevantes.
- CSS isolado: validar telas afetadas e temas relevantes.
- JavaScript de módulo: testes unitários e funcionais do módulo.
- Rotas/navegação: testes de rota, login e permissões.
- Componentes compartilhados: regressão visual nos papéis e temas afetados.
- Núcleo, banco, autenticação, permissões, Service Worker/PWA ou mudanças transversais: ampliar a regressão e executar a suíte completa quando o risco justificar.
- CI obrigatória conforme as regras do repositório.
- Se um teste direcionado falhar ou revelar impacto maior, ampliar a investigação.
- Relatar quais testes foram executados e por que são suficientes.

## 6. Itens antigos que exigem reconciliação antes de serem chamados de pendências ativas

A documentação histórica contém decisões e estados de diferentes datas. Antes de retomar qualquer item, verificar código, produção e decisões mais recentes.

Exemplos:
- migrations 050, 059 e 060 e suas conferências;
- propostas 041 e 044;
- integração fiscal e funções deliberadamente adiadas;
- etapas antigas do RAC Intelligence;
- pendências de robôs e workflows;
- registros históricos de Inbox e integrações;
- eventuais diferenças entre documentação antiga e estado atual publicado.

Não reaplicar migrations nem publicar funções com base apenas em uma tabela histórica. Fazer conferência somente leitura e seguir o procedimento documentado.

## 7. O que não priorizar agora

Com base nas decisões já registradas:
- não iniciar outro redesign amplo do RAC Tech após validação do proprietário;
- não migrar a aplicação para React, Vue, Svelte ou outro framework sem benefício mensurável;
- não introduzir n8n sem necessidade concreta;
- não reescrever módulos estáveis sem evidência;
- não recriar os antigos Lotes 7 e 8 sem nova decisão;
- não construir chatbot como interface principal;
- não usar IA para cálculos que pertencem ao banco ou ao núcleo;
- não fazer rastreamento contínuo de localização;
- não implementar scraping de serviços sem permissão;
- não duplicar funcionalidades ou armazenamentos já existentes.

## 8. Recomendação de sequência para o próximo ciclo

Esta é uma recomendação para discussão, não uma decisão tomada.

| Ordem sugerida | Frente | Justificativa |
|---:|---|---|
| 1 | RAC Inbox — conclusão e integração | Aproveitar a base existente e consolidar as fontes de e-mail |
| 2 | RAC Financeiro Inteligente | Construir sobre Compras e dados já disponíveis |
| 3 | RAC Intelligence — Etapa B | Conectar os módulos e entregar atenção proativa |
| 4 | Memórias — backup e integração | Proteger arquivos e conectar o acervo |
| 5 | Família e Casa | Evoluir conforme necessidades reais |
| 6 | Saúde e Garmin | Aprofundar análises usando dados já coletados |

Uma alternativa estratégica é antecipar o RAC Intelligence caso o objetivo principal seja integrar as informações e criar uma experiência de central de comando. A escolha depende do benefício que o proprietário deseja priorizar.

## 9. Decisões que o proprietário precisa tomar

Antes de iniciar o próximo ciclo, decidir:
1. Qual será o projeto principal?
2. Haverá uma frente complementar ou foco em um projeto por vez?
3. O objetivo é criar novas funcionalidades, conectar o que existe ou equilibrar os dois?
4. Qual problema real deve ser resolvido primeiro?
5. Quais dados e integrações estão autorizados para essa frente?

Após a decisão, criar escopo fechado, entregas pequenas, dependências, critérios de aceite e testes proporcionais ao risco.

## 10. Como este documento deve ser usado

Quando o proprietário disser **“planejamento”**, recuperar e apresentar este documento como referência central, com:
- estado atual;
- frentes documentadas;
- propostas ainda não aprovadas;
- recomendação de sequência;
- decisões pendentes.

Sempre que houver uma nova decisão, entrega, adiamento ou cancelamento:
1. atualizar este documento;
2. preservar o histórico e a origem da decisão;
3. distinguir claramente concluído, em andamento, planejado, proposta e descartado;
4. atualizar os documentos específicos do módulo quando necessário.

Este documento é uma visão consolidada. Os documentos técnicos de cada módulo continuam sendo a fonte detalhada para implementação.

## 11. Documentos de referência

- [Roadmap geral](06-roadmap.md)
- [Decisões e pendências](07-decisoes-e-pendencias.md)
- [Frentes funcionais](08-frentes-funcionais.md)
- [Integrações e automações](05-integracoes-e-automacoes.md)
- [Arquitetura de inteligência](17-arquitetura-de-inteligencia.md)
- [Roadmap técnico do novo RAC](18-roadmap-tecnico.md)
- [Auditoria de consolidação](21-auditoria-de-consolidacao.md)
- [Documentação do Inbox](../inbox.md)
- [Documentação do RAC Hoje](../hoje.md)
- [Documentação de Saúde](../saude.md)
- [Documentação de Memórias](../rac-memorias.md)
- [Mapa do repositório](../mapa.md)
