# Dia a Dia RAC

Painel pessoal e da casa do Rayner, publicado em <https://raynercarvalho.com.br> (GitHub Pages).
Esportes, perfis no X, vagas e carreira, mercado, lista de compras, Olivia, Eddie, veículos, documentos,
saúde (relógio Garmin), MBA, agenda, resumo, Newsletter, notificações no celular, a Central de Segurança, o Painel de Produtividade, Alimentação e Delivery, a Central de Compras e a Central Fiscal.

## Como funciona

- **Site estático, sem build.** `index.html` (CSS e telas) + `nucleo.js` (funções puras, testadas) + `js/dados.js` (o cliente
  único do Supabase, leitura paginada e erros) + `mercado.js` (Mercado) + `js/rotas.js` (registro de rotas e do menu: páginas, quem vê,
  módulos de cada rota) + `js/app.js` (login, `route()`, Início). Os outros módulos de `js/` são carregados quando a seção abre
  (`ROTA_MODS` do registro, `MOD_DEPS` e `precisa()` em `js/app.js`). Desde a Fase 2 (13/11/2026): gráficos compartilhados em
  `js/graficos.js` e os agregadores leem outros domínios pelo contrato de fontes (`js/fontes.js` e `js/fonte-*.js`).
- **Os módulos conversam por nomes globais** (sem import/export). Por isso um teste proíbe nome repetido entre arquivos.
- **Dados no Supabase** (Postgres + Auth + Storage). O site usa só a chave pública; quem protege os dados é o RLS
  (cada linha é do dono; a casa compartilhada usa `dono_da_casa()`).
- **Servidor:** Edge Functions. `garmin` (Garmin, rotina diária, push, atalhos do iPhone), `rac-ia` (IA, abaixo) e
  `rac-newsletter` (avisos da Newsletter, chamada só pelo agendamento do banco). Os segredos ficam em Edge Functions →
  Secrets e no Vault, nunca no repositório.
- **Robôs** (`scripts/*.py`, só biblioteca padrão) rodam no GitHub Actions e gravam `noticias.json`, `tecdados.json`,
  `rumores.json`, `newsletter.json` (Newsletter: 52 fontes RSS oficiais, [docs/newsletter.md](docs/newsletter.md)) e `vagas.json`.
- **PWA:** `manifest.webmanifest` + `sw.js` (rede primeiro para o site, cópia guardada para os JSON, push).

## Planejamento (Documento 1)

Visão do produto, auditoria da arquitetura, Design System, RAC Intelligence proativa, integrações e monitor, roadmap,
decisões e pendências, frentes funcionais (Família e Casa, Garmin, Acontecimentos, Estudos) e o histórico diário:
[docs/planejamento/](docs/planejamento/01-visao-e-mapa-mestre.md), criado em 13/11/2026.

## RAC Intelligence (IA)

Camada única de IA: `supabase/functions/rac-ia` (Claude, da Anthropic), usada pelo site só por `racIA()` em `js/app.js`.
Começa em DEMO, com orçamento travado no banco (`supabase/015_ia.sql`) e confirmação humana antes de salvar.
Tudo em [docs/rac-intelligence.md](docs/rac-intelligence.md). A função `rac-ia` é publicada pela CLI, não pelo painel.

## Central de Segurança

Página `#seguranca` (`js/seguranca.js`): proteção da conta, verificação em duas etapas (TOTP do Supabase Auth, opcional),
backup em JSON com assinatura por tabela, histórico, restauração com prévia e confirmação (nada é sobrescrito sem pedir) e a
auditoria das permissões. O `supabase/022_seguranca.sql` faz o banco exigir o código de quem ativou a 2ª etapa.
Tudo em [docs/seguranca.md](docs/seguranca.md).

## Painel de Produtividade

Página `#painel` (`js/painel.js`): a evolução mês a mês de gastos, treinos, estudos, tarefas e competências, com a fonte e o período
de cada número, só com dados que já existem no site. Tudo em [docs/painel.md](docs/painel.md).

## Central Esportiva

Página `#esportes` (`js/esportes.js` + `js/esportes-central.js`): a Central abre com os Destaques de Lakers, Dodgers e Packers e o Giro das outras modalidades logo abaixo
(depois, o que teve jogo nas últimas 24 horas); MLB, Lakers, Packers e futebol têm página própria, com classificação, líderes, estatísticas, desempenho recente e comparações, e a análise com IA sobre um pacote de fatos
(ações `esportes.analise` e `esportes.giro`, só DEMO nesta etapa). Tudo em [docs/esportes.md](docs/esportes.md).

## Veículos e abastecimentos

Página `#veiculos` (`js/familia.js`): ⛽ Novo abastecimento pelas fotos do painel e da bomba, conferência antes de salvar, histórico,
consumo de tanque cheio a tanque cheio, custo por km e os quadros de combustível no Painel. Usa a tabela `registros` (sem tabela
nova); as contas ficam em `NUCLEO.ab*`. Tudo em [docs/veiculos.md](docs/veiculos.md).

## Alimentação e Delivery

Página `#alimentacao` (`js/alimentacao.js`): pedidos de iFood, 99Food e restaurantes (tabelas `pedidos` e `pedido_itens`, SQL 024), com
itens, taxas, gorjeta, descontos, fotos e versões, e a comida do Mercado nas contas sem cópia (view `alimentacao_gastos`). Entra no
Painel, no backup e é da casa (a Fernanda vê e lança). IA só em DEMO. Tudo em [docs/alimentacao.md](docs/alimentacao.md).

## Central Fiscal

Página `#fiscal` (`js/fiscal.js`): lê XML, PDF ou foto, mostra a conferência (inclusive o produto do Mercado de cada item) e, ao clicar em **"Estou de acordo"** (a única confirmação humana), guarda o original no cofre privado, grava a nota e lança a compra no Mercado numa chamada (migration 059, aplicada em 16/11/2026); a situação fiscal pendente não impede a entrada. Gravação segura da nota: migration 034. Nota conferida fica congelada; o original registrado não se substitui nem se apaga; nada gera despesa; nenhum CPF vai
para campo do banco. É da casa (Rayner e Fernanda). Foto e PDF (só o dono): lidos pela IA, validados pelas mesmas regras e gravados com o original no cofre privado, o histórico de tentativas e a situação fiscal (Lote 1.6; migrations 037 e 038). Tudo em [docs/fiscal.md](docs/fiscal.md).

## Central de Compras

Central de Compras (`#mercado`, aba **Central**; detalhes em `docs/central-compras.md`): visão única de tudo o que foi comprado, juntando as notas do Mercado e os pedidos online, com filtros de período, canal (presencial/online), estabelecimento e categoria. Só lê as duas fontes (sem tabela nem migration nova), mantém o cálculo de cada uma e não soma a mesma compra duas vezes.
Para o dono, ela é navegável como um mercado: categoria → produtos (gasto, quantidade, preços pago último/menor/maior/médio, gráfico) → a compra; estabelecimento → compras, produtos e comparação de preços com os outros lugares; evolução mensal e oportunidades de economia (seção "Navegação de mercado" do mesmo doc).

Página `#compras` (`js/compras.js`): pedidos de lojas online (Amazon primeiro, Mercado Livre e outras no mesmo formato) importados de PDF,
DANFE, XML, CSV/ZIP, e-mails (Gmail, só leitura, com os anexos PDF e XML) e prints com OCR local, com os arquivos originais no cofre, junção dos
documentos do mesmo pedido, divergências, duplicidade, recorrências a confirmar e histórico de preços (SQL 025). Entra no Painel e no
backup; é da casa. Sem IA paga e sem senha de loja. Tudo em [docs/compras.md](docs/compras.md).

## RAC Hoje e monitor de custos da IA

`js/hoje.js` (página `#rachoje`, só do dono): o coletor do dia (`hojeColetar`), as regras (`NUCLEO.hoje*`) e a análise com a IA real (ação
`hoje.analise`, Sonnet 5.5, só do dono, só REAL). O monitor de custos (`NUCLEO.iaMonitor`, view `ia_custos`) separa o custo conhecido
do estimado e tem a página Custos de IA (`#iacustos`, `js/iacustos.js`, só leitura). SQL 028 e 029 aplicados e `rac-ia` v8 publicada em 02/11/2026; o RAC Hoje está no ar desde novembro de 2026. Tudo em [docs/hoje.md](docs/hoje.md).

## Botão de atualizar (↻)

No topo de todas as páginas (`js/app.js`, bloco "Botão de atualizar"; regras em `NUCLEO.atu*`): atualiza só a página aberta, sem recarregar
o site. Antes de mexer na tela confere se o banco responde; espera formulário não salvo e operação em andamento (envio de fotos,
importação, backup, restauração, IA, sincronização do Garmin); nunca chama Garmin, Gmail nem IA. Os módulos com dados em memória
(Alimentação, Compras, Painel, Saúde, Olivia, Newsletter, Rede, Busca e Segurança) se ligam por `atuModulo`: leem tudo de novo, só trocam
se todas as leituras vierem e, se algo falhar, a tela de antes fica. Os JSON do site vêm da rede na hora (`?atualizar=1` no service worker).

**Voltar ao site** (Fase 1, 13/11/2026; bloco "Voltar ao site" em `js/app.js`, regra `NUCLEO.atuVoltar`): depois de pelo menos 5 minutos
fora, a página aberta se atualiza sozinha pelo mesmo ↻, em modo silencioso. Não atualiza com campo em foco, captura rápida aberta,
formulário alterado, operação em andamento, sem internet nem logo depois de outra atualização; uma vez por volta. Só para o dono (a casa
continua como antes). Teste: `tests/voltar_aba.test.mjs`.

**Notificação tocada** (`sw.js` e bloco "Notificação tocada" em `js/app.js`): abre o destino que o aviso traz (o servidor escolhe; Agenda,
Resumo ou Lista na rotina das 6h). Com o app aberto, a janela vem para a frente e a página troca sozinha; fechado, abre no destino; o destino
também fica guardado por 5 minutos como reserva. Teste: `tests/notificacao.test.mjs` (o toque real só se prova no iPhone).

**Monitor de integrações** (página Sistema; `sisMonitor` em `js/sistema.js`, regras `NUCLEO.mon*`): cada rotina agendada com estado,
última execução, último sucesso, falhas em 7 dias e próxima prevista, lendo só os registros que já existem e as execuções públicas do GitHub.
`tests/monitor.test.mjs` falha se o horário do monitor divergir dos agendamentos reais (`.github/workflows/*.yml` e pg_cron das migrations).

### Limitações conhecidas — atualização global

Aceitas pelo dono em 02/11/2026; são conhecidas e ficam assim até uma etapa própria (o teste `tests/atualizar_modulos.test.mjs` lista as
três páginas e falha se outra página com dados em memória ficar de fora):

- **Resumo**, **Esportes** e **Lista** ainda usam o caminho padrão da Etapa A: o ↻ redesenha a página e ela pode usar dados que já estavam
  na memória, sem buscar todos de novo.
- **Newsletter, aba Hoje**: abrir a aba, inclusive pelo ↻, pode gravar no histórico (`newsletter_edicoes`, origem "regras") a edição montada
  pelas regras, como já acontecia ao abrir a página. Essa gravação não usa IA.

## Publicar

1. `node --test tests/*.test.mjs` (tem que passar tudo).
2. Mudar juntas `VERSAO` em `sw.js` e `MOD_VERSAO` em `js/app.js` (o teste confere).
3. Se tiver SQL novo: aplicar no Supabase e conferir por leitura **antes** de publicar o site.
4. Se mexeu numa Edge Function: publicar a função **antes** do site (workflows `*-publicar.yml` ou conector Supabase).
   O agente faz os passos 1 a 5 sozinho, por PR com CI verde: `docs/nuvem.md`, "Operação de produção pelo agente".
5. `git push` no `main`. O Pages publica em cerca de 1 minuto; a página Sistema mostra a versão em uso no aparelho.

## Banco (pasta `supabase/`)

`schema.sql` e depois `002` a `029`, em ordem (e o `022` de novo depois do `025`), no SQL Editor. Cada arquivo pode rodar de novo sem estragar nada.
Um arquivo que começa com `-- status: pendente` ainda não foi rodado (hoje só a `040_nota_fiscal_entrada_mercado.sql`, que foi substituída pela 059 e nunca será aplicada; as demais, até a 083, estão aplicadas e conferidas por `list_migrations` em 11/12/2026). Propostas guardadas para lotes futuros ficam em `supabase/propostas/`.
Radar de Preços: `043_radar_precos.sql` foi **aplicada em 09/11/2026** (ordem e conferências em [docs/radar.md](docs/radar.md)).

## Testes (`tests/`)

| Arquivo | O que confere |
|---|---|
| `nucleo.test.mjs`, `mercado.test.mjs`, `fit.test.mjs` | funções puras (leitura de notas, abastecimento, arquivos .FIT…) |
| `estrutura.test.mjs` | nomes repetidos, sintaxe de todos os arquivos, versões iguais, service worker, dados pessoais, padrão dos gráficos |
| `seguranca.test.mjs` | sem login nada é lido nem gravado; a função recusa quem não entrou |
| `banco.test.mjs` | o banco real tem as tabelas, views e funções que os arquivos SQL criam |
| `ia.test.mjs` | RAC Intelligence sem rede e sem custo: orçamento, reserva, concorrência, DEMO, contrato, segurança do SQL |
| `newsletter.test.mjs` | Newsletter sem rede e sem custo: coletor com feeds fictícios, categorias, grupos, relevância, edição, IA em DEMO, avisos, SQL |
| `painel.test.mjs` | Painel de Produtividade sem rede: rotas, só leitura (exceto o orçamento), sem IA, fontes e vazios |
| `radar*.test.mjs` | Radar de Preços sem rede e sem custo: SQL 043 (PGlite: RLS, MFA, membro bloqueado, modalidades, frete, histórico só de acréscimo), funções `rd*`, a aba (tela falsa), a função `radar` (SSRF, robots, extração, coleta, aviso sem duplicar) e a ação de IA (só sugere) |
| `central.test.mjs` | Central de Segurança sem rede: SQL 022, regras da restauração, código no login, rotas |
| `compras.test.mjs` | Central de Compras sem rede: leitura de pedido, NF-e e CSV, conta, junção e divergências, duplicidade, recorrência, Painel, SQL 025 |
| `central_mercado*.test.mjs` | navegação de mercado da Central sem rede: totais iguais às barras, preço da fonte, comparação, oportunidades, telas de categoria, produto e estabelecimento (DOM falso), só leitura |
| `alimentacao.test.mjs` | Alimentação sem rede: conta do pedido, categorias, nomes de produtos, duplicidade, Painel sem contar em dobro, SQL 024, IA só DEMO |
| `esportes.test.mjs` | Central Esportiva sem rede: temporada, desfecho, forma, pacote de fatos, ações `esportes.*` só em DEMO, sem dado escrito à mão |
| `hoje.test.mjs` | RAC Hoje e monitor de custos sem rede: regras do dia, pacote de fatos, ação `hoje.analise`, coletor, cache, falhas da IA, só o dono, as duas telas (DOM falso) e o histórico de custos |
| `atualizar.test.mjs`, `atualizar_modulos.test.mjs` | botão de atualizar sem rede: regras, service worker, e os nove módulos com um banco falso (busca antes, troca só no sucesso) |
| `navegador.test.mjs` | abre o site num navegador de verdade (só no GitHub, com Playwright) e procura erros |

`SEM_REDE=1` pula os testes que acessam o Supabase. Os testes rodam a cada publicação e toda segunda (`.github/workflows/testes.yml`).

## O que nunca vai para este repositório (ele é público)

Senhas, chaves secretas, tokens, CPF, documentos, endereço, telefone, placas, fotos, exames e listas de amigos.
Esses dados ficam no Supabase (com login) ou em `privado/` (ignorado pelo git).
