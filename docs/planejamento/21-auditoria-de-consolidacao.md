# RAC · 21 · Auditoria de Consolidação (diagnóstico técnico e funcional, 29/11/2026)

> **Natureza:** diagnóstico **somente leitura**, feito depois da Fundação de Experiência Metis (cinco etapas, versão 2026-11-29.5). Nada foi implementado, nenhum dado foi lido ou alterado em produção, nenhuma migration, RLS, autenticação ou integração foi tocada. Lote 7 e Lote 8 não foram iniciados.
> **Como ler:** cada afirmação vem marcada como **[Fato]** (medido ou lido no repositório, com o número), **[Hipótese]** (plausível, ainda não comprovada) ou **[Recomendação]**. A decisão sobre o que fazer é do dono.
> **Limites desta auditoria (o que NÃO foi verificado):** o estado real do Supabase em produção (o acesso pelo MCP não conectou nesta sessão e, de todo modo, a tarefa pedia não ler dados); a rede real e o iPhone real (as medições de carregamento são em servidor local, sem latência, no Chromium); o plano contratado e o custo de Supabase e Cloudflare; os registros de uso (quais telas o dono e a Fernanda realmente abrem).

## 1. Estado atual

| Dimensão | Fato |
|---|---|
| Arquitetura | HTML + CSS + JavaScript ES5 sem build; Supabase; GitHub Pages; Service Worker/PWA. 64 módulos em `js/` (1,79 MB brutos), `nucleo.js` 735 KB, `mercado.js` 237 KB, `index.html` 143 KB, `css/rac.css` 134 KB |
| Navegação | 40 rotas; 34 com item de menu; ambientes: Minha Casa 12, Minha Vida 16, Descobrir 4, Minha Biblioteca 1, Sistema 7, **Meus Projetos 0** (sem rota). Barra inferior no celular: Casa, Hoje, MBA, Saúde, Compras, Inbox + Menu |
| Servidor | 7 Edge Functions (`rac-inbox` 2.281 linhas, `radar` 1.789, `rac-ia` 1.688, `garmin` 1.189, `rac-newsletter` 396, `monitor-alerta` 312, `fiscal-consulta` 126); 67 migrations numeradas + 7 propostas SQL não aplicadas; 6 workflows (testes, notícias, vagas, publicação da Garmin, do worker do Inbox, sonda do iCloud) |
| Qualidade | 175 arquivos de teste (≈ 40 mil linhas): 2.697 testes no Grupo 1 e 73 no Grupo 2, 0 falhas; CI de 7 a 10 min; RAC Knowledge com 143 registros; 32 documentos em `docs/` e 21 em `docs/planejamento/`; `docs/mapa.md` com 135 referências, nenhuma quebrada |
| Visual | Metis 3.6.0 aplicado ao dono (cinco etapas, publicado); a Fernanda (papel casa) mantém o visual anterior, protegida por testes |

## 2. O que está funcionando [Fato]
- A publicação é confiável: cada PR da Fundação teve CI verde, deploy do Pages e versão conferida no domínio.
- A experiência da Fernanda está protegida por teste de navegador (`tests/mercado_visual.test.mjs`) e por uma trava de CSS (a regra da casa precisa estar no nível principal da folha).
- Camada de dados única (`js/dados.js`), registro de rotas único (`js/rotas.js`), provedores para quem agrega vários módulos (`js/prov-*.js`), cliente Supabase criado uma vez só.
- IA com teto de gasto, reserva e demonstração: `rac-ia` com limite interno ≈ US$ 6,70/mês, recarga automática desligada, preços em tabela (não no código).
- Cobertura de testes alta para as regras puras (`nucleo.js`) e para os fluxos de dados (PGlite para o banco).

## 3. Problemas identificados

### 3.1 Integração dos ambientes e navegação
1. **[Fato] Os ambientes não são destinos.** Em `RAC_AMBIENTES`, Meus Projetos, Descobrir e Minha Vida têm `rota: null`: no menu eles são só títulos de grupo, sem página própria; só Casa, Biblioteca e Sistema abrem algo.
2. **[Fato] Desequilíbrio.** Minha Vida concentra 16 rotas (Saúde, Mapa, Mercado, Fiscal, Compras, Delivery, Inbox, MBA, Carreira, Estudos, Conexões, Rede, Olivia, Eddie, Veículos, Documentos); Minha Biblioteca tem 1; Meus Projetos 0 (o ambiente existe no desenho, não na tela). **[Hipótese]** o dono procura "Finanças e compras" e "Família" como áreas separadas (o antigo menu por áreas tinha esses grupos).
3. **[Fato] Rotas sem item de menu:** `inicio`, `busca`, `alimentacao`, `compras` (acessíveis por link); `em-breve` é uma rota de Sistema que existe só como espaço reservado.
4. **[Fato] Três páginas de "início":** `inicio` (legada, fora do menu), RAC Hoje (inicial) e Minha Casa (workspace configurável).

### 3.2 Funcionalidades duplicadas ou isoladas (a validar com o uso)
5. **[Fato] Quatro mecanismos de "atenção":** Sinais (regras no navegador), alertas de preço do Mercado, Monitor de integrações, "Próxima melhor ação" da Agenda/Hoje. **[Hipótese]** o dono quer um lugar só para "o que precisa de mim".
6. **[Fato] Nomes que se confundem:** "Caixa de entrada" (captura universal) × "Inbox" (e-mail) × "Biblioteca" (guardado).
7. **[Fato] Duas visões analíticas:** Resumo e Produtividade (painel).
8. **[Fato] Administração em 7 rotas de Sistema:** Custos de IA, Componentes, Monitor, Em breve, RAC Knowledge, Sistema, Segurança.
9. **[Fato] Cinco entradas de compra:** Mercado, Central Fiscal, Pedidos online, Delivery e Lista de compras (documentadas como áreas da Central; a navegação do dono as lista juntas em Minha Vida).

### 3.3 Desempenho, carregamento e mobile
10. **[Fato] Carga inicial: 429 KB gzip** (HTML + CSS + 5 scripts), antes de fontes e CDNs. `nucleo.js` pesa 246 KB gzip, 57% do total, e `mercado.js` (63 KB gzip) é carregado em **toda** página, embora só o Mercado o use.
11. **[Fato, medido em localhost] Abrir o RAC Hoje puxou 23 arquivos JS**, incluindo 14 módulos além do núcleo (`esportes`, `inbox`, `sistema`, `familia`, `saude`, `painel`, `newsletter`, `mba`…, ≈ 630 KB brutos). A declaração de dependências do Hoje lista só `fonte-*`, `kit` e `graficos`. **[Hipótese]** as `fonte-*` ou outro mecanismo arrastam os módulos completos; **não confirmei a causa**.
12. **[Fato] 8 hosts externos no carregamento** (Google Fonts, MLB e ESPN para logos e APIs, Open-Meteo, Google GSI) e **5 famílias de fonte** pedidas; o dono agora usa só Inter (a Fernanda ainda usa as outras). O mesmo serviço de clima (Open-Meteo) é chamado em 3 pontos de `js/app.js`.
13. **[Fato, medido, sem rede] RAC Hoje pronto em 531 ms (desktop) e 708 ms com CPU 4× mais lenta; primeira pintura 232/440 ms.** **Limite:** sem latência de rede nem iPhone; LCP e INP reais não foram medidos.
14. **[Fato] Camadas de navegação no celular:** cabeçalho, linha de botões Voltar/Atualizar/Início, barra inferior, botão "+" e o "←" flutuante. **[Hipótese]** aperto visual em telas pequenas (a validar no iPhone).
15. **[Fato] Alvos de toque:** 553 elementos abaixo de 44 px caíram para 87 na Fundação (restam 26 caixas com rótulo clicável e 61 links de notícia em linha, barras de gráfico demonstrativas e similares).

### 3.4 Integrações e custos
16. **[Fato] Dependências externas de execução:** Supabase (banco, funções, auth), Anthropic (IA, pré-pago US$ 10, teto interno ≈ US$ 6,70/mês, recarga desligada), SerpApi (Radar: plano gratuito de 250 buscas/mês), Garmin (função própria), Gmail (Google Identity + API, só leitura), Cloudflare (worker do Inbox), GitHub (Actions com 4 agendamentos: coletas a cada 3 h e tentativa horária da Newsletter em `noticias.yml`, vagas diária e testes semanais; Pages), APIs públicas (MLB, ESPN, Open-Meteo), Google Fonts e jsDelivr/cdnjs.
17. **[Fato] 4 bibliotecas por CDN, com versão fixa, sem `integrity` (SRI) e sem Content-Security-Policy:** supabase-js 2.117.3, tesseract.js 5.1.1, jsQR 1.4.0, jszip 3.10.1. **[Hipótese]** risco de cadeia de suprimentos baixo, mas barato de remover.
18. **[Não verificado]** plano e custo de Supabase e Cloudflare; uso real de Actions (repositório público costuma não ter custo).

### 3.5 Débitos técnicos e divergências documentais
19. **[Fato] 19 dos 175 arquivos de teste usam o relógio real** (`Date.now()`/`new Date()`) e nenhum usa relógio simulado. **Um já falhou por isso** (Monitor, das 09:00 às 11:00 UTC, na `main` também), corrigido no PR #135. **[Hipótese]** outros podem falhar em janelas de horário ou dia.
20. **[Fato] 7 propostas SQL sem decisão** em `supabase/propostas/` (041, 044, 055, 061, 072, 072 reversão, 073 reversão): ficam como dívida de decisão (aplicar, adiar ou descartar).
21. **[Fato] A validação visual da Fundação (varredura de 40 rotas, comparação da Fernanda contra a `main`, interação, alvos de toque, harness do Mercado) só existe na sessão de trabalho;** no repositório ficou apenas `tests/mercado_visual.test.mjs`. O conhecimento de como validar está parcialmente fora do versionamento.
22. **[Fato] Documentos que ainda descrevem a identidade antiga como atual:** `docs/planejamento/03-design-system.md` (tokens Dodger, Outfit/Hanken) e as primeiras seções de `docs/design-system.md` (Metis só foi acrescentado no fim); `CLAUDE.md` ("Qualidade visual e UX") não cita o Metis nem as regras de escopo do dono.
23. **[Fato] Código:** `nucleo.js` com 849 funções e os módulos com ≈ 1.470 funções de topo, todas globais (protegidas por teste de nomes únicos); 14 linhas com sintaxe ES6 (`=>`, `const`, `let`, crase) em `nucleo.js`, `inbox.js` e `conhecimento.js`, fora o `sw.js` (**não verifiquei se são código ou texto**), enquanto a regra do projeto é ES5 puro.
24. **[Fato] CSS do Mercado em dois lugares:** 86 regras `#mercado` em `index.html` (para a Fernanda) e 48 regras duplicadas em `css/rac.css` (para o dono). É o custo de manter dois visuais.

## 4. Riscos
| # | Risco | Prob. | Impacto | Mitigação existente |
|---|---|---|---|---|
| R1 | CSS compartilhado mudar a experiência da Fernanda (já aconteceu uma vez na Etapa 5, pego antes do PR) | média | alto | Teste do Mercado no navegador e trava da regra da casa |
| R2 | Teste dependente de horário reprovar o CI sem relação com a mudança | média | médio | Nenhuma além da correção pontual |
| R3 | Carregamento lento em rede ruim no iPhone (núcleo de 246 KB gzip + CDN) | **desconhecida** | médio | Service Worker; sem medição real |
| R4 | Agentes seguirem documento desatualizado (Dodger/Outfit) | média | médio | Registro de decisão no RAC Knowledge |
| R5 | Conhecimento de validação perdido com a sessão | média | médio | Nenhuma |
| R6 | CDN comprometido ou fora do ar | baixa | alto (login e Mercado dependem do supabase-js) | Versão fixa e cache do Service Worker |
| R7 | Crescimento de Minha Vida sem estrutura | alta | baixo (usabilidade) | Nenhuma |
| R8 | Estado de produção divergir do repositório (não verificado) | desconhecida | alto | Conferência por leitura antes de cada lote com banco |

## 5. Oportunidades e recomendações

### 5.1 CORREÇÕES NECESSÁRIAS (baixo custo, risco quase nulo, sem decisão de produto)
| Id | O quê | Esforço | Por quê |
|---|---|---|---|
| C1 | Atualizar `CLAUDE.md`, `docs/design-system.md` e `docs/planejamento/03-design-system.md` para o Metis como referência e as regras de escopo (`html.logado:not(.casa)`, `--accent`, `--rac-dodger`, protegido por teste) | pequeno | R4, item 22 |
| C2 | Congelar o relógio nos 19 testes que o usam (ou auditar um a um e corrigir os frágeis) | pequeno–médio | R2, item 19 |
| C3 | Versionar os scripts de validação visual em `scripts/` e registrar o procedimento no RAC Knowledge | pequeno | R5, item 21 |
| C4 | Decidir o destino das 7 propostas SQL (aplicar, adiar ou descartar) e registrar | pequeno (decisão) | item 20 |
| C5 | Conferir os 14 usos de ES6 e corrigir os que forem código | pequeno | item 23 |
| C6 | Adicionar `integrity` (SRI) às 4 bibliotecas de CDN ou hospedá-las no repositório | pequeno | R6, item 17 |

### 5.2 MELHORIAS OPCIONAIS (por valor ÷ complexidade)
| Id | O quê | Valor | Complexidade | Observação |
|---|---|---|---|---|
| O1 | Medir o carregamento **real** (iPhone, rede móvel) e descobrir por que o Hoje puxa 14 módulos | alto | pequena | Primeiro medir, depois otimizar |
| O2 | Carregar `mercado.js` sob demanda (63 KB gzip a menos na carga inicial) e pedir só a fonte Inter ao dono | médio | média (cuidado: a Fernanda usa o Mercado como abertura) | Fernanda precisa de teste antes/depois |
| O3 | Uma função de clima com cache (3 chamadas hoje) | pequeno | pequena | |
| O4 | Subgrupos no menu de Minha Vida (Saúde · Finanças e compras · Família · Carreira), sem criar rotas | médio | pequena | Resolve o item 2 sem complexidade |
| O5 | Aposentar a rota `inicio` e o `em-breve` depois de confirmar que não são usados | pequeno | pequena | Exige olhar o uso |
| O6 | Unificar "o que precisa de mim" (Sinais como camada única alimentada por Monitor, alertas de preço e Agenda, via provedores) | alto | alta | Lote de produto; só depois de decisão |
| O7 | Dividir `nucleo.js` em blocos por área carregados sob demanda | alto (se R3 se confirmar) | **alta** | Só se a medição mandar |
| O8 | Se a Fernanda migrar para o Metis: um só caminho de CSS, removendo as 48 regras duplicadas e o escopo do dono | médio | média | Decisão do dono |
| O9 | Medição contínua (PerformanceObserver em ES5, sem dependência) | médio | pequena | |
| O10 | Meus Projetos: proposta retirada do roadmap em 01/12/2026; antigo Lote 7 encerrado sem implementação | — | — | Encerrado por decisão do proprietário |

## 6. Plano de evolução sugerido (sem criar complexidade)
- **Fase 0 · Higiene (1 lote pequeno):** C1, C2, C3, C5, C6; C4 como decisão registrada. Sem mudança visual, sem banco.
- **Fase 1 · Medir:** roteiro de validação (`docs/roteiro-validacao-metis.md`) + O1. Resultado: números reais para decidir a Fase 3.
- **Fase 2 · Decisões do dono:** destino das 7 propostas; a Fernanda migra para o Metis? (O8); rotas sem menu (O5); estrutura de Minha Vida (O4).
- **Fase 3 · Otimização conservadora:** O3, O2 e, se a medição justificar, O7. Sempre com comparação da Fernanda antes e depois.
- **Fase 4 · Consolidação de produto:** O6. Meus Projetos/Descobrir foram retirados do roadmap em 01/12/2026 e não constituem frente futura.

## 7. Decisões que dependem do dono
1. Aprovar a Fase 0 como próximo lote (somente documentação, testes e segurança de baixo risco)?
2. Destino das 7 propostas SQL.
3. A Fernanda migra para o Metis, ou segue no visual atual?
4. Estrutura desejada para Minha Vida (subgrupos?) e o que fazer com `inicio` e `em-breve`.
5. Quer a medição de desempenho no iPhone antes de qualquer otimização (recomendado)?

## 8. Registro de método
Contagens por `wc`, `grep` e `gzip` sobre o repositório na `main` (`f3f85e4`); medições de carregamento com Chromium/Playwright contra servidor local e Supabase simulado; rotas e ambientes lidos de `js/rotas.js`; custos e limites lidos de `docs/rac-intelligence.md` e `docs/radar-fontes.md`. Nenhum dado de produção foi lido.

## 9. Fase 0 · Higiene: execução (29/11/2026)
Autorizada pelo proprietário ("Pode seguir para a Consolidação Técnica"). Sem mudança visual nem de banco.
| Id | Resultado |
|---|---|
| C1 | **Feito.** `docs/design-system.md` e `docs/planejamento/03-design-system.md` dizem que o Metis é a referência vigente do dono e que a identidade Dodger descrita ali vale para a Fernanda (o 03 é histórico); `CLAUDE.md` cita o Metis, o escopo `html.logado:not(.casa)` e o aparelho de referência. Teste: `tests/consolidacao_fase0.test.mjs`. |
| C2 | **Feito, com limite.** `scripts/relogio_falso.mjs` e `scripts/testes_relogio.sh` rodam os 24 testes de Node puro que usam a data em 6 instantes futuros (virada de dia e de ano, 28/02, 29/02, janela das 09h UTC, +400 dias): **534 de 534 em todos; nenhum teste frágil achado**. Em datas anteriores a hoje, 22 testes de `fiscal_foto_gravar` falham, o que não é defeito (o relógio não volta). **Limite:** os testes de navegador (Chromium) e os de banco (PGlite) não aceitam o relógio simulado (o navegador e o Postgres têm o relógio deles); para eles a recomendação é fixar o relógio dentro da página (`page.clock`) em lote próprio. |
| C3 | **Feito.** Scripts versionados em `scripts/validacao_visual_*` e `nuvem_testes.sh --node`; procedimento em `docs/validacao-visual.md` e no RAC Knowledge. |
| C4 | **Registrado** em `07-decisoes-e-pendencias.md` (as 7 propostas, com estado real e recomendação); a decisão continua do dono. |
| C5 | **Verificado, nada a corrigir.** As 7 linhas com `=>`, `const`, `let` ou crase em `nucleo.js`, `js/inbox.js` e `js/conhecimento.js` são **texto**: comentários, mensagens e uma expressão regular com crase dentro de string. Nenhum é código ES6 (a hipótese do item 23 era "não verifiquei se são código"). |
| C6 | **Feito, com achado novo.** A auditoria contou 4 bibliotecas; o código carrega **9 arquivos de CDN por `<script>`/`<link>`** (Supabase, pdf.js, jszip, Tesseract, sql.js, jsQR, Leaflet JS e CSS, xlsx). Todos ganharam `integrity` + `crossOrigin="anonymous"` pela tabela `NUCLEO.SRI_LIBS` (`nucleo.js`) nos carregadores de `dados.js`, `app.js`, `carreira.js`, `saude.js` e `mercado.js`. As hashes foram calculadas numa execução temporária do GitHub Actions (este ambiente não alcança as CDNs) e o CI as confere a cada execução e carrega as bibliotecas no Chromium com a hash certa e com uma errada (`tests/sri_cdn.test.mjs`). O cache de bibliotecas do service worker passou de `rac-libs` para `rac-libs-2` (o antigo guardava respostas opacas, que não servem a um pedido com CORS; o `activate` apaga o nome antigo). Ficam fora do SRI por natureza: o worker do pdf.js, o `.wasm` do sql.js, as imagens do Leaflet, os arquivos que o Tesseract busca sozinho e o script do login do Google. |

## 10. Fase 1 · Medir: ENCERRADA (30/11/2026)
Decisão expressa do responsável pelo projeto: Fase 1 **completa e bem-sucedida**. Protocolo e ferramentas: `docs/medicao-desempenho.md` e `scripts/medicao_*.mjs` (PR #144). Linha de base **simulada e calculada**: `docs/medicoes/2026-11-30-laboratorio/linha-de-base.md`. Validação **real**: S1 a S7 no iPhone 16 Pro Max, **qualitativa** (funcionamento normal, sem problemas percebidos de desempenho, navegação, rolagem ou estabilidade); **sem métricas quantitativas reais**. **S8 dispensado** por decisão do responsável. O item **O1** fica atendido nesses termos; os gargalos candidatos da linha de base simulada (G1 a G7) são hipóteses guardadas, **sem otimização consequente** (O2, O3, O7 e O9 só voltam a ser considerados a partir de um problema concreto observado). A Fase 2 (decisões do dono) não é iniciada por esta decisão.

