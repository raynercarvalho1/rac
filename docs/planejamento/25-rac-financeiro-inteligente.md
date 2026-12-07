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
