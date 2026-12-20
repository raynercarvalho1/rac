# Central de Compras (visão unificada: Mercado + compras online)

Rota `#mercado` (menu "Central de Compras"; a rota antiga continua). Código: `mercado.js` (aba **Central**, `viewCentral`) e `nucleo.js` (`NUCLEO.cu*`, funções puras).
Testes: `tests/central_compras.test.mjs` (conciliação financeira, filtros, duplicidade) e `tests/central_compras_tela.test.mjs` (a tela). Sem IA, sem chamada paga, **sem migration** e sem tabela nova.
Navegação de mercado (categoria → produto, estabelecimento, evolução e oportunidades): seção "Navegação de mercado" abaixo.
**Áreas de consumo** (painéis Mercado, Automotivo, Farmácia, Bebê/Infantil e gestão de categorias, 20/11/2026): `docs/central-areas.md`. A Central continua consolidada e soma todas as áreas, os não classificados e os ajustes dos pedidos, sem duplicar valores.

## Diagnóstico das fontes (conferido no código)
| Fonte | Onde está | Valor da compra | Itens/categoria |
|---|---|---|---|
| Notas do Mercado (presencial) | `notas` + `itens` + `mercados`, lidas pela view `compras` (uma linha por item) | soma de `itens.valor_total` da nota | categoria do item → do produto → a gravada (`mkCategoriaEfetiva`); subcategoria só com a 046 |
| Compras online | `compras_online` + `compras_online_itens` (025/030) | `total_pago` do pedido pela regra única `coRegra` (cancelado, "já contada em outro lugar", supermercado presencial, pendente e histórico físico da Amazon ficam fora) | `coPedidoPartes`: itens por categoria + **ajustes** (frete, taxas, desconto geral, outros), que nunca viram produto nem são rateados |
| Cortina de R$ 19,90 | nota do Mercado cujo `mercados.nome` é o emissor (`WILLIAM DA COSTA FREITAS LTDA`) | R$ 19,90 | sem evidência de plataforma no banco: o canal "Mercado Livre" é **informado pelo dono** (abaixo) |

Duas fontes, vocabulários de categoria diferentes. Na leitura, `cuCat` iguala só os rótulos equivalentes (Veículos→Automotivo, Eletrônicos→Tecnologia, Bebê→Bebê/Infantil, Casa→Casa/Utilidades, Saúde e farmácia→Saúde, Higiene e beleza→Higiene Pessoal); nada é regravado. "Alimentação" é um **filtro de grupo** (Mercearia, Padaria, Açougue/Frios, Hortifruti, Chocolates/Doces, Bebidas, Peixaria e a categoria Alimentação online); as categorias de baixo continuam próprias.

## Modelo: três dimensões independentes
Cada compra unificada (`cuDeNotas` / `cuDeOnline`) tem:
- **canal**: `presencial` ou `online`;
- **estabelecimento**: onde se comprou (Tauste, Confiança, Mercado Livre, Amazon…); cidade só sai do rótulo;
- **categoria** (e subcategoria quando existe), por item, nunca deduzida do estabelecimento;
- à parte: **emissor fiscal** (`mercados.nome` / `compras_online.emitente`), **plataforma** e **vendedor**. O emissor nunca é trocado pelo marketplace.

**Canal de uma nota do Mercado:** o padrão é presencial. Quando o dono informa que a compra foi online (ex.: cortina → Online · Mercado Livre), isso fica em `PESSOAL["mercado-canais"]` (tabela `pessoal`: só o dono, trava MFA, entra no backup) com a chave `data|emissor|número` da nota. Efeito: estabelecimento = plataforma, canal = online, emissor intacto. Nenhum dado é inventado: sem a informação, a nota aparece como está. A Fernanda vê as notas como estão (sem o botão de alterar), e a experiência dela não muda.

## Tela (aba Central, primeira do módulo)
Período (últimos meses, 12 meses, Tudo) + canal (Todas/Presenciais/Online) + estabelecimento + categoria, combináveis. Indicadores: gasto, compras, itens, média, total por canal e comparação com o mesmo período do mês anterior (respeita os filtros). Últimas compras (borda e selo diferenciam presencial de online), por estabelecimento e por categoria (barras com valor e rótulo fixos e `racDica`; clicar abre os itens) e a "Conferência dos totais". Abrir uma compra mostra itens, emissor, vendedor, pedido/nota, a conta (itens + frete + taxas + desconto = valor pago) e links para Notas e Compras online (telas de detalhe intactas). As abas antigas continuam; "Painel" passou a "Painel do Mercado".

### Finanças RAC Tech (05/12/2026, versão 2026-12-05.4, decisão do dono)
O protótipo "Finanças" da prancha RAC Tech mora na aba Central, para o dono e para a Fernanda. Aparece logo abaixo de "Últimas compras", só com um mês escolhido (não em "12 meses" nem em "Tudo"):
- **Mês** com ‹ › entre os meses que têm compras (o último não avança); muda o mesmo período dos botões de mês.
- **Gastos do mês:** o total da Central (`cuResumo`, com frete e taxas), a comparação com o mesmo período do mês anterior (`cuComparar`; verde quando caiu) e o acumulado dia a dia (`NUCLEO.finAcumulado`, até hoje no mês corrente), com no máximo uns 8 pontos de toque de 44 px e a dica do site. Abaixo, Compras (com a média) e Itens.
- **Por categoria:** as 4 maiores e o resto em "Outros" (`NUCLEO.finCategorias`), com ícone, parte em %, valor e barra.
- Usa o kit de composição `rtp-*` dos protótipos (`css/rac-tech.css`, seções 4c e 5). Os filtros e os quadros de sempre continuam abaixo.
- **Sem duplicidade (05/12/2026, versão 2026-12-05.5, pedido do dono):** com o bloco à vista, nada dele se repete na página. O gasto ("Gasto em <mês>", com a diferença em reais contra o mesmo período do mês anterior e o que veio de frete e taxas), "Compras no mês" (média, comparação e compras por mercado) e "Itens comprados" (descontos e comparação) são botões que abrem as compras do mês logo abaixo do bloco; a fileira de indicadores fica só com "Total desde…" e "Por canal". Cada categoria abre os itens dela no próprio bloco e "Outros" mostra todas; o quadro "Por categoria" antigo deixa de aparecer. Em "12 meses" e "Tudo" (sem o bloco), os indicadores e o quadro de sempre continuam.
- Sem receitas nem saldo (o protótipo mostra; o site não tem esses dados).

## Resumo e destaques · 4 abas (07/12/2026, versão 2026-12-07.1, pedido do dono)
Diagnóstico: a Central já tinha quase todas as análises (mês × mês, categorias, preços, oportunidades), mas espalhadas em 15 telas, duas faixas de abas e ~12 blocos empilhados. A decisão foi **reorganizar e enxugar**, não somar telas (proposta "Central de Compras Inteligente" do ChatGPT avaliada e reduzida no Grill Me de 07/12/2026).
- **Navegação:** 4 abas fixas **Resumo · Categorias · Produtos · Notas** + **⋯ Mais** (Análise detalhada, áreas com compras, Não classificados, Consumo, Comparar períodos, Organizar produtos, Alertas e Radar do dono e da casa, Gestão de categorias). Toda tela fora das 4 abas tem **‹ Voltar** (pilha `HIST` da própria Central; sem histórico, volta ao Resumo). As rotas antigas continuam (`#mercado/central` = Análise detalhada, o motor único de sempre; widgets de Minha Casa usam `#mercado/categoria/…` e `#mercado/produto/…`).
- **Resumo** (`#mercado/resumo`, entrada do módulo): mês com ‹ ›; gasto do mês (até hoje no mês corrente) × o mesmo período do mês anterior e quanto o anterior fechou; **Destaques do mês** (até 3, "ver todos"); **Por categoria** (barra do mês e, mais clara, a do anterior, com a variação; toque abre a categoria naquele mês); **Por mercado**; link para a Análise detalhada. Áreas viram chips de filtro (Tudo · Mercado · …), só com 2+ áreas com compras.
- **Categorias** (`#mercado/porcategoria`): todas as categorias do mês × anterior, ordem "Maior gasto" ou "Mais subiu". **Produtos** = a lista de Preços de sempre + botão "Organizar produtos" (renomear e juntar). **Notas** = notas do Mercado + "+ Adicionar nota" (Central Fiscal) e atalho para Compras online.
- **Contas** (`nucleo.js`, puras, `tests/central_resumo.test.mjs`): `ccrCategorias(linhas, mes, hoje)` e `ccrDestaques(linhas, mes, hoje)` sobre `cmLinhas` (valor_total = custo líquido, sem subtrair desconto de novo; categoria = a atual do produto; kg e un nunca se misturam). Regras dos destaques: **categoria** subiu ≥ 20% e ≥ R$ 30 (com os 2 produtos que mais puxaram); **acima da média**: última compra do mês ≥ 10% acima da média das anteriores (3+ compras); **mais barato em outro lugar**: ≥ 10% mais barato noutro estabelecimento nos 90 dias antes; **pode estar acabando** (só no mês corrente): 4+ compras e passou do intervalo normal (`previsaoCompras`). Um destaque por produto, ordem por peso em R$. Sem IA, sem migration, só leitura.
- **Lote 2 (07/12/2026, versão 2026-12-07.2):** botão **"✨ Explicar o mês com IA"** no Resumo (opcional, confirmação, ação `compras.explicar` da `rac-ia`, dono e casa; detalhes em `docs/rac-intelligence.md`); e **Possíveis repetidos** em Organizar produtos (`ccrNomeChave`/`ccrSugerirJuntar`: "Coca Cola 1l" × "coca-cola 1 litro", "Pão Francês 1" × "Pão Francês 3"), que só pré-seleciona os produtos para o "Juntar selecionados" de sempre; "Não são iguais" esconde a sugestão nesta sessão. **Substituído em 15/12/2026** pela fila abaixo ("Fila de possíveis repetidos").
- **Total clicável (07/12/2026, versão 2026-12-07.3, pedido do dono):** o quadro inteiro do total do Resumo é um link para a origem do número: abre a Análise detalhada (ou o painel da área escolhida) naquele mês com a lista "Compras de <mês>" aberta e rolada; "<mês anterior> fechou em R$ …" abre as compras daquele mês. Mesmo total nas duas telas (mesma fonte).
- **Comparar com o mês anterior (07/12/2026, versão 2026-12-07.4, pedido do dono):** a linha da comparação no Resumo é um botão próprio (fora do quadro do total, sem link dentro de link) para `#mercado/comparames`: as compras deste mês e as do mesmo período do mês anterior lado a lado (duas colunas, totais de `NUCLEO.cuComparar`, os mesmos do Resumo), com ‹ › de mês e o filtro de área; cada compra abre a nota (Notas) ou o pedido (Análise detalhada).

## Integridade financeira
- Cada fonte mantém o próprio cálculo; a Central só soma o que cada uma já calcula. Total unificado = Mercado (Σ itens) + online que conta (`coResumo.total`) − pedidos cobertos por nota.
- Com categoria escolhida valem só os itens dela; frete, taxas e descontos gerais **não são divididos** (mesma regra de `coDetalhe`); sem categoria: Σ categorias + ajustes = total.
- **Duplicidade** (`cuUnificar`): nota + pedido com mesma data, mesmo valor **e mesmo número de NF** = a mesma transação → conta uma vez (a nota fica; o pedido vai para "cobertos por nota"). Só data e valor iguais = **possível duplicidade**: os dois continuam somados e a tela avisa para o dono marcar o pedido como "já contada em outro lugar" (mecanismo que já existia em Compras online). Nada é apagado nem alterado.
- Os testes comparam o total com a soma original do Mercado e com `coResumo`, e conferem `contam + fora = todos os pedidos`.

### Integridade das compras: auditoria de 20/12/2026 (migration 103, versão 2026-12-20.2)
**Caso que motivou:** duas compras da Raia Drogasil (R$ 47,78, 1 item, desconto R$ 8,43) em 16 e 19/12/2026. **Rastreado:** era a **mesma foto** (`IMG_8597.jpeg`, mesmo tamanho) confirmada duas vezes, com 36 minutos de intervalo, e com a **mesma nota 69655**; a leitura por IA não trouxe chave nem CNPJ e, na segunda vez, leu a data como 19/12. Duplicidade confirmada, e ela somava R$ 47,78 a mais em dezembro.

**Por que as defesas antigas não pegaram (causa-raiz):**
- **Arquivo (SHA-256):** o iPhone entrega bytes diferentes a cada vez que a mesma foto é escolhida (a conversão da galeria é refeita), então o hash muda. O nome e o tamanho iguais são indício, não prova.
- **Chave de acesso:** a foto do cupom não trouxe a chave (44 dígitos); o índice único por chave não tinha o que comparar.
- **Número da nota:** a regra exigia CNPJ do emitente com 14 dígitos (`nfDuplicidade`), que a leitura também não trouxe; e o índice `notas_numero_unico` do Mercado inclui a **data**, que veio diferente.
- **No site, a busca por notas existentes** (`fxExistentes`) só procurava por chave, CNPJ, arquivo e data: sem chave e sem CNPJ, nunca lia as notas fiscais gravadas.
- Não houve duplo clique, repetição de rede, rascunho, importação nem sincronização: as duas confirmações são leituras novas (idem e id diferentes). Essas outras portas já eram idempotentes (idem, id, chave, arquivo, entrada única por nota) e continuam.

**Regra de duplicidade (agora, nas duas camadas):** a mesma nota é **número + modelo + valor + emitente** (CNPJ quando os dois lados têm; senão o nome, comparado só por letras e dígitos), com **série compatível** (uma ausente ou iguais) e **sem chaves divergentes**. Data e arquivo **não entram** (são o que a leitura de foto erra). **Estabelecimento + data + valor sozinhos nunca confirmam** duplicidade: no máximo "parecidas".
- **Banco (origem):** `nota_fiscal_confirmar` confere `nf_existente_numero` antes de gravar foto/PDF, sob trava por casa + número (`pg_advisory_xact_lock`): duas confirmações simultâneas da mesma nota esperam uma pela outra. Achou: nada é gravado, a tentativa fica registrada como `duplicada` em `notas_fiscais_tentativas` (observabilidade) e a tela recebe a nota que já existe e a entrada dela. O mesmo clique repetido (mesmo `idem`) e a primeira gravação com a resposta perdida (mesmo `id`) seguem idempotentes como antes.
- **Site (antes de enviar):** `fxExistentes` também lê notas fiscais e compras do Mercado pelo **número**; `NUCLEO.nfMesmoNumero`/`nfEmitParecido` (espelho de `nf_existente_numero`/`nf_emit_parecido`) confirmam a duplicidade e a tela bloqueia antes de subir o arquivo.

**Revisão do histórico (`#mercado/integridade`, ⋯ Mais → "Conferir repetidas e inconsistências"; dono e casa):** lê todo o histórico (compras, itens, notas fiscais, entradas, documentos, pedidos online) e classifica no núcleo (`NUCLEO.cintAuditar`) em **duplicidade confirmada** (mesmo número e valor no mesmo lugar com os mesmos itens, ou a mesma foto), **provável**, **parecidas, provavelmente legítimas**, **inconsistência de valores** (total ≠ soma dos itens; nota fiscal ≠ compra), **de datas** (nota ≠ compra; data depois do registro) e **dados incompletos** (compra sem itens; nota fiscal que não virou compra). Nada é apagado nem juntado sozinho:
- **Manter esta** (com segundo toque de confirmação) chama `compras_repetida_arquivar`: a outra compra sai das tabelas vivas com **cópia integral** (nota, itens, entradas) em `compras_revisoes`, e a entrada fiscal dela passa a apontar para a compra mantida (`ja_no_mercado`). Como sai na origem, **todo total, gráfico, categoria, Radar, resumo, widget e IA deixam de contá-la** sem mexer em nenhuma agregação.
- **Não é repetida** grava a decisão (`legitima`) e o par sai da lista. **Ligar à mesma compra** (nota fiscal repetida que não virou compra) aponta a entrada dela para a compra que já existe, sem criar compra.
- **Decisões tomadas → Desfazer** (`compras_revisao_desfazer`): a compra arquivada volta **com os mesmos ids** (itens incluídos); as outras decisões reabrem o caso.
- O Resumo mostra um aviso (`NUCLEO.cintRepetidas`) quando a mesma nota aparece duas vezes nas compras carregadas, com o link para a revisão.

**Resultado da auditoria em produção (20/12/2026):** 79 compras do Mercado (813 itens), 41 notas fiscais (285 itens fiscais, 43 documentos, 40 tentativas de leitura) e 3 pedidos online analisados. **1 duplicidade confirmada que afetava totais** (Raia 69655, R$ 47,78 a mais em dezembro, em Farmácia e no gasto do estabelecimento). **1 nota fiscal repetida só na Central Fiscal** (Tauste 65541, 08/11/2026, duas fotos diferentes; só uma virou compra, gasto não dobrou). Nenhum total diferente da soma dos itens, nenhuma compra sem itens, nenhuma nota fiscal com valor ou data diferente da compra, nenhum item com quantidade ou valor impossível, nenhuma data futura; os itens com o mesmo nome dentro de uma compra (24 compras) são linhas legítimas do cupom: nas que têm nota fiscal, o número de itens bate 1 a 1 com a nota (o mesmo produto passado duas vezes no caixa). **Tratamento aplicado em 20/12/2026** pelas próprias funções da 103: a compra repetida da Raia (a registrada às 21:14, com data lida 19/12) foi arquivada com cópia, mantida a primeira (16/12); a nota fiscal repetida da Tauste foi ligada à mesma compra. Dezembro passou de R$ 1.474,29 para R$ 1.426,51 em itens. A data correta da compra da Raia (16 ou 19/12) não é conferível pelo banco: se o cupom disser 19/12, em Decisões tomadas → Desfazer e depois Manter a de 19/12.

**Limite conhecido:** a Central agrupa as linhas da view `compras` por data + estabelecimento + número (`cuNotaChave`); duas compras **sem número** no mesmo lugar e no mesmo dia somariam certo, mas apareceriam como uma compra só na contagem. Hoje não há nenhum caso (conferido no banco); a chave não foi trocada porque os canais marcados pelo dono (`PESSOAL["mercado-canais"]`) usam essa mesma chave.

## Migration 046 e o que ainda precisa de banco
A Central **não depende** da 046: sem ela as notas aparecem sem subcategoria. Com ela, a subcategoria (ex.: Automotivo › Proteção) aparece nos itens. A 046 foi **aplicada em produção em 10/11/2026** (conferência em `supabase/conferencias/central_compras_pos046.sql`, só leitura). Achado real: no online há um item Pet (Bravecto, Amazon) e um pedido de papel higiênico em 2 linhas, categoria "Outros" (não é Pet); não há Pet nas notas do Mercado nem repetição nota × pedido.
Pendências conscientes (precisariam de SQL, não feitas): subcategoria dos itens online (hoje só a categoria) e gravar o canal da nota numa coluna em vez de `pessoal`.

## Navegação de mercado (12/11/2026; publicada na versão 2026-11-12.8 pelo merge do PR #4; sem migration, sem SQL, sem Edge Function)
A Central passou a ser navegável como um mercado: **Central → categoria → produto → compra** e **Central → estabelecimento → produtos e comparação**.
**Quem vê:** o dono e, desde 12/11/2026 (versão 2026-11-12.9, **pedido do dono**), também a casa (Fernanda): páginas de categoria, produto e estabelecimento, evolução, explorar e oportunidades.
Continuam só do dono: as ofertas do Radar (selo na categoria e quadro no produto; regra do Radar, docs/central-radar.md), a junção de produtos (abaixo), o "Alterar canal" da nota e a aba Alertas.
Na aba Produtos a casa continua editando o nome direto, como antes; ela chega às páginas de produto pelas categorias, estabelecimentos e oportunidades.

**Uma fonte só.** Tudo sai das MESMAS compras da aba Central (`cuUnificar`: notas do Mercado + pedidos online que contam pela regra `coRegra`, sem a duplicidade forte nota × pedido).
`NUCLEO.cmLinhas` transforma essas compras em linhas no formato das linhas do Mercado (produto, quantidade, unidade, preço, total, estabelecimento, compra), e as contas de produto
reaproveitam `mkcProduto`/`mkcProdutos` (Consumo e Preços já usavam). Nenhuma regra financeira mudou e nada é regravado. Consequências provadas por teste:
- total da página de uma **categoria** = barra "Por categoria" da Central no mesmo período e canal (soma dos itens; frete, taxas e descontos gerais do pedido não são de nenhuma categoria);
- total da página de um **estabelecimento** = barra "Por estabelecimento" (soma do valor das compras); lá, produtos + ajustes dos pedidos = total, e a tela mostra a conta quando há ajuste;
- Σ meses da evolução = total da Central; o pedido coberto por nota (mesma data, valor e NF) não vira produto duas vezes; cancelado, pendente, "já contada em outro lugar" e histórico físico da Amazon ficam fora, como na Central.

**Preço unitário (o da fonte):** nota do Mercado = `valor_unitario` (o desconto da nota fica só no total, regra de `mkcProduto`); pedido online = valor líquido do item (total − desconto do item, `coPedidoPartes`) ÷ quantidade.
Frete, taxas e desconto geral do pedido nunca entram no preço nem são rateados. Preço médio = ponderado pela quantidade. kg, L e un nunca se misturam (cada unidade tem o seu bloco).
O histórico de preços das compras online com a regra do Lote 5.0 (`coPrecos`, que inclui "fora das contas" e o histórico da Amazon) continua em Compras online → Produtos; a página do produto da Central liga para lá ("Ver em Compras online").

**Período e canal** são os da Central (`CU.per`, `CU.canal`), compartilhados: escolher na página vale também na Central, e vice-versa. Sem escolha, 12 meses. Os filtros de estabelecimento e categoria da Central não valem nas páginas
(cada página já é de uma categoria ou de um estabelecimento). A página do **produto** usa todo o histórico.

### Telas (`mercado.js`, rotas `#mercado/categoria/<nome>`, `#mercado/produto/<nome>` e **`#mercado/estabelecimento/<nome>`**, nova)
- **Central (dono):** "Evolução dos gastos" (12 colunas mensais com valor e mês fixos, `racDica`; mês sem compra fica desligado; tocar escolhe o mês), "Explorar por categoria" e "Explorar por estabelecimento"
  (as duas fontes, no período e canal), "Oportunidades de economia" e, no detalhe de cada barra, "Abrir a categoria" / "Abrir o estabelecimento".
- **Categoria:** indicadores (gasto e participação, produtos, compras, estabelecimentos); um cartão por produto com gasto, quantidade, preço médio, nº de lugares, último / menor / maior preço pago
  (cada um abre a compra de origem), variação desde a compra anterior e o selo do Radar (já existia); ordem por gasto, compras, nome, maior alta ou maior queda; "Onde você compra <categoria>" (barras que levam ao estabelecimento)
  e a evolução mês a mês da categoria. O grupo "Alimentação" também abre como categoria.
- **Produto:** além do que já havia (último, menor, médio, compras, histórico, Radar, registrar compra), **maior pago**, variação desde a compra anterior e desde a primeira, **gráfico do preço pago** (um ponto por compra,
  com o estabelecimento no balão) e **"Onde você comprou"** (preço médio, último e menor por estabelecimento; ★ no mais barato; diferença de cada um). Inclui compras online; cada linha abre a nota (tela Notas) ou o pedido (Central, com a conta do pedido aberta).
- **Estabelecimento (novo):** indicadores (gasto, participação e posição no período, compras e ticket médio, produtos, última compra), as compras (abrem a nota ou o pedido), as categorias compradas lá,
  a evolução mês a mês, os produtos comprados lá (gasto, quantidade, último e médio; levam ao produto) e a **comparação com os outros estabelecimentos**: participação de cada um no gasto e, para os produtos comprados lá e em outro lugar,
  o preço médio de lá × o menor preço médio de outro lugar (mais barato aqui, mais caro aqui ou igual, abaixo de 2%).
- **Celular:** as colunas mensais rolam para o lado e começam nos meses mais recentes; nenhuma página rola para o lado (conferido em 390 px e 1280 px).

### Oportunidades de economia (`cmOportunidades`)
Últimos 12 meses (com o canal escolhido): produto, na mesma unidade, comprado em 2+ estabelecimentos. Economia **estimada** = Σ (preço médio pago num lugar − preço médio do lugar mais barato) × quantidade comprada lá,
só onde a diferença passa de 3% e o total passa de R$ 1. É o que se teria gasto comprando as mesmas quantidades pelo preço médio do mais barato; a tela diz que não considera promoção, validade, marca nem deslocamento. Nada é previsto nem inventado.

### Registro de compras e dados sempre frescos
O fluxo não mudou (Adicionar nota no Mercado; pedidos em Compras online). Depois de gravar uma nota, o Mercado já relia as linhas (`loadRows(true)`). Depois de gravar, anexar, marcar ou apagar um pedido,
Compras online (`ccEsquecer`, o mesmo ponto que já limpava o Painel) chama `RACmercado.esquecerOnline()`, e a Central lê os pedidos de novo na próxima vez que abrir.
**Ajuste de 12/11/2026 (versão 2026-11-12.9), pedido pelo dono** (um pedido online levou mais de 3 minutos para aparecer): a memória da página só era renovada nesses dois casos; pedido gravado em outra aba ou aparelho,
ou com o site aberto numa versão anterior, só aparecia ao recarregar, e o botão ↻ redesenhava sem ler de novo. Agora:
- **Releitura em segundo plano** (`reler`): a tela abre na hora com o que está na memória e, se a leitura passou do prazo (pedidos online: 15 s; notas: 60 s), as fontes são lidas de novo sem travar a tela;
  só redesenha se algo mudou (assinatura dos dados), com a mesma rolagem e os mesmos filtros. Só nas telas de consulta (Central, categoria, produto, estabelecimento, Painel, Preços, Consumo, Comparar);
  nunca em Adicionar nota, Notas e Produtos (onde se edita). Se a pessoa trocou de tela durante a leitura, o resultado é descartado. Uma leitura por vez.
- **Botão ↻** (`atuModulo("mercado")`, registrado quando o Mercado abre): lê as notas e os pedidos na hora, "busca antes, troca depois" (se uma leitura falhar, nada muda); espera a tela Adicionar nota.
- A leitura das notas ganhou desempate por `id` entre as páginas de 1000 linhas (antes, com muitas linhas no mesmo dia, uma página podia repetir ou pular uma linha).

### Abrir a compra por um item (Notas)
Ao tocar num valor ou numa compra de um produto (página do produto, da categoria ou do estabelecimento), a tela Notas abre a nota pelo **topo** (cabeçalho com data, loja, NF e total) e mostra logo abaixo
"Você abriu esta nota pelo item: …" (nome, quantidade × preço = total e categoria), com o botão "Ver o item na lista da nota ↓"; o item também fica em destaque na lista. Antes a tela parava no meio dos itens.
O item vai junto (`item_id`, o id da linha da visão `compras`); abrir a nota pela Central (sem item) não deixa destaque.

### Código e testes
`nucleo.js` (puro): `cmLinhas` (cada linha leva `item_id` quando vem de nota), `cmFiltrar`, `cmPorEstab`, `cmResumoProduto`, `cmOrdenar`, `cmCategoria`, `cmEstabelecimento`, `cmComparar`, `cmOportunidades`, `cmPorMes`, `cmExplorar`; `cuDeNotas` ganhou, nos itens, o preço unitário da nota
(`unitario`) e, na compra, a chave que abre a nota em Notas (`nota_abre`); nenhum total mudou. `mercado.js`: bloco "Navegação de mercado" (`viewCategoria`, `viewProduto`, `viewEstabelecimento`, `painelEvolucao`, `painelExplorar`, `painelOportunidades`).
Testes: `tests/central_mercado.test.mjs` (núcleo: totais = barras da Central, preço da fonte, sem duplicidade, comparação, oportunidades, meses) e `tests/central_mercado_tela.test.mjs` (telas com DOM falso: navegação de ponta a ponta, notas e pedidos abrindo a compra,
a casa sem nada novo, só leitura, compras online relidas depois de gravar, nota aberta pelo item, releitura em segundo plano e o botão ↻). `central_radar_tela.test.mjs` continua valendo para as partes do Radar.

### Limites conhecidos
- Produto = nome: nomes diferentes aparecem separados até serem juntados (notas: aba Produtos; pedido online: "Juntar produtos", abaixo). A comparação entre estabelecimentos só usa a mesma unidade e o mesmo nome.
- Pedido online sem quantidade conta como 1 unidade (regra de `coPedidoPartes`); online não tem kg/L, então o preço é por unidade.
- A variação e as oportunidades usam preços já pagos em datas diferentes: um lugar visitado há muitos meses pode parecer mais barato só pela data. A tela mostra as datas e chama o valor de estimativa.
- Pedido gravado em outro aparelho aparece na próxima abertura de uma tela de consulta depois do prazo (15 s) ou na hora com o ↻; não há aviso em tempo real (seria outra tarefa).

## Editar nome e categoria na página do produto · 24/11/2026, versão 2026-11-24.9, pedido do dono
Dono e casa. Em cada produto (`#mercado/produto/<nome>`), o quadro recolhido "✎ Editar nome e categoria" (`editarProduto`, `mercado.js`) troca o nome e a categoria sem ir à aba Produtos. Só muda o nome e a categoria na Central: valores, datas, quantidades e o pedido gravado não mudam.
- **Nota do Mercado:** grava em `produtos` (nome e categoria de todas as compras do produto, como na aba Produtos; com a 046 limpa a classificação "só do item" para a categoria valer em todas). Nome repetido (único no banco) avisa e manda juntar pela aba Produtos. Itens sem produto cadastrado recebem a categoria só neles (precisa da 046).
- **Pedido online:** sem migration. O nome vira uma junção em `PESSOAL["mercado-equivalencias"].itens` (`NUCLEO.cmRenomearOn`; voltar ao nome do pedido remove a junção) e a categoria vai em `PESSOAL["mercado-equivalencias"].categorias`, chave `cmChaveOn(nome final)` (`cmCategoriaOnDefinir`, `cmCategoriasOn`), aplicada por `cmAplicarEquivalencias(compras, mapa, categorias)`, que também refaz o resumo por categoria da compra; nenhum total muda. `gravarEquiv` preserva o campo `categorias` ao juntar ou separar.
- A aba **Produtos** mostra, na mesma lista (selo "online"), os produtos que só existem em pedido online (não estão na tabela `produtos`), com nome e categoria editáveis na linha (junção + `categorias` em PESSOAL) e link para a página do produto; a busca vale para todos. Versão 2026-11-25.3.
- **Lista única de categorias** (`NUCLEO.mkTodasCategorias`, usada por `categoriasTodas` em `mercado.js`): a aba Produtos, a página do produto e o editor de item das Notas oferecem as mesmas opções (Mercado, extras, áreas, categorias de qualquer compra e o vocabulário dos pedidos online, como Pet). Antes, cada tela montava a sua lista e Pet só aparecia onde já existia um item Pet. Versão 2026-11-25.4.
- Produto com as duas fontes: grava nas duas. Itens de delivery não mudam por aqui. Testes: `central_mercado.test.mjs` (puro) e `central_mercado_tela.test.mjs` (telas).

## Juntar produtos com nomes diferentes (pedido online × nota do Mercado) · 12/11/2026, versão 2026-11-12.9, pedido do dono
O mesmo produto pode vir com nomes diferentes na nota do Mercado e no pedido online (ou em dois pedidos). Produtos do Mercado já eram juntados pela aba Produtos (no banco: os itens passam para um produto e o outro some).
Para o pedido online não há produto no banco, então a junção é uma **decisão do dono guardada em `PESSOAL["mercado-equivalencias"]`** (`{v:1, itens:{"o:<nome do item no pedido, normalizado>": "<nome do produto>"}}`; tabela `pessoal`: só o dono, trava MFA, entra no backup; **sem migration**).
- **Só renomeia na leitura** (`cmAplicarEquivalencias`, em `centralDados`): o item do pedido passa a aparecer como o produto escolhido e o nome original fica à vista ("no pedido: …"). O pedido gravado, os valores, a categoria e as regras financeiras não mudam (há teste: nenhum total muda). Separar desfaz.
- **O sistema só sugere** (`cmSugerirJuncoes`): para cada produto que só existe em pedido online, os nomes parecidos (palavras em comum ÷ palavras dos dois, sem números nem unidades; nome igual depois de normalizar = 100%), a partir de 40% e com 1+ palavra em comum, até 3, primeiro os do Mercado. Nada é juntado sozinho.
- **Sem cadeia** (`cmJuntar`): se o destino já foi juntado a outro, a junção vai direto ao final; quem apontava para a origem passa a apontar para o destino. Máximo de 1000 junções.
- **Onde:** na página do produto (quadro "Mesmo produto com outro nome": juntar este pedido a um produto parecido ou a outro escolhido, trazer para cá um pedido parecido, separar) e na aba Produtos (desde 15/12/2026 as sugestões entram na fila "Possíveis repetidos" abaixo; as junções feitas ficam no quadro recolhido "Pedidos online juntados (N)", com Separar).
- **Efeito:** o produto passa a ter um histórico só (nota + pedido), com comparação de preço entre a loja online e o mercado, e entra junto nas oportunidades de economia.
- **Limite:** a casa não tem `pessoal`, então ela vê os produtos pelos nomes como estão nos pedidos (sem as junções do dono). Uma junção que valesse para os dois precisaria de uma tabela nova (migration), decisão do dono.

## Fila de possíveis repetidos (aba Produtos) · 15/12/2026, versão 2026-12-15.7, pedido do dono
Problema relatado: com mais de 300 produtos, juntar exigia marcar na lista, subir até o botão "Juntar selecionados" no topo e voltar para achar o lugar; e o quadro antigo de "Possíveis repetidos" só achava nomes idênticos depois de normalizar (na base real, nenhum par). Decisões do dono (sessão de perguntas, todas aceitas como recomendadas):
- **Fila no topo da aba Produtos** (dono e casa): "Possíveis repetidos · N", 5 pares por vez (os prováveis primeiro, os "talvez" no fim), "Ver todos"; some quando não há pendência. Cada par mostra os dois nomes com compras e categoria, o selo **Provável** ou **Talvez** com o motivo e os botões **Juntar** e **Não são iguais**. Depois de cada ação o próximo par sobe.
- **Regra (pura, `NUCLEO.ccrComparar`/`ccrParecidos`, teste `tests/repetidos.test.mjs` com pares reais da base):** pega palavra cortada ("Qui" × "Quilo", "Prem" × "Premium"), abreviação ("Mort" × "Mortadela", "Sal Ref" × "Sal Refinado"), plural e hífen ("Lava Roupa" × "Lava-Roupas"), unidade escrita de outro jeito ("1l" × "1 litro", "1,5L" × "1500ml") e erro de 1 ou 2 letras em palavra longa (só "talvez"). **Nunca** sugere tamanho diferente (130g × 150g, "com 75" × "com 150", 1,5L × 200ml), variante diferente (Zero, S/Açúcar, Diet, Light, Integral…) nem palavra trocada por outra (marca, sabor). Tamanho em só um dos nomes, uma ou duas palavras a mais ou palavra parecida = **talvez**. Exige pelo menos uma palavra igual nos dois.
- **Juntar abre uma confirmação** com os produtos e as compras de cada um, o **nome que fica** já preenchido com o mais completo (`ccrNomeFinal`: palavras mais longas, acento no empate, depois mais compras; editável) e a **categoria** (`ccrCategoriaFinal`: a que não for "Outros"; senão a do produto com mais compras; trocável).
- **Pedidos online na mesma fila** (selo "pedido online"): nota × pedido renomeia a nota (se o nome final mudou) e junta o pedido em `PESSOAL["mercado-equivalencias"]` (`NUCLEO.cmJuntarVarios`), desfazível pelo quadro "Pedidos online juntados". Nota × nota continua no banco como antes (itens passam ao produto com mais compras, os outros são apagados): **sem volta**, e a confirmação avisa.
- **"Não são iguais" lembrado na conta** (`PESSOAL["mercado-equivalencias"].distintos`, chaves `ccrParChave`, até 2000; `cmDistintos`/`cmDistinguir`): some para o dono e para a casa; toda gravação da chave preserva o campo. Sem migration (a chave já é compartilhada com a casa pela 057/064/088).
- **Barra fixa de seleção:** marcando 2 ou mais na lista (notas e produtos só de pedido online), aparece presa no rodapé, acima da barra inferior do celular: "N selecionados · Limpar · Juntar", com a mesma confirmação. Os botões flutuantes sobem enquanto ela aparece. O botão "Juntar selecionados" do topo e o formulário embutido saíram.
- Aviso flutuante ao terminar (a pessoa pode estar no meio da lista). Testes de tela: `tests/central_mercado_tela.test.mjs` ("fila de repetidos", "barra fixa").

## Futuro (não implementado; nada impede)
Sugerir classificação de produto (sempre com confirmação) e subcategoria dos itens online (precisaria de SQL).
