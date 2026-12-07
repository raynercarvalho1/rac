# RAC Financeiro Inteligente — exploração e plano do MVP

**Estado:** exploração aprovada; implementação ainda não autorizada.  
**Início:** 06/12/2026.

## 1. Objetivo

Construir uma camada de inteligência financeira doméstica que analise os dados reais já registrados no RAC e produza diagnósticos, tendências, comparações, anomalias e oportunidades práticas de economia.

O primeiro MVP terá foco em **compras e consumo da casa**. Não deve simular controle completo de receitas, saldos bancários, cartões, dívidas ou compromissos que ainda não estejam disponíveis como dados confiáveis.

## 2. Decisões do proprietário

- A prioridade inicial é **inteligência financeira**, não um gestor financeiro completo.
- O primeiro escopo analisa principalmente compras e consumo doméstico com os dados já existentes.
- O controle representa a **casa como unidade financeira**, não cada pessoa individualmente.
- No início, as compras feitas nos cartões Mastercard do proprietário e da esposa podem ser tratadas em conjunto como um único **meio de pagamento lógico** para análise. Não separar por titular.
- A modelagem deve permitir cadastrar outros cartões/meios de pagamento no futuro e editar, ativar ou desativar esses cadastros sem perder o histórico.
- O agrupamento lógico não representa uma única conta bancária nem um único cartão físico. É uma dimensão de classificação configurável.
- Não implementar agora; primeiro concluir exploração, auditoria dos dados, regras e arquitetura.

## 3. Capacidades desejadas para o MVP

1. **Diagnóstico:** distribuição dos gastos por período, categoria, produto e estabelecimento.
2. **Tendências:** aumentos e reduções relevantes, com comparação justa entre períodos equivalentes.
3. **Preços:** evolução do preço unitário dos mesmos produtos, considerando unidade e quantidade.
4. **Consumo:** frequência, recorrência e concentração de compras.
5. **Anomalias:** valores, frequências ou variações fora do padrão, com critérios explicáveis.
6. **Oportunidades:** possíveis economias e substituições, sempre sustentadas por dados.
7. **Descobertas:** conclusões legíveis, com evidência, período analisado e grau de confiança.

## 4. Princípios de confiabilidade

- Cálculos determinísticos antes de IA generativa.
- Não apresentar inferência como fato.
- Não comparar períodos incompletos com períodos completos sem ajuste explícito.
- Exibir a origem, o período e a cobertura dos dados usados em cada análise.
- Sinalizar amostras pequenas, dados ausentes, categorias incertas e baixa confiança.
- Preservar os registros originais; normalizações devem ocorrer em camada derivada e auditável.
- Reaproveitar Central de Compras, RAC Intelligence, núcleo e sinais existentes; não criar motor concorrente.

## 5. Fases de trabalho

### Fase 0 — exploração e inventário (em andamento)
- Inventariar tabelas, views, colunas, relacionamentos, telas e rotinas existentes.
- Medir cobertura temporal e qualidade de notas, itens, produtos, categorias, estabelecimentos e meios de pagamento.
- Identificar duplicidades, campos ausentes, unidades incompatíveis e divergências.
- Confirmar escopo de acesso e isolamento dos dados da casa.

### Fase 1 — especificação analítica
- Definir indicadores e fórmulas.
- Definir regras de comparação e detecção de anomalias.
- Definir como tratar dados incompletos e baixa confiança.
- Priorizar análises que possam gerar ações úteis.

### Fase 2 — arquitetura e modelo
- Mapear reaproveitamento da arquitetura existente.
- Projetar normalizações e dimensões configuráveis, sem alterar a fonte original.
- Prever múltiplos meios de pagamento/cartões, com agrupamento inicial doméstico.
- Definir armazenamento, atualização, histórico e auditoria das descobertas.

### Fase 3 — MVP funcional
- Implementar somente após especificação e revisão técnica.
- Começar com cálculos reproduzíveis e dados existentes.
- Exibir evidências e limitações de cada conclusão.

### Fase 4 — validação e evolução
- Conferir resultados contra consultas SQL e registros de origem.
- Validar experiência no iPhone.
- Adicionar IA apenas para explicar e explorar resultados confiáveis.
- Ampliar para receitas, cartões, contas e compromissos somente quando houver fontes e decisão de escopo.

## 6. Inventário inicial já observado

Levantamento preliminar em produção realizado em 06/12/2026:
- 69 notas fiscais.
- 745 itens.
- 280 produtos cadastrados.
- 13 mercados.
- 0 registros na tabela `orcamentos`.
- Views identificadas incluem `compras`, `alimentacao_gastos`, `compras_creditos`, `compras_creditos_historico` e `radar_precos_final`.
- A cobertura observada nas notas vai de agosto a dezembro de 2026; dezembro está incompleto.
- A soma dos totais das notas e dos itens conferiu no levantamento preliminar.
- A tabela `pedidos` estava vazia na consulta inicial.
- Há variações textuais para formas de pagamento equivalentes e registros sem forma informada. A normalização deverá preservar os valores de origem.
- Categorias de maior volume observadas no histórico: Mercearia, Açougue/Frios e Bebidas. Isso é distribuição registrada, não prova de desperdício.

**Nota:** números e achados acima são uma fotografia da consulta realizada em 06/12/2026; precisam ser atualizados e aprofundados antes de virarem indicadores de produto.

## 7. Próxima atividade

Concluir a auditoria de qualidade: categorias ausentes/inconsistentes, identidade e unidade dos produtos, histórico de preços, meios de pagamento e cobertura temporal. Em seguida, propor indicadores com fórmulas e critérios de confiança. Nenhuma migration, alteração de schema ou mudança de interface está aprovada nesta fase.


## 8. Auditoria aprofundada de produtos e preços — 06/12/2026

Consulta de produção sobre os 745 itens:
- 745/745 possuem `produto_id` vinculado.
- 745/745 possuem quantidade positiva, unidade, valor unitário e valor total preenchidos.
- Unidades registradas: 435 itens em `un`, 309 em `kg` e 1 em `l`.
- Os 745 itens estão associados a 280 produtos cadastrados.
- Em 341 itens, a descrição original difere textualmente do nome canônico do produto. A amostra mostra abreviações e variações de caixa/texto; isso não prova vínculo errado, mas exige revisão de identidade e embalagem antes de comparar preços.
- Foram encontradas 70 linhas em que `quantidade × valor_unitario` difere do `valor_total` bruto. A diferença é explicada pelo campo `desconto`: em todos os 745 registros, `valor_total = quantidade × valor_unitario − desconto` dentro da tolerância de R$ 0,02. Não tratar essas diferenças como erro de dados.
- Soma dos descontos registrados nos itens: R$ 694,25.
- Exemplo de risco de comparação: o cadastro canônico “Água Mineral Cristal Selec 12un” aparece com descrições de 12 e 24 unidades. O preço unitário por unidade pode ser comparável, mas o preço por embalagem não é. É necessário validar conteúdo/volume da embalagem.
- Há produtos com muitas descrições diferentes vinculadas ao mesmo cadastro, como Queijo Mussarela Fatiado (11 descrições em 23 ocorrências) e Pão Francês (6 descrições em 22 ocorrências). A normalização por produto ajuda, mas não substitui a validação de marca, tamanho, conteúdo e apresentação.
- A base já permite começar séries históricas de preço unitário para produtos recorrentes, mas comparações entre estabelecimentos e embalagens devem ter confiança explícita.

### Regra analítica proposta para preço

1. Preservar descrição e valores originais da linha da nota.
2. Usar o produto canônico como primeiro agrupamento, sujeito à validação de identidade.
3. Calcular custo líquido unitário a partir do valor líquido: `(quantidade × valor_unitario − desconto) / quantidade`, quando quantidade for válida.
4. Para itens pesáveis, comparar preço por kg (ou unidade-base compatível); para líquidos, converter para litro apenas quando o volume da embalagem estiver identificado com segurança.
5. Para produtos vendidos por unidade/embalagem, não comparar embalagens com conteúdos diferentes como se fossem idênticas. Se o conteúdo não for conhecido, marcar como não comparável.
6. Não declarar “mais barato” entre mercados sem controlar produto, apresentação, unidade-base, período e desconto.
7. Exigir número mínimo de observações e mostrar a cobertura da amostra antes de gerar tendência.

### Conclusão desta etapa

A qualidade estrutural dos itens é melhor do que a auditoria superficial sugeria: todos os itens têm produto associado e campos numéricos essenciais. O principal risco não é ausência de dados, mas **identidade semântica do produto e equivalência de apresentação/embalagem**. A próxima auditoria deve avaliar a consistência dos cadastros canônicos, categorias e histórico por mercado, sem modificar dados de produção.


## 9. Auditoria de categorias — 06/12/2026

- Os 745 itens possuem o campo principal `categoria` preenchido, distribuído em 13 valores distintos.
- O campo `categoria_item` está ausente em 742 dos 745 itens; há somente 2 valores distintos preenchidos.
- O campo `subcategoria` está ausente em 744 dos 745 itens; há somente 1 valor distinto preenchido.
- Para o MVP, a categoria principal existente é a base de agrupamento mais completa. Não depender de `categoria_item` ou `subcategoria` sem antes avaliar sua semântica e estratégia de preenchimento.
- Não preencher lacunas automaticamente por inferência sem revisão; preservar categoria original e manter qualquer classificação enriquecida em camada derivada, com origem e confiança.

**Conclusão atual da auditoria:** campos essenciais de preço e vínculo estão preenchidos; os principais pontos de atenção são identidade/apresentação do produto e granularidade de categorização. O histórico já suporta análises iniciais de preço por produto canônico e unidade, mas não todas as comparações entre embalagens ou categorias profundas.


## 10. Auditoria de descrições e apresentações — 06/12/2026

A consulta por estabelecimento e produto canônico confirma o problema relatado pelo proprietário: o mesmo produto aparece em várias descrições do mesmo mercado.

Exemplos observados:
- Confiança — Água Mineral Cristal Selec: 23 ocorrências e 5 descrições, incluindo `AGUA MIN.CRISTAL SELEC`, `AGUA MIN.CRISTAL SELEC 12`, `Água Mineral Cristal Selec 12un`, `Água Mineral Cristal Selec 24un` e `Água Mineral Crystal 500ml 12un`.
- Confiança — Guardanapo Uni 50 folhas: 19 ocorrências e 3 descrições equivalentes em abreviação/caixa.
- Confiança — Tomate Italiano: 18 ocorrências e 3 descrições, todas em kg.
- Reinaldo Chicarolli — Pão Francês: 14 ocorrências e 6 descrições; algumas descrições incluem o peso variável da compra (ex.: 0,361kg, 0,448kg, 0,468kg, 0,472kg).
- Confiança — Queijo Mussarela Fatiado: 12 ocorrências e 5 descrições, mas os textos indicam marcas/apresentações diferentes (Polenghi, Aurora, Piloto e peça/fatiado). Não assumir equivalência automática apenas pelo nome canônico atual.
- Reinaldo Chicarolli — Queijo Mussarela Fatiada: 11 ocorrências e 6 descrições; parte dos pesos na descrição representa peso efetivamente comprado, não tamanho fixo da embalagem.

A primeira consulta por descrição normalizada que estivesse associada a múltiplos produtos canônicos no mesmo estabelecimento não retornou ocorrências. Isso não elimina o problema: os exemplos acima mostram várias descrições agrupadas sob um mesmo produto canônico. Também é necessário investigar produtos canônicos duplicados com nomes diferentes, não apenas descrições repetidas.

### Modelo conceitual recomendado

Separar explicitamente:
1. **Produto (identidade):** o item comercial em si, com marca/variante quando relevante.
2. **Apresentação:** conteúdo líquido, peso/volume, quantidade por pacote, unidades por fardo/kit e tipo de embalagem. Apresentações diferentes não devem ser fundidas como equivalentes.
3. **Descrição de origem:** texto exato do cupom/pedido, ligado ao estabelecimento e à identidade/apresentação reconhecida. Uma descrição pode mudar ao longo do tempo.
4. **Observação de compra:** quantidade comprada, unidade de medida, preço, desconto, data e estabelecimento. Peso variável comprado (ex.: 0,448 kg de pão) não é conteúdo nominal da embalagem.

### Regras para resolução de identidade

- Criar normalização textual apenas para gerar candidatos, nunca para decidir sozinha que dois itens são iguais.
- Considerar estabelecimento, marca, variante, conteúdo da embalagem, unidade-base, código de barras/GTIN quando disponível e histórico de associações.
- Manter aliases por estabelecimento para descrições recorrentes; permitir várias descrições apontarem para a mesma identidade quando validadas.
- Permitir uma descrição apontar para identidades diferentes ao longo do tempo se o estabelecimento reutilizar códigos/textos para produtos distintos; nesse caso, usar contexto e vigência.
- Identificar candidatos automaticamente e exigir revisão para casos ambíguos. Registrar origem, confiança, responsável e histórico da decisão.
- Não fundir automaticamente queijo de marcas diferentes, versões diferentes ou itens com conteúdo divergente.

### Regras de comparação de preço

- Itens pesáveis vendidos em kg: comparar preço líquido por kg; a quantidade da linha é o peso efetivamente comprado.
- Produtos por unidade com conteúdo nominal conhecido: comparar custo por unidade-base (R$/kg, R$/L, R$/unidade de conteúdo) e manter preço por embalagem como métrica secundária.
- Pacotes/fardos: decompor quantidade de unidades por pacote e conteúdo por unidade. Ex.: pacote de 12 x 500 ml equivale a 6 L; pacote de 24 x 500 ml equivale a 12 L. Comparar preço por litro, não preço do pacote.
- Quando o conteúdo nominal ou a quantidade por pacote não estiver confirmada, marcar a comparação como inconclusiva, sem estimar silenciosamente.
- Quantidade da compra (ex.: 2 pacotes) não deve ser confundida com quantidade dentro de cada pacote (ex.: 12 unidades).
- Descontos devem ser distribuídos corretamente ao calcular o custo líquido. Em linhas com desconto total, usar o total líquido da linha e dividir pela quantidade/base apropriada.

### Próxima auditoria

Investigar duplicidades de produto canônico (produtos diferentes que representam o mesmo item), campos disponíveis para GTIN/código de barras e como a importação atual cria/associa produtos. Mapear também casos de descrições reutilizadas com identidades diferentes. Não alterar dados de produção nem consolidar cadastros nesta fase.


### Esclarecimento sobre itens pesáveis — 07/12/2026

O exemplo do Pão Francês não representa erro de cadastro nem divergência de embalagem. O peso que aparece na descrição (ex.: 0,361 kg ou 0,448 kg) é a quantidade efetivamente comprada naquela ocasião. O preço por kg pode variar legitimamente entre datas e estabelecimentos.

Regra analítica específica:
- Para itens vendidos por peso, manter a quantidade real comprada em cada linha e calcular o preço líquido por kg.
- A variação temporal do preço por kg é um sinal válido para histórico e tendências; não deve ser classificada como anomalia de cadastro.
- Só sinalizar anomalia de preço quando critérios estatísticos/temporais definidos indicarem variação atípica, nunca apenas porque o preço mudou.
- Não interpretar o peso variável da compra como conteúdo de embalagem ou apresentação comercial.


## Investigação do fluxo de importação e associação — 07/12/2026

### 1. Caminho da NF-e até o Mercado

Arquivos e responsabilidades confirmados:
- `nucleo.js`: leitura XML, normalização, conversão de unidades, correspondência de produto e montagem das decisões enviadas ao banco.
- `js/fiscal.js`: prepara as decisões antes do botão "Estou de acordo", consulta mercados/produtos/itens recentes e apresenta ao usuário o vínculo proposto.
- `supabase/059_central_fiscal_entrada_unica.sql`: RPC transacional que grava a nota e lança a compra no Mercado; valida se o produto escolhido pertence à casa e cria produto quando não há decisão válida.
- `docs/fiscal.md`: especificação do fluxo e das regras atuais.

### 2. Correspondência atual de produtos

A regra implementada em `NUCLEO.mkCasarProduto` é:
1. Apelido previamente associado à descrição normalizada.
2. Nome canônico igual após normalização (`mkChave`).
3. Similaridade Jaccard simétrica ≥ 70%, exigindo mesma unidade e sem empate dentro de 5 pontos.
4. Sem candidato seguro, cria produto novo.

A similaridade considera marca, tamanho e embalagem. Diferença de tamanho ou embalagem limita a pontuação a 50%; troca de marca/sabor/variante limita a 69%; empate ambíguo não escolhe candidato. A tela carrega até 1.000 produtos e 1.000 itens recentes para montar os apelidos. O banco, se não receber decisão válida, usa descrição anterior idêntica ou cria produto.

Limitações e riscos:
- A camada de apelidos é construída com descrições dos últimos 1.000 itens, sem chave própria por estabelecimento e sem vigência temporal.
- O mapa atual usa a descrição normalizada como chave e conserva o primeiro produto encontrado na leitura; não representa explicitamente contexto de loja, marca, apresentação ou validade do vínculo.
- A similaridade é por texto e unidade; não há identidade comercial independente da descrição.
- A correção manual existente no Mercado permite trocar `itens.produto_id`, renomear produtos e juntar produtos; juntar é uma ação manual que migra os itens para o produto escolhido e exclui os produtos secundários.
- A regra conservadora reduz falsos positivos, mas abre espaço para produtos duplicados quando abreviações não são expandidas ou quando os nomes mudam bastante.

### 3. Dados identificadores disponíveis na NF-e

O leitor XML em `nucleo.js` extrai `cProd` e `xProd`, além de quantidade, unidade, valor unitário, total e desconto. Não encontramos leitura/persistência de `cEAN` ou `cEANTrib` (GTIN) no fluxo auditado. O campo `codigo` atualmente guardado é o código interno do item do emitente (`cProd`), não deve ser tratado como GTIN universal.

Consequência: existe identificador de catálogo do fornecedor em parte das notas, mas não há hoje uma chave universal confiável para resolver identidade comercial. O modelo futuro pode guardar separadamente código do fornecedor e GTIN, sem confundi-los.

### 4. Unidades e itens vendidos por peso/volume

A NF-e reconhece unidades e converte:
- g → kg e quantidade dividida por 1.000;
- ml → L e quantidade dividida por 1.000;
- kg e L permanecem na unidade-base;
- outras unidades seguem como unidade (un).

A tabela de histórico do Mercado já separa o mesmo nome por unidade (kg, L, un), e a média atual é ponderada pela quantidade. Isso é adequado como base para itens pesáveis e volumétricos: 0,450 kg comprado é quantidade efetiva, não tamanho de embalagem.

Regra aprovada para a inteligência:
- Para todo item efetivamente vendido por massa ou volume, comparar preço por kg ou litro, preservando quantidade real de cada compra.
- Variação temporal do preço por kg/L é um fato econômico válido, não erro de cadastro.
- Não inferir apresentação comercial a partir da quantidade comprada.
- Para produtos embalados em unidades, a apresentação (ex.: 12 × 500 ml) é atributo separado e só permite conversão quando conteúdo estiver comprovado.
- Itens vendidos por unidade sem conteúdo conhecido não podem ser convertidos para kg/L.

### 5. Achado crítico: preço unitário bruto versus custo líquido

O cálculo atual de `mkcProduto` pondera `valor_unitario × quantidade` e não desconta `itens.desconto` no preço unitário médio. Já a importação fiscal grava desconto separado e pode ratear ajustes de cabeçalho/frete/despesas em `valor_total`; portanto, o valor unitário bruto e o custo líquido efetivo podem divergir.

Para o RAC Financeiro Inteligente, não reutilizar cegamente `valor_unitario` como preço efetivo. Camada analítica derivada deve calcular, por linha:
`custo_liquido_total = valor_total` (desde que confirmado que o campo já representa o total líquido rateado) e
`preco_liquido_por_unidade_base = custo_liquido_total / quantidade_base`.
Quando a origem tiver `valor_total` bruto e desconto separado sem rateio, calcular `(valor_total - desconto) / quantidade_base`. A regra deve ser específica por origem e validada contra as RPCs/importadores para não descontar duas vezes nem ignorar frete/desconto de cabeçalho. Preservar sempre preço unitário original, desconto e total originais.

### 6. Direção arquitetural recomendada

Não substituir a correspondência atual por fuzzy mais agressivo. Evoluir para uma resolução em camadas, com evidências:
1. Identidade do produto comercial (marca/variante quando relevante).
2. Apresentação/conteúdo nominal, separado da quantidade efetivamente comprada.
3. Identificador do fornecedor por estabelecimento (`cProd` + emitente/CNPJ e contexto temporal).
4. GTIN quando realmente fornecido e validado.
5. Alias de descrição por estabelecimento, associado a identidade/apresentação validada e com histórico/vigência.
6. Similaridade textual apenas como geradora de candidatos, nunca como confirmação automática em casos ambíguos.
7. Revisão humana para divergência de marca, variante, conteúdo ou unidade.

### 7. Escopo ainda não implementado

Esta investigação foi somente leitura. Nenhuma migration, alteração de schema, dado de produção ou lógica do site foi modificada. Próxima etapa: fechar o desenho de entidades e regras de resolução, validar os cálculos líquidos por origem (NF-e, importação manual/Excel e demais entradas), e só então apresentar o plano de implementação/migrations.


### 8. Outras origens de compra e tratamento dos valores

A auditoria também verificou a importação de planilha do Mercado (`mercado.js`):
- Produto é localizado por nome literal (`prods[x.item]`); se não existir, cria um produto com o mesmo texto da planilha. Não usa a correspondência aproximada da NF-e.
- A planilha pode fornecer quantidade, unidade, valor unitário e valor total. Unidade diferente de kg/L vira `un`.
- O desconto é extraído de `observacao` (`descontoDe(x.obs)`) e gravado separadamente; o valor unitário importado não é recalculado automaticamente pelo desconto.
- A importação cria nota e itens diretamente pelo cliente, em sequência, sem uma transação única envolvendo todas as notas/itens; a rotina pula notas já identificadas pela combinação de mercado, número e data.

Implicações:
- A origem Excel pode conter valor unitário bruto, total da linha e desconto separado. Não presumir que `valor_total` já seja líquido sem validar a semântica da planilha e do campo de observação.
- O fluxo fiscal rateia ajuste total nos itens e grava desconto separado; é outra regra de origem e deve ser tratada separadamente.
- A camada analítica deve guardar `origem`, fórmula aplicada, valor original e componentes usados no cálculo. Não sobrescrever os dados importados.
- A fórmula líquida precisa evitar dupla contagem de desconto: usar total líquido já rateado quando comprovado; caso contrário subtrair o desconto de item uma única vez. Desconto geral e frete exigem política explícita de rateio.

### 9. Situação do documento de exploração

A investigação do fluxo de NF-e, do núcleo de correspondência, do histórico de preços e da importação Excel foi registrada nesta seção. A PR #229 continua aberta; a última consulta de Actions para o commit de documentação não retornou workflow run. Não há implementação nem migration nesta etapa.

### 10. Regra de produto: identificadores são auxiliares, nunca bloqueios — 07/12/2026

O proprietário reforçou uma restrição funcional importante, baseada em problemas anteriores de entrada de notas: o aprofundamento do cadastro e da identificação de produtos não pode dificultar nem impedir a importação/entrada de uma nota.

Princípio obrigatório para qualquer evolução:
- **A gravação da nota deve funcionar mesmo sem GTIN, cProd, alias, apresentação ou correspondência segura.**
- Identificadores e metadados servem para melhorar sugestões, reduzir duplicidades e enriquecer análises; são recursos auxiliares, não requisitos para concluir a entrada.
- Se não houver correspondência confiável, o fluxo atual deve continuar permitindo registrar a nota e criar um produto novo/provisório conforme o comportamento existente. A revisão e o aperfeiçoamento do vínculo podem ocorrer depois.
- Ambiguidade de produto deve gerar indicação/revisão quando útil, nunca bloquear a transação nem obrigar o usuário a resolver o cadastro naquele momento.
- Não tornar GTIN obrigatório, não exigir preenchimento manual de código e não rejeitar uma nota por ausência ou inconsistência desses dados.
- Toda alteração futura no fluxo de importação deve preservar a experiência de entrada e incluir testes de regressão para cenários sem identificadores, com descrições variáveis e com correspondência ambígua.
- A implementação deve ser incremental e compatível com os fluxos existentes; não substituir a lógica atual por uma validação cadastral mais rígida.

Sobre GTIN: a hipótese do proprietário é que sua utilidade prática seja maior em produtos de NF-e do que em cupons fiscais de supermercado, nos quais pode frequentemente estar ausente ou não ser lido. Isso deve ser confirmado por amostragem das fontes reais antes de orientar o desenho. Independentemente do resultado, a ausência de GTIN nunca será impeditiva.

**Decisão de arquitetura:** separar a confirmação da compra da resolução perfeita da identidade comercial. Primeiro registrar fielmente a operação; depois, quando houver evidência suficiente, enriquecer ou sugerir a associação do produto sem alterar silenciosamente o histórico.

## 11. Auditoria de valores por origem e views analíticas — 07/12/2026

### 11.1 Estrutura efetiva em produção

A leitura do schema de produção confirmou:
- `notas_fiscais_itens`: `descricao`, `codigo`, `qtd`, `unidade`, `unidade_original`, `unitario`, `total`, `desconto`. Não há colunas próprias de GTIN/EAN, marca ou apresentação.
- `notas_fiscais`: guarda totais da nota, emitente/CNPJ, chave, formato de origem e situação; não guarda GTIN.
- `itens`: guarda `quantidade`, `unidade`, `valor_unitario`, `valor_total`, `desconto`, `descricao` e `produto_id`; não guarda origem técnica por linha nem fórmula aplicada.
- `produtos`: identidade atual simples (`nome`, `categoria`, `unidade`, `subcategoria`), sem marca, GTIN ou conteúdo de apresentação.

O campo `notas_fiscais_itens.codigo` recebe `cProd` no parser XML atual. É código interno do item no catálogo do emitente, não GTIN universal. O parser central auditado lê `cProd`, `xProd`, `qCom`, `vUnCom`, `vProd` e `vDesc`; não lê `cEAN` nem `cEANTrib`. Também não há persistência desses campos no schema. Portanto, não há GTIN disponível no fluxo atual. Não foi medida a taxa de preenchimento de GTIN em XML externo, e a amostra de produção ainda é pequena para inferir cobertura geral.

Consulta de produção por `notas_fiscais.formato_origem`:
- imagem: 198 notas e 198 linhas fiscais;
- PDF: 16 notas e 16 linhas fiscais;
- XML: 3 notas e 3 linhas fiscais.

Esses totais são a fotografia atual da base fiscal consultada; não representam a cobertura geral de GTIN, e o fato de haver uma linha por nota nesta consulta não deve ser generalizado para outras bases.

### 11.2 NF-e/NFC-e XML — origem fiscal

O parser XML central extrai:
- Item: `cProd`, `xProd`, `qCom`, `vUnCom`, `vProd`, `vDesc`.
- Cabeçalho: `vProd`, `vDesc`, `vFrete`, `vOutro`, `vTotTrib`, `vNF`, além de componentes fiscais lidos pelo normalizador (seguro, ST, FCP ST, IPI, II, IPI devolvido e ICMS desonerado).
- O parser não extrai `cEAN`/`cEANTrib`; `uCom` também não aparece na estrutura simplificada do parser XML legado, embora o fluxo fiscal principal normalize unidade a partir do XML.

A gravação fiscal (034) mantém o total do item (`vProd`) e o desconto do item (`vDesc`) em colunas separadas em `notas_fiscais_itens`. O validador da trilha de foto/PDF (037/039) também trata o total da linha como bruto e o desconto como componente separado, comparando descontos de linha com o desconto declarado no cabeçalho quando ambos existem.

**Atenção à entrada no Mercado (059; caminho usado também pela confirmação de foto/PDF):**
- A RPC calcula a base inicial de cada linha como `max(total - desconto, 0)`.
- Usa `valor_a_pagar` quando disponível; caso contrário usa `valor_total` fiscal.
- Rateia proporcionalmente o fator entre as linhas para fazer a soma lançada no Mercado fechar com o total escolhido; o último item absorve arredondamento de centavos.
- Grava o valor rateado em `itens.valor_total`.
- Grava em `itens.desconto` o desconto original mais eventual redução adicional causada pelo rateio. Quando o rateio aumenta o item (por exemplo, frete/despesa rateada), esse aumento fica embutido em `valor_total`, não como desconto negativo.

**Regra segura para a camada analítica desse caminho:** depois da entrada via 059, `itens.valor_total` é o custo final alocado da linha e deve ser usado diretamente como custo líquido total. Não subtrair `itens.desconto` novamente. `valor_unitario` é derivado do bruto fiscal e não necessariamente representa o custo unitário líquido rateado. Para preço líquido por kg/L, dividir o `valor_total` alocado pela quantidade já convertida para kg/L. Preservar o desconto separado apenas como informação de origem/auditoria, não como nova dedução.

A RPC 059 não bloqueia a criação do produto por falta de decisão/identificador: se não houver decisão válida, tenta reutilizar descrição exata e, caso não encontre, cria produto. Essa tolerância deve ser preservada.

### 11.3 Importação Excel

O importador `mercado.js`:
- Lê coluna obrigatória `Valor Total`, coluna opcional de valor unitário, quantidade e unidade.
- Extrai um desconto numérico da observação por `descontoDe(obs)`.
- Grava `valor_unitario` com o valor da planilha, `valor_total` com a coluna Valor Total e `desconto` separadamente.
- Não recalcula `valor_total` nem `valor_unitario` ao extrair o desconto.
- O total da nota é a soma dos `vt` importados.

**Conclusão:** a semântica líquida/bruta da coluna `Valor Total` depende do arquivo/relatório que originou a planilha. O código não permite concluir que o valor já seja líquido ou bruto. Não subtrair automaticamente o desconto do Excel sem conhecer o contrato da planilha. Na camada analítica, classificar como custo líquido confirmado apenas quando a origem do arquivo ou uma regra validada esclarecer a semântica; caso contrário, manter como valor informado com confiança limitada e não misturar em comparação de preço líquido.

### 11.4 Entrada manual e outras origens

O schema e a view `compras` não guardam um discriminador por linha para diferenciar com segurança inserção manual de outros caminhos, além de `notas.fonte` no cabeçalho (`excel`, `qr`, `foto`, `manual`). A view `compras` apenas projeta os campos de `itens` e `notas`; não calcula custo líquido nem ajusta desconto.

A semântica de cada formulário/manual e de eventuais gravações diretas precisa ser mapeada individualmente antes de definir a fórmula. Não presumir que todo `valor_total` seja líquido, nem que todo desconto precise ser subtraído. Os pedidos online usam `pedidos`/`pedido_itens`, têm subtotal, taxas, descontos e total pago próprios; devem permanecer em trilha analítica separada até que a composição por item e o rateio de taxas/descontos sejam comprovados.

### 11.5 View `compras` e impacto no histórico atual

A definição em produção da view `compras` retorna diretamente `itens.valor_unitario`, `itens.valor_total` e `itens.desconto`; não normaliza custo líquido. A rotina atual de histórico de preços (`mkcProduto`) calcula médias ponderadas com `valor_unitario × quantidade` e não desconta explicitamente `itens.desconto`. O histórico atual, portanto, não é uma base confiável de preço líquido uniforme entre origens sem classificar primeiro a semântica da linha.

A view `alimentacao_gastos` soma o valor de `compras.valor_total` e apresenta `compras.desconto` separadamente como metadado; pedidos online entram com `total_pago`, taxas, gorjeta e descontos em colunas próprias. Essa visão serve a gasto total registrado, mas não define custo líquido unitário por produto.

### 11.6 Evidência agregada consultada em produção

Consulta refeita em nível de nota, sem multiplicar o cabeçalho pelo número de itens (produção, 07/12/2026):
- imagem: 19 notas, 198 linhas; soma dos totais brutos dos itens = R$ 4.039,90; descontos por item = R$ 583,83; soma líquida das linhas = R$ 3.456,07; total do cabeçalho/valor a pagar = R$ 3.453,48.
- PDF: 10 notas, 16 linhas; bruto dos itens = R$ 1.218,39; descontos por item = R$ 0,00; soma líquida = R$ 1.218,39; total do cabeçalho/valor a pagar = R$ 1.165,97.
- XML: 2 notas, 3 linhas; bruto dos itens = R$ 163,00; descontos por item = R$ 8,15; soma líquida = R$ 154,85; total do cabeçalho/valor a pagar = R$ 154,85.

A consulta anterior havia confundido quantidade de linhas com quantidade de notas e, na junção, multiplicava os totais do cabeçalho por cada item. Os valores de itens e descontos estavam somados corretamente, mas os totais de cabeçalho precisam ser lidos pela agregação independente acima. Os totais por origem são uma fotografia da base atual, não prova de que todas as notas históricas passaram pelo mesmo caminho de gravação.

### 11.7 Fórmulas e classificação analítica propostas

Não criar uma fórmula universal. A camada derivada deve usar origem e proveniência:
1. **Entrada fiscal via RPC 059 no Mercado:** custo líquido total = `itens.valor_total`; custo líquido por unidade-base = `valor_total / quantidade_base`. Não deduzir `itens.desconto` outra vez.
2. **NF-e ainda na Central Fiscal, antes da entrada no Mercado:** valor bruto da linha = `notas_fiscais_itens.total`; desconto da linha = `notas_fiscais_itens.desconto`. Custo líquido preliminar = total − desconto; rateio de frete/despesas/impostos só conforme política explicitamente definida e consistente com total a pagar.
3. **Excel:** custo líquido não confirmado até conhecer a semântica da coluna `Valor Total` e da observação de desconto; não deduzir automaticamente.
4. **Manual/outros:** mapear o formulário e o significado dos campos antes de calcular; se não for possível provar, marcar como não comparável em preço líquido.
5. **Pedidos online:** manter separado; não misturar preço unitário de supermercado sem itemização e rateio confiáveis.

Para qualquer origem, preservar os campos originais, registrar origem, fórmula/versão, componentes e confiança em camada derivada. Para kg/L, usar quantidade efetiva convertida para unidade-base. Para unidade/embalagem, comparar por conteúdo nominal apenas quando confirmado.

## 12. CI da PR #229

O workflow `.github/workflows/testes.yml` declara evento `pull_request` e não tem filtro de caminhos que exclua Markdown. Após o último commit de correção de prioridade, o HEAD da PR é `f2e07249a9b637059949be23f894c1a2b050543c`; a execução associada é **Testes #733** (ID `47794551379`), ainda `in_progress` na consulta de 07/12/2026. Não declarar CI verde até observar a conclusão.

## 13. Arquitetura lógica proposta — 07/12/2026 (ainda não implementada)

A proposta separa três conceitos sem tornar nenhum deles requisito para registrar uma compra:

### 13.1 Produto canônico

Manter `produtos` como identidade usada pelo Mercado e pelos históricos existentes, evitando uma migração disruptiva de todos os consumidores atuais. A identidade representa o produto comercial; marca/variante devem fazer parte da identidade quando alterarem materialmente o produto (ex.: queijo de marcas diferentes), mas não precisam virar campos obrigatórios no primeiro passo.

A associação de cada linha a `produto_id` continua opcional no banco e a entrada da nota não depende de uma resolução perfeita. Produto novo/provisório continua permitido.

### 13.2 Apresentações

Criar, em fase futura, `produto_apresentacoes` vinculada a `produtos`, para descrever conteúdo nominal e embalagem, por exemplo:
- quantidade de conteúdo por unidade de embalagem;
- unidade-base do conteúdo (g/kg/ml/L/un);
- quantidade de unidades internas (ex.: 12);
- conteúdo total calculável (ex.: 12 × 500 ml = 6 L);
- tipo/descrição da embalagem;
- fonte da informação, confiança e estado de validação.

Apresentação é opcional. Itens pesáveis vendidos diretamente em kg/L podem não ter apresentação fixa. A quantidade efetiva comprada fica exclusivamente na linha da compra e nunca preenche automaticamente conteúdo nominal.

### 13.3 Aliases e identificadores comerciais

Criar, em fase futura, `produto_aliases` como camada de resolução, vinculada a produto e, quando conhecido, apresentação. Campos conceituais:
- casa/usuário;
- mercado e/ou CNPJ do emitente;
- tipo de origem (NF-e/NFC-e XML, foto/PDF, Excel, manual ou outro);
- descrição original e chave textual normalizada;
- código do fornecedor (`cProd`) separado do GTIN;
- GTIN (`cEAN`/`cEANTrib`) opcional e validado;
- produto e apresentação sugeridos/confirmados;
- estado (candidato, confirmado, rejeitado/inativo), confiança, evidência;
- vigência (início/fim), autor e data da validação.

Regras de unicidade propostas:
- Código do fornecedor só é único dentro do contexto do emitente/CNPJ e da origem/catálogo aplicável; nunca global.
- GTIN válido pode ser uma evidência forte, mas não deve ser obrigatório e não deve substituir a validação de marca/variante/apresentação quando o código estiver ausente, inválido ou divergente.
- Validar GTIN-8, GTIN-12, GTIN-13 e GTIN-14 pelo dígito verificador; remover pontuação/espaços antes da validação; valores zerados, placeholders e inválidos não identificam produto.
- Para aliases ativos, impedir duas associações confirmadas conflitantes para a mesma chave contextual. Histórico antigo deve ser encerrado por vigência/estado, nunca apagado.
- Descrição textual é chave contextual por mercado/emitente e período, não identificador global. Se houver conflito, registrar candidato ambíguo e pedir revisão apenas quando o usuário estiver otimizando o cadastro; não durante a entrada da nota.

### 13.4 Decisões e histórico

Evitar uma tabela de auditoria genérica adicional no primeiro desenho. A própria linha de alias pode guardar estado, evidência, confiança, validação e vigência. Uma tabela de eventos só será justificada se surgir necessidade concreta de trilha de várias decisões por alias, revisão concorrente ou auditoria detalhada. Registros originais de notas e itens permanecem imutáveis.

### 13.5 Fluxo de resolução sem bloqueio

1. A leitura/importação monta os itens e tenta sugerir produto com evidências disponíveis.
2. Se houver correspondência inequívoca, pode sugerir/reutilizar conforme as regras atuais e validações já existentes.
3. Se faltar identificador, a descrição variar ou houver empate, a nota continua gravável; o produto pode ser criado provisoriamente ou o vínculo permanecer pendente conforme compatibilidade com o fluxo atual.
4. Depois da gravação, a área de otimização pode agrupar candidatos, sugerir alias/apresentação e solicitar confirmação humana.
5. Só uma decisão confirmada atualiza o mapa de aliases; correções futuras não reescrevem silenciosamente valores nem a descrição original da compra.

### 13.6 Escopo recomendado de implementação futura

Implementar incrementalmente: primeiro adicionar leitura/persistência opcional de GTIN/código fornecedor sem mudar critérios de aceitação da nota; depois criar aliases e apresentações; por último melhorar sugestões e telas de revisão. Cada fase deve ter testes que comprovem que XML sem GTIN, foto/PDF com baixa identificação, produto ambíguo e falha na sugestão continuam permitindo a entrada da nota. Nenhuma etapa está autorizada a rejeitar uma nota por falta de metadados comerciais.

**Status:** arquitetura lógica proposta para revisão; nenhuma migration, alteração de schema, lógica de importação ou dado de produção foi executado.

### Atualização do CI — 07/12/2026

A execução 729 (commit `7d55963`) foi cancelada automaticamente quando novos commits chegaram à mesma PR, conforme a regra de concorrência do workflow. A execução 730 (commit `52324d8`) também foi substituída pela execução mais recente. A execução 731, ID `47794272338`, referente ao HEAD atual `858cbd6`, foi criada e estava pendente na última consulta. A PR permanece aberta; aguardar o resultado da execução 731 antes de qualquer merge.

## 14. Esclarecimento do proprietário sobre a origem real das notas — 07/12/2026

O proprietário esclareceu a operação predominante:
- A maioria das notas é de compras físicas em supermercados.
- Essas notas são enviadas como **fotografias** do cupom/nota do mercado.
- Nelas, o processo considera os valores dos itens e o total da nota, incluindo descontos.
- Compras pela internet são minoria e normalmente entram por **PDF**.
- O proprietário acredita que somente documentos de compras online podem conter/usar código de barras, mas não tem certeza; ele apenas envia o PDF. Isso ainda precisa ser verificado no parser e nos arquivos reais.
- Portanto, não se deve descrever o fluxo predominante como importação de XML de NF-e nem presumir que GTIN/código de barras esteja presente nas compras físicas.

### Correção da interpretação anterior

A auditoria anterior examinou a estrutura da Central Fiscal e da RPC 059, mas generalizou conclusões do caminho fiscal estruturado para a operação predominante baseada em fotos. Essa generalização não está justificada.

A consulta agregada mostrou registros classificados como `imagem`, `PDF` e `XML` em `notas_fiscais`, e origens `foto` e `excel` em `notas`; contudo, isso não prova por si só que todos os cupons físicos seguem exatamente a mesma fórmula ou que o PDF online contém GTIN. A operação descrita pelo proprietário passa a ser a referência para a investigação.

### Diretriz revisada para a próxima auditoria

1. Priorizar o caminho de foto de cupom físico: OCR/extração, confirmação dos itens, cálculo dos descontos, total conferido e gravação na nota/itens.
2. Confirmar no código e em amostras reais se o valor de cada item já é líquido, se desconto é por linha ou global, e como o total final é reconciliado. Não aplicar dedução extra sem evidência.
3. Auditar separadamente o caminho PDF de compras online, sem assumir que o PDF seja XML estruturado ou contenha GTIN.
4. Tratar GTIN como informação opcional que pode eventualmente aparecer em alguns documentos; não é pressuposto nem requisito da operação predominante.
5. Só depois comparar os caminhos e formalizar fórmulas por origem. Enquanto isso, nenhuma fórmula inferida da RPC 059 deve ser aplicada indiscriminadamente a notas de foto ou PDF.

**Correção de prioridade:** o mapeamento de formulário manual/Excel deixa de ser a pendência principal imediata. A prioridade é provar o caminho foto → itens/valores/descontos → total da nota, seguido do caminho PDF online. A arquitetura deve refletir os fluxos realmente usados, não um fluxo fiscal teórico.


## 15. Auditoria do fluxo predominante de foto de cupom — 07/12/2026

### 15.1 O caminho real no site

O caminho de foto não é o leitor XML `fxLerArquivo`. Esse leitor inicial é legado e aceita apenas XML. O caminho usado para foto/PDF é separado:

1. `js/fiscal.js` — `fxIA(files)`: recebe os arquivos escolhidos, verifica o conteúdo/mime pelo cabeçalho (`fxCabecalho` + `NUCLEO.nfArquivoIA`), agrupa os arquivos (`nfLoteIA`) e impede PDF com conteúdo ativo.
2. **Foto:** `fxPreparar` chama `iaFoto` para preparar as imagens e `fxQrFotos` para tentar ler o QR localmente. A foto vai como imagem multimodal à IA; não há Tesseract/OCR local nesse caminho. O QR é uma leitura auxiliar no aparelho, não é enviado à IA.
3. **PDF:** `fxPdfParaImagens` usa PDF.js para extrair texto e desenhar as páginas como JPEG (até o limite definido); o texto é mascarado para CPF e enviado junto das imagens. O QR também é tentado localmente.
4. `racIA("fiscal","fiscal.nota",...)` chama a Edge Function `supabase/functions/rac-ia/acoes.ts`, ação `fiscal.nota`, modelo Claude Sonnet 5.5. A resposta estruturada é validada na Edge Function; a tela não fala diretamente com o provedor.
5. `NUCLEO.nfLerIA` converte o JSON para a estrutura comum; `NUCLEO.nfNormalizar` normaliza unidades, números, cabeçalho, pagamentos e itens; `nfQrConferir` só complementa/confronta a chave quando o QR local é legível. A chave não é requisito para a entrada revisada de foto/PDF.
6. A tela mostra itens, valores, confiança, incertezas e validação. `fxEditor` permite correção; ao aplicar, chama `nfCorrigir` → `nfNormalizar` e atualiza a validação.
7. No clique em **Estou de acordo**, `fxSalvarDoc` recalcula hashes SHA-256, monta o payload por `nfParaGravarDoc`, verifica duplicidade antes de upload, envia os originais ao Storage privado `familia` e chama `nota_fiscal_confirmar` com formato `doc`. A mesma tentativa usa identificador de idempotência.
8. No banco, `nota_fiscal_confirmar` chama `nota_fiscal_salvar_doc` (037/039) para gravar nota, itens fiscais, documentos e tentativa. Depois registra a confirmação em `notas_fiscais_entradas` e chama `nf_entrada_processar` → `nf_mercado_lancar` para criar a compra e os itens do Mercado. A falha do lançamento no Mercado não desfaz a nota fiscal; a entrada fica marcada para recuperação.

Arquivos principais: `js/fiscal.js`, `nucleo.js`, `supabase/functions/rac-ia/acoes.ts`, `supabase/037_notas_fiscais_foto_pdf.sql`, `supabase/039_nota_foto_sem_chave.sql`, `supabase/059_central_fiscal_entrada_unica.sql` e `supabase/060_central_fiscal_rotinas.sql`.

### 15.2 Semântica dos valores extraídos da foto/PDF

O contrato da IA em `acoes.ts` é explícito:
- `total` do item é o valor impresso da linha **antes** do desconto.
- `desconto` do item é o desconto da linha quando identificado; zero quando não houver.
- `total_produtos` é o total de produtos impresso no cabeçalho; `descontos` é o desconto total; frete e outras despesas são campos separados.
- `total` do cabeçalho é o valor total da nota; `valor_pago` é o valor efetivamente pago quando aparece.
- A IA deve manter todas as casas decimais impressas e marcar campos/itens incertos; não deve completar texto ilegível.

A Edge Function valida tipos, faixas, formato e estrutura dos dados, remove CPF detectado e limita os itens. O núcleo não transforma o total da linha em líquido nessa etapa: mantém `item.total` e `item.desconto` separados. A validação do banco (037/039) refaz a conta:
- soma dos totais brutos dos itens contra `valor_produtos`;
- soma dos descontos das linhas contra `valor_descontos`, quando os dois estão presentes;
- total da nota = soma bruta dos itens − desconto do cabeçalho + frete + outras despesas + componentes fiscais aplicáveis.
Diferenças acima da tolerância são divergência; não são corrigidas silenciosamente na nota fiscal original.

**A transformação ocorre na entrada do Mercado (059), não na extração da foto:** o banco calcula cada linha líquida inicial como `max(total_da_linha − desconto_da_linha, 0)`; escolhe `valor_a_pagar` quando preenchido, senão `valor_total`; e aplica um fator proporcional a todas as linhas para que a soma lançada feche exatamente com esse total. O último item absorve o arredondamento. Frete, despesas e descontos de cabeçalho, assim como diferenças entre soma líquida das linhas e total a pagar, acabam incorporados proporcionalmente nos valores das linhas do Mercado.

Na tabela `notas_fiscais_itens`, os valores brutos e descontos permanecem separados. Na tabela `itens` do Mercado, `valor_total` é o valor final alocado/rateado; `desconto` guarda o desconto original mais eventual redução adicional do rateio. Portanto, para notas que passaram por essa RPC, usar `itens.valor_total` como custo total final e **não subtrair `itens.desconto` novamente**. O `valor_unitario` do Mercado é derivado do unitário impresso e não necessariamente reflete o rateio líquido final.

### 15.3 Evidência de produção e limites

Consulta agregada independente em produção, por `notas_fiscais.formato_origem`, em 07/12/2026:
- imagem: 19 notas / 198 linhas; R$ 4.039,90 de total bruto das linhas; R$ 583,83 de descontos; R$ 3.456,07 de soma líquida das linhas; R$ 3.453,48 de total do cabeçalho/valor a pagar.
- PDF: 10 notas / 16 linhas; R$ 1.218,39 bruto; R$ 0,00 de desconto; R$ 1.218,39 líquido das linhas; R$ 1.165,97 de total do cabeçalho/valor a pagar.
- XML: 2 notas / 3 linhas; R$ 163,00 bruto; R$ 8,15 de descontos; R$ 154,85 líquido das linhas; R$ 154,85 de total do cabeçalho/valor a pagar.

Esses agregados mostram que, na amostra atual, a soma líquida das linhas nem sempre coincide com o total do cabeçalho — especialmente em PDF — e justificam o rateio aplicado na entrada do Mercado. Eles não provam que a IA leu corretamente cada documento nem que cada nota histórica foi processada pela mesma versão da RPC.

### 15.4 Pontos de atenção encontrados

- A origem fiscal distingue `imagem` e `pdf`, mas a RPC 059 grava `notas.fonte = 'foto'` para qualquer origem diferente de `xml`. Assim, o cabeçalho da compra no Mercado não distingue foto de PDF; a distinção permanece na Central Fiscal.
- O campo `codigo` é opcional e a IA só o devolve se aparecer no documento. Não é tratado como GTIN validado; o fluxo de foto não depende de código de barras.
- A confirmação única exige ao menos 60% de confiança para foto/PDF na função atual `nota_fiscal_confirmar` (060). A tela também bloqueia abaixo desse piso; divergência de conta, dados essenciais ausentes, nota cancelada/rejeitada, duplicidade e conflito de QR são impedimentos próprios.
- A instrução de sistema da IA ainda diz que confiança abaixo de 0,9 deve ser sinalizada; isso é uma orientação de leitura, não o limite final de confirmação. A regra efetiva do banco para confirmação única é 0,60.
- O leitor XML antigo `fxLerArquivo` não deve ser usado como descrição do fluxo de foto. O comentário de topo de `js/fiscal.js` resume XML e foto/PDF, mas não aponta claramente para `fxIA`, `fxPreparar`, `fxSalvarDoc` e as RPCs.

### 15.5 Conclusão

O caminho predominante informado pelo proprietário está implementado como **foto → leitura multimodal por IA → normalização/validação → revisão humana → Storage privado → gravação fiscal → entrada no Mercado**. Não é um OCR local tradicional. Os campos da linha são extraídos como bruto + desconto separado; o custo final líquido é formado depois, na RPC 059, pelo desconto da linha e pelo rateio para fechar com o total a pagar.

**Conclusão da auditoria:** por decisão expressa do proprietário, os lançamentos já aceitos no RAC são considerados corretos. A amostra está encerrada para fins operacionais; não será exigida re-leitura dos originais nem será solicitado o reenvio dos arquivos em auditorias futuras. A auditoria técnica continua baseada nos registros, cálculos, vínculos, tentativas e logs já armazenados. Uma nota só será reaberta diante de divergência concreta nos próprios dados do sistema.


### 15.6 Correções de implementação identificadas na auditoria estática — 07/12/2026

A comparação entre o contrato da Edge Function rac-ia em produção (v27) e o consumidor em js/fiscal.js encontrou um defeito de rastreabilidade: o contrato retorna o modelo em resposta.consumo.modelo, mas a tela lia resposta.modelo, campo que não existe no tipo Resposta. A consulta da população encontrou **21 tentativas por foto e 10 por PDF**; nas 31, modelo_ia está nulo, mas ia_uso_id está preenchido e ia_uso confirma Anthropic / claude-sonnet-5-5. Portanto, a falha afeta a rastreabilidade de todas as tentativas registradas, não a extração nem a cobrança. O código passa a ler o campo correto; **registros históricos não serão reescritos**.

Também foram alinhados os textos da confirmação humana: o botão que efetivamente chama nota_fiscal_confirmar e o botão de notas antigas sem confirmação passam a exibir **“Estou de acordo”**, conforme a decisão registrada. Antes, a tela dizia “Salvar compra”, apesar de a documentação e o fluxo de banco tratarem esse clique como consentimento explícito. Comentários antigos que citavam piso de 90% foram atualizados para refletir o piso de 60% da confirmação única (060). A validação antiga 037/039 permanece intacta; a confirmação única envia a marca de revisão humana e a RPC 060 aplica o piso efetivo de 60%.

#### Amostra real preparada para conferência visual

Foram selecionadas cinco notas do fluxo atual, todas com tentativa de IA concluída e entrada no Mercado concluída. A seleção cobre descontos por item, desconto apenas no cabeçalho, ausência de desconto e confiança mínima:

| Emissão | Estabelecimento | Itens | Originais | Desconto registrado | Confiança |
|---|---|---:|---:|---:|---:|
| 16/11/2026 | Confiança Sorocaba II | 21 | 3 imagens | R$ 2,59 no cabeçalho; R$ 0,00 nos itens | 80% |
| 18/11/2026 | JAD Zogheib | 20 | 1 imagem | R$ 1,68 em item | 80% |
| 27/11/2026 | Supermercados Confiança | 14 | 1 imagem | R$ 0,00 | 80% |
| 30/11/2026 | Supermercados Confiança | 24 | 1 imagem | R$ 4,08 em itens | 80% |
| 05/12/2026 | JAD Zogheib | 26 | 1 imagem | R$ 1,68 em item | 60% |

Total: **5 notas e 7 imagens originais**. A amostra foi escolhida por variedade de estrutura e descontos, não por já parecer correta. O confronto precisa conferir descrição, quantidade/unidade, unitário, total bruto, desconto, total do cabeçalho e resultado lançado no Mercado, sem subtrair o desconto duas vezes de itens.valor_total.

#### Conferência aritmética de toda a população de fotos

Consulta independente em produção para as 19 notas com formato imagem:
- 0 divergências na equação fiscal recalculada pelo banco (itens brutos − desconto aplicável + frete + outras despesas + componentes − valor a pagar).
- 9 notas tinham total de produtos preenchido; 0 divergências entre esse total e a soma bruta das linhas.
- 18 notas tinham entrada no Mercado concluída ou já existente; 0 divergências entre a soma de itens do Mercado e o valor a pagar da nota.

Isso confirma consistência matemática dos registros e do rateio lançado. **Não confirma a leitura visual de descrição, quantidade, preço ou desconto pela IA**; os dados podem fechar matematicamente e ainda assim conter uma leitura errada.

Antes de pedir os arquivos, a auditoria conferiu os sete objetos no Storage: todos existem no bucket privado `familia`, e tamanho/MIME em `storage.objects` coincidem com `notas_fiscais_docs`. Isso confirma presença e metadados, não permite inspecionar o conteúdo visual.

**Decisão de encerramento:** a ausência de inspeção visual dos bytes originais não mantém a auditoria em aberto. O proprietário considera corretos os registros aceitos no RAC. Não solicitar anexos ou reenvio dos sete arquivos para repetir a auditoria. Em revisões futuras, usar primeiro os dados persistidos e só investigar um registro específico se houver divergência concreta no sistema.

**Produção:** nenhuma alteração de dados, schema, RPC ou Edge Function foi aplicada. As correções acima são de front-end/testes/documentação e devem passar pelo CI antes de qualquer publicação. A execução #734 verde pertence ao commit documental anterior; não valida estas novas alterações.



### 15.7 Encerramento da auditoria e regra para revisões futuras — 07/12/2026

O proprietário determinou que os documentos originais não serão uma exigência recorrente para validar notas que já foram aceitas e permanecem registradas no RAC. Para esta amostra, os lançamentos são considerados corretos e a auditoria está concluída. A conferência aritmética dos 31 registros, seus itens e documentos foi registrada em `docs/fiscal.md`.

Regra operacional permanente:
- Não solicitar novamente fotos, PDFs ou XML originais apenas para repetir a validação de notas já aceitas.
- Começar auditorias futuras pelos dados já armazenados no RAC: cabeçalhos, itens, descontos, totais, vínculos com Mercado, tentativas da IA, Storage/metadados e logs.
- Não reabrir registros aceitos sem divergência concreta, falha reproduzível ou evidência técnica nova nos próprios dados do sistema.
- Se surgir divergência, investigar somente os registros afetados; não reiniciar a auditoria inteira nem pedir novamente toda a documentação.
- A ausência do original não transforma um registro aceito em pendência.

A decisão não altera o funcionamento da Central Fiscal, não modifica dados históricos e não autoriza mudança em produção.


## 16. Auditoria de custo líquido, pagamentos e categorias — 07/12/2026

Consulta somente leitura aos dados atuais de produção, após a auditoria anterior.

### 16.1 Custo líquido dos itens — regra confirmada

População consultada: 745 itens vinculados a 69 notas, divididos por origem:
- Excel: 461 itens em 35 notas.
- Foto/Central Fiscal: 284 itens em 34 notas.

Em **todos os 745 itens**, dentro da tolerância de R$ 0,02, foi confirmada a identidade:

`valor_total + desconto = quantidade × valor_unitario`

Resultados agregados:
- Excel: soma de quantidade × valor unitário = R$ 6.248,52; soma de `valor_total` = R$ 6.198,70; descontos = R$ 49,81.
- Foto: soma de quantidade × valor unitário = R$ 6.251,05; soma de `valor_total` = R$ 5.606,62; descontos = R$ 644,44.

A relação foi satisfeita em 461/461 itens de Excel e 284/284 itens de foto. A diferença entre o bruto e o valor líquido é explicada pelo desconto registrado.

**Regra confirmada para o MVP:** usar `itens.valor_total` como custo líquido da linha para as duas origens atualmente presentes na base. Não subtrair `itens.desconto` novamente. Manter desconto como atributo explicativo/analítico, não como abatimento adicional. Essa conclusão vale para a população consultada e deve ser revalidada se novos importadores ou origens forem introduzidos.

A regra é coerente com a RPC fiscal: ela calcula o valor líquido e rateia o ajuste para fechar com o total pago. No Excel, a igualdade observada na base confirma o valor líquido persistido, embora o importador continue merecendo teste de regressão para novas planilhas.

### 16.2 Cadastro canônico, renomeação e união de produtos

O proprietário esclareceu o fluxo real de manutenção do catálogo: o nome impresso pelo estabelecimento pode variar entre compras para o mesmo produto (por exemplo, “Pão Francês 1” e “Pão Francês 3”). O RAC oferece uma tela para renomear produtos e unir dois cadastros em um único produto canônico, além de permitir a edição manual da categoria.

Portanto, nomes diferentes na linha da nota não devem ser tratados automaticamente como produtos diferentes. Para análise consolidada:
- `itens.descricao` preserva a descrição lançada na compra/nota e deve continuar disponível como evidência da origem;
- `itens.produto_id` liga a ocorrência ao cadastro de produto mantido pelo usuário;
- `produtos.nome` é o nome canônico atual para exibição e agrupamento;
- `produtos.categoria` é a classificação canônica atual escolhida pelo usuário.

A consulta de duplicidade textual dos 280 produtos encontrou 0 grupos com nomes normalizados idênticos e mesma unidade. Esse resultado não mede a qualidade da consolidação manual já feita nem prova ausência de produtos ainda não unidos.

A similaridade entre nomes pode ser usada apenas para sugerir possíveis uniões ao usuário. Não fazer fusão automática, não desfazer uniões existentes e não substituir a descrição original da nota pelo nome canônico. A consolidação deve respeitar o vínculo `produto_id` e o histórico de compras já associado ao produto.

### 16.3 Formas de pagamento

As 69 notas apresentam 12 grafias/descrições não vazias, além de 10 notas sem forma informada. Entre as variações há, por exemplo, “Cartão de Crédito”, “Cartão Crédito”, “Cartao Credito”, “Cartão de Crédito/Débito (TEF)” e “TEF”.

A dimensão analítica deve separar:
- valor original informado na nota;
- meio de pagamento normalizado (ex.: cartão, TEF, dinheiro, PIX, desconhecido);
- modalidade, quando comprovada (crédito/débito);
- bandeira ou cartão lógico somente quando houver evidência suficiente.

Não inferir bandeira, titular ou cartão físico a partir de textos genéricos. A decisão de agrupar inicialmente os Mastercard da casa como um meio lógico permanece uma regra configurável futura, não uma informação que os registros atuais provem em todas as notas.

### 16.4 Categorias editáveis e visão de compras

O proprietário esclareceu que a categoria do produto é deliberadamente editável: após o lançamento da nota, ele confere o produto e altera sua categoria quando necessário. A categoria inicial pode ser automática/provisória; a categoria atual do cadastro representa a classificação que o usuário escolheu para organizar aquele produto.

Regra funcional para o Financeiro Inteligente:
- usar `produtos.categoria` como categoria canônica atual nas análises por categoria;
- não classificar divergência entre `itens.categoria` e `produtos.categoria` como erro por si só;
- não tratar a mudança manual de categoria como corrupção do histórico: a reorganização das compras antigas daquele produto é comportamento esperado;
- preservar `itens.categoria` e `itens.categoria_item` como campos de origem/registro, sem sobrescrevê-los durante agregações;
- exibir a categoria atual escolhida pelo usuário e deixar claro que os relatórios históricos refletem o catálogo atual.

A definição atual da view `compras` prioriza `itens.categoria_item`, depois `produtos.categoria`, depois `itens.categoria`. Como `categoria_item` está preenchida em apenas 3 dos 745 itens consultados, a categoria do produto prevalece na maioria dos casos. Antes de usar a view sem adaptação, verificar se essas três exceções devem respeitar a categoria editável do produto; o requisito de negócio informado é que `produtos.categoria` seja a classificação canônica.

A view `alimentacao_gastos` usa `compras.valor_total` como valor e expõe `compras.desconto` separadamente. Como `valor_total` já é líquido na população atual, o valor não deve ser reduzido novamente pelo campo de desconto.

### 16.5 Limites e próximos passos

- A auditoria é uma fotografia da base de produção em 07/12/2026.
- Não foram alterados registros, cadastros, views, tabelas ou funções.
- A ausência de duplicidade textual exata não elimina duplicidades semânticas.
- Ainda falta aprofundar a cobertura temporal por produto/unidade/estabelecimento, identificar candidatos semânticos a duplicidade e formalizar o agrupamento de pagamentos.
- Antes de publicar indicadores, validar cada consulta analítica contra a soma dos registros de origem e mostrar cobertura, período e quantidade de observações.

**Estado:** regra de custo líquido confirmada para os 745 itens existentes; auditoria de pagamentos e categorias aprofundada; nenhuma implementação funcional ou alteração de produção autorizada.


### 16.6 Esclarecimento do proprietário sobre o catálogo — 07/12/2026

O proprietário confirmou que tanto a categoria quanto o nome do produto são editáveis no RAC. Estabelecimentos podem imprimir descrições diferentes para o mesmo item em compras distintas (ex.: “Pão Francês 1” e “Pão Francês 3”). A tela de produtos permite renomear e unir cadastros, mantendo um produto canônico escolhido pelo usuário. A categoria também pode ser corrigida manualmente após o lançamento da nota.

Esse é o comportamento desejado do catálogo, não uma inconsistência a ser eliminada. O Financeiro Inteligente deve usar o produto canônico e sua categoria atual para consolidar e classificar gastos, mas manter a descrição original de cada linha em `itens.descricao` para rastreabilidade. Sugestões automáticas de união podem existir futuramente, mas qualquer união deve depender de confirmação humana.
