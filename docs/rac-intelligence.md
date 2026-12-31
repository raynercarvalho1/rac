# RAC Intelligence

A camada de IA do RAC: um serviço único (`supabase/functions/rac-ia`) que todos os módulos usam pela mesma porta
(`racIA()` em `js/app.js`). Provedor atual: Anthropic (Claude). Plano aprovado em 30/10/2026 (v2 com os ajustes finais).

**Chamadas automáticas (só as exceções autorizadas pelo dono, abaixo e em "Regras de produto da IA e exceções do dono"):** o resumo da Newsletter, pela rotina do servidor (31/10/2026), e a análise do RAC Hoje, pedida pela própria tela, no máximo 2 por dia (a partir das 6h e das 14h, com o app aberto), só com o interruptor ligado pelo dono e pelo mesmo caminho do botão (22/11/2026; ver `docs/hoje.md`, "Lote 4"). Desde 24/12/2026, também a identificação de documento na Caixa de entrada (`caixa.identificar`): só quando o aparelho acha que a imagem é papel com texto, ou é PDF, uma vez por item e no máximo 8 por abertura. Fora das exceções escritas neste documento, nenhuma IA roda sozinha.

## Estado atual (31/10/2026)

**O RAC Intelligence está em DEMO. Nenhuma chamada paga à Anthropic foi feita até agora** (nem geração, nem contagem):
o modo da casa nunca esteve em REAL, e em DEMO a função responde antes de qualquer chamada à Anthropic.

| Item | Estado | Conferido por |
|---|---|---|
| SQL `015_ia.sql` | Aplicado (Fase B) | Dono, no SQL Editor; testes de banco |
| SQL `016_ia_acoes.sql` | **Aplicado e conferido**: modo DEMO mantido, `acoes_reais` e `acoes_reais_casa` vazias, UPDATE do site só nos 5 campos de limite, `mercado.nota` recusado pela constraint `ia_config_acoes_reais_permitidas` (erro 23514) | Dono, no SQL Editor |
| SQL `017_ia_por_modulo.sql` | **Aplicado e conferido**: só `ia_totais_mes` recriada (corpo em produção igual ao do arquivo); "Por módulo" com a regra de `ia_comprometido_usd`; modo, listas, trava do Mercado, permissões, políticas e as outras funções iguais a antes | Claude, pela CLI (`db query --linked`), com autorização do dono |
| Edge Function `rac-ia` | **Versão 3** publicada pela CLI (`--use-api --no-verify-jwt`); código publicado idêntico ao do commit `a131025` | Claude: download da versão publicada e comparação arquivo por arquivo; testes sem login |
| Edge Function `garmin` | Não alterada (versão 9) | Claude: lista de funções |
| Site | Publicado na versão **`2026-10-31.3`** (painel em seis etapas) | Claude: arquivos publicados iguais ao commit `00cf518` |
| Teste DEMO no iPhone | **Concluído** em Abastecimento e Mercado | Dono |
| Anthropic | Workspace **`RAC`**; chave **`rac-ia`** nesse workspace, **sem expiração**; **US$ 10 em créditos pré-pagos comprados**; **recarga automática desligada** | Dono, no Console |
| Secret `ANTHROPIC_API_KEY` | Cadastrado no Supabase (o valor nunca foi lido nem impresso) | Dono; Claude conferiu só o nome |
| Modo | **DEMO**; listas de ações vazias | Dono, no SQL Editor |
| Newsletter (`newsletter.resumo`) | Código pronto (`real: true`, porta da rotina para o resumo automático); **falta publicar** `rac-ia` e `rac-newsletter`; SQL 018, 019 e 021 pendentes; 020 autorizado (`docs/newsletter.md`) | — |
| Primeiro teste REAL | **Aguardando** uma nota fiscal (cupom do posto) verdadeira para a leitura de abastecimento; roteiro em "Fase F: ligar e desligar" | — |

## Princípios

- **Uma porta só.** Nenhum arquivo do site fala com a Anthropic; só a função `rac-ia` (há teste).
- **O servidor decide.** Quem chama e o papel vêm do login e da tabela `membros`; o modo DEMO/REAL vem de `ia_config`
  (modo da casa e leituras liberadas por ação e por papel), do teto de cada ação no código e da existência da chave.
  O que o site mandar em `modo`, `modelo`, `user_id`, `acoes_reais` etc. é ignorado e avisado, e o banco não deixa o
  site alterar o modo nem as listas (só os campos de limite).
- **A IA nunca grava.** Ela só devolve JSON validado; o RAC mostra a conferência de sempre e só o clique em Salvar grava.
- **DEMO isolado.** Resposta simulada só aparece numa prévia de leitura e nunca chega às funções que salvam.
- **Orçamento em camadas.** Reserva transacional + margens + bloqueio + reconciliação, no RAC (R$ 50/mês); e, na
  Anthropic, o saldo de créditos pré-pagos (US$ 10 comprados, recarga automática desligada). Não há
  limite de gasto específico configurado no Console (veja "Limites: o do RAC e o da Anthropic").
  A estimativa do RAC não é a fatura.
- **Sem repetição paga.** SDK com `maxRetries: 0`, chave de idempotência por clique, nada é repetido sozinho.
- **Conteúdo é dado.** Fotos, textos, notícias e e-mails entram entre `<dados>` e nunca mudam as instruções.

## Peças

| Arquivo | Papel |
|---|---|
| `supabase/015_ia.sql` | Tabelas `ia_config`, `ia_precos`, `ia_uso`, `ia_cobranca`, RLS e as funções do orçamento |
| `supabase/016_ia_acoes.sql` | Liberação do REAL por ação e por papel (`acoes_reais`, `acoes_reais_casa`), UPDATE do site só nos limites, `ia_reservar` com as verificações novas |
| `supabase/functions/rac-ia/index.ts` | Único arquivo com Deno, Supabase e SDK: HTTP, CORS, login, ligação com o banco |
| `supabase/functions/rac-ia/servico.ts` | O caminho de um pedido (banco e provedor injetados; testado com versões falsas) |
| `supabase/functions/rac-ia/contrato.ts` | Contrato v1: validação da requisição, códigos de erro, formato da resposta |
| `supabase/functions/rac-ia/acoes.ts` | Catálogo fechado de ações: modelo, papéis, limites, instruções, JSON obrigatório, validação |
| `supabase/functions/rac-ia/orcamento.ts` | Teto, custo, reserva, alertas, decisão de modo, destino de cada erro |
| `supabase/functions/rac-ia/provedores.ts` | Interface `ProvedorIA` e o adaptador da Anthropic (trocar de provedor = outro adaptador) |
| `supabase/functions/rac-ia/demo.ts` | Respostas simuladas, marcadas como DEMO |
| `js/app.js` | `IA_LIGADA` (feature flag), `racIA()`, `iaFoto()`, `iaBotao()`, `iaPrevia()`; os textos seguem o modo da resposta |
| `js/sistema.js` | Painel RAC Intelligence (gasto, alertas, modo, incertas, preços, cobrança) |
| `nucleo.js` | `iaAbastTexto()` e `iaNotaTexto()`: resultado REAL → o mesmo texto do fluxo manual |
| `tests/ia.test.mjs` | Testes sem rede e sem custo |

## Ações (v1)

| Ação | Módulo | Modelo | Papéis | Pode ser REAL | Saída máxima | Entrada |
|---|---|---|---|---|---|---|
| `abastecimento.interpretar` | abastecimento | `claude-haiku-5-5` | dono, casa | sim, se liberada | 3.000 tokens | até 4 fotos + texto (2.000 caracteres); contexto `veiculo_sugerido`, `ultima_km` |
| `mercado.nota` | mercado | `claude-sonnet-5-5` | dono, casa | **não (DEMO fixo)** | 12.000 tokens | até 4 fotos + texto (4.000 caracteres) |
| `newsletter.resumo` | newsletter | `claude-haiku-5-5` (nunca Sonnet) | só dono | sim, se liberada (020 + 021; autorizado em 31/10/2026) | 4.000 tokens | só texto (15.000 caracteres, grupos com id, sem links); contexto `data` |
| `esportes.analise` | esportes | `claude-haiku-5-5` | só dono | **não (DEMO fixo nesta etapa)** | 3.000 tokens | só texto (14.000 caracteres, pacote de fatos com id); contexto `foco` (dodgers, lakers, packers) |
| `esportes.giro` | esportes | `claude-haiku-5-5` | só dono | **não (DEMO fixo nesta etapa)** | 3.000 tokens | só texto (14.000 caracteres, pacote de fatos com id); contexto `data` |
| `fiscal.nota` | fiscal | `claude-sonnet-5-5` | só dono | **só REAL, sem demonstração** (Lote 1.4, 08/11/2026; precisa do `036_ia_fiscal.sql`, da função republicada e de `fiscal.nota` em `acoes_reais`; **ainda não ligada**) | 12.000 tokens | até 4 imagens (fotos ou páginas de PDF) + texto do PDF sem CPF (6.000 caracteres); sem contexto. Saída com `confianca` e `incertos`; a validação (`docs/fiscal.md`) é do RAC, a IA não aprova |
| `alimentacao.pedido` | alimentacao | `claude-sonnet-5-5` | dono e casa | **não (DEMO fixo nesta etapa; o banco nem aceita em REAL)** | 6.000 tokens | até 4 fotos e texto (4.000 caracteres); pedido ou recibo com itens, taxas, gorjeta e descontos |
| `sinais.explicar` | sinais | `claude-haiku-5-5` | só dono | **só REAL, sem demonstração**. A migration `supabase/072_ia_sinais_explicar.sql` está aplicada desde 28/11/2026 e a `rac-ia` v25 está ativa; a inclusão em `acoes_reais` e a primeira chamada paga continuam sendo passos explícitos e independentes | 1.500 tokens | só texto (4.500 caracteres): `<fato id="f01" tipo area severidade>` com números dos sinais; contexto `data`. Nunca título nem texto da pessoa |
| `compras.explicar` | compras | `claude-haiku-5-5` | dono e casa | **só REAL, sem demonstração** (07/12/2026). Botão "✨ Explicar o mês com IA" no Resumo da Central de Compras, com confirmação; o site manda só os números já calculados (`NUCLEO.ccrPacoteIA`: total × anterior, categorias, destaques) e a validação recusa número fora dos fatos e fato inexistente. Nunca grava. Migration `supabase/083_ia_compras_explicar.sql` aplicada em 07/12/2026, função v28 publicada e ação ligada para dono e casa no mesmo dia; reversão em `supabase/propostas/083_reversao_ia_compras_explicar.sql`. |

As ações da Central Esportiva (`docs/esportes.md`) só aceitam respostas que citam ids de fatos enviados e cujos números aparecem
nos fatos citados; a constraint do banco não as aceita em `acoes_reais`.

Sem Opus. Sem troca automática de modelo na recusa (`fallbacks` não é enviado). Esforço `low` em todas.
A Newsletter (`docs/newsletter.md`) confere na validação que a resposta só cita ids que vieram na entrada (`validar`
recebe a entrada) e usa uma chave de idempotência por edição (data + notícias), então a mesma edição nunca é paga duas
vezes; a edição com IA só entra no banco ligada a uma chamada REAL concluída (gatilho do `018_newsletter.sql`).

**Porta da rotina (só a Newsletter).** Além do login do site, a `rac-ia` aceita um pedido da rotina do servidor: cabeçalho
`x-rac-rotina` (a senha da rotina do 008, conferida no banco por `rac_rotina_ok`) e corpo `{ dono, pedido }`. Só as ações
de `ACOES_ROTINA` (`rotina.ts`: hoje só `newsletter.resumo`) entram por aí, em nome do dono informado; o resto é igual
(papel, modo, liberação por ação, contagem, reserva, idempotência, orçamento, validação). É por ela que a `rac-newsletter`
pede o resumo automático das 6h, 12h e 18h (`docs/newsletter.md`), uma vez por edição e sem repetir depois de erro.
Quem é da casa (papel `casa`) só usa as ações listadas em `ia_config.acoes_casa`.

## Abastecimento com leitura real (dono e casa, decisão do dono de 14/12/2026)

- A leitura das fotos do abastecimento (`abastecimento.interpretar`) passa a ser **REAL para o dono e para a Fernanda**: a migration
  `092_ia_abastecimento_real.sql` acrescenta a ação a `acoes_reais`, `acoes_casa` e `acoes_reais_casa` (reversão em
  `supabase/propostas/092_reversao_ia_abastecimento_real.sql`). O limite mensal da casa continua valendo.
- O contrato da ação ganhou `hora` (só do cupom) e "gasolina aditivada"; as fotos (painel, bomba, cupom) vêm em qualquer ordem e a km
  só vem do painel, nunca estimada. A demonstração devolve `hora: null`.
- O site **não tem mais modo demonstrativo nem o caminho de colar a resposta do Claude** no abastecimento: o botão
  **✨ Ler as fotos com IA** só aparece quando `ia_config` libera a leitura real para quem está usando (`NUCLEO.iaAcaoReal`, a mesma
  regra de `decidirModo`). A leitura só preenche os campos vazios e mostra as diferenças; só o Salvar grava (`docs/veiculos.md`).
- **Publicado e conferido em 14/12/2026:** site `2026-12-14.1`; `rac-ia` versão 31 pelo workflow (9 arquivos iguais à `main`,
  `verify_jwt` desligado); 092 aplicada (`ia_config`: a ação em `acoes_reais`, `acoes_casa` e `acoes_reais_casa`, modo REAL, limite R$ 50).
  Falta a primeira leitura real com foto, pelo dono (o custo aparece em `ia_uso`).

## Liberação por ação e por papel (016)

O modo REAL de uma leitura exige **tudo** ao mesmo tempo; faltando um, a resposta é DEMO, sem preço, contagem,
reserva ou geração (`decidirModo()` em `orcamento.ts`):

1. `ia_config.modo = 'REAL'` na casa;
2. a ação permitida no código (`real: true` em `acoes.ts`). O Mercado tem `real: false`: fica em DEMO mesmo que o banco
   o liste, e liberar exige código novo, testes e nova publicação da função;
3. a ação em `ia_config.acoes_reais`. O próprio banco só aceita `abastecimento.interpretar` nessa lista (constraint):
   incluir o Mercado exige um arquivo SQL novo;
4. para quem é da casa, a ação também em `ia_config.acoes_reais_casa` (que precisa estar dentro de `acoes_reais`);
   o dono não depende desta lista;
5. a chave `ANTHROPIC_API_KEY` nos Secrets.

As listas nascem vazias: rodar o 016 não liga nada. O site não altera modo nem listas: o UPDATE pelo site fica limitado
a `limite_brl`, `cambio_brl_usd`, `margem_impostos`, `margem_seguranca` e `atualizado_em` (permissão por coluna); o resto
só pelo SQL Editor. `ia_reservar` repete as verificações 3 e 4 logo depois do modo REAL, antes da idempotência, dos
limites, do teto e da gravação (`acao_em_demo` 409, `papel_em_demo` 403), fechando a janela entre a leitura da função e
a reserva. A função lê `ia_config` inteira (`select("*")`): antes de o 016 rodar, as listas faltam e tudo fica em DEMO,
sem erro. Se o 015 for rodado de novo, rode o 016 logo depois (o 015 traz a versão antiga de `ia_reservar`).

## Contrato v1

Requisição (o site nunca manda quem é, nem o modo):

```json
{ "versao": 1, "modulo": "abastecimento", "acao": "abastecimento.interpretar", "idempotencia": "uuid-por-clique",
  "entrada": { "texto": "6,1 litros a 6,29", "imagens": [{ "tipo": "image/jpeg", "base64": "…" }] },
  "contexto": { "veiculo_sugerido": "moto", "ultima_km": 18172 } }
```

Limites: imagens JPEG/PNG/WebP, até ~4,5 MB cada e ~6 MB juntas (o site reduz para 1.568 px antes de mandar);
contexto até 2.000 caracteres e só com as chaves declaradas pela ação; corpo até 8 MB.

Resposta (sempre o mesmo formato; `modo` vem do servidor):

```json
{ "ok": true, "versao": 1, "id": "uuid-da-chamada", "modulo": "abastecimento", "acao": "abastecimento.interpretar",
  "modo": "REAL", "estado": "concluido",
  "resultado": { "veiculo": "moto", "data": null, "km": 18240, "litros": 6.1, "preco_litro": 6.29, "total": 38.37,
                 "combustivel": "gasolina", "posto": "", "alertas": [] },
  "mensagem": "Confira os dados antes de salvar.", "avisos": [],
  "consumo": { "modelo": "claude-haiku-5-5", "uso_api": { "tokens_entrada": 3810, "tokens_saida": 412 },
               "reservado_usd": 0.0031, "estimado_rac_usd": 0.0006, "cobranca_efetiva": null,
               "observacao": "Estimativa do RAC (…). Não é a fatura…",
               "mes": { "comprometido_usd": 1.92, "teto_usd": 6.696429, "percentual": 29, "alerta": 0 } } }
```

DEMO: `"modo": "DEMO"`, `"estado": "demo"`, `resultado._demo: true`, valores obviamente falsos ("POSTO DEMONSTRAÇÃO",
"MERCADO DEMONSTRAÇÃO", km 0), `consumo.uso_api: null`. Erros: `ok: false` e `erro: { codigo, mensagem }` com
`nao_autenticado` (401), `sem_permissao` (403), `entrada_invalida` (400), `muito_grande` (413), `em_andamento` e
`repetida` (409), `limite_de_uso` (429), `orcamento_esgotado` (402), `configuracao` (503), `tempo_esgotado` (504,
estado `incerto`), `provedor_indisponivel` (502), `provedor_ocupado` (503), `provedor_recusou_pedido` (502),
`resposta_invalida` (502), `recusado` (422), `interno` (500).

## Orçamento

- **Teto interno:** `limite_brl ÷ (cambio × (1 + margem_impostos)) × (1 − margem_seguranca)` = 50 ÷ (6,00 × 1,12) × 0,90
  ≈ **US$ 6,70** (configurável em `ia_config`, só o dono altera). **Desde 20/12/2026 (decisão do dono, Lote 8 da auditoria): `limite_brl` = R$ 110, teto ≈ US$ 14,73**, para caber o teto de US$ 10 do Pergunte ao RAC.
- **Na Anthropic:** créditos pré-pagos (US$ 10 comprados, sem recarga automática), compartilhados por
  toda a organização; nenhum limite de gasto específico no Console (veja "Limites: o do RAC e o da Anthropic" abaixo).
- **Reserva antes de cada chamada:** (tokens de entrada × preço de entrada + saída máxima × preço de saída) ×
  (1 + margem de contagem 15%) × fator de correção. Os tokens de entrada vêm da contagem oficial da Anthropic
  (gratuita, mas é uma **estimativa** que pode diferir um pouco do faturado; por isso a margem). Sem a contagem
  oficial, usa a estimativa por excesso: 2 caracteres por token, **4.784 tokens por imagem** e 1.500 de folga.
- **Três números separados:** `reservado_usd` (teto travado), `estimado_usd` (uso informado pela API × `ia_precos`:
  estimativa do RAC, não é fatura) e `ia_cobranca` (o que a Anthropic cobrou, digitado pelo dono do Console).
- **Concorrência:** `ia_reservar()` roda com `pg_advisory_xact_lock` por casa; dentro da trava soma o comprometido do mês
  e só reserva se couber. Duas chamadas ao mesmo tempo esperam a vez. Limites: 2 em andamento por pessoa, 10 por minuto
  por pessoa, 150 por dia por casa.
- **Alertas:** 50%, 80% e 100% na resposta e no painel do Sistema. A 100% a reserva não cabe e a chamada é bloqueada
  (`orcamento_esgotado`); o fluxo manual continua.
- **Preços:** em `ia_precos`, com fonte e data. Conferidos na página oficial em 30/10/2026: Haiku 5.5 US$ 0,10 / 0,50
  por milhão de tokens (até 100 mil tokens de entrada; a função recusa pedidos maiores), Sonnet 5.5 US$ 2 / 10.
  O painel avisa quando a conferência passa de 30 dias.

## Limites: o do RAC e o da Anthropic

São coisas diferentes: o teto interno é do RAC; na Anthropic, o que segura o gasto é o saldo de créditos pré-pagos.

| | Orçamento interno do RAC | Créditos pré-pagos na Anthropic | Limite de gasto no Console |
|---|---|---|---|
| O que é | O teto mensal de `ia_reservar` (≈ US$ 6,70 com R$ 50/mês) | O saldo comprado; acabou, a API para de atender | O máximo mensal que a organização pode gastar |
| Onde fica | Banco do RAC (`ia_config`, `ia_teto_usd`) | Console da Anthropic (Billing), da organização; a chave `rac-ia` fica no workspace `RAC` | Console da Anthropic (Billing → Spend limits) |
| O que conta | Só as chamadas feitas pela função `rac-ia`, pela estimativa do RAC (reservas abertas e incertas contam cheias) | Tudo o que a organização usa na API, com qualquer chave, pelo valor real faturado: **o saldo é compartilhado pela organização, não é exclusivo do RAC** | Tudo o que a organização usa na API |
| Situação em 31/10/2026 | **Ativo**, R$ 50/mês | **US$ 10 comprados**, **recarga automática desligada** | **Não configurado.** A organização mostra US$ 500, que é o teto padrão do nível Start da Anthropic (não um limite escolhido pelo dono). Não existe limite específico de US$ 7 configurado |

Com a recarga automática desligada, o gasto real na Anthropic fica limitado ao saldo comprado: o teto de US$ 500 do nível
Start não chega a ser alcançado. No uso normal, o teto interno do RAC (≈ US$ 6,70 por mês) bloqueia antes.

**O que o limite interno garante, mesmo com a Anthropic em US$ 500:** antes de toda geração paga, `ia_reservar` soma, dentro
da trava da casa, tudo o que está comprometido no mês e recusa a reserva (`orcamento_esgotado`) se a nova reserva passar do
teto. Sem reserva aprovada não há geração (a única chamada que cobra). Isso não depende de nada na Anthropic. Há testes
(chamadas em sequência e 30 ao mesmo tempo nunca passam do teto).

**O que ele NÃO garante** (nesses casos, quem segura é o saldo pré-pago, sem recarga automática):

- Usos da mesma organização fora do RAC (outra chave, o Console, outro programa) não passam pelo teto do RAC e consomem o
  mesmo saldo de créditos.
- O teto é uma estimativa: ele usa a contagem de tokens (que a própria Anthropic chama de estimativa) com 15% de margem e
  a tabela `ia_precos`. Um preço desatualizado em `ia_precos` faz o RAC subestimar.
- O dono pode subir o limite pelo Sistema até R$ 500 (≈ US$ 67): quem estiver logado como dono consegue aumentar o teto.
  Com créditos pré-pagos e sem recarga automática, a perda real fica limitada ao saldo.
- A chave em si não tem limite: se ela vazar, quem a tiver pode gastar o saldo da organização.

Por isso o modo REAL só deve ser ligado com os créditos pré-pagos comprados e a recarga automática **desligada** (as duas
condições conferidas pelo dono em 31/10/2026).
Quando o saldo acabar, a Anthropic recusa os pedidos: a leitura mostra o erro e o jeito manual continua. Se a recusa vier
como 402, a chamada fica `incerto` até o dono conferir no Console (o lado conservador).

## O que é contado e o que é cobrado

Três coisas diferentes:

| Nome | Onde acontece | Sai do servidor? | Custa? |
|---|---|---|---|
| **Estimativa interna** (`tokensEntradaPorExcesso`) | Dentro da função, só quando a contagem oficial falha | Não | Não |
| **Contagem oficial** (`messages.countTokens`) | Anthropic. Envia o mesmo conteúdo do pedido (texto e fotos) | Sim | **Não.** É gratuita, com limite próprio de pedidos por minuto, separado da geração |
| **Geração** (`messages.create`) | Anthropic | Sim | **Sim**: os tokens de entrada e de saída que a API informa em `usage` são os faturáveis |

Quando acontece cada uma (`servico.ts`; testes "matriz" em `tests/ia.test.mjs`):

| Situação | Estimativa interna | Contagem oficial | Reserva | Geração (paga) |
|---|---|---|---|---|
| Pedido inválido, sem login, sem permissão, sem tabelas | não | não | não | não |
| DEMO na leitura da função: sem configuração, modo DEMO, Mercado, ação não liberada, casa não liberada, sem chave | não | não | não | não |
| Sem preço cadastrado para o modelo | não | não | não | não |
| REAL liberado, e o banco recusa depois da contagem: pedido grande demais, orçamento esgotado, limite de uso, repetição, ou a configuração mudou entre a leitura e a reserva (`modo_demo`, `configuracao_ausente`, `acao_em_demo`, `papel_em_demo`) | só se a contagem oficial falhar | **sim, uma** | não | **não** |
| REAL liberado e reserva aprovada | só se a contagem oficial falhar | sim, uma | sim | **sim, uma** (sem repetição) |

Ou seja: **nenhuma geração paga acontece em DEMO nem quando alguma condição de autorização falha.** A única chamada que
pode sair do servidor sem reserva é a contagem gratuita, e só depois de todas as cinco condições do modo REAL terem passado na
leitura da função.

Uma geração recusada pela Anthropic antes de processar (400, 401, 403, 404, 413, 422, 429, inclusive limite de gasto
atingido e chave expirada) fica `concluido` com custo zero. Tempo esgotado, rede, 5xx, e também o 402 (cobrança), ficam
`incerto` com a reserva cheia, até o dono conferir no Console: é o lado conservador.

## Chave da Anthropic

- A chave usada pelo RAC se chama `rac-ia`, fica no workspace `RAC` do Console e, no RAC, existe **só** em
  Supabase → Edge Functions → Secrets, como `ANTHROPIC_API_KEY` (cadastrada pelo dono). O valor nunca entra no
  repositório, no site ou em conversas.
- **Validade:** a `rac-ia` foi criada **sem expiração** (conferido pelo dono no Console em 31/10/2026). Se um dia ela for
  trocada por uma chave com validade, anote a data aqui e renove antes de ela vencer.
- **Se a chave for revogada ou vencer:** a Anthropic responde 401. A contagem falha (o RAC usa a estimativa interna), a geração é recusada
  sem processar e fica `concluido` com custo zero, e o usuário vê "O serviço de IA recusou o pedido". Nada é cobrado
  e o jeito manual continua funcionando.
- **Para renovar:** crie uma chave nova no Console, troque o valor de `ANTHROPIC_API_KEY` nos Secrets, faça uma leitura de
  teste e depois apague a chave antiga no Console. Se a leitura continuar com erro 401, republique a `rac-ia`.

## Máquina de estados (`ia_uso.estado`)

```
reservado ──► enviando ──► concluido            (resposta da API: sucesso, recusa, resposta inválida, 4xx de pedido)
    │             └──────► incerto ──► reconciliado   (tempo esgotado, rede, 408/409/5xx: pode ter havido cobrança)
    └──► falhou_sem_envio                         (só antes do envio: libera a reserva)
```

- Nada sai de `enviando` ou `incerto` por prazo. `incerto` conta a reserva cheia até o dono reconciliar.
- Reconciliação: só o dono, no Sistema, pelo id da chamada, depois de olhar o uso no Console
  (`ia_reconciliar(id, cobrado, valor)`); também vale para uma chamada parada em `enviando` há mais de 10 minutos.
- Não há repetição: a mesma chave de idempotência devolve `em_andamento` ou `repetida`; tentar de novo é um novo clique,
  com nova reserva.

## Segurança

- `ANTHROPIC_API_KEY` só em Supabase → Edge Functions → Secrets. Nunca no site, JSON, README, Actions ou navegador.
- Funções do orçamento: `SECURITY DEFINER`, `search_path` vazio, EXECUTE revogado de `public`, `anon` e `authenticated`;
  só a chave de servidor (dentro da função) executa. Para quem está logado: só `ia_reconciliar` (checa que é o dono) e
  `ia_totais_mes` (só a casa de quem chama).
- RLS: `ia_config` a casa lê, só o dono altera (UPDATE) e **ninguém cria pelo site** (não há política nem permissão de
  INSERT); `ia_uso` o dono lê a casa, o membro lê o seu, ninguém grava pelo site; `ia_precos` leitura; `ia_cobranca` só o dono.
- **Quem pode usar a IA:** só a casa que tem linha em `ia_config`, e essa linha só nasce pelo SQL Editor (Fase B).
  Uma conta nova (sem ser membro de uma casa, o RAC a trata como dona de uma casa vazia) não tem linha, não consegue
  criar uma e recebe só DEMO: não reserva orçamento e não faz nenhuma chamada à Anthropic (nem a contagem). Há testes.
- **Dois tipos de chamada à Anthropic** (o fluxo REAL é: ler configuração → preço → contagem → reserva → envio → geração):
  - **Contagem de tokens** (`messages.countTokens`): gratuita; acontece **antes** da reserva, para calcular o valor a reservar.
  - **Geração** (`messages.create`): a única que pode gerar cobrança; só acontece **depois** de `ia_reservar` aprovar a
    reserva e de a chamada ser marcada como `enviando`.
- **Duas camadas para o modo REAL:**
  1. **Função rac-ia:** sem linha em `ia_config`, ou com ela fora do modo REAL no momento da leitura, responde DEMO antes
     de buscar o preço, contar tokens, reservar ou gerar: nenhuma chamada à Anthropic.
  2. **Banco:** `ia_reservar` também exige, logo depois da trava e antes da idempotência, dos limites, do teto e da
     gravação, que exista a linha da casa em `ia_config` com `modo = 'REAL'` (e, desde o 016, a ação e o papel liberados). Sem linha devolve `configuracao_ausente`;
     com outro modo, `modo_demo`; nos dois casos não grava nada. Assim os valores padrão de `ia_teto_usd` (R$ 50 quando
     falta a linha) nunca servem de autorização, e **não há geração paga sem configuração REAL no momento da reserva**.
  - **A janela entre as duas camadas:** se a função leu REAL, contou os tokens e só então o dono voltou para DEMO (ou a
    configuração sumiu), o banco recusa a reserva. Nesse caso **a contagem gratuita já aconteceu**, mas não há reserva
    gravada nem geração paga. A segunda camada não impede a contagem: impede a geração paga.
  Os testes conferem a estrutura de `ia_reservar` (as verificações, a ordem e o caminho REAL) e falham com a versão antiga;
  e, no fluxo, contam separado as contagens e as gerações, e a ordem: contagem → reserva aprovada → envio → geração.
- A migração roda inteira dentro de `begin … commit` (se algo falhar, nada fica pela metade) e não mexe em tabelas,
  funções ou políticas existentes: só cria e altera objetos `ia_*` (a leitura de `membros` pelo servidor já vem do 014).
- `ia_uso` não guarda conteúdo (texto, foto, resposta): só números, códigos, módulo, ação, modelo e horários.
- Sem ferramentas, sem SQL e sem gravação pelo modelo. A saída é JSON obrigatório (`output_config.format`) e ainda
  passa pela validação do servidor (tipos, faixas, tamanhos, listas fechadas; campos desconhecidos descartados).
- A função `garmin` não foi tocada; a lista de origens do CORS foi copiada para a `rac-ia`.

## Implantação

| Fase | O quê | Quem |
|---|---|---|
| A | Código, testes e documento, num branch local, sem publicar (`IA_LIGADA = false`) | Claude |
| B | Rodar `supabase/015_ia.sql` no SQL Editor; criar a configuração da casa do dono (abaixo); tirar a linha `-- status: pendente` do arquivo; rodar os testes de banco | Dono, depois Claude |
| C | Publicar a `rac-ia` sem a chave, pela CLI (abaixo); trocar `RAC_IA_PUBLICADA` para `true` em `tests/seguranca.test.mjs` | Dono, depois Claude |
| D | Ligar `IA_LIGADA`, publicar o site e testar o DEMO no celular | Claude, depois Dono |
| E | **Feito.** Workspace `RAC` e chave `rac-ia` (sem expiração); `ANTHROPIC_API_KEY` nos Secrets; US$ 10 em créditos pré-pagos comprados, recarga automática desligada (sem limite de gasto específico no Console; a organização mostra o teto padrão de US$ 500 do nível Start). Liberação por ação e por papel (016, código e testes) | Dono, depois Claude |
| F | **Publicação feita** (016 aplicado e conferido → `rac-ia` versão 3 → site `2026-10-31.2`; DEMO testado no iPhone). **Falta:** ligar o REAL só do abastecimento e só para o dono, no SQL Editor; uma leitura com nota fiscal verdadeira; voltar para DEMO; comparar com o Console | Dono |
| G | Nota do mercado em REAL | Dono |

### Fase B: criar a configuração da casa (uma vez, no SQL Editor; nada disto vai para o repositório)

1. Rode o `015_ia.sql` inteiro. Ele termina com `commit`; se aparecer erro, nada foi criado.
2. Descubra o UUID da conta do dono: Authentication → Users → a conta do dono → copie o "User UID"
   (não use o da conta de quem é da casa).
3. Confira que essa conta não é membro de outra casa (tem que voltar 0 linhas):
   `select count(*) from public.membros where membro = 'UUID-DO-DONO';`
4. Crie a configuração, que começa em DEMO, com R$ 50, câmbio 6,00, 12% de impostos e 10% de margem:
   `insert into public.ia_config (dono) values ('UUID-DO-DONO') on conflict (dono) do nothing;`
5. Confira: `select dono, modo, limite_brl from public.ia_config;` (uma linha, modo DEMO).
6. Confira a segunda camada no próprio banco (dentro de uma transação desfeita no fim; não grava nada):

   ```sql
   begin;
   -- uma casa sem configuração: esperado {"ok": false, "codigo": "configuracao_ausente"}
   select public.ia_reservar(gen_random_uuid(), gen_random_uuid(), 'teste-camada-1', 'abastecimento',
     'abastecimento.interpretar', 'claude-haiku-5-5', 0.01, 100, true);
   -- a casa do dono, ainda em DEMO: esperado {"ok": false, "codigo": "modo_demo"}
   select public.ia_reservar('UUID-DO-DONO', 'UUID-DO-DONO', 'teste-camada-2', 'abastecimento',
     'abastecimento.interpretar', 'claude-haiku-5-5', 0.01, 100, true);
   rollback;
   ```

O UUID e o e-mail ficam só no SQL Editor: não entram no repositório nem no site. Quem é da casa usa a mesma configuração
(o papel casa vem da tabela `membros`), limitado às ações de `acoes_casa`.

Publicação da função (no computador do dono, na pasta do projeto; o login abre o navegador):

```
npx supabase@2.121.0 login
npx supabase@2.121.0 functions deploy rac-ia --use-api --no-verify-jwt --project-ref hofnhbxnfebfnncwxrds
```

O editor do painel do Supabase não tem controle de versão (a própria documentação recomenda só para protótipos), então a
`rac-ia` é publicada pela CLI a partir dos arquivos do GitHub. A CLI não pede `supabase/config.toml`. A função é publicada
com `--no-verify-jwt` (assim nas versões 1 a 3): o gateway não confere o login e a própria função recusa quem não entrou
(401, há teste). Publicar sem essa opção mudaria a configuração atual. Nunca usar `--prune` (apagaria outras funções).

### Fase F: ordem de publicação

1. **SQL `016_ia_acoes.sql`** no SQL Editor. Depende só do 015, que já rodou na Fase B: **não** é preciso rodar o 015
   de novo. O 016 roda numa transação (se der erro, nada muda), pode ser rodado de novo sem estragar nada e não liga
   nada: as listas nascem vazias e o modo continua DEMO. **Feito em 31/10/2026** (a marca `-- status: pendente` foi
   retirada do arquivo).
2. **Função `rac-ia`**, republicada pela CLI (mesmo comando da Fase C). **Feito: versão 3.**
3. **Site**, pelo push no `main`. **Feito: versão `2026-10-31.2`.**

Qualquer ordem é segura enquanto o modo estiver em DEMO: a função nova sem o 016 vê as listas faltando e fica em DEMO; a
função antiga com o 016 só tentaria REAL com o modo em REAL, e mesmo assim o banco recusaria qualquer ação fora da lista.
A ordem acima é a recomendada porque cada passo já encontra o anterior pronto.

### Fase F: ligar e desligar (no SQL Editor; a casa do dono é a única linha de `ia_config`)

Antes de ligar: créditos pré-pagos comprados (US$ 10), recarga automática desligada e a chave ativa (as três conferidas
em 31/10/2026). O primeiro teste é **uma única leitura** de abastecimento, com uma nota fiscal (cupom do posto) verdadeira,
feita com a conta do dono (não a da casa), com 1 foto e um único toque. Custo máximo calculado: US$ 0,0022 (reserva de
US$ 0,0026); nenhuma chamada passa de US$ 0,0115.

Conferir antes (só leitura): `select modo, acoes_reais, acoes_reais_casa from public.ia_config;` (DEMO, `{}`, `{}`).

Ligar só o abastecimento, só para o dono:

```sql
update public.ia_config set modo = 'REAL', acoes_reais = array['abastecimento.interpretar'], acoes_reais_casa = '{}', atualizado_em = now();
select modo, acoes_reais, acoes_reais_casa from public.ia_config;
```

Voltar tudo para DEMO (vale a qualquer momento):

```sql
update public.ia_config set modo = 'DEMO', acoes_reais = '{}', acoes_reais_casa = '{}', atualizado_em = now();
select modo, acoes_reais, acoes_reais_casa from public.ia_config;
```

Conferir a chamada (só leitura). O esperado é uma linha `concluido`; se vier `incerto`, não repita: reconcilie no Sistema
depois de olhar o uso no Console.

```sql
select estado, modelo, contagem_oficial, tokens_entrada, tokens_saida, reservado_usd, estimado_usd, erro_codigo, ms
from public.ia_uso order by criado_em desc limit 3;
```

## Testes

`node --test tests/*.test.mjs` (nenhum gasta dinheiro):

- `ia.test.mjs`: orçamento, reserva com imagens e saída máxima, alertas, modo decidido no servidor, máquina de estados,
  contrato e tamanhos, validação das respostas, instruções contra conteúdo malicioso, DEMO, provedor com cliente falso
  (uma tentativa, JSON obrigatório, sem fallbacks), fluxo completo com banco e provedor falsos (DEMO não grava, sem
  chave vira DEMO, casa limitada, REAL completo, tempo esgotado fica incerto e não repete, 5xx/rede incertos,
  orçamento esgotado e repetição não fazem a geração paga (a contagem gratuita vem antes da reserva), resposta inválida
  não preenche nada, contagem por excesso, a geração só depois de uma reserva aprovada),
  concorrência (30 chamadas ao mesmo tempo nunca passam do teto; sem a trava o teste falha), SQL (search_path, EXECUTE,
  RLS, nenhuma expiração, sem INSERT em `ia_config`, `begin … commit`, `on delete set null`, nada fora dos objetos `ia_*`),
  conta nova sem configuração só em DEMO, a casa (Fernanda) usando as ações liberadas, o Sistema só com UPDATE, e segredos.
- `nucleo.test.mjs` e `mercado.test.mjs`: o resultado REAL passa pela mesma leitura do fluxo manual; DEMO não vira texto.
- `seguranca.test.mjs` e `banco.test.mjs`: depois das Fases B e C, a função recusa sem login, CORS só do site, tabelas e
  funções existem e estão fechadas.

## Regras de produto da IA e exceções do dono (detalhe movido do CLAUDE.md em 28/11/2026, Doctor RAC)
O `CLAUDE.md` guarda só as regras essenciais (tudo passa por `racIA()` e pela função `rac-ia`; a IA nunca grava; preços só em `ia_precos`); o texto completo, **sem nenhuma alteração de conteúdo**, está abaixo.

### IA (RAC Intelligence, docs/rac-intelligence.md)
- **Autonomia:** usar IA e APIs pagas para desenvolver, testar e entregar uma tarefa **não pede autorização** (política de 23/11/2026). O que segue define o **comportamento do produto** (quem chama, limites de uso e interruptores do dono no site), não portão de aprovação do agente.
- Toda IA passa pela função `rac-ia` e, no site, só por `racIA()`. Nenhum outro arquivo chama a Anthropic (há teste).
- Ação nova (procedimento `procedimento/acao-nova-de-ia` do RAC Knowledge) = entrada em `acoes.ts` (modelo, papéis, limites, JSON obrigatório, validação) + demonstração
  em `demo.ts` (exceto ação só REAL, como `hoje.analise`) + testes.
- A IA nunca grava: o resultado vai para a conferência existente e só o clique em Salvar grava. Resposta DEMO nunca chega ao que salva.
- Única exceção (decisão do dono em 31/10/2026): o resumo da Newsletter (`newsletter.resumo`, sempre Haiku) é feito
  sozinho às 6h, 12h e 18h pela `rac-newsletter`, que pede à `rac-ia` pela porta da rotina e salva a edição "ia" só com
  resposta REAL validada (o banco confere a chamada). Uma chamada por edição, no máximo 3 por dia, sem repetir depois de
  erro (docs/newsletter.md).
- RAC Hoje (`hoje.analise`, docs/hoje.md): só REAL e sem demonstração, por decisão do dono (02/11/2026). Em DEMO a `rac-ia` responde
  o erro `sem_real`, nunca uma análise simulada; só do dono (o banco proíbe para a casa); a pedido do dono (botão com confirmação).
  **Segunda exceção (decisão do dono em 22/11/2026):** com o interruptor "Análise automática" **ligado pelo dono** (`PESSOAL.hojeIaAuto`,
  desligado por padrão), a tela do Hoje pede a análise sozinha, **no máximo 2 por dia** (1ª abertura ou volta ao app a partir das 6h e a partir
  das 14h, horário de Brasília, com o app aberto), pelo mesmo caminho do botão (`hjAnalisar`). A marca da janela é gravada antes de chamar, o
  servidor conta as chamadas do dia (`ia_custos`, funcionalidade `hoje`) e, com 2 ou sem conseguir contar, não chama; sem repetir depois de
  erro. As perguntas saíram da tela do Hoje por decisão do dono (24/11/2026: ele só lê a análise); o motor (`hojeAnalisar` com pergunta) segue no código, sem botão (docs/hoje.md).
- IA dos Sinais (`sinais.explicar`, só REAL, só dono). **Terceira exceção (decisão do dono em 11/12/2026, Documento 26, seção 3, item 2):** limite rígido de **US$ 5/mês** para as ações `sinais.*`, conferido no banco
  (`ia_reservar`, migration 087, `ia_config.limites_modulo_usd`; reserva antes de chamar e recusa ao atingir); cache de 7 dias por pacote de fatos (o mesmo pacote não é pago de novo) e, com o interruptor
  "Análise automática" **ligado pelo dono** em Ajustes dos Sinais (`sinais-prefs.iaAuto`, desligado por padrão), **no máximo 1 análise automática por semana**, só com a página `#sinais` aberta. A marca da semana é
  gravada antes de chamar, o servidor conta as chamadas dos últimos 7 dias (`ia_custos`, funcionalidade `sinais`, qualquer origem) e, com 1 ou sem conseguir contar, não chama; sem repetir depois de erro.
- IA da Saúde (`saude.dia`, `saude.treino`, `saude.pergunta`; só REAL, só dono). **Quarta exceção (decisão do dono em 18/12/2026, redesenho da Saúde, Lote 3):** limite rígido de **US$ 5/mês** para as ações `saude.*`, conferido no banco
  (`ia_reservar`, `ia_config.limites_modulo_usd`, migration 099). O resumo do dia (1 por dia, entre 6h e 12h, assim que o sono chega, com uma linha na notificação da manhã) e a análise de cada treino de força (no máximo 2 por rodada e 4 por dia, treinos dos últimos 3 dias)
  são pedidos **sozinhos** pela função `garmin` pela porta da rotina, uma chamada por chave, conferindo `ia_uso` antes e sem repetir depois de erro; a função guarda em `saude_ia` só a resposta REAL validada, e o banco confere a chamada (gatilho `saude_ia_conferir`). As perguntas são no clique e guardam só as 10 últimas. A análise da semana segue no botão (docs/saude.md).
- IA do Inbox (`inbox.resumo`, `inbox.extrair`, `inbox.resposta` e, desde o Lote 5, `inbox.prioridade` e `inbox.busca`; Haiku, só REAL, só dono; roteiro da evolução do Inbox decidido pelo dono em 19/12/2026, Lote 3). Teto de **US$ 5/mês** para as ações `inbox.*`
  (`ia_config.limites_modulo_usd.inbox`, migration 100). Só no clique; o resultado REAL validado fica em `inbox_ia` para não pagar de novo (o banco confere a chamada; "Gerar de novo" pede confirmação). A extração passa pela conferência e só o Guardar cria o item na Caixa de entrada; a resposta sugerida só entra no editor e só o Enviar envia (docs/inbox.md, "Lote 3 da evolução"). A prioridade analisada só vale com "Usar esta prioridade"; a busca (só a frase, sem e-mails) roda só no Enter e não é guardada ("Lote 5 da evolução").
- Pergunte ao RAC (`rac.pergunta`; Haiku, só REAL, só dono; Lote 8 da auditoria, decisão do dono em 20/12/2026). Teto de **US$ 10/mês** no módulo `pergunta` (`ia_config.limites_modulo_usd.pergunta`, migration 104), dentro do limite geral do mês.
  Só no clique em "Perguntar" (ou na paleta, que leva à página e pergunta uma vez), na página `#pergunte`, nunca no RAC Hoje. O site manda a pergunta e até 60 fatos curtos dos provedores (`NUCLEO.perFatos`, sem cartão, fatura, senha, Pix, extrato nem boleto); a resposta cita os ids dos fatos (o servidor tira os que não foram enviados), número fora dos fatos é recusado e nada é guardado nem gravado.
- Caixa de entrada (`caixa.identificar`; Sonnet, só REAL, só dono; decisão do dono em 24/12/2026, migration 112). Diz o que é o documento e lê os campos do formulário do destino. **Automática** só com "parece documento" decidido no aparelho (`NUCLEO.cpPareceDocumento`) ou PDF, uma vez por item (a marca vai ao banco antes da chamada);
  na dúvida, é o botão "Identificar documento". Falha não se repete sozinha. Foto comum nunca vai à IA. O resultado só preenche; quem grava é o Salvar. Campo ilegível volta vazio, dose nunca é adivinhada. Dentro do limite geral do mês, sem teto próprio.
- Viagens (`viagens.parecer` e `viagens.cotacao`, Sonnet; `viagens.frase`, Haiku; só REAL; decisão do dono em 27/12/2026, migration 116). Teto de **US$ 5/mês** no módulo `viagens`. O parecer é **automático**, pedido só pela rotina da função `viagens`: no máximo um por dia por viagem, só se o preço mudou, sem repetir depois de erro; recebe os números prontos, e número fora deles é recusado. Print e frase são no clique, dono e casa, e só preenchem o formulário (docs/viagens.md).
- Nada de repetição paga automática, de troca de modelo na recusa nem de liberar reserva incerta por prazo.
- Preços só em `ia_precos` (com fonte e data), nunca no código.

### Saúde e informação geral (decisão do dono, 31/12/2026)
- **`SAUDE_POSTURA`** (`acoes.ts`) é o texto único das ações que falam de saúde: explica e contextualiza, separa informação de diagnóstico, diz a incerteza e indica profissional só quando o caso pede. Sem aviso genérico.
- **`geral`** (`saude.pergunta` e `rac.pergunta`): conhecimento que não vem dos registros. Os números dele não passam pela conferência dos fatos, por isso a tela mostra o bloco separado e rotulado (`iaGeral`, `js/kit.js`). Os números de `resposta` continuam conferidos.
- **`caixa.identificar`** também devolve `geral` (para que serve o remédio, o exame ou a vacina): aparece no cartão e nunca vai para o registro.
- **`esportes.analise` e `esportes.giro`** podem dizer quem chega melhor, como leitura dos fatos, sem inventar chance nem placar.

## Sinais e IA opcional (Lote 5, 28/11/2026)
Os **sinais** (`docs/planejamento/17`, seção 8) nascem de regras no navegador e **não usam IA**. A IA entra só no botão "Explicar com IA" da página `#sinais`: confirmação antes de enviar, uma chamada por confirmação, nunca repetida sozinha, só `racIA("sinais","sinais.explicar",…)`. O pacote (`NUCLEO.sgPacoteIA`) leva tipo, área, severidade e números; **título, texto da pessoa, data e link nunca saem**. A resposta é validada no servidor (id de fato enviado, número presente nos fatos, sem link, relação sempre como hipótese, campos extras descartados) e **só aparece na tela**: nada é gravado ou executado. Resposta DEMO ou erro viram aviso, e os sinais por regras seguem intactos. **Não é exceção de chamada automática**: só a pedido. A migration 072 está aplicada, mas a ação só é chamada se estiver explicitamente em `acoes_reais`; caso contrário, o botão responde "IA indisponível" e nada é cobrado.

## Ativação da IA dos sinais: migration aplicada; ação permanece explícita (atualizado em 03/12/2026)
**Estado confirmado por leitura em 03/12/2026:** a migration 072 está aplicada (`20261128165609`) e a `rac-ia` **v25** está ativa. A aplicação da migration autoriza a configuração, mas não liga automaticamente a ação: a inclusão em `acoes_reais` e a primeira chamada paga continuam dependendo da decisão explícita do dono. O modo permanece REAL; limite R$ 50/mês, câmbio 6 e sem recarga automática. Preços continuam em `ia_precos` (Haiku 5.5: US$ 0,10 e 0,50 por milhão de tokens). Custo estimado de uma explicação: ≈ US$ 0,001 (2 mil tokens de entrada e até 1,5 mil de saída), reserva sempre pelo teto.
**Segurança já provada** (`intelligence_ia`, `intelligence_sql`, com a Anthropic falsa e PGlite): antes da liberação a ação é inerte (`sem_real`, nada reservado, mesmo com a função nova publicada); a casa nunca usa (código `papeis:["dono"]` e trava no banco em `acoes_reais_casa` e `acoes_casa`); o pedido ao provedor só leva `<fato>` com tipo, área, severidade e números; resposta inválida, número fora dos fatos ou erro do provedor viram erro controlado sem repetir; o consumo é reservado e concluído em `ia_uso`.
**Passos de ativação (só depois da confirmação final do dono; cada um conferido por leitura antes do seguinte):**
1. Conferir o ponto de partida: `supabase/conferencias/072_conferir_producao.sql` (antes).
2. Conferir que `supabase/072_ia_sinais_explicar.sql` já consta em `list_migrations`; não reaplicar por rotina.
3. Conferir a `rac-ia` v25 ativa e que `verify_jwt` segue como estava (false: a função autentica o login por dentro). Com a ação ainda desligada, o botão responde "IA indisponível" e nada é cobrado.
4. Ligar: o `update` comentado no fim da 072 (`array_append`); conferir `acoes_reais`.
5. Uma única chamada de teste do dono em `#sinais` > "Explicar com IA" (≈ US$ 0,001); conferir em Custos de IA (`#iacustos`) uma linha `sinais.explicar` concluída.
**Reversão:** `supabase/propostas/072_reversao_ia_sinais_explicar.sql` (desliga a ação, remove a trava e devolve a restrição da 066; não toca em orçamento nem em histórico de consumo). Para tirar também a ação do código, publicar uma versão da `rac-ia` sem `sinais.explicar`, preservando todas as ações e correções posteriores. Só desligar (sem desfazer a 072): o `update` com `array_remove` do início da reversão.
**Enquanto a ação não estiver em `acoes_reais`:** a IA continua desligada, o site inteiro funciona por regras e nada é cobrado.
