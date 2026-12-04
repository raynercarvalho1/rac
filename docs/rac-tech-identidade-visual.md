# RAC Tech — identidade visual e contrato de implementação

**Estado:** direção de produto aprovada pelo dono em 04/12/2026.  
**Escopo:** experiência do dono em `html.logado:not(.casa)`.  
**Referência:** prancha de 10 telas RAC Tech aprovada na conversa de 04/12/2026.  
**Regra:** este documento substitui, para a experiência do dono, as direções Metis 3.6.0 / Dodger / Outfit anteriores. Não altera a identidade da Fernanda (`html.casa`).

## 1. Objetivo

Transformar o RAC em um ambiente pessoal de tecnologia com acabamento contemporâneo: precisão e foco de produto inspirados em Linear, organização modular inspirada em Notion e clareza/contensão visual inspiradas em Apple. Essas referências são princípios, não cópias de interfaces, marcas ou componentes proprietários.

A prancha aprovada é a referência visual de composição. O resultado precisa ser interface funcional, com dados reais e interações existentes, não uma imagem, um tema superficial ou um dashboard genérico.

## 2. Direção aprovada

- Personalidade: **tech, precisa, autoral, premium, silenciosa e funcional**.
- Tema escuro: referência primária de aparência; fundo azul-carvão profundo, superfícies em camadas, texto claro de alto contraste e azul elétrico para ações/seleção/foco.
- Tema claro: mesma linguagem e hierarquia, com superfícies claras frias, texto escuro, separação por planos e o mesmo azul elétrico. Não é uma skin branca genérica.
- Alternância de tema: manter a preferência explícita do usuário e persistência já existente. Não trocar automaticamente o tema escolhido.
- Composição: shell consistente, navegação clara, conteúdo com largura controlada, grid responsivo, cartões usados com parcimônia e hierarquia tipográfica nítida.
- Ícones: SVG linear consistente; não usar emoji como ícone funcional.
- Movimento: transições discretas e rápidas; respeitar `prefers-reduced-motion`.
- Densidade: informação útil sem poluição, sem espaços vazios artificiais e sem transformar cada dado em um cartão.

## 3. Paleta semântica inicial

Os valores abaixo são uma base de implementação, não licença para espalhar cores literais nos módulos. Centralizar tudo em tokens CSS e ajustar após captura/contraste.

### Tema escuro

| Token | Valor inicial | Uso |
|---|---|---|
| `--rt-bg` | `#080D18` | fundo global |
| `--rt-surface-1` | `#0E1626` | sidebar e superfície principal |
| `--rt-surface-2` | `#131F33` | cartões e painéis |
| `--rt-surface-3` | `#1A2941` | controles, hover e áreas internas |
| `--rt-border` | `#293A55` | divisores e bordas |
| `--rt-text` | `#F2F6FC` | texto principal |
| `--rt-text-muted` | `#A5B3C8` | texto secundário |
| `--rt-text-subtle` | `#7F90AA` | metadados |
| `--rt-accent` | `#4D8DFF` | ação, seleção, foco |
| `--rt-accent-hover` | `#70A5FF` | hover |
| `--rt-accent-soft` | `#172F55` | seleção suave |
| `--rt-success` | `#42C994` | sucesso |
| `--rt-warning` | `#F0B45C` | atenção |
| `--rt-danger` | `#FF687A` | erro/urgência |

### Tema claro

| Token | Valor inicial | Uso |
|---|---|---|
| `--rt-bg` | `#F4F7FC` | fundo global |
| `--rt-surface-1` | `#FFFFFF` | sidebar e superfície principal |
| `--rt-surface-2` | `#FFFFFF` | cartões e painéis |
| `--rt-surface-3` | `#EDF2F9` | controles e áreas internas |
| `--rt-border` | `#D9E2EF` | divisores e bordas |
| `--rt-text` | `#101828` | texto principal |
| `--rt-text-muted` | `#47566D` | texto secundário |
| `--rt-text-subtle` | `#66758B` | metadados |
| `--rt-accent` | `#246BEB` | ação, seleção, foco |
| `--rt-accent-hover` | `#1557D0` | hover |
| `--rt-accent-soft` | `#E8F0FF` | seleção suave |
| `--rt-success` | `#087A55` | sucesso |
| `--rt-warning` | `#9A5A08` | atenção |
| `--rt-danger` | `#C8324B` | erro/urgência |

**Obrigatório:** verificar contraste calculado em cada par efetivamente usado: texto normal ≥ 4,5:1; texto grande ≥ 3:1; controles, ícones informativos e limites necessários ≥ 3:1 (WCAG 2.2 AA). Não aceitar valores da tabela sem medição no contexto real.

## 4. Tipografia e escala

- Família de interface: escolher uma família sans contemporânea e legível, com pesos 400/500/600/700. Avaliar Inter como fallback, mas não manter a combinação antiga de fontes por inércia.
- Números tabulares para valores, métricas, datas e tabelas.
- Título de página: 28–32 px desktop; 24–28 px mobile.
- Título de seção: 18–20 px.
- Título de cartão: 14–16 px, peso 600.
- Corpo: 14–15 px.
- Metadados: 12–13 px; nunca reduzir abaixo de 12 px.
- Altura de linha confortável; evitar caixa alta em excesso e rótulos minúsculos.

## 5. Forma, espaçamento e elevação

- Unidade base: 4 px; escala recomendada 4, 8, 12, 16, 20, 24, 32, 40 e 48 px.
- Raios: 8 px para controles compactos, 12 px para cartões, 16 px para painéis/diálogos. Evitar arredondamento excessivo e aparência de template.
- Bordas finas e discretas; separar superfícies primariamente por luminância, não por contornos pesados.
- Sombras restritas a overlays e elevação real. Não usar sombras grandes em todos os cartões.
- Conteúdo deve alinhar em grid e manter largura de leitura; evitar cartões aninhados sem necessidade.

## 6. Shell e navegação

- Desktop: sidebar escura/tonal integrada ao shell, largura estável, agrupamento por área, item ativo evidente sem bloco azul gigante; cabeçalho de conteúdo enxuto, busca/ações acessíveis e área principal com respiro.
- Mobile: navegação otimizada para toque; manter rotas essenciais e o acesso ao menu completo. Não reduzir ou remover destinos sem análise de uso e compatibilidade. Nenhum FAB, botão voltar ou barra fixa pode cobrir conteúdo.
- Estados de foco visíveis, navegação por teclado, rótulos acessíveis e alvos principais ≥ 44 × 44 px.
- Não duplicar títulos, voltar/início ou comandos em mais de uma camada sem necessidade.

## 7. Anatomia de telas e módulos

A prancha aprovada define a família visual para:
1. RAC Hoje / Início: saudação/contexto, prioridades e próximos passos, indicadores essenciais, resumo de áreas e atividade recente.
2. Agenda: calendário/linha temporal, próximos compromissos e agrupamento por data.
3. Central de Compras: busca, listas, itens, status e comparações sem excesso de cartões.
4. Finanças: indicadores de saldo/gastos/orçamento, evolução e categorias.
5. Saúde: métricas, tendências e registros com estados claros.
6. Minha Casa: widgets configuráveis, composição modular e ações rápidas.
7. Memórias: acervo, filtros, mídia e localidades.
8. Inbox: lista de mensagens, leitura e ações.
9. Notícias: feed editorial com hierarquia e fontes.
10. Busca/menu mobile: acesso rápido, busca e navegação compacta.

Os nomes e dados vêm dos módulos existentes. Não inventar dados de demonstração na produção nem substituir regras de negócio por conteúdo estático. O RAC Hoje será o primeiro piloto real; os demais módulos serão migrados por famílias, sem quebrar suas funções.

## 8. Regras técnicas e limites

- Manter HTML/CSS/JavaScript ES5 puro; não introduzir framework, bundler ou dependência pesada.
- Preservar Supabase, contratos de dados, integrações, rotas, permissões, RLS, autenticação, cache offline e Service Worker.
- Preservar `html.casa` byte/visualmente; todo CSS novo deve ficar escopado em `html.logado:not(.casa)` ou em escopo equivalente já validado.
- Manter o sistema atual de tema `data-theme`/preferência persistida; fazer os dois temas independentes de `prefers-color-scheme` quando houver escolha explícita.
- Não alterar comportamento funcional como efeito colateral de CSS.
- Evitar duplicar design systems. Fazer inventário de `rac-*`, `rk*`, `panel()`, `ghostbtn` e padrões legados; criar camada de compatibilidade e migrar gradualmente.
- Não alterar central de compras da experiência casa nem outros módulos compartilhados sem teste de regressão específico.
- Não publicar mudanças experimentais diretamente na `main`.

## 9. Sequência obrigatória

### Etapa A — Inventário e baseline
1. Consultar RAC Knowledge com `node scripts/conhecimento.mjs antes "RAC Tech: nova identidade visual"`.
2. Mapear shell, tokens, componentes, tema, rotas, dependências, CSS inline e testes.
3. Capturar baseline atual do dono e da Fernanda (desktop/mobile, claro/escuro) antes de mudar CSS.
4. Identificar os seletores compartilhados e definir proteções automatizadas para `html.casa`.

### Etapa B — Fundação RAC Tech
1. Implementar tokens dos dois temas em camada única.
2. Construir shell, navegação, cabeçalho, tipografia, superfícies, botões, campos, chips, badges, listas, tabelas, gráficos, diálogos e estados.
3. Criar uma página/harness de componentes real para validar a família.
4. Atualizar testes de tema, contraste, escopo e ES5.
5. Nenhuma migração de banco ou mudança de contrato de dados.

### Etapa C — Piloto RAC Hoje
1. Reproduzir a composição do protótipo usando dados reais existentes e estados vazio/loading/error/parcial.
2. Desktop e mobile, ambos os temas.
3. Preservar regras, IA, custos, fontes, cache e interações atuais.
4. Capturar screenshots e comparar com a prancha; registrar diferenças e corrigir.

### Etapa D — Expansão
Migrar os módulos em grupos coerentes, com testes visuais e funcionais próprios. Cada módulo deve atender aos critérios da seção 10 antes de avançar.

### Etapa E — Entrega
Atualizar `VERSAO` e `MOD_VERSAO` conforme convenção do repositório, documentação, mapa, histórico e RAC Knowledge; rodar suíte completa; PR; CI; merge/deploy somente após critérios aprovados e validação de produção.

## 10. Critérios objetivos de aceite

- Visual reconhecível como a prancha RAC Tech; não basta trocar cores.
- Os temas claro e escuro apresentam mesma qualidade e mesma hierarquia.
- Desktop, tablet e iPhone 16 Pro Max (referência 440 × 956 CSS px) sem rolagem horizontal, conteúdo cortado ou controles sobrepostos.
- Contraste WCAG 2.2 AA: texto normal ≥ 4,5:1; texto grande ≥ 3:1; componentes/ícones informativos ≥ 3:1.
- Alvos principais ≥ 44 px; nenhum controle interativo abaixo de 24 px.
- Texto nunca abaixo de 12 px.
- Estados vazio, carregando, erro, parcial e sucesso desenhados e testados.
- Nenhuma regressão funcional; dados reais, ações e rotas preservados.
- `html.casa` sem diferença visual/funcional intencional; baseline comparado antes/depois.
- Testes automatizados relevantes e suíte completa verdes; capturas revisadas em ambos os temas.
- Relatório separa o que foi implementado, testado, publicado e o que permanece pendente.

## 11. Não objetivos

- Não reconstruir o RAC do zero.
- Não transformar o site em cópia literal do Linear, Notion ou Apple.
- Não remover funcionalidades, rotas ou dados para simplificar a interface.
- Não tratar um mockup, screenshot gerado por IA ou teste de DOM como validação visual suficiente.
- Não declarar sucesso visual sem comparar capturas reais.
