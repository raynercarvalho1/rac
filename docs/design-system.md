> **ATUALIZAÇÃO (05/12/2026, decisão do dono):** a RAC Tech vale para os **dois papéis** (dono e Fernanda), com o escopo `html.logado.rt` (a classe `rt` vem no `<html>` do `index.html`); `html.logado.rt.casa` só esconde o que a Fernanda não acessa (busca, sinais, itens de menu do dono, barra inferior). As menções a `html.logado:not(.casa)` e à casa preservada abaixo são históricas.
>
> **ATUALIZAÇÃO DE DIREÇÃO (04/12/2026):** para a experiência do dono (`html.logado:not(.casa)`), a direção Metis 3.6.0 / Dodger / Outfit está **substituída** pela nova identidade **RAC Tech**, aprovada pelo dono. A especificação normativa é [docs/rac-tech-identidade-visual.md](rac-tech-identidade-visual.md). Este documento permanece como inventário histórico dos componentes existentes e contratos técnicos que ainda podem ser reaproveitados; não usar sua direção estética antiga como referência para novas telas do dono. A experiência `html.casa` permanece preservada e fora do escopo.

> **Implementação RAC Tech (04/12/2026, versão 2026-12-04.8, em revisão na PR #174, sem merge):** a camada vive em `css/rac-tech.css`, carregada **depois** de `css/rac.css` (que não muda). Ela redefine os tokens `--rt-*` dos dois temas e remapeia sobre eles os `--rac-*` e as variáveis antigas, de modo que `rac-*`, `rk*`, `panel()` e as telas antigas herdam a nova identidade sem mudar de código. **Código novo do dono:** usar os tokens `--rt-*` (ou os `--rac-*` remapeados), nunca cor literal; o teste `tests/rac_tech.test.mjs` reprova cor fora do bloco de tokens, seletor sem `html.logado:not(.casa)`, contraste abaixo de AA nos dois temas e qualquer diferença de estilo calculado na casa. Estado, decisões e galeria: [rac-tech-identidade-visual.md](rac-tech-identidade-visual.md), seções 12 e 13.

---

# Design System RAC · RAC Modern Workspace (guia de uso)

Fase 3 (13/11/2026). É o guia **vivo** de como usar o que está no código. O diagnóstico visual de 13/11/2026 continua no
[Documento 03](planejamento/03-design-system.md) (não repetir a auditoria); o que foi feito e quando está no [histórico diário](planejamento/historico-diario.md).
Só o que está marcado como feito existe no código; o resto é plano.

> **Vigente desde 29/11/2026 (Consolidação Técnica, C1):** a referência visual oficial do **dono** é o **Metis 3.6.0** (seções "Metis 3.6.0", "Registros e ícones", "Metis 1.1" e "Metis 1.2", mais abaixo), aplicada só em `html.logado:not(.casa)` e protegida por `tests/design_system.test.mjs`. As seções "Direção aprovada" e "O que existe" descrevem a identidade Dodger/Outfit, que hoje vale para a **Fernanda** (`html.casa`). Padrões que valem para os dois perfis: registros em cartão com ícone por categoria, anatomia dos registros e tabelas numéricas. Aparelho de referência: iPhone 16 Pro Max (440 × 956, 3x).

## Direção aprovada: RAC Modern Workspace

| Referência | Entra como | Onde se vê |
|---|---|---|
| Produtividade moderna | Estrutura, navegação por área, acesso rápido, experiência de aplicativo | Menu do dono agrupado em 6 áreas, barra inferior no celular, painel central |
| Analytics minimalista | Acabamento: tipografia, espaçamento, superfícies sem borda, hierarquia | Cartões de papel com sombra suave, números em Outfit, rótulos pequenos |
| Dashboard analítico | Gráficos, indicadores, comparações, tendências | Indicadores com variação, medidor de orçamento, comparação atual × anterior, colunas e barras |

Decisões já aprovadas (não rediscutir): **tema claro como padrão**; fundo (foto) e identidade preservados; **azul Dodger** como centro da identidade, em equilíbrio
(o azul é a abertura do painel, a ação principal e o item ativo; o resto é neutro; vermelho só para urgente); escuro existente funcional; identidade própria.
O tema padrão (D-01) deixou de ser pergunta: é o claro.

## O que existe

| Peça | Onde | Observação |
|---|---|---|
| CSS do Design System | `css/rac.css` (carrega depois do `<style>` do `index.html`; `?v=` = `VERSAO`) | 4 camadas: 1 tokens, 2 componentes `rac-*`, 3 shell do dono, 4 piloto RAC Hoje |
| Kit de componentes | `js/kit.js` (`rk*`), módulo leve sem tela (`MOD_DEPS`) | Só monta elementos com `h()`; sem banco, sem regra de negócio |
| Kit de gráficos | `js/graficos.js` (`rsColunas`, `rsBarras`; Fase 2, **não alterado**) | Restilizados por `.rac-grafico`; `racDica` em toda barra |
| Menu por área e barra inferior | `js/rotas.js` (`area`, `curto`, `RAC_AREAS`, `rotasMenuHtml`, `rotasBarraHtml`) | O registro é a única fonte; o agrupamento é por CSS (`order`), a ordem do registro não mudou |
| Página de componentes | rota `#componentes`, `js/componentes.js` | Só o dono, sem item no menu; exemplos marcados como ilustrativos |
| Piloto | `#rachoje` (`js/hoje.js`: `hjDesenhar` e ajudantes `hj*`) | Ver "Piloto" abaixo |

### Escopo: dono × casa
Todo o shell novo (cartões `.panel` antigos, barra lateral, barra inferior, grade) é escrito sob `html.logado:not(.casa)`; a Fernanda (`html.casa`) continua com o CSS de antes.
**Comprovado**: 20 telas da casa (Mercado, Lista, Olivia, Veículos, Segurança × 390 e 1280 px × claro e escuro) comparadas com a `main`: 18 idênticas byte a byte e 2 com 1 pixel de diferença (antialiasing).
A Central de Compras (`#mercado`) não é tocada (`section:not(#mercado)`). O teste `tests/design_system.test.mjs` trava o escopo.

### Tokens (`css/rac.css`, camada 1)
Marca `--rac-dodger*`, `--rac-vermelho*`, `--rac-prata`, degradê `--rac-azul-grad` · superfícies `--rac-papel` (cartão), `-papel-2` (área interna), `-papel-3` (trilho), `--rac-azul-suave` (item ativo) ·
texto `--rac-texto`, `-texto-2` · estados `--rac-ok|aviso|erro|info|neutro` + tintas `--rac-tinta-*` e preenchimentos `--rac-*-fill` · bordas `--rac-borda`, `--rac-linha-campo` (≥ 3:1) ·
escalas `--rac-esp-*`, `--rac-raio-*`, `--rac-sombra-*`, `--rac-mov-*`, `--rac-z-*`, `--rac-alvo` (44 px), `--rac-barra-h` · tipografia `--rac-fs-*`.
Escuro redefine só os tokens por tema (`prefers-color-scheme` e `data-theme="dark"`, iguais). Cor escrita em hexadecimal só vale dentro de token.

### Componentes por função (nem todo módulo usa o mesmo cartão)
| Função | Classe / função do kit |
|---|---|
| Indicador principal e secundário | `rac-kpi` (`--sec`, `--alerta`, `--destaque`, `--link`) · `rkKpi` + `rkDelta` (seta + número, nunca só cor). **Todo quadro leva ao resultado** (21/12/2026): `href` (outra tela), `alvo` (lugar da mesma tela; `rkCardTit(título)` acha o cartão) ou `acao` (troca o filtro antes); `rkIrPara` (app.js) rola e destaca. Números das telas antigas (`.kgasto`, `rsKpis`): `kLigar(el, destino)` ou o 3º elemento do `rsKpis` (rota `#…`, título do quadro, seletor, função ou `"grafico"`). Teste: `tests/kpi_destino.test.mjs` |
| Resumo, informação contextual | `rac-card` · `rkCard`; `rac-info` · `rkInfo` |
| Alerta | `rac-alerta` (`aviso|erro|ok|info`) · `rkAlerta` |
| Atalho | `rac-atalho` · `rkAtalho` |
| Lista | `rac-lista` (linha inteira clicável, marca de prioridade) · `rkLista` |
| Comparação | `rac-comp` · `rkComparar` (atual × anterior, mesma escala, `racDica`) |
| Gráfico | `.rac-grafico` sobre `rsColunas`/`rsBarras`; `rac-medidor` · `rkMedidor` (orçamento e projeção) |
| Botões | `rac-btn` (`pri sec ter perigo icone fantasma`; desligado, `aria-busy`) · `rkBtn`, `rkLink` |
| Chips e selos | `rac-chip` (`aria-pressed`) · `rac-selo--ok|aviso|erro|info|neutro` · `rkSelo` |
| Estados | `rac-estado` (carregando com esqueleto, vazio, erro, ok, aviso) · `rkEstado`; selecionado = chip pressionado; desligado e ocupado = botão |
| Campos | `rac-campo` (rótulo sempre visível, ajuda, erro no campo) · `rkCampo` |
| Tabela e recolher | `rac-tabela` em `rac-tabela-rolo` · `rac-recolher` · `rkRecolher` |
| Tipografia | `rac-t-num-g|num|pagina|secao|cartao|texto|sec|rotulo|legenda|mono` |

### Navegação
- **Desktop**: barra lateral em 6 áreas (Hoje · Vida e família · Finanças e compras · Carreira e estudos · Informação · Sistema); item ativo com tinta azul e indicador lateral.
- **Celular (até 860 px)**: barra inferior com os atalhos marcados `curto` no registro (Hoje, Agenda, Saúde, Compras) + **Menu**, que abre a gaveta de sempre; os botões flutuantes sobem acima dela.
- **Casa**: menu de sempre (sem áreas, sem barra). Rota nova = uma linha em `js/rotas.js` com `area` (e `curto` se for atalho); nenhum menu paralelo.

## Piloto: RAC Hoje
O mesmo conteúdo e as mesmas regras, recompostos como painel (nada novo lido, nada inventado; cada bloco some se a fonte não trouxe dado):
abertura azul (saudação, o dia numa frase só com contagens reais, tempo e jogo, ações) → indicadores (Pede atenção · Gasto no mês com variação · Orçamento usado com medidor · Prontidão) →
**Prioridades do dia** (regras do núcleo; cada linha leva ao módulo do dado, `HJ_DESTINO`) + **Gastos do mês** (atual × mês passado por origem) + **Contexto do dia** →
**Saúde e treino** (passos por dia e treinos da semana, da série real do relógio) → **Análise da IA** e **Pergunte** (lado a lado) → **Histórico** e **Fontes de informação** recolhidos.
A análise, o cache, a cobrança, as chamadas sem resultado e os selos de fonte são as funções de antes, sem alteração. Medicamentos, encomendas e contas ainda não existem como fonte (Fase 4): não aparecem.

## DS-4.1 · Agenda (13/11/2026): primeira página migrada depois do piloto
`#agenda` (`js/agenda.js`, `docs/agenda.md`) usa o **mesmo esqueleto do piloto** (classes `.rh`, `.rh-hero`, `.rh-kpis`, `.rh-prio`/`.rh-lado`, `.rh-largo`, reaproveitadas em vez de copiadas) e os componentes do kit
(`rkKpi`, `rkCard`, `rkBtn`, `rkSelo`, `rkEstado`, `rkAlerta`, `rkCampo`, `rsBarras`). O que é só da Agenda mora na seção 5 de `css/rac.css` (`.ag-*`: linha da lista com ações, destaque da próxima ação, célula de dia),
sem cor escrita e sem regra de escopo (a página só existe para o dono). A catraca `LINHA_DE_BASE_CORES` **não baixou** (continua 115): o CSS antigo da Agenda (`.agl`, `.prox*`) ainda é usado pelos cartões do Início.
Modelo para as próximas páginas: `js/<modulo>.js` com a tela; regras puras no núcleo; leitura pelo contrato existente; nada de acesso novo ao banco.

## Classificação do DS-1 anterior (auditoria desta etapa)
| Grupo | Elementos |
|---|---|
| **A. Manter** | Nomes `rac-*`; escalas de espaço, movimento, camadas e alvo de 44 px; padrão de estado (ícone + palavra); catraca de cores; teste de contraste; página interna só do dono; ES5 |
| **B. Refinar** | Tokens de superfície (de "sup-1/2" para papel 1/2/3 com tintas); botões; chips e selos (sem borda, com tinta); campos; lista e tabela; esqueleto de carregamento |
| **C. Substituir** | Cartão com borda e sombra única → cartão de papel por função (KPI, alerta, atalho, informação, comparação, gráfico); tipografia condensada nos números → Outfit tabular; a página `#componentes` (coleção pobre) → página do sistema definitivo; CSS dentro do `index.html` → `css/rac.css` |

## Regras para quem for adotar
1. Tela nova usa `rac-*` e o kit; tela antiga só muda na sua etapa (DS-4 por área). **Telas da casa só com autorização do dono (DS-5).**
2. Nada de cor, raio ou espaço soltos: token. Nada de gráfico sem `racDica`. Kit e gráficos entram pelo `MOD_DEPS` do módulo.
3. Ao migrar, rodar `tests/design_system.test.mjs` e **baixar** `LINHA_DE_BASE_CORES` (hoje 115, só do CSS antigo).
4. Conferir em 390, 768 e 1280 px, tema claro e escuro, sem rolagem lateral, alvos ≥ 44 px, console limpo.

## Testes que protegem
`tests/design_system.test.mjs` (catraca; tokens nos 3 temas; contraste WCAG de 40 pares; componentes só com tokens; escopo do dono; menu por área e barra a partir do registro; página; kit; piloto; ES5; versões e cache offline) ·
`tests/rotas.test.mjs` (equivalência com a cópia de antes, aceitando só a rota `componentes` e os atributos de área) · `tests/hoje.test.mjs`, `tests/fontes.test.mjs`, `tests/graficos.test.mjs`.

## Metis 3.6.0 · referência visual oficial do dono (29/11/2026, Etapa 1)

**Referência:** Metis Bootstrap Admin Template v3.6.0, commit `4c5966d27c6af679f3b9062d64e58a9b06470b05` (MIT; aviso em `docs/metis-licenca.md`). O código original fica fora do repositório (clone temporário); nada do template, nem Bootstrap, Alpine ou Vite, entra na aplicação. A arquitetura do RAC (HTML, CSS, JS ES5, Supabase, Pages, Service Worker) não mudou. **Escopo:** só o dono (`html.logado:not(.casa)`); a casa (Fernanda) e a Central de Compras (`#mercado`) não são tocadas.

**Como foi aplicado (um só Design System):** os tokens `--rac-*` e as variáveis antigas (`--bg`, `--ink`, `--line`…) são remapeados no bloco "Camada Metis" de `css/rac.css` (seção 1, única com cores escritas); os componentes `rac-*` e `rk*` herdam sem mudar de código. Tema: o mesmo `data-theme` e a mesma chave `rac-tema`; o botão do cabeçalho só chama o `setTheme` existente.

| Metis (v3.6.0, SCSS de origem) | Valor | Token RAC |
|---|---|---|
| `_variables` $primary (azul 600) | `#2563eb` | `--rac-dodger`, `--rac-ok/aviso/erro-fill` seguem success/warning/danger 600 |
| zinc 50/100/200 (fundo, superfície rebaixada, borda) | `#fafafa` `#f4f4f5` `#e4e4e7` | `--bg`, `--rac-papel-2`, `--rac-borda` |
| painel / tinta primária / secundária | `#fff` `#18181b` `#52525b` | `--rac-papel`, `--ink`, `--rac-neutro` |
| escuro: app / painel / hover / borda / texto | `#09090b` `#18181b` `#27272a` `#27272a` `#f4f4f5` | idem, no bloco escuro |
| subtle (Bootstrap, mistura 80%) | `#d3e0fb` `#d0eddb` `#f7e4cd` `#f8d4d4` | `--rac-azul-suave`, `--rac-tinta-*` |
| texto de ênfase 700 (claro) / 300 (escuro) | `#1d4ed8` `#15803d` `#b91c1c` / `#93c5fd` `#86efac` `#fca5a5` | `--rac-info`, `--rac-ok`, `--rac-erro` |
| raios | 6 / 8 / 10 px | `--rac-raio-1/2/3` (6, 8, 8) |
| sombras | só em flutuantes; cartão sem sombra | `--rac-sombra-1: none`, `-2`, `-3` |
| layout | cabeçalho 56, barra 240, mini 64 | `--rac-topo-h`, `--rac-lado-w`, `--rac-lado-mini-w` |
| tipografia | Inter, 14 px, títulos 600 | `--f-ui`, `--rac-fs-*` |

**Adaptações e desvios (decisões técnicas):**
- Ícones: SVG em linha do RAC no lugar do Bootstrap Icons (sem dependência).
- Ponto de quebra mobile: 860 px (o do RAC), não 992 px do Metis, para não mexer na barra inferior e no menu em gaveta existentes.
- A barra inferior do celular e o botão de captura ficam (não existem no Metis); só ganham a superfície plana do Metis.
- Menu: agrupado pelos ambientes aprovados (Casa, Biblioteca, Descobrir, Vida, Sistema); "Meus Projetos" só aparece quando houver rota (sem página sem função).
- A foto de fundo e o seletor "Fundo" ficam só para a casa; o dono usa a superfície lisa do Metis (a preferência salva não é apagada).
- Fonte Inter via o mesmo Google Fonts já usado (um peso a mais na mesma requisição).
- Borda de campo no valor original (zinc 300, contraste baixo, como no Metis); texto de aviso usa amber 800 (`#92400e`) para manter 4,5:1 sobre a tinta.
- Cabeçalho: a busca e o botão ☰ são os mesmos nós da barra lateral, movidos por `shellMetis()` (`js/app.js`); o ☰ recolhe a barra no computador (`lado-mini`, lembrado em `rac-lado-mini`).

**Limites conhecidos:** Etapas 3 a 5 (telas compartilhadas, demais ambientes, legado) ainda herdam só tokens e superfícies, sem revisão tela a tela; sem teste em iPhone real.


### Metis 3.6.0 · Etapa 2 (29/11/2026): primitivos antigos no padrão do Metis
Etapa 1 mesclada (PR #132, `d57b1d6`) e publicada: o site serve `VERSAO 2026-11-29.1` (conferido no domínio). A direção visual foi aprovada pelo dono. Esta etapa leva aos componentes antigos o mesmo padrão, só pelo bloco "Etapa 2" de `css/rac.css` (seção 3, escopo do dono, fora do `#mercado`): botões (`.rac-btn`, `.ghostbtn`), chips, abas (`.pills`, `.seg`), selos (`.rac-selo`, `.vp`, `.hjtag`, `.nlcat`) com **raio de 6 px** (nada em pílula, como `$btn-border-radius` e `$badge-border-radius` do Metis); campos com borda zinc 300 e **foco azul de 2 px** (`$input-focus-width`); tabelas (`.rac-tabela`) com borda de 1 px, célula `.625rem .75rem` e hover neutro; cartões `.card` planos. A fonte de títulos (`--f-display`, antes Barlow Condensed) passa a Inter para o dono. Tokens: nenhum novo.
**Limites:** Central de Compras/Mercado e a casa (Fernanda) ficam por último/intactas; a revisão visual é por varredura em 40 rotas × 3 larguras × 2 temas (sem rolagem lateral nem erros) e capturas, sem teste em iPhone real.

### Metis 3.6.0 · Etapa 3 (29/11/2026): telas dos quatro grupos, contraste e janelas
Telas cobertas: Newsletter, Caixa, Sinais, Biblioteca, Agenda, Inbox, Monitor, Esportes, Saúde, MBA, Carreira, Sistema, Conexões e Segurança, pelo mesmo CSS compartilhado (sem tokens nem componentes novos). Mudanças: contraste mínimo de 4,5:1 nos selos `.vp`, `.nlcat` (token `--rac-mix-cat`, claro/escuro), `.hjtag` e no ícone de categoria; `--warn` do dono passa a amber 800; janela de captura no padrão do modal do Metis (raio 10 px, borda de 1 px, sombra de flutuante, fundo escurecido); **correção:** a barra recolhida (64 px) escondia a própria navegação (a regra de `.grp` pegava o `#navgrp`).
**Verificação:** interação em 620 cliques (abas, chips, botões, campos, resumos) em desktop e celular nos dois temas, sem erro nem rolagem lateral; cabeçalho exercitado (busca com dropdown, tema, recolher, gaveta, captura); varredura de 40 rotas × 3 larguras × 2 temas sem rolagem lateral nem erro. Restos conhecidos: os emojis de humor (falso positivo do medidor). A experiência da Fernanda foi comparada em 16 capturas contra a `main` anterior ao Metis: celular idêntico; desktop com diferença de até 3/255 em 35 pixels (ruído de renderização).

### Metis 3.6.0 · Etapa 4 (29/11/2026): organização pessoal, família, gestão e demais rotas
Telas: Resumo, Produtividade, Vagas, Estudos, Olivia, Eddie, Aniversários, Veículos, Documentos, Fiscal, Início, Busca, Perfis no X, Rede, Lista de compras, RAC Knowledge, Custos de IA e Componentes. Mudanças (só CSS compartilhado, escopo do dono, fora do `#mercado`): cartão de indicador `.wcard` plano (stats-card: sem degradê nem hover que levanta); `.mkadd`, `.btn`, `.xacts a`, `.filebtn` e botão sem classe com raio 6 px e **azul primário com texto branco nos dois temas** (o `--accent` claro do escuro fica para texto e links); ícone de bloco `.wh .ico` neutro; campo de arquivo e caixa de seleção do Metis (`accent-color`); alvo de 44 px no celular para botões e campos antigos. Sem tokens novos.
**Verificação:** 1.002 interações em desktop, tablet e celular nos dois temas, sem erro, rolagem lateral nem contraste baixo (exceto os emojis de humor, falso positivo do medidor); varredura de 40 rotas; Fernanda: 16 capturas contra a `main` anterior ao Metis, 12 idênticas e 4 com 1 pixel de diferença (≤ 3/255). **Efeito colateral conhecido:** `#compras` e `#alimentacao` (Pedidos online e Delivery, da família da Central de Compras) recebem os mesmos estilos compartilhados desde a Etapa 1; o `#mercado` não.

### Metis 3.6.0 · Etapa 5 (29/11/2026): Mercado e Central de Compras, só para o dono
**Escopo e proteção:** a decisão do dono foi modernizar o Mercado e a Central de Compras sem alterar a experiência da Fernanda. Toda regra nova começa por `html.logado:not(.casa)` (o teste `design_system` agora exige isso para qualquer menção ao `#mercado` e verifica que a regra que protege a casa, `html.casa #navgrp h4.areat`, está no nível principal da folha). A Fernanda (papel casa) mantém a foto de fundo, o verde e os cartões de sempre.
**O que mudou para o dono (só visual):** o acento volta a ser o azul do Metis em toda seção (`html.logado:not(.casa)[data-sec]{--accent:var(--rac-info)}`); a ilha clara fixa do `#mercado` (`--bg`, `--ink`… próprios) passa a herdar os tokens do tema, então o escuro funciona; o título repetido (`.mk-tit h1`) fica oculto (o `h1` do topo já diz o mesmo; nada é removido); abas (`.mk-nav`), botões, campos, tabelas, cartões do Radar, categorias e produtos usam as MESMAS regras aprovadas nas Etapas 1 a 4, duplicadas para o `#mercado` (nenhum estilo novo). Nenhuma função, dado, filtro, ordenação ou ação mudou.
**Alvos de toque:** 553 elementos menores que 44 px no celular nas telas do app → 87. Dos 87: 26 caixas de seleção com rótulo clicável e 61 links de notícia em linha, barras de gráfico demonstrativas e similares (exceções legítimas ou fora de controle). Corrigidos: abas `.seg`/`.pills`, dispensar, recolher, "ver tudo", resumos de seção, campo de arquivo, linhas de lista e os botões Voltar/Início do topo.
**Verificação:** harness com Supabase simulado e o fluxo de login real (`tests/mercado_visual.test.mjs`, 8 casos); 990 interações no Mercado (dono e Fernanda) sem erro nem rolagem lateral; Fernanda comparada com a `main` em 72 capturas (Mercado real, 18 vistas): 68 idênticas, 3 diferenças de rolagem do meu script (refeitas com rolagem normalizada: idênticas) e 1 de 1 pixel. **Limite:** Radar e importação de planilha/XML não foram exercitados com arquivos reais.

### Metis 3.6.0 · Fundação de Experiência CONCLUÍDA (29/11/2026)
As cinco etapas foram aprovadas pelo dono e publicadas (PR #132 a #136; versão 2026-11-29.5 conferida no domínio; CI da `main` verde após cada uma): fundação (tokens, cabeçalho, barra lateral por ambientes, cartão plano), primitivos (botão, aba, campo, tabela, selo), 14 telas de conteúdo/produtividade/pessoal/administração, 18 telas de organização/família/gestão e o Mercado e a Central de Compras. **Daqui em diante o Metis é a referência visual obrigatória do dono**; a Fernanda (papel casa) segue com o visual anterior, protegida por `tests/mercado_visual.test.mjs` e pela trava de nível da regra da casa em `tests/design_system.test.mjs`. Validações que dependem de aparelho e serviços reais: `docs/roteiro-validacao-metis.md`. Diagnóstico de consolidação e plano de evolução: `docs/planejamento/21-auditoria-de-consolidacao.md`.

### Metis 1.2 · anatomia dos registros, paleta e degradê (29/11/2026, versão 2026-11-29.9; dono e Fernanda)
- **Anatomia (`css/rac.css`, final do arquivo; `js/categorias.js`):** linha com **valor** (dinheiro, medida, contagem): ícone, nome e descrição, valor numa coluna à direita. Linha com **data, hora ou situação** (Timeline, Agenda, Caixa, Sinais…): no celular e no tablet vertical (até 760 px) a linha de cima leva o ícone e a data/hora/situação e a de baixo o título na largura toda; no computador continua em uma linha. O decorador `catLinhasDoDS` decide pelo conteúdo do dado da direita (`CAT_VALOR`), para qualquer módulo, inclusive os que desenham a linha à mão. Título em até 2 linhas (reticências) nos registros que abrem ao tocar. Ícone de 32 px nas listas do celular.
- **Datas:** "hoje 16:22", "ontem 16:22", "28/11 16:22" e, em outro ano, "28/11/2025" (`tlLinha`); a hora nunca é cortada.
- **Tabelas e itens de nota:** a coluna cujas células são todas numéricas ganha a classe `num` (à direita, algarismos tabulares), cabeçalho incluso; valores dos itens da nota alinhados à direita.
- **Paleta do dono (slate):** neutros levemente azulados (`--rac-papel-2 #F3F5F9`, borda `#E1E6EF`, texto `#0F172A`/`#475569`; escuro `#111A2B`/`#0A111F`/`#1B2740`), fundo da página em degradê vertical (`--rac-fundo-grad`), botão primário com degradê tonal (`--rac-pri-grad`), caixas dos ícones de categoria mais suaves. Contrastes testados.
- **Fernanda:** identidade preservada (foto de fundo, verde, painéis); recebe a anatomia, as datas, as tabelas, os ícones mais suaves e o botão primário com degradê tonal no verde dela.
- Teste: `tests/acabamento_metis.test.mjs`.

### Acabamento Metis 1.1 (29/11/2026, versão 2026-11-29.8; só o dono, a casa não muda)
- **Escala tipográfica um nível abaixo:** tokens do dono `--rac-fs-num 22`, `-num-g 28`, `-pagina 24`, `-secao 16`, `-cartao 14`, `-texto 14` (mantido: leitura no iPhone), `-sec 12.5`, `-legenda 11.5`; tamanhos de regras próprias reduzidos em um bloco único no fim da seção 3 de `css/rac.css` (título da página 26, título do cabeçalho azul 26/22, indicadores 22/19, valores do Mercado 15 a 17). O destaque de "Últimas compras" voltou a ser o maior (antes era menor que os demais).
- **Cartões e números:** a linha do Design System (`.rac-lista .rac-linha-item`) ocupa a largura inteira (era `inline-flex` e encolhia ao conteúdo, deixando os cartões do mesmo widget com larguras diferentes); valores com algarismos tabulares e sem quebra; nomes longos quebram (`overflow-wrap:anywhere`) sem empurrar o valor. Barras de compras: coluna de valores comum por `subgrid` (as barras começam e terminam no mesmo ponto), com o leiaute antigo como alternativa.
- **Cabeçalho azul:** `--rac-azul-grad` do dono com três tons (`#2F5FCC`, `#2A55BD`, `#1F3F94`), sem sombra e com brilho a 7%; branco legível em todos os tons, inclusive o subtítulo a 88% (≥ 4,5:1, testado). O degradê da casa não mudou.
- Testes: `tests/acabamento_metis.test.mjs`.

### Registros e ícones por categoria · menu lateral rolável (29/11/2026; vale para TODOS os perfis, inclusive a Fernanda)
**Padrão de registro:** cada registro independente é um cartão (fundo secundário próprio, borda de 1 px, raio de 8 px, 10 px entre cartões, 12 a 14 px por dentro) com o **ícone da categoria** (caixa de 40 px, glifo SVG, tom suave) antes do título; atividade e histórico usam o cartão compacto; dados em linha (conta, ficha, jogos, mensagens) ficam em lista densa; status mostram o próprio ✓/⚠; tabelas e menus não viram cartão. **Regra única:** `NUCLEO.catDe` (`nucleo.js`) decide a categoria pelos metadados reais do registro (nunca pelo título); desenho em `js/categorias.js` (um SVG por categoria); cores em tokens `--rac-cat-*` (claro e escuro, contraste ≥ 3:1 testado). Como uma lista entra: automática (toda `ul.wl`/`rac-lista`, categoria padrão da rota em `js/rotas.js`, campo `cat`), `data-cat` na lista, `data-cat` no `<li>` quando o registro tem categoria própria; lista densa = classe `denso`; sem ícone = `data-cat="none"`.
**Menu lateral do dono:** a barra tem a altura da tela abaixo do cabeçalho de 56 px e rola sozinha (`height:100dvh − 56px`, `overflow-y:auto`, `overscroll-behavior:contain`), com o título do grupo fixo durante a rolagem; antes crescia até o tamanho do conteúdo (≈ 2.500 px) e a roda do mouse rolava a página. Testes: `tests/menu_lateral.test.mjs` (dono e Fernanda, desktop e celular, claro e escuro, recolhida).
**Registros próprios (versão 2026-11-29.7):** o que não é `<ul class="wl">` entra pela tabela `PROPRIOS` de `js/categorias.js` (seletor, categoria fixa da família, `resumo`/`depois`/`so`): nota e produto do Mercado, nota do Fiscal, item de estudo, registro do Knowledge e aniversário; os módulos que já sabem a categoria real a põem em `data-cat` (produto, categoria e estabelecimento do Mercado) ou chamam `RACcat.deMeta` (últimas compras, registro da família, conexões). Nova linha de registro de um módulo = uma entrada na tabela ou `RACcat.deMeta`, nunca ícone escrito à mão. Itens de detalhe dentro de uma nota, seletores de mês/área, indicadores e tabelas ficam como estão (justificado na matriz).
**Cobertura:** matriz de todas as rotas, com situação (validado com dados, por teste do componente, por natureza ou pendente de dado real), em `docs/planejamento/22-matriz-registros-e-icones.md`.


## Auditoria visual de 04/12/2026 · Lotes 1 e 2 (dono)
- **Barra inferior do celular:** 5 atalhos fixos, nesta ordem: Hoje, Inbox, Saúde, Compras, Esportes. Só a rota com o campo `barra` no registro entra; Casa e MBA seguem no menu lateral. Sem botão Menu na barra: o menu abre pelo ☰ do cabeçalho.
- **Contraste de campo:** `--rac-linha-campo` passa a 3:1 contra o fundo (claro `#7B8CA3`, escuro `#6A84A6`); desvio consciente do Metis (gray-300), por acessibilidade (WCAG 1.4.11).
- **Texto de apoio:** nunca abaixo de 12 px (`--rac-fs-legenda`, selos, etiquetas, dias da Agenda, tags do RAC Hoje, texto pequeno do Mercado do dono).
- **Celular do dono:** um só "voltar" (o do cabeçalho), alvos de 44 px nas ações de linha e folga no fim da página para o botão "+".
- **Erros:** `NUCLEO.erroHumano(e)` troca texto técnico do navegador por uma frase humana; mensagem já escrita para a pessoa passa como está.

## Auditoria visual de 04/12/2026 · Lote 3 (hierarquia tipográfica e padrão de página; piloto RAC Hoje e Agenda)
- **Escala (só o dono):** título de cartão (`.rac-card-cab > .rac-t-cartao`) 16 px/600 (antes 14 px, igual ao corpo; só o peso diferia); título de seção 18 px; corpo 14 px; apoio 13 px; rótulo e legenda 12 px. Os títulos de linha de lista seguem em 14 px.
- **Faixa da Agenda:** o título "Agenda" não se repete (fica só para leitor de tela; o cabeçalho da página já o mostra), a faixa abre com a data e o resumo; no celular o botão "Novo lembrete" sai do canto (batia na data), a frase de apresentação some e os indicadores ficam mais compactos.
- **Aviso de leitura parcial da Agenda:** cada falha passa por `NUCLEO.erroHumano` (o texto técnico não aparece mais).
- Os demais módulos adotam a escala nos lotes seguintes, tela por tela, com antes × depois.

## Auditoria visual de 04/12/2026 · Lote 4 (telas antigas; só o dono)
- Título de painel (`.panel > h2`) 16 px, igual ao do Lote 3.
- Tiras de abas (`.seg`) rolam na horizontal no celular, sem cortar o último rótulo (Central Fiscal: "Importar pedido online").
- Central Fiscal: o texto longo "como a leitura funciona" fica recolhido (`fx-como`); a Fernanda continua com o texto aberto (decidido pela classe `casa` do documento, só apresentação).
- Central de Compras: o título repetido fica só para leitor de tela; e-mail e "Sair" numa linha; "Adicionar nota" e "Adicionar pedido" dividem a linha no celular.
- Fora deste lote: reorganizar formulários longos (MBA) e o conteúdo de Memórias, Lista e Sistema, que já seguem o Metis e só ganharam o título de 16 px.

### Lote 5 da auditoria visual (04/12/2026): telas densas
- Correção do Lote 1: a camada Metis redefinia `--rac-fs-legenda` para 11,5 px, então o ajuste da camada base não chegava ao dono. Agora a camada Metis usa 12 px; rótulos, selos e legendas passam de 12 px.
- Textos fixos em 11 / 11,5 px do `index.html` (selos de Mercado, pílulas, tags, legendas de gráfico) sobem para no mínimo 12 px só em `html.logado:not(.casa)`.
- Mercado, aba Comparar: `.hb.cmp` ocupava uma coluna de 12 px dentro da grade; agora ocupa a linha inteira.
- Esportes: links de cartão com altura mínima de toque no celular.
- Medição (440 px, tema claro): sem texto < 12 px e sem alvo < 36 px em RAC Hoje (links de texto em linha ficam fora), Compras, Inbox, Mapa e Esportes. Fernanda (`html.casa`) não muda.

### Lote 6 da auditoria visual (04/12/2026): ícones SVG (primeira etapa) e o que ficou de fora
- A folha **Capturar** do dono passa a usar os ícones SVG do Design System (`RACcat.svg`) nas 8 ações; a Fernanda (`html.casa`) mantém o emoji.
- **Decisão técnica:** a troca em massa dos ~230 emojis não é segura. Eles estão dentro de dados (ícone de widget, tipo de captura, marcador de mapa), expressões regulares de importação, rótulos de espaço ("🔒 Pessoal", "👥 Casa") e textos que a Fernanda também vê. Cada troca exige reestruturar o texto em elemento e ajustar testes; fica para lotes pequenos por módulo.
- Também fora deste lote por risco: unificar as duas camadas de tokens e limpar o CSS embutido do `index.html` (125 KB). Pedem antes um inventário de seletores que a Fernanda usa.

### Lote 7 (04/12/2026): menu lateral no canto, emojis por módulo e união das camadas de tokens
- **Menu lateral:** o botão ☰ volta ao canto inferior direito, logo acima do + de Capturar, sempre visível no celular do dono (44 px). Toca e abre o menu; o gesto de puxar da borda esquerda continua. A Fernanda não muda.
- **Emojis:** `RACcat.emoji(emoji)` devolve o ícone SVG da categoria para o dono e o próprio emoji para a Fernanda ou quando não há par. Aplicado na galeria de widgets, nos itens do dia (Agenda), no histórico do painel e nos ícones da Agenda. Rótulos que vão em `<option>`, em tooltips do mapa, em regex de importação e nos dados continuam como estão.
- **Tokens:** nos três blocos do dono (claro, escuro automático, escuro manual) as variáveis antigas (`--surface`, `--line`, `--muted`, `--accent`, `--good`, `--warn`, `--bad`, `--hover`, `--side`, `--glass`, `--brand`) agora apontam para os tokens `--rac-*` com o mesmo valor. Conferido: os 144 tokens resolvidos são idênticos antes e depois (dono e casa, claro e escuro). O `:root` da casa não foi tocado.

## Validação de design de 30/12/2026 · Lote 1 (defeitos de acabamento; dono e Fernanda)
- **Link com cara de botão ou de aba** (`a.ghostbtn`, `a.btn`, `.xacts a`, `.seg a`, `.pills a`, `.blinks a`): regra única em `css/rac-tech.css` que centraliza o texto no alvo de 44 px. Dar `min-height` a um `<a>` sem `inline-flex` deixa o texto preso ao alto; o `<button>` centraliza sozinho.
- **Variação em texto** (Produtividade e Resumo): a seta segue o número (▲ subiu, ▼ caiu), como no `rkDelta`; a cor diz se é bom (`rac-tom--ok`, `rac-tom--aviso`).
- **Etiquetas antigas** (`.vp.hib`, `.vp.pre`, `.fxok`, `.fxpend`, `.fxruim`): cores do tema, 4,5:1 nos dois temas. **Colunas** (`.vbpeso`): letra de 12 px; no celular a coluna tem pelo menos 36 px e cresce com o valor, para um número não encostar no outro.
- **Linha de `rac-lista` que não é link** também tem canto de 8 px. **Dia por extenso** passa por `cap()`, nunca por `text-transform:capitalize` ("Quinta-Feira").
- Medido em 39 telas do dono, 440 e 1440 px; teste `tests/acabamento_lote1.test.mjs`. Os Lotes 2 e 3 estão na seção seguinte.

## Validação de design de 30/12/2026 · Lotes 2 e 3 (unificação, topo do Hoje e textos; dono e Fernanda)
- **Aba ou filtro escolhido tem um desenho só:** pílula com `--rt-accent-soft`, texto `--rt-text` e contorno `--rt-accent-soft-2`. Vale para `.seg`, `.pills`, `.rac-chip`, `.chipb.on`, `.kn-pill.on` e a barra da Central de Compras. O azul cheio fica para a ação principal e para o dia escolhido do calendário.
- **Espaço:** `.stack` e a grade do RAC Hoje usam 16 px entre cartões; `.blk` e `.sec` somam 8 px (24 px entre seções). Elemento vazio dentro de `.stack` não ocupa lugar.
- **Indicadores:** `.rac-kpi--sec` tem o mesmo fundo do principal; quem se destaca é o número maior. O cartão em degradê (Saúde e Radar) continua.
- **Emoji vira ícone de linha só na exibição:** `RACcat.textos` (`js/categorias.js`, `catTextos`) troca o emoji que abre um botão, aba, título ou selo por SVG do tamanho do texto. O código, os dados e o texto escrito pela pessoa não mudam. Emoji sem par na tabela `EMOJI_TRACO` ou `EMOJI_CAT` (carinhas da Saúde, 🎉, ★) fica como está. Em teste, procure o texto sem o emoji.
- **Topo do RAC Hoje:** a paisagem leva dentro a data, a saudação, o resumo, o tempo e o botão de atualizar. `data-momento` (`NUCLEO.hojeMomento`) e `data-chuva` (`NUCLEO.hojeChove`) escolhem o céu pelos tokens `--rt-ceu-*`. Contraste medido no desenho: pelo menos 4,5:1 nos cinco céus e nos dois temas.
- **Ordem do Hoje:** acessos rápidos antes da nota; nota vazia ocupa uma linha; o aviso de fonte que falhou vai para o fim, e só fica no alto quando nenhuma fonte respondeu.
- **"Como funciona":** explicação longa vai no 3º parâmetro de `panel(titulo, sub, como)` ou em `rkPainel(titulo, sub, {como})`. A abertura fica com uma frase.
- **Capturas** é o nome da página `#caixa` (a rota não mudou). "Caixa de entrada" passa a ser só a do e-mail.
- **Voltar flutuante:** só aparece quando o voltar do cabeçalho saiu da tela (`voltarFlutuante`, `js/app.js`).
- Teste: `tests/acabamento_lote2.test.mjs`.
