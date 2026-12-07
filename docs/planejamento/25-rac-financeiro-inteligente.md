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
