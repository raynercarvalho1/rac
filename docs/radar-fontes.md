# Radar de Preços: fontes externas (inventário de 09/11/2026)

Conferido com o **próprio código do Radar** (`ssrf.ts` + `extrair.ts`: robots.txt, SSRF, limites), um pedido por endereço, com 5 s de intervalo, sem login e sem contornar nada. O inventário em código está em
`supabase/functions/radar/fontes.ts` (a tela repete a lista de domínios barrados, com teste de igualdade). **A Edge Function `radar` está publicada (ACTIVE v20, conferida em produção em 06/12/2026).** O agendamento
`radar-rotina` também está ativo (045; 6h20 e 18h20, horário de Brasília). Isso não prova coleta recente:
a tabela `radar_coletas` não tinha registros nos 14 dias consultados em 06/12/2026. Portanto, "funciona"
abaixo significa que a leitura de uma página real deu certo no teste de 09/11/2026; não afirma coleta
automática recente ou contínua.

| Fonte | Classe | Método | Credencial | Status | Evidência (09/11/2026) |
|---|---|---|---|---|---|
| **KaBuM** | dados estruturados públicos | página de produto, JSON-LD | não | **funciona** | 2 páginas de produto lidas: nome, marca, preço em BRL, disponibilidade. Sem GTIN, modelo ou vendedor |
| **Fast Shop** | dados estruturados públicos | página de produto (`site.fastshop.com.br/.../p`), JSON-LD | não | **funciona** | 2 páginas lidas: nome, marca, **GTIN válido**, preço em BRL, disponibilidade. Uma tentativa anterior do mesmo dia levou 503 do anti-robô: 503 = parar |
| **Americanas** | sem evidência | página de produto (esperado) | não | **sem teste de produto** | home e categorias abrem, mas sem preço de produto nos dados estruturados; não achei URL de produto para testar |
| **Pichau** | bloqueada | — | — | bloqueada | home respondeu 403 ao leitor identificado |
| **Magazine Luiza** | bloqueada | — | — | bloqueada | `robots.txt` respondeu 403: sem conferir as regras, não se lê |
| **Casas Bahia** | bloqueada | — | — | bloqueada | `robots.txt` respondeu 403 |
| **Terabyte** | bloqueada | — | — | bloqueada | `robots.txt` respondeu 403 |
| **Mercado Livre** | API oficial com credencial | `GET /items/{id}` com `Authorization: Bearer` | **sim** | **depende de credencial** | sem token, `/items`, `/sites/MLB/search` e `/products/search` respondem 403 (PolicyAgent); o `robots.txt` do site barra agentes de IA; a documentação oficial exige token |
| **Amazon** | não permitida | — | API de afiliados (credencial) | não testada | não testada nesta auditoria; barrada pela auditoria anterior (termos e `robots.txt`) e pelo pedido do dono de não violar termos no Radar; reavaliar com a API de afiliados |
| Outras (feeds e programas de afiliados) | API/feed com credencial | — | sim | não avaliadas | exigem cadastro e aprovação do dono; nada foi contratado |

### Limites conhecidos e frequência
- KaBuM e Fast Shop: sem limite publicado; o Radar usa 1 pedido por vez por loja, 5 s de intervalo, no máximo 20 ofertas por rodada e **12 h** de intervalo mínimo por oferta (duas rodadas por dia). Três rodadas seguidas com falha pausam a loja.
- Mercado Livre (documentação oficial): token de 6 h, refresh token de uso único e **rotativo**, limite por aplicativo (ex.: 18.000 requisições/hora no exemplo da documentação).
- **O preço do JSON-LD pode não ser o preço Pix/à vista da vitrine.** Por isso a coleta só grava o preço anunciado, na mesma modalidade/meio da última observação do dono (só à vista), e deixa **frete desconhecido** (sem preço final).

## Travas do coletor genérico (testadas em `tests/radar_servidor.test.mjs` e `radar_lote3.test.mjs`)
- só `https`, porta 443, sem usuário/senha, sem IP nem nome interno; **o domínio precisa ser o de uma loja do dono**, com "coleta liberada" marcada por ele;
- fonte classificada como barrada (tabela acima) **nunca entra na rodada**, mesmo com "coleta liberada": o servidor pula com o motivo `fonte_barrada` e a tela recusa liberar;
- IP resolvido barrado se for privado/loopback/link-local/reservado; cada redirecionamento (máximo 3) é revalidado e resolvido de novo;
- 12 s, 1,5 MB, só `text/html`; `robots.txt` obrigatório (403, 5xx ou ilegível = não lê); 401/403/429/503, captcha ou verificação humana = **para**, sem contornar;
- User-Agent próprio (`RAC-Radar`), que se identifica;
- limite conhecido: entre resolver o nome e o `fetch` há uma janela mínima de DNS rebinding; a lista de domínios do dono mitiga.

## O que cada observação coletada preserva
Loja e URL exata da oferta, vendedor (o cadastrado na oferta; a coleta não troca), preço anunciado, modalidade e meio (herdados da última observação do dono), parcelas só quando o dono registrou, **frete desconhecido**,
disponibilidade quando a página declara, evidência (a URL), data e hora do servidor, e a coleta de origem (`radar_coletas`). Marca, modelo e GTIN vão para a **sugestão de equivalência**, nunca para a confirmação.
Nada é preenchido por inferência; sem preço em BRL a página não gera observação; observação repetida em 24 h não grava; histórico retroativo não existe.

## SerpApi / Google Shopping (descoberta; PoC de 11/11/2026, conta gratuita)
Não é loja: é um provedor que devolve os anúncios que o Google Shopping mostra. Servidor: `supabase/functions/radar/serpapi.ts` (adaptador), `descoberta.ts` e `ofertas.ts`; **implementado, não publicado**; nenhuma chamada é feita pelo código até o teste integrado ser autorizado. Detalhes e regras: `docs/radar.md`, "Descoberta de ofertas pelo SerpApi".
- Engines usados (documentação oficial lida em 11/11/2026): `google_shopping` (candidatos; `gl=br`, `hl=pt-br`), `google_immersive_product` (lojas por `page_token`; `more_stores` até 13) e `google_product` (`product_id` ou token; variantes e `price_insights`).
- Plano gratuito: 250 buscas/mês e 50/hora; só busca bem-sucedida conta; cache (1 h, parâmetros idênticos), erro e falha não contam. Custo em créditos dos dois engines de loja: não documentado (provável 1 cada).
- Como o RAC contabiliza cada resposta (sem inventar regra de cobrança; o que o provedor não documenta fica **incerto** e retém o crédito): HTTP 200 com resultados **conta**; HTTP 200 **vazio** (inclusive "Google hasn't returned any results", e qualquer `search_metadata.status = Success` com a chave `error` preenchida) é busca bem-sucedida e também **conta** (documentação: "empty result sets count as 1 search"; Success pode vir vazio), e vira cache; erro definitivo documentado como não cobrado (401/403 chave, 429 limite, `search_metadata.status = Error`) **não conta**; outros 4xx (sem respaldo documental de gratuidade), 5xx, HTTP 200 com erro sem `search_metadata`, status `Processing`, corpo ilegível, timeout e falha de rede são **incertos** e retêm o crédito (não há reconciliação: só a virada do dia ou do mês devolve folga). Detalhes e a tabela completa: `docs/radar.md`.
- Na PoC (1 busca real): 34 anúncios, 9 do CH-02 (7 de 250 g, 1 provável 454 g, 1 kit 2 × 454 g); nenhum link direto de loja nem entrega; as 7 lojas confirmadas pela leitura direta não apareceram para o 454 g. Conclusão: serve para **descobrir candidatos**; o preço por loja vem da expansão e o preço confirmado, da página da loja quando a coleta é permitida.
- Termos: o SerpApi é um terceiro que lê o Google (não é API oficial do Google); o risco contratual é dele, mas pesa na decisão do dono.

## Mercado Livre: como destravar (sem enviar nada pelo chat)
1. No portal de desenvolvedores do Mercado Livre, crie um aplicativo (gratuito) e anote o **App ID** e a **Secret Key**. No campo "link de demonstração ou página que apresente o aplicativo", use `https://raynercarvalho.com.br/radar-precos.html` (página pública e estática do repositório, `radar-precos.html`, com capturas de dados fictícios em `demo/`; criada em 15/12/2026). Política de privacidade: `https://raynercarvalho.com.br/privacidade.html`.
2. Guarde os dois só em **Supabase → Edge Functions → Secrets** (por exemplo `RADAR_ML_CLIENT_ID` e `RADAR_ML_CLIENT_SECRET`) ou no Vault. **Nunca** no site, no repositório, no chat ou em arquivo.
3. O ciclo de token (autorização uma vez, access token de 6 h, refresh rotativo guardado em tabela privada só do servidor) **ainda precisa ser construído** e depende dessa credencial. `mercadolivre.ts` já converte a resposta de `/items/{id}` em observação (testado só com dados fictícios).
Enquanto isso, ofertas do Mercado Livre continuam sendo registradas à mão.

## Pendências desta frente
1. Validar uma execução real recente da rotina e confirmar registros em `radar_coletas`; em 06/12/2026 não havia registros nos 14 dias consultados.
2. Fornecer um link real de produto da Americanas para validar a fonte.
3. Se quiser integrar o Mercado Livre, criar o aplicativo e construir o ciclo OAuth com refresh token rotativo; a credencial e esse fluxo ainda faltam.


## Estado operacional — pausado (06/12/2026)

O Radar está **pausado para uso operacional e melhorias futuras**. A rotina cron permanece tecnicamente ativa, mas a descoberta automática está desligada por configuração ausente (padrão seguro do código). A consulta de produção encontrou quatro itens monitorados, três lojas ativas e nenhuma oferta em `radar_ofertas`; não havia ofertas vinculadas para a coleta tradicional. Não tratar o Radar como monitoramento contínuo disponível. Nenhum cron, secret, dado ou função foi alterado para registrar esta pausa. A retomada exige revisão e validação ponta a ponta, orçamento/credencial e autorização do dono.

## Teste técnico das lojas (Entrega 1, 14/12/2026)

Decisão do dono: cada rede só vira fonte depois deste teste; a que não puder ser lida de forma pública e permitida fica **sem fonte** (só o histórico), sem nenhum contorno.
- **Como:** `scripts/radar_sondar_sites.mjs`, rodado pelo workflow `radar-sondar-sites.yml` no GitHub Actions (a nuvem do agente não alcança essas lojas). Lê o `robots.txt` e obedece; identifica-se (`RAC-Radar/1.0`); um pedido a cada 5 s; uma tentativa por endereço; para na loja em 401/403/429, desafio anti-robô ou login; sem secret, sem cookie, sem gravar nada. Em loja VTEX, tenta só a API pública de catálogo (`/api/catalog_system/pub/products/search`) se o `robots.txt` permitir.
- **Lojas:** Confiança, Chicarolli, Pão de Açúcar, Sam's Club, Carrefour (Mercado), Atacadão e Assaí.
- **Resultado (execução de 14/12/2026, 23:48 UTC, job `sondar` do PR #274):**

| Loja | Endereço que respondeu | robots.txt | Plataforma | O que deu | Situação |
|---|---|---|---|---|---|
| Sam's Club | www.samsclub.com.br | permite | VTEX | API pública de catálogo: produtos com preço e EAN, sem login | **lê preço** |
| Atacadão | www.atacadao.com.br | permite | VTEX | API pública de catálogo: produtos com preço e EAN, sem login | **lê preço** |
| Carrefour (Mercado) | mercado.carrefour.com.br | permite | VTEX | a API respondeu com desafio anti-robô (503) | **sem fonte** (não contornar) |
| Pão de Açúcar | www.paodeacucar.com | permite | Next.js | sem dado estruturado de produto na página inicial | **sem fonte** (estudar a busca pública na Entrega 2) |
| Confiança | www.confianca.com.br | permite (menos `/search` e `Nrpp=`) | Oracle Commerce | lista e produto por `/ccstore/v1/products`, sem login (02/01/2027) | **lê preço, promoção, Clube e EAN**; ligado no vigia de preços |
| Assaí | www.assai.com.br | permite | desconhecida | sem loja online própria (vende por aplicativos de entrega) | **sem fonte** |
| Chicarolli | — | — | — | o domínio `chicarolli.com.br` não existe (ENOTFOUND) | **sem fonte** |

- **Confiança, resolvido em 02/01/2027** (substitui a conclusão "sem fonte" abaixo; ligado no mesmo dia pelo vigia de preços, `docs/radar.md`): a loja de Sorocaba responde em `GET /ccstore/v1/products` com o cabeçalho `x-ccsite: ConfiancaSorocaba`.
  - **Por código:** `?productIds=207918,213020&continueOnMissingProduct=true&fields=...`. **Por categoria:** `?categoryId=g_cafes_e_chas&limit=250&offset=0&fields=...` (ex.: 250 itens em cerca de 70 KB). **Por EAN:** `/ccstore/v1/skus?q=barcode eq "<EAN>"`.
  - **Campos:** `childSKUs.barcode` (EAN), `childSKUs.listPrices` (normal) e `childSKUs.salePrices` (promoção), cada um com `DefaultPriceListSorocaba` e `ClubPriceListSorocaba` (Clube).
  - **Conferência:** 60 de 60 cafés com o mesmo preço da tela; os 2.499 primeiros produtos lidos têm EAN; respondeu 200 também a partir do Supabase (`pg_net`).
  - **Armadilha:** o preço embutido na página da categoria (`sku.activePrice`) ignora promoção e Clube; errou em 21 de 60.
  - **Limites:** o `robots.txt` proíbe `/search` e `Nrpp=`, que não são usados; os termos de uso do site não foram lidos; produto de peso (fruta, carne) tem na loja online outro código e outro EAN que os da nota, e casa só pelo nome.
- **Confiança, investigação de 15/12/2026** (o dono confirmou que a loja online é o próprio `www.confianca.com.br`; jobs `sondar` do PR #276): `robots.txt` permite a página inicial e proíbe carrinho, checkout, perfil, listas e **qualquer busca** (`*/search`, `*Nrpp=*`); a plataforma é Oracle Commerce; o sitemap declarado vem vazio (0 endereços); a página inicial (≈5 MB) não traz links de produto nem dado estruturado; a lista pública do catálogo (`/ccstore/v1/products`) respondeu **400**. **Situação: sem fonte**, sem contorno; fica com o histórico das notas. O CEP do dono não foi enviado em nenhum teste.

  **Fatos:** Sam's Club e Atacadão devolvem preço e EAN pela API pública de catálogo VTEX, liberada no robots.txt. **Hipótese a conferir na Entrega 2:** o preço da API pode ser o de uma loja padrão, e não o da loja da cidade do dono (as redes VTEX costumam regionalizar por CEP); a Entrega 2 confere isso antes de comparar. **O Confiança** (≈70% do gasto) e o **Chicarolli** precisam do endereço da loja online, se existir; sem ele ficam só com o histórico.
