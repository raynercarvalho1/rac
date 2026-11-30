# Linha de base · Fase 1 · O1 · SIMULAÇÃO de laboratório e inventário CALCULADO (30/11/2026)

> **Natureza das evidências.** Esta página tem só dois tipos de evidência: **SIMULADO** (laboratório em Chromium, tela de 440 × 956, rede e CPU limitadas, banco simulado; **não é o iPhone**) e **CALCULADO** (a partir dos arquivos do repositório). **A validação REAL no iPhone 16 Pro Max (S1 a S7) foi realizada pelo proprietário e foi qualitativa: funcionamento normal, sem problemas percebidos; não há métricas quantitativas reais** (Fase 1 encerrada em 30/11/2026; o S8 foi dispensado por decisão do responsável). Os números desta página são **simulados ou calculados** e assim permanecem; os gargalos G1 a G7 são **hipóteses registradas, não defeitos confirmados**. Versão do site medida: **2026-11-29.10**. Nada foi alterado no site.

## 1. SIMULADO · laboratório (`scripts/medicao_laboratorio.mjs`, 3 execuções por perfil, medianas)
**SIMULAÇÃO DE LABORATÓRIO (Chromium, não é o iPhone)** · versão 2026-11-29.10 · medianas de 3 execuções por perfil. Perfil = rede (Mbit/s e latência) e fator de CPU; ver o cabeçalho de `scripts/medicao_laboratorio.mjs` para tudo o que é simulado.

| Perfil | CPU | FCP ms | LCP ms | RAC Hoje pronto ms | Hoje pronto (quente) ms | Bloqueio TBT ms | Página: req / KB | Service worker: req / KB | Quente: req / KB |
|---|---|---|---|---|---|---|---|---|---|
| sem-limite | 1x | 220 | 472 | 394 | 367 | 0 | 47 / 882 | 75 / 637 | 32 / 21 |
| wifi | 1x | 306 | 700 | 655 | 442 | 0 | 47 / 814 | 79 / 705 | 29 / 20 |
| lte | 4x | 935 | 1576 | 1463 | 764 | 0 | 47 / 716 | 87 / 805 | 23 / 19 |
| 3g | 4x | 3028 | 3896 | 3779 | 766 | 6 | 47 / 645 | 90 / 874 | 22 / 18 |

| Perfil | Rolagem p95 de quadro ms | Quadros lentos % | Mercado ms | Saúde ms | Agenda ms | Timeline ms | Volta ao Hoje ms |
|---|---|---|---|---|---|---|---|
| sem-limite | 17 | 1 | 80 | 24 | 21 | 17 | 36 |
| wifi | 17 | 0 | 66 | 18 | 29 | 23 | 34 |
| lte | 17 | 0 | 261 | 36 | 52 | 26 | 133 |
| 3g | 18 | 0 | 311 | 26 | 46 | 29 | 133 |

**Página × service worker na carga fria (execução 1, perfil sem-limite):** 28 arquivos foram buscados pela página **e** pelo service worker (257 KB repetidos); 380 KB só do service worker.

**Scripts do site na carga fria da página (25):** js/dados.js, js/rotas.js, mercado.js, nucleo.js, js/categorias.js, js/app.js, js/fontes.js, js/kit.js, js/graficos.js, js/fonte-familia.js, js/fonte-mba.js, js/fonte-newsletter.js, js/fonte-saude.js, js/fonte-agenda.js, js/hoje.js, js/inbox-servico.js, js/esportes.js, js/mba.js, js/newsletter.js, js/saude.js, js/familia.js, js/inbox.js, js/sistema.js, js/painel.js, js/captura.js.

- Ao abrir **mercado** pela primeira vez nesta sessão, chegaram: nenhum script novo.
- Ao abrir **saude** pela primeira vez nesta sessão, chegaram: js/saude-hub.js.
- Ao abrir **agenda** pela primeira vez nesta sessão, chegaram: js/agenda.js.
- Ao abrir **timeline** pela primeira vez nesta sessão, chegaram: js/prov.js, js/prov-registros.js, js/prov-saude.js, js/prov-fiscal.js, js/prov-compras.js, js/prov-newsletter.js, js/prov-lembretes.js, js/prov-inbox.js, js/prov-agenda.js, js/timeline.js.
- Ao abrir **rachoje** pela primeira vez nesta sessão, chegaram: nenhum script novo.

**Outros hosts pedidos pela página:** www.mlbstatic.com, a.espncdn.com, fonts.googleapis.com, fonts.gstatic.com, api.open-meteo.com, statsapi.mlb.com, accounts.google.com, site.api.espn.com (neste laboratório não respondem; no aparelho respondem).
**Estabilidade (execuções):** 15 mudança(s) de endereço (inclui o #), 2 load(s), 0 queda(s), 0 erro(s) de página | 15 mudança(s) de endereço (inclui o #), 2 load(s), 0 queda(s), 0 erro(s) de página | 15 mudança(s) de endereço (inclui o #), 2 load(s), 0 queda(s), 0 erro(s) de página.


Perfis: **sem-limite** (rede local, CPU 1x), **wifi** (30 Mbit/s, 20 ms), **lte** (10 Mbit/s, 70 ms, CPU 4x) e **3g** (1,6 Mbit/s, 150 ms, CPU 4x). Bytes em gzip simulado (nível 6, como o GitHub Pages comprime). Brutos: `laboratorio-*.json` nesta pasta.

## 2. CALCULADO · inventário (`scripts/medicao_inventario.mjs`)
- **Primeira visita (HTML + CSS + 6 scripts do `index.html`):** 8 arquivos, **1440 KB brutos, 433 KB gzip** (estimado). O `nucleo.js` sozinho é 244 KB gzip; o `mercado.js`, 62 KB gzip, é carregado em toda página.
- **Pré-carregado pelo service worker (SHELL):** **72 arquivos, 981 KB gzip** (estimado), baixados em segundo plano na primeira visita.
- **Dependências declaradas do RAC Hoje:** 9 módulos (`hoje`, `fontes`, `fonte-agenda`, `fonte-familia`, `fonte-mba`, `fonte-newsletter`, `fonte-saude`, `kit`, `graficos`) = 46 KB gzip.
- **Hosts externos citados no código:** 61 (inclui links de navegação, não só chamadas); 5 famílias de fonte no `index.html` (Inter, Barlow Condensed, Outfit, Hanken Grotesk, JetBrains Mono).

## 3. Gargalos candidatos (cada um com a natureza da evidência e o que o aparelho precisa confirmar)
| # | Achado | Evidência | O que falta para virar decisão |
|---|---|---|---|
| G1 | **A primeira visita transfere ≈ 1,5 MB gzip (em todos os perfis)**: a página (645 a 882 KB) **e** o pré-carregamento do service worker (637 a 874 KB), em paralelo. Parte é repetida: sem-limite: 28 arquivos em ambos (257 KB repetidos), 380 KB só do SW; wifi: 32 arquivos em ambos (325 KB repetidos), 380 KB só do SW; lte: 40 arquivos em ambos (425 KB repetidos), 380 KB só do SW; 3g: 43 arquivos em ambos (494 KB repetidos), 380 KB só do SW. O pré-carregamento compete com a página pela rede. | SIMULADO (requisições da página e do service worker contadas à parte, sobreposição por URL) + CALCULADO (SHELL de 72 arquivos) | Confirmar no iPhone (Caminho A, alvo do service worker; ou uso de dados celulares por app) se o Safari também baixa em duplicidade e quanto isso atrasa o "RAC Hoje pronto" em rede móvel (S1, S8) |
| G2 | **O RAC Hoje carrega 10 módulos além dos 9 declarados** (≈ 167 KB gzip, calculado): mba 9 KB, inbox-servico 2 KB, newsletter 11 KB, esportes 27 KB, familia 28 KB, saude 14 KB, inbox 25 KB, sistema 28 KB, painel 14 KB, captura 9 KB. Hipótese do doc 21 (item 11) **confirmada em laboratório**; a causa (quem dispara cada carga) **não foi investigada**: alguns podem ser cartões legítimos do Hoje (Inbox, Esportes, MBA…). | SIMULADO (lista de scripts) + CALCULADO (tamanhos) | Lista real de `.js` no aparelho (S4); depois, investigar a causa módulo a módulo. **Não é possível chamar de "desnecessário" antes disso.** |
| G3 | **Rede lenta pesa na carga fria:** RAC Hoje pronto 394 ms (sem limite), 655 ms (wifi), **1463 ms (lte, CPU 4x) e 3779 ms (3g, CPU 4x)**; o tempo é quase todo rede (bloqueio de thread ≤ 6 ms). | SIMULADO | S1 e S8 no iPhone, Wi-Fi × rede móvel (H6) |
| G4 | **Carga quente: 22 a 32 perguntas de revalidação (304) por abertura**, com 18 a 21 KB, e "Hoje pronto" de 442 ms (wifi) a 766 ms (3g, CPU 4x). Em rede móvel real cada pergunta paga a latência. | SIMULADO | S2 e S8 no iPhone |
| G5 | **8 hosts externos já na abertura do Hoje** (fontes Google, ESPN, MLB, Open-Meteo, Google GSI) e 5 famílias de fonte pedidas; no laboratório essas chamadas falham rápido, **no aparelho elas respondem e podem somar tempo** (não medido). | SIMULADO (hosts pedidos) + CALCULADO (famílias) | Rede por host no aparelho (S1, S4) |
| G6 | **Abrir a Central de Compras custa 80 ms (sem limite) a 311 ms (3g, CPU 4x) com 252 linhas simuladas**; os dados reais têm anos de compras e podem custar bem mais. | SIMULADO | S5 e S6 com dados reais na Central de Compras |
| G7 | **Rolagem fluida no laboratório** (p95 de quadro 17 a 18 ms, até 1% de quadros lentos) e **sem recarregamento** na sessão (2 cargas = a inicial e a de teste). Não é prova para o iPhone. | SIMULADO | S3, S6, S7 no iPhone |

## 4. O que esta linha de base NÃO mede
iPhone real (WebKit, CPU, memória), rede real, latência real do CDN do GitHub Pages, chamadas externas reais, dados reais em volume, INP real, comportamento do Safari em segundo plano. **A validação real foi qualitativa e encerrou a Fase 1**; nenhuma métrica quantitativa do aparelho existe. **Nenhuma otimização é recomendada nem consequência desta página**: só um problema concreto observado no uso justifica nova investigação.
