# RAC Tech — identidade visual e contrato de implementação

**Estado:** direção de produto aprovada pelo dono em 04/12/2026; **fundação, protótipos das 10 áreas e piloto RAC Hoje validados pelo dono e publicados em 05/12/2026 (PR #174, `dcea357`, versão 2026-12-05.1)** (seção 12).  
**Escopo:** todo o site logado, dono e Fernanda, em `html.logado.rt` (decisão do dono de 05/12/2026; antes só o dono, em `html.logado:not(.casa)`).  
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
- Desde 05/12/2026 a Fernanda (`html.casa`) recebe a mesma identidade: todo CSS novo fica em `html.logado.rt`; o que ela não acessa é escondido em `html.logado.rt.casa`. O que ela pode ver e fazer (menu, permissões, dados) não muda.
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

**Andamento:**
- **Agenda (05/12/2026, versão 2026-12-05.2):** a faixa "Próximos 14 dias" virou o calendário do mês da prancha (‹ mês ›, semanas de domingo a sábado, quantidade por dia, hoje com contorno, dia escolhido preenchido) com o painel do dia escolhido ao lado. Regras puras `NUCLEO.agdMes`, `agdMesRef`, `agdMesMover`, `agdDoDia`; estilo na seção 4b de `css/rac-tech.css`; trocar de mês não relê as fontes. Leitura, régua, filtro, lista, ações rápidas e novo lembrete sem mudança.
- **Os dois papéis (05/12/2026, versão 2026-12-05.3, decisão do dono):** a identidade RAC Tech (tokens, shell, componentes) passa a valer também para a Fernanda em todas as telas dela; o menu, as permissões e os dados dela não mudam. A foto de fundo e o seletor de fundo antigos saem com a identidade nova.
- **Finanças e Compras (05/12/2026, versão 2026-12-05.4):** o protótipo "Finanças" está na aba Central da Central de Compras, para os dois papéis: mês com ‹ ›, gasto do mês com a comparação e o acumulado diário, Compras e Itens no lugar de receitas e saldo (que o site não tem) e Por categoria. Ver `docs/central-compras.md`. Do protótipo "Compras" a Lista de compras ganhou as abas em pílula (todas as abas internas `.seg.famseg` do site) e os itens como linhas-cartão. As classes `rtp-*` dos protótipos servem de kit de composição das telas reais.
- **Lote C (05/12/2026, versão 2026-12-05.5):** sem duplicidade na Central (o bloco Finanças absorve gasto, compras, itens e categorias; os cliques abrem os detalhes no próprio bloco); Saúde com o cartão "Atividade da semana"; Notícias com abas em pílula e o destaque grande; Inbox sem o degradê antigo; Veículos com um só botão cheio. Memórias e Minha Casa já seguiam a composição dos protótipos. Estilo na seção 4e de `css/rac-tech.css`.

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

## 12. Estado de implementação (04/12/2026, versão 2026-12-04.8)

Implementado na PR #174, validado pelo dono, mesclado (`dcea357`) e **publicado em 05/12/2026** (versão 2026-12-05.1, conferida no site). Na validação, o dono decidiu que o RAC Hoje tem só o botão de atualizar do topo da tela.

**Arquivos.** `css/rac-tech.css` (camada única, carregada depois de `css/rac.css`, que não foi alterado), `js/rac-tech.js` (protótipos, módulo carregado sob demanda), `icons/rac-tech-horizonte-escuro.svg` e `icons/rac-tech-horizonte-claro.svg` (ilustração vetorial própria do horizonte, uma por tema), marca `rac.` e atalhos do cabeçalho em `index.html`, piloto em `js/hoje.js`, rota `#componentes/rac-tech/<área>` em `js/rotas.js` e `js/componentes.js`, cache offline em `sw.js`. Teste: `tests/rac_tech.test.mjs`.

**Organização de `css/rac-tech.css`.**
1. **Tokens** `--rt-*` dos dois temas (o escuro em `[data-theme="dark"]` e em `prefers-color-scheme: dark` sem escolha explícita, blocos idênticos), e o remapeamento dos tokens `--rac-*` e das variáveis antigas (`--bg`, `--ink`, `--line`…) para eles. É a **única** parte com cores literais: depois do marcador `fim dos tokens` o teste reprova qualquer cor que não seja `var(--rt-*)` (só `rgba` de sombra é aceito).
2. **Shell:** cabeçalho contínuo com a barra lateral, marca `rac.` com o sinal em duas barras, busca à direita (lupa que se abre no celular), sino (`#sinais`), tema e avatar (`#seguranca`); barra lateral com item ativo em azul suave (pílula azul cheia no celular, itens de 48 px); barra inferior em vidro.
3. **Componentes:** cartões, painéis, botões (raio 8), chips, selos, listas com caixa de ícone e seta, tabelas, campos, alertas, estados (vazio, erro, carregando com brilho), diálogo e movimento reduzido.
4. **RAC Hoje:** data como sobretítulo, saudação de 34 px, faixa do horizonte com chips de vidro, acessos rápidos em blocos com ícone e tom, grade de 12 colunas no computador (itens 7 + "O que mudou" 5). Desde 30/12/2026 a saudação, os chips e o botão de atualizar ficam dentro da paisagem, que muda com a hora e a chuva (docs/design-system.md, Lotes 2 e 3).
5. **Protótipos** (`.rtp-*`).

**Escopo.** Todo seletor começa por `html.logado.rt` (há teste). Até 05/12/2026 o escopo era `html.logado:not(.casa)` e a Fernanda não recebia nenhuma regra. Desde 05/12/2026 (decisão do dono) a classe `rt` vem no `<html>` do `index.html` e vale para os dois papéis, com a mesma especificidade de antes (o dono ficou idêntico pixel a pixel: 72 de 72 capturas). Para a Fernanda, `html.logado.rt.casa` esconde a busca e o sino do topo, os itens de menu e os títulos de área do dono e a barra inferior; o avatar mostra "F". O teste no Chromium confere o fundo igual ao do dono, a marca, o menu só com as páginas dela e a falta de rolagem lateral.

**Contraste (WCAG 2.2 AA, verificado por teste nos dois temas).** Texto, texto secundário, texto sutil, acento e estados ≥ 4,5:1 sobre o fundo e as superfícies 1 a 3; borda de campo ≥ 3:1; branco sobre o azul cheio e sobre o azul de foco/hover ≥ 4,5:1; cada tom (violeta, verde, laranja, rosa, ciano, sucesso, aviso, erro) ≥ 4,5:1 sobre a própria tinta suave.

**Piloto RAC Hoje (real).** Mesmos dados, fontes, regras, IA, indicadores, ações, estados e navegação; mudou a composição: sobretítulo com a data (dia da semana, dia e mês), "Bom dia, Rayner." em destaque, faixa do horizonte e acessos rápidos com ícone. Acrescentado o bloco **"Para hoje"** (itens com prazo hoje, leva à Agenda), contado dos mesmos itens que a tela já lia; sem leitura nova.

**Protótipos navegáveis** (`#componentes/rac-tech/<área>`, só do dono, módulo `js/rac-tech.js`): RAC Hoje, Agenda, Central de Compras, Finanças, Saúde, Minha Casa, Memórias, Inbox, Notícias e Menu e busca mobile. Cada tela tem o aviso "Protótipo RAC Tech · dados de demonstração; nada é lido nem gravado", não lê nem grava banco, IA ou armazenamento (há teste) e tem interação real: calendário com troca de mês e dia, segmentos, filtros, marcar e desmarcar, nova lista e nova memória (só na tela), gráficos com `racDica`, e no menu a busca filtra as rotas reais do RAC e os links abrem as telas reais.

**Decisões tomadas onde a prancha não define** (registradas em RAC Knowledge):
- Ilustração do horizonte própria (SVG vetorial, sem foto nem imagem externa), uma por tema.
- Sino e avatar do cabeçalho levam a rotas que já existem (`#sinais` e `#seguranca`); não há central de notificações nova.
- Título de página: 28 px no computador (faixa aceita pelo teste: 22 a 32 px), saudação do RAC Hoje 34 px; botões e campos com raio 8.
- Textos da prancha com erros de digitação não foram copiados; nomes e dados vêm dos módulos.
- Os protótipos ficam como subpágina da página interna de componentes (`#componentes`), sem rota nova no menu.

**Diferenças conhecidas em relação à prancha** (ver o relatório da entrega): os módulos reais além do RAC Hoje continuam com o desenho anterior, só recebendo os tokens, o shell e os componentes RAC Tech (Etapa D); a ilustração é vetorial e mais simples que a da imagem; os dados reais do RAC Hoje mudam a altura dos blocos em relação à prancha.

## 13. Galeria dos protótipos e do piloto

Capturas reais do site (Chromium, Supabase simulado com os dados de teste; computador 1440 × 900 e iPhone 16 Pro Max 440 × 956; a janela é esticada até a altura da página para mostrar a tela inteira, porque o modo "página inteira" do Playwright desloca o conteúdo centrado) em `docs/planejamento/img/rac-tech/`, nomeadas `<área>-<computador|celular>-<escuro|claro>.png`; o piloto real está em `rac-hoje-real-*` e no tablet em `*-tablet-*`.

| Área | Computador escuro | Computador claro | Celular escuro | Celular claro |
|---|---|---|---|---|
| RAC Hoje | [computador escuro](planejamento/img/rac-tech/hoje-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/hoje-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/hoje-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/hoje-celular-claro.png) |
| Agenda | [computador escuro](planejamento/img/rac-tech/agenda-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/agenda-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/agenda-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/agenda-celular-claro.png) |
| Central de Compras | [computador escuro](planejamento/img/rac-tech/compras-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/compras-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/compras-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/compras-celular-claro.png) |
| Finanças | [computador escuro](planejamento/img/rac-tech/financas-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/financas-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/financas-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/financas-celular-claro.png) |
| Saúde | [computador escuro](planejamento/img/rac-tech/saude-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/saude-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/saude-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/saude-celular-claro.png) |
| Minha Casa | [computador escuro](planejamento/img/rac-tech/casa-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/casa-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/casa-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/casa-celular-claro.png) |
| Memórias | [computador escuro](planejamento/img/rac-tech/memorias-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/memorias-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/memorias-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/memorias-celular-claro.png) |
| Inbox | [computador escuro](planejamento/img/rac-tech/inbox-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/inbox-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/inbox-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/inbox-celular-claro.png) |
| Notícias | [computador escuro](planejamento/img/rac-tech/noticias-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/noticias-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/noticias-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/noticias-celular-claro.png) |
| Menu e busca mobile | [computador escuro](planejamento/img/rac-tech/menu-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/menu-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/menu-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/menu-celular-claro.png) |
| **RAC Hoje real (piloto)** | [computador escuro](planejamento/img/rac-tech/rac-hoje-real-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/rac-hoje-real-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/rac-hoje-real-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/rac-hoje-real-celular-claro.png) |
| **Agenda real (Etapa D)** | [computador escuro](planejamento/img/rac-tech/agenda-real-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/agenda-real-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/agenda-real-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/agenda-real-celular-claro.png) |
| **Fernanda: Central de Compras (05/12/2026)** | [computador escuro](planejamento/img/rac-tech/fernanda-central-compras-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/fernanda-central-compras-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/fernanda-central-compras-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/fernanda-central-compras-celular-claro.png) |
| **Finanças na Central (05/12/2026)** | [computador escuro](planejamento/img/rac-tech/financas-real-computador-escuro.png) | [computador claro](planejamento/img/rac-tech/financas-real-computador-claro.png) | [celular escuro](planejamento/img/rac-tech/financas-real-celular-escuro.png) | [celular claro](planejamento/img/rac-tech/financas-real-celular-claro.png) |

Tablet (820 × 1180): `rac-hoje-real-tablet-escuro.png` e `rac-hoje-real-tablet-claro.png`. Estado vazio do RAC Hoje (sem registros): `rac-hoje-real-vazio-celular-escuro.png` e `-claro.png`. Página de componentes do Design System (botões, campos, selos, listas, tabelas, gráficos e estados carregando, vazio, erro e sucesso): `design-system-<computador|celular>-<escuro|claro>.png`. Folhas de contato (as 10 áreas, computador e celular): `galeria-escuro.png` e `galeria-claro.png`.

**Validação desta entrega (04/12/2026).** Nenhuma das 52 telas capturadas tem rolagem lateral nem erro de JavaScript. A Fernanda (`html.casa`) foi comparada pixel a pixel entre a `main` e a branch: 7 telas × computador e celular × claro e escuro, **28 de 28 idênticas**, além do teste de estilo calculado.
