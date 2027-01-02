# Radar de Preços

Acompanha o preço de produtos que o dono comprou ou quer comprar, em várias lojas, com **histórico real** e **preço final comparável**.
**Dono e casa (Fernanda) usam igual, desde 16/11/2026** (pedido do dono; migration 057, proposta): as tabelas e as 6 chaves de ajustes são da casa, a função `radar` atende a casa na conta do dono. Antes era só do dono e o banco recusava a casa. Detalhes e ordem de publicação em `docs/seguranca.md` ("Casa e Finanças e compras").

Estado: **Lote 1** (dados e segurança, aplicado em produção) e **Lote 2** (tela, leitura de página, coletor piloto, oportunidades, aviso e ação de IA). **Parte do Lote 2 depende de publicação e de autorização:** veja "O que está ativo" no fim deste arquivo. Fontes externas: `docs/radar-fontes.md`.
Migration: `supabase/043_radar_precos.sql` (**aplicada em produção em 09/11/2026**). Núcleo: `nucleo.js` (`rd*`, `RD_*`). Testes: `tests/radar.test.mjs`.

## Por que 043
A auditoria encontrou `040` em `supabase/` (proposta, não aplicada), `041` em `supabase/propostas/` (não aplicada) e `042` só como conferência
(`supabase/conferencias/042_conferir_alertas_push.sql`, alertas por push, sem migration). O próximo número livre e sem risco de duplicar é o **043**.
Ela não depende da 040 nem da 041. Depende do 002 (`membros`), do 022 (`rac_aal_ok()`) e do 038 (`seguranca_estado()`, que a 043 recria com as tabelas do Radar).
Ordem: 022 → 033 → 037 → 038 → **043**. Se alguma dessas rodar de novo depois, rode a 043 em seguida.

## Tabelas
| Tabela | Para que serve |
|---|---|
| `radar_config` | configuração privada do dono (hoje: `cep_padrao`, só 8 dígitos). **O CEP não está em nenhum arquivo do repositório.** |
| `radar_lojas` | fontes: nome, domínio (só o host), tipo, fonte padrão, `coleta_permitida` (o dono liga por loja; o robots.txt é sempre respeitado), se o frete é calculável |
| `radar_itens` | o produto: nome, marca, modelo, variante, apresentação, GTIN/EAN, origem `comprado` ou `monitorado` |
| `radar_ofertas` | o item numa loja: link `https://`, vendedor, código na loja, **equivalência** (+ evidências e quem decidiu), situação |
| `radar_precos` | **histórico só de acréscimo** das observações (ver abaixo) |
| `radar_coletas` | execuções futuras de coleta (status, contagens, erro); neste lote só a estrutura |
| `radar_precos_final` (view) | `radar_precos` + `preco_final`, que fica **vazio** quando o frete é desconhecido ou o item não está disponível |

Ajuste em relação ao pedido: criei também `radar_config` (para o CEP privado) e a view `radar_precos_final`. Os filhos ligam ao pai por chave composta
`(id, dono)`, então uma observação nunca aponta para oferta de outra conta, e a ligação não apaga em cascata (o histórico não some por acidente).

## Regras financeiras (no banco e no núcleo)
- **À vista** (`a_vista`): sem parcelas, sem total parcelado, sem juros. **Parcelado**: `parcelas` (2 a 48), `valor_parcela`, `total_parcelado`, `sem_juros`,
  `juros_mensal_pct`; o preço do produto é o total parcelado e parcelas × valor da parcela fecha com o total (folga de 1 centavo por parcela).
- **Frete**: `desconhecido` (sem valor, **não é grátis**), `confirmado` (valor > 0), `gratis_confirmado` e `retirada` (valor 0). `frete_cep_padrao` só diz se foi calculado para o CEP padrão.
- **Preço final** = produto + frete confirmado + taxas − desconto/cupom (`NUCLEO.rdPrecoFinal`). Frete desconhecido, item indisponível ou disponibilidade desconhecida: sem preço final confirmado,
  fora do ranking (aparece em "fora" com o motivo).
- **Ranking** (`NUCLEO.rdRanking`): exige **uma** modalidade; à vista e parcelado nunca se misturam. Só entram ofertas ativas com equivalência confirmada. Série = oferta + modalidade + meio + nº de parcelas.
- **Comparações**: `rdVariacao` (última observação contra a anterior da mesma série) e `rdJanela` (mínimo/máximo na janela de N dias à escolha, só com observações reais; poucas observações = "insuficiente").
  Sem desconto mínimo arbitrário e sem mediana obrigatória.

## Histórico real
- `radar_precos` tem só `select` e `insert` para o dono; um gatilho recusa `update`, `delete` e `truncate`. Corrigir um erro = nova linha com `corrige_id`; a antiga permanece (`rdVigentes` a ignora nas contas).
- Toda observação traz `fonte` (`manual`, `coleta`, `nota_fiscal`) e `evidencia` (link, nº da nota ou descrição do print conferido). Data futura é recusada; `registrado_em` é sempre do servidor.
- Nada de observação retroativa inventada: só entra o que tem evidência. A mesma observação (oferta, modalidade, meio, parcelas, instante) não entra duas vezes.

## Segurança
- RLS ligado em todas as tabelas; política **"so o dono"** (`dono = auth.uid()` e quem está em `membros` fica de fora) e a trava restritiva **"mfa"** (`rac_aal_ok()`), como a Newsletter.
- `revoke all` de `public`, `anon` e `authenticated`, depois só os `grant` mínimos. `seguranca_estado()` passa a auditar a trava "mfa" das seis tabelas.
- Backup: as seis tabelas estão em `NUCLEO.SEG_TABELAS` como `so:"exportar"` (saem no backup, **não voltam** pela restauração neste lote; a restauração do histórico será decidida com prévia e teste no Lote 3). O backup tem o CEP, que é privado do dono.
- Nenhum CEP, preço, loja, link ou dado pessoal em arquivo público.

### Cadastrar o CEP padrão (o dono; feito em 09/11/2026)
No SQL Editor, trocando `<SEU_CEP_8_DIGITOS>` (não guarde o CEP em arquivo do repositório):

```sql
insert into public.radar_config (dono, cep_padrao) values (auth.uid(), '<SEU_CEP_8_DIGITOS>')
on conflict (dono) do update set cep_padrao = excluded.cep_padrao, atualizado_em = now();
```
`auth.uid()` só funciona na sessão do site; no SQL Editor use o seu id de usuário no lugar. O Lote 2 terá um campo na tela para isso.

## IA (preparada, sem uso)
Nada de IA, custo ou coleta neste lote. Quando entrar (Lote 7, pela `rac-ia`, ação nova pelo procedimento `procedimento/acao-nova-de-ia` do RAC Knowledge): ajudar a achar produtos equivalentes, ler títulos e variantes e analisar oportunidades.
Limites já no banco e no núcleo: a IA **nunca inventa preço nem histórico** (preço só com `fonte` + `evidencia` verificável); a IA só propõe equivalência (`provavel`, origem `ia`);
`confirmada` exige evidência e a confirmação do dono (`confirmada_em`), e a origem `ia` nunca pode ser `confirmada` (`NUCLEO.rdEquivalencia`).

## Lote 2: o que existe
**Tela** (`js/radar.js`, aba **Radar** do Mercado, só do dono; carrega sob demanda; iPhone primeiro): Oportunidades, Produtos (comprados ou desejados, com marca, modelo, variante, apresentação e GTIN/EAN), Lojas, Ajustes.
Cada produto tem várias ofertas (loja + link + vendedor), ranking **por modalidade** (à vista e parcelado nunca se misturam, só com preço final confirmado), histórico por série (loja + modalidade + meio + parcelas) com última, menor, maior, variação, janelas de 30/90/180/365 dias e todo o histórico ("insuficiente" quando há menos de 2 observações com preço final), gráfico de barras com valor e data fixos em cada barra (`racDica`) e o que o dono pagou (comparado só na mesma modalidade).
O **CEP padrão** só é cadastrado/trocado na tela (8 dígitos, confirmação ao trocar) e **nunca é mostrado**: a tela diz apenas "cadastrado".

**Regras** (`nucleo.js`): `rdHistorico`, `rdOportunidades`, `rdAnomalia`, `rdChaveAviso`/`rdNaoAvisadas`, `rdSugerirEquivalencia`, `rdUrlOk`. Oportunidade = preço final atual **menor que a última observação, que o menor da janela escolhida ou que o preço pago** (mesma modalidade), sem desconto mínimo e sem mediana. Queda de 50% ou mais **não é descartada**: fica marcada "conferir se o preço está certo". Só entra oferta com equivalência confirmada, ativa, vendedor aceitável (lista em Ajustes), frete confirmado e item disponível. As mesmas regras existem em TypeScript (`supabase/functions/radar/regras.ts`) e um teste exige resultado idêntico.

**Histórico real**: a tela nunca atualiza nem apaga observações. "Confirmar frete" grava uma **nova linha** com `corrige_id` (1 s depois, porque o índice único não aceita o mesmo instante); a original continua no banco e só some das contas.

**Excluir e arquivar**: produto sem ofertas pode ser **excluído**; com ofertas (e histórico) só se **arquiva** (sai da lista, as ofertas ficam pausadas, nada é apagado; "Mostrar arquivados" traz de volta). Oferta sem preços e loja sem ofertas também podem ser excluídas. O histórico de preços nunca é apagado pela tela (o banco também recusa).
**Oferta pelo link**: se a loja do endereço ainda não existe, a tela oferece cadastrá-la junto (domínio do próprio link, coleta desligada). Links encurtados (como `a.co`) levam a outro domínio e a leitura automática não os acompanha: use o link final. Erros aparecem junto do formulário e **não apagam o que foi digitado**. O que você pagou aparece no produto e na lista.

## O que está ativo (e o que não está) — Lote 3, 09/11/2026
| Parte | Estado real |
|---|---|
| Aba Radar, cadastros, histórico, gráficos, ranking, oportunidades na tela, CEP, excluir/arquivar | **funciona com o site publicado** (usa só as tabelas da 043) |
| Equivalência por regras: GTIN, marca, modelo, variante **e medidas dos títulos** (capacidade, quantidade, voltagem, GB, polegadas, BTU) | **funciona**; só sugere, o dono confirma |
| Sinais de anúncio suspeito (queda grande, marketplace sem vendedor, parcelado abaixo do à vista, disponibilidade incerta) | **funciona** na aba Oportunidades; nunca descarta a oferta |
| IA (`radar.equivalencia`) | **fiação pronta na tela, desligada por padrão** (Ajustes). Sem 044, sem republicar a `rac-ia` e sem liberação REAL, o servidor responde `sem_real` e **não cobra**. **Nenhuma chamada real já foi feita** |
| Leitura de URL ("Ler da página") | Edge Function `radar` publicada (ACTIVE v20 em 06/12/2026); leituras reais de páginas KaBuM e Fast Shop foram confirmadas no teste de 09/11/2026. |
| Coleta automática | função publicada e agendamento `radar-rotina` ativo (045); **execução recente não comprovada**: em 06/12/2026 não havia registros em `radar_coletas` nos 14 dias consultados. |
| Aviso por notificação | **independente da Garmin** (`radar/push.ts` + `rotina.ts`); depende da execução da rotina, das chaves VAPID e de aparelho inscrito. Não há evidência recente de notificação enviada. |
| Agendamento | `supabase/045_radar_rotina.sql` (**aplicada**; funciona desde a 047) |
| Mercado Livre | **depende de credencial**; mapeamento pronto e testado só com dados fictícios; ciclo OAuth ainda não existe |

### IA: o que ela pode e não pode
Só **sugere** equivalência (`provavel`, `nao_confirmada`, `divergente`; o esquema nem oferece "confirmada"). Cada evidência precisa citar texto que realmente veio na entrada (senão é descartada); "provável" sem duas evidências verificáveis é rebaixado; GTIN com números diferentes não vale; preço, link ou número fora da entrada derrubam a resposta. O texto do anúncio entra só como dado entre `<dados>`; mesmo que a IA obedeça uma instrução escondida e responda "confirmada", o RAC recusa. Nunca grava. Sem demonstração (uma equivalência simulada enganaria): em DEMO a função responde `sem_real`.
**O que vai para a IA:** só o produto cadastrado (nome, marca, modelo, variante, apresentação, GTIN) e o anúncio (título, marca, modelo, GTIN, vendedor). **Nunca** preço, frete, CEP ou histórico. A tela mostra a sugestão, mas confirmar é decisão do dono; a evidência da IA é gravada marcada como `origem: ia`.

#### Proposta financeira da IA (aguarda sua aprovação; nada foi ativado)
- **Provedor e modelo:** Anthropic, `claude-haiku-5-5` (a ação usa Haiku por ser comparação curta). Preços de `ia_precos` (fonte e data no banco): US$ 0,10 por milhão de tokens de entrada e US$ 0,50 por milhão de saída.
- **Custo por sugestão:** ≈ 1.500 tokens de entrada e ≈ 400 de saída = ≈ US$ 0,00035 ≈ **R$ 0,0024** (câmbio padrão 6,00 e margem de impostos de 12%). A função reserva um pouco mais por chamada (teto de saída), e o monitor de custos mostra o real.
- **Cenários por mês:** 10 sugestões ≈ R$ 0,02 · 50 ≈ R$ 0,12 · 200 ≈ R$ 0,47 · 1.000 ≈ R$ 2,35.
- **O que roda sem IA (R$ 0):** comparação de GTIN, marca, modelo, variante e medidas dos títulos; preço final, histórico, oportunidades, deduplicação e sinais de suspeita. A IA só entra quando o dono toca em "Pedir sugestão da IA".
- **Proteções:** desligada por padrão (chave em Ajustes); confirmação antes de cada chamada avisando que é paga; uma chamada por toque, sem repetição automática; chave de idempotência nova por toque (o servidor recusa repetir a mesma); limite mensal da IA do RAC (`ia_config.limite_brl`, hoje padrão R$ 50 compartilhado por todos os módulos) com reserva antes de cada chamada; ação só do dono (`acoes_reais_casa` proíbe a casa); sem DEMO.
- **A migration 044 é necessária?** Sim, **só** para o banco aceitar `radar.equivalencia` em `ia_config.acoes_reais` (a restrição atual lista as ações permitidas; sem ela a ação fica sempre em DEMO). Não cria tabela nem muda RLS.
- **Saldo/crédito:** não presumo que exista; a chave da Anthropic e o saldo são da conta do dono (Console), que não vi nem altero.
- **Para ativar (cada passo depende de você):** (1) aprovar o gasto (sugestão: manter o limite global atual; o Radar usa centavos); (2) rodar a 044; (3) republicar a `rac-ia`; (4) ligar a ação com o `update` comentado na 044; (5) ligar a chave em Ajustes → Radar.

### Aviso por notificação: arquitetura independente (sem tocar na Garmin)
`avisosRadar()` manda **1 aviso por dia, só ao dono**, com até 3 linhas, e nunca repete o mesmo preço: a chave é `rdop:<id da observação>` (imutável), reservada **antes** do envio com conferência de versão (duas execuções simultâneas enviam uma vez só; falha ou "nenhum aparelho" devolve a reserva; o "dia" é o de Brasília). Configuração e histórico ficam em `pessoal` (`radar-config`, `radar-avisos`), sem migration. Dados insuficientes não geram aviso (preço final exige frete confirmado, item disponível, equivalência confirmada e vendedor aceitável).
O envio é **`supabase/functions/radar/push.ts`**: o mesmo mecanismo da Garmin (VAPID + aes128gcm, RFC 8291/8292), copiado e adaptado — só lê as chaves VAPID de `rac_segredos` (nunca cria), só fala com as inscrições do dono e só apaga inscrição morta dele. O teste decifra a mensagem do lado do aparelho e confere a assinatura VAPID.
- **Arquivos afetados:** só `supabase/functions/radar/` (novos: `push.ts`, `rotina.ts`; alterado: `index.ts`). **Nenhum arquivo da Garmin foi lido para alteração, alterado ou referenciado** (um teste garante que a Garmin não menciona o Radar).
- **Garmin precisa mudar?** **Não.** A proposta anterior (um passo novo em `garmin/index.ts`) fica **descartada**, a menos que você prefira ela.
- **Para ligar:** publicar a função `radar`; ter as notificações ativas em Sistema (chaves e aparelho inscrito); aplicar `supabase/045_radar_rotina.sql` (agenda 6h20 e 18h20 de Brasília). **Rollback:** `select cron.unschedule('radar-rotina');` desliga tudo; a função pode ser despublicada; nenhuma tabela nova.
- **Isolamento:** a rotina só trata donos que **não** estão em `membros`; o aviso por push vai só para os aparelhos do dono (a casa vê as oportunidades na aba). Desde 16/11/2026 o site **não** recusa mais membro: a casa chama a função e tudo vale na conta do dono.

## Publicação da função radar (Lote 4) — roteiro para o dono
> **Superado:** desde 23/11/2026 o agente publica a função e aplica o SQL (`docs/nuvem.md`, "Operação de produção pelo agente"; workflow `radar-publicar.yml`), e o `.claude/settings.json` não nega mais nada. O texto abaixo fica como registro do Lote 4.

O `.claude/settings.json` nega `supabase functions deploy`, `supabase db`/`migration`, `psql` e a API de gerenciamento, e a CLI nem está instalada na máquina do Claude: a publicação e o SQL são feitos por você (ou pelo painel). Verificações já feitas no código (Lote 4): a função não importa de outra função (cópia própria de `chaves.ts`); DNS com fallback seguro (`dns.ts`); rodada com orçamento de 90 s (a Edge Function tem limite de duração); logs só com o nome do erro; recusa anônimo (401), membro (403) e corpo grande (413).
1. **Publicar só a `radar`** (projeto `hofnhbxnfebfnncwxrds`; **`--no-verify-jwt` é obrigatório**: a rotina chama sem login, e a própria função confere o login do dono ou a senha da rotina):
   `npx supabase@2.121.0 functions deploy radar --project-ref hofnhbxnfebfnncwxrds --use-api --no-verify-jwt`
2. **Conferir sem login** (não dispara coleta): um POST qualquer em `https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/radar` deve responder **401** `nao_autenticado`; hoje responde **404** (não publicada).
3. **Só depois**, no SQL Editor: `show cron.timezone;` (deve ser GMT/UTC) e então o conteúdo de `supabase/045_radar_rotina.sql` (agenda **6h20 e 18h20 de Brasília** = 9h20 e 21h20 UTC; um único job `radar-rotina`; só agendamento, nenhuma tabela é tocada).
4. **Conferir** (só leitura): `select jobid, jobname, schedule, active from cron.job where jobname = 'radar-rotina';` (exatamente 1 linha, ativo) e, depois da primeira execução, `select status, start_time, return_message from cron.job_run_details where jobid = <jobid> order by start_time desc limit 5;` e `select status, iniciada_em, ofertas_lidas, precos_gravados, falhas, erro_codigo from public.radar_coletas order by iniciada_em desc limit 10;`.
5. **Rollback:** `select cron.unschedule('radar-rotina');` (desliga tudo) e, se quiser, despublicar a função no painel.
Pré-requisitos do aviso: notificações ativas em Sistema (chaves VAPID em `rac_segredos` e um aparelho inscrito). Sem lojas com "coleta liberada", a rodada só confere os avisos.

## IA com teto de R$ 10,00 por mês: análise de viabilidade (nada foi ativado)
- **Modelo e preço:** `claude-haiku-5-5`, US$ 0,10 por milhão de tokens de entrada e US$ 0,50 por milhão de saída (`ia_precos`).
- **Custo por sugestão:** ≈ 1.500 tokens de entrada + ≈ 400 de saída ≈ US$ 0,00035 ≈ **R$ 0,0024** (câmbio 6,00, impostos 12%). **Reserva** por chamada (pior caso: saída máxima de 1.500 tokens, margem de contagem de 15%): ≈ US$ 0,0010 ≈ R$ 0,0070.
- **Por mês (custo estimado ≈ reais):** 10 → R$ 0,02 · 100 → R$ 0,24 · 500 → R$ 1,18 · 1.000 → R$ 2,35. **Mesmo 1.000 sugestões ficam longe de R$ 10.**
- **Margem cambial:** o teto interno já embute margem de segurança de 10% e usa o câmbio configurado (6,00). Com o dólar a R$ 7,50 (+25%), 1.000 sugestões custariam ≈ R$ 2,94, ainda muito abaixo.
- **Como o RAC controla (código real, `015_ia.sql`):** `ia_teto_usd` = limite ÷ (câmbio × (1 + impostos)) × (1 − margem). Com limite R$ 10: **US$ 1,339 de teto ≈ R$ 9,00 de gasto comprometido**. Antes de cada chamada, `ia_reservar` (com trava por dono, `pg_advisory_xact_lock`) soma o já comprometido do mês (concluídas × fator de correção; abertas e **incertas pela reserva cheia**; reconciliadas pelo cobrado) e **recusa com `orcamento_esgotado`** se a nova reserva passar do teto. Também limita: 2 chamadas em andamento, 10 por minuto e 150 por dia.
- **Falha do provedor:** erro 4xx/antes do envio não conta; timeout ou 5xx viram **"incerto" e retêm a reserva cheia até você reconciliar** (o custo real pode ter ocorrido); não há repetição automática; o Radar inteiro continua funcionando sem IA (a tela só mostra a mensagem).
- **É um teto efetivo?** **Para as chamadas que passam pelo RAC, sim**: a reserva é gravada antes do envio e o banco serializa os pedidos. **Limitações:** (1) é contabilidade interna, não um bloqueio do provedor: outro uso da mesma chave fora do RAC, ou um erro de contagem, não é visto; (2) a estimativa de custo usa tokens contados e depende de `ia_precos` estar correto; (3) o limite real de cobrança só existe no Console da Anthropic (crédito pré-pago sem recarga automática e/ou limite de gasto do workspace), que o RAC não controla nem eu alterei. **Recomendação:** crédito pré-pago pequeno, sem recarga automática, como teto externo.
- **ATENÇÃO — o limite é global:** `ia_config.limite_brl` vale para **todos** os módulos de IA (Newsletter, RAC Hoje, leitura de notas, abastecimento), hoje R$ 50. Baixar para R$ 10 reduz o orçamento de todos. O Radar sozinho gastaria centavos; se quiser um teto **só do Radar**, é preciso um limite por ação (código no `rac-ia` e SQL), que **não fiz** (rac-ia e 044 estão fora desta etapa).
- **Para ativar, ainda dependem de você:** aprovar o gasto; rodar a 044; republicar a `rac-ia`; ligar a ação (`update` comentado na 044); ligar a chave em Ajustes → Radar. **Nada disso foi feito.**

## Migration 047: privilégios do service_role (aplicada em 10/11/2026)
**Problema (produção, rotina das 06:20/18:20):** HTTP 500 na etapa `rotina_listar_donos`, erro PostgreSQL `42501 permission denied for table radar_lojas`. A função usa a chave de servidor (papel `service_role`; a etapa anterior, `rac_rotina_ok`, só existe para esse papel e passou). A 043 concedeu as tabelas do Radar só ao `authenticated`; neste projeto o `service_role` não herda privilégio de tabela (cada migration concede o seu). O RLS não é o problema: o `service_role` o ignora, mas precisa do privilégio de tabela.
**Correção mínima (`supabase/047_radar_service_role.sql`, só `grant`, idempotente):** `select` em `radar_lojas`, `radar_ofertas`, `radar_itens`; `select, insert, update` em `radar_coletas`; `select, insert` em `radar_precos` (histórico só de acréscimo: sem update nem delete). Não toca em `anon`, `public`, `authenticated`, políticas, trava "mfa" nem em `radar_config`. A exclusão dos membros da rotina continua na função (`index.ts`).
**Testes:** `tests/radar_service_role.test.mjs` (texto e PGlite): reproduz o 42501 antes, comprova o mínimo depois (inclui "preço não se atualiza nem se apaga") e que anon/authenticated/políticas ficam iguais. **Limitação:** o PGlite prova os privilégios de tabela, não a Edge Function, a chave nem o cron em produção; isso só se comprova disparando a rotina uma vez.
**Aplicada e conferida pelo dono em 10/11/2026** (`supabase/conferencias/047_conferir_producao.sql`: tudo como esperado). Rodada manual depois dela: HTTP 200, `{"ok":true,"resultado":{}}` (antes, o cron das 18:20 dava 500). `resultado` vazio = nenhum dono com loja no Radar; a coleta, os preços e o push só se comprovam com uma loja com coleta liberada (pendente).

## Descoberta de ofertas pelo SerpApi (11/11/2026) — implementada localmente, NÃO publicada
**Por quê.** O Radar só acompanhava links cadastrados à mão. A descoberta recebe o produto (nome, marca, modelo, tamanho, EAN), pesquisa e traz **candidatos**: anúncios vistos pelo provedor, ainda **não confirmados na loja**. Aprendizados da PoC (10 e 11/11): a busca acha lojas que a leitura direta não alcança, o EAN misturado a muitas palavras piora a relevância e o preço por loja exige uma segunda consulta.
**Decisão do dono: nada é descartado.** Kits, combos, outros tamanhos e relacionados entram na lista; cada um é classificado e comparado quando há dados. Tipos: `individual`, `kit_mesmo_produto`, `combo`, `outra_apresentacao`, `relacionado`, `indeterminado` (`ofertas.ts`, `classificar`). Cada anúncio mostra marca, peso/volume, unidades, composição (sugerida pelo título), preço total, **preço por 100 g / 100 ml / unidade** quando calculável (combos e anúncios sem medida ficam sem valor: nada é estimado), pagamento, loja e link.

### Provedores: o que existe e o que é futuro
A estrutura é por **provedor** (`provedores.ts`, interface `Provedor`: planejar e executar busca, planejar e executar expansão de lojas, custo por engine). O orquestrador (`descoberta.ts`) não conhece o SerpApi: cache, orçamento, histórico e classificação valem para qualquer provedor. `provedor` e `engine` no banco são validados por formato, sem lista fechada: um provedor novo não exige migration.
| Provedor | Estado | Observação |
|---|---|---|
| **SerpApi** (Google Shopping) | **implementado** | UM provedor com 3 engines/operações: `google_shopping` (busca), `google_immersive_product` e `google_product` (expansão de lojas). Os 3 engines NÃO são 3 provedores. |
| Mercado Livre (API oficial) | planejado, sem código de descoberta | Exige aplicativo e OAuth do dono; a API responde 403 sem token. `mercadolivre.ts` serve só à coleta por link. |
| Páginas de lojas VTEX (leitura direta) | planejado | A PoC leu 7 lojas (EAN e preço no estado da página). Falta o adaptador (descobrir a página, respeitar robots.txt, orçamento por loja). |
| Consulta direta a lojas | planejado | Busca interna proibida pelo robots.txt ou dependente de JavaScript; só vale com a URL (a coleta por link já existe). |
| Feeds de afiliados (Awin, Lomadee, Shopee) | planejado | Exigem conta e aprovação. |
Os planejados estão em `PROVEDORES_PLANEJADOS`, aparecem na aba ("ainda não implementada") e **nunca são chamados**. Para incluir um: implementar `Provedor` num arquivo novo, registrá-lo em `provedoresDe` e testar; nada mais muda.

### Operações que podem consumir crédito (todas passam pelo mesmo orçamento)
| Operação | Engine | Conta no orçamento? | Observação |
|---|---|---|---|
| Busca de produto | `google_shopping` | **sim**, 1 | HTTP 200 vazio também conta (busca bem-sucedida, `search_metadata.status = Success` mesmo com `error` preenchido; código `sem_resultados`) e vira cache |
| Expansão de lojas | `google_immersive_product` | **sim**, 1 (assumido) | custo NÃO documentado; teto próprio de 10 por dia |
| Expansão por `google_product` | `google_product` | **sim**, 1 (assumido) | idem; mesmo teto de expansões |
| Busca da rotina automática | qualquer | **sim**, marcada `origem = rotina` | desligada por padrão; teto próprio de 6 créditos por dia |
| Resultado incerto (rede, tempo esgotado, resposta ilegível, outro 4xx (sem respaldo documental de gratuidade), HTTP 5xx, HTTP 200 com erro sem `search_metadata`, status `Processing`, exceção inesperada) | qualquer | **sim, retém o crédito** (`status = incerto`) | o provedor pode ter cobrado; interrompe as demais consultas da busca; **não há reconciliação**: continua contado até o dia/mês virar |
| Resposta bem-sucedida, mas a gravação dos candidatos falhou | qualquer | **sim, retém o crédito** (`incerto`, `falha_persistencia`) | a cobrança é certa, os dados se perderam; nada é repetido sozinho; não vira cache |
| Reserva sem resposta registrada (a função parou depois de reservar) | qualquer | **sim, retém o crédito** (`incerto`, `reserva_orfa`, após 10 min) | nunca é liberada por prazo |
| Cache do RAC (24 h) | — | não | só vale para o mesmo produto e a mesma consulta (o do provedor, de 1 h, não é visível) |
| Erro definitivo documentado como não cobrado (chave recusada 401/403, limite 429, `search_metadata.status = Error`) | qualquer | não (a reserva é liberada) | registrado com o código |
| Bloqueio por orçamento | — | não | registrado com o motivo (`orcamento_dia`, `_mes`, `_engine_dia`, `_engine_mes`, `_expansoes`, `_rotina`) |
| Conferir a cota (`account.json`) | conta | não | endpoint gratuito (documentação), só números |
O custo por engine é configurável (`custo_por_engine`, mínimo 1). A tela e a ação `uso_descoberta` mostram o uso **por engine e por origem**.
**Limites internos** (200/mês, 20/dia, 10 expansões/dia, 6 da rotina/dia; configuração `radar-descoberta` em `pessoal`, só leitura pela função) são **conservadores e não são a franquia real** do SerpApi (250/mês e 50/hora no plano gratuito): a cota real vem de `cota_provedor`. Limites opcionais por engine (`limite_por_engine: { google_shopping: { dia, mes } }`, sem padrão). **Orçamento atômico (048):** o crédito é RESERVADO no banco antes da chamada, por `radar_reservar_consulta`, que confere limite mensal, diário, por engine, de expansões e da rotina e grava a reserva na mesma transação, sob `pg_advisory_xact_lock` por dono (o mesmo mecanismo de `ia_reservar`, 015); o JavaScript só pede a reserva. Duas chamadas simultâneas (inclusive rotina × manual) nunca levam juntas o último crédito; a mesma consulta já em andamento e o cache também são conferidos dentro da trava. Ciclo: `reservada` → `ok` (conta) / `erro` (libera) / `incerto` (retém); `radar_concluir_consulta` resolve a reserva **uma única vez** (resposta atrasada não a consome de novo nem desfaz um incerto). Incerto **permanece contado**: não existe reconciliação, ação, botão ou função para liberá-lo (decisão do dono); o orçamento só ganha folga quando o dia e o mês viram, e a cota real pode ser conferida em `cota_provedor`. Sem orçamento, a aba mostra só "O limite de consultas foi atingido." (o motivo detalhado fica em `radar_consultas.erro_codigo`).
**Limitações do orçamento:** (1) é contabilidade interna: outro uso da mesma chave fora do RAC não é visto; (2) o teste de concorrência roda no PGlite, que tem uma conexão: ele prova que conferir e reservar são um passo só e que a regra está certa, mas a exclusão entre conexões paralelas depende da trava advisory do Postgres real (só se confirma com a 048 aplicada); (3) a validade da reserva órfã (10 min) é maior que o tempo limite da chamada (30 s), mas uma chamada que passe disso e responda depois será registrada como incerta (conservador, não perde crédito); (4) sem a 048 aplicada, a função responde `migracao_pendente`.

### Identidade e histórico do produto
Cada candidato tem `produto_chave` (marca|modelo, ou EAN; igual em qualquer loja, anúncio ou tamanho; vazia para relacionado e indeterminado) e `apresentacao_chave` (`454g`, `2x454g`, `250g+454g`, `combo`), além da identificação do anúncio original (`provedor`, `engine`, `id_externo`, `loja`, `titulo`). Cada vez que um anúncio é visto com preço (primeira vez, preço novo ou após 20 h) entra uma linha em **`radar_historico`** (só de acréscimo: nem o administrador edita ou apaga). A série é por **identidade**, não por anúncio: trocar de loja ou de anúncio não corta o histórico; o kit tem a série `2x454g`, o avulso a `454g`, o combo a própria; relacionado e indeterminado não entram em série. O quadro "Menor preço por 100 g já visto" compara tamanhos e kits do **mesmo** produto, nunca combos. O candidato ainda guarda `precos_anteriores` (até 20) para a leitura rápida.
Limite: é o preço que o provedor mostrou (sem evidência de loja). **Não é** o histórico confirmado do Radar (`radar_precos`, por oferta, com evidência e confirmação do dono), e nada é copiado para lá sozinho.

### Ligação com o Radar e com a Central de Compras
A aba Descobrir **não cria fluxo paralelo**: usa os produtos (`radar_itens`) e as lojas do Radar, o mesmo `rtOfertaComLoja`/`rtSalvarOferta` da oferta manual ("Acompanhar" cria loja e oferta, com a evidência da descoberta, equivalência continua **não confirmada**), o valor pago (`radar-pagos`) e depois as mesmas regras de ranking, equivalência, histórico confirmado e aviso. Acompanhar kit, combo ou outro tamanho mostra o aviso de que o preço não é o do frasco avulso. O Radar vive na Central de Compras como aba. A ligação com as compras registradas existe desde 12/11/2026 e é **sempre decisão do dono** (docs/central-radar.md): na página de cada produto da Central o dono vincula o produto a um item do Radar (vínculo em `PESSOAL["radar-vinculos"]`, sem migration) e vê as ofertas ao lado do que pagou, com comparação indicativa por medida. O preço descoberto continua separado do preço pago: nada é gravado como compra ou preço verificado, e o "paguei" do Radar segue manual.

### Segurança e backup
- Chave: Secret `SERPAPI_API_KEY` da função (só o nome aparece no código); nunca vai ao site, ao banco, a log, a resposta nem a mensagem de erro (testes com chave de mentira); o adaptador só fala com `serpapi.com`, com 3 engines e lista fixa de parâmetros. Só o dono chama (a casa é recusada antes). Sem IA paga: a classificação é por regras.
- Banco (048): RLS "so o dono", trava "mfa", nada para anon; o site só lê consultas e histórico e só muda a decisão dos candidatos; o `service_role` recebe o mínimo (consultas e histórico: select+insert; candidatos: select+insert+update).
- Backup do site (JSON e .zip): `radar_consultas`, `radar_candidatos` e `radar_historico` estão em `NUCLEO.SEG_TABELAS` como só-exportar, marcadas `dep: "048"`: antes da migration são ignoradas sem acusar falha (`segTabelaAusente`); depois, entram. `page_token` nunca sai (`segLimpar`). Restaurar não as recria (são dados derivados). O backup semanal do servidor (função `garmin`, intocável) tem a própria lista e **não** inclui estas tabelas.

### Banco: `supabase/048_radar_descoberta.sql` (**aplicada em 12/11/2026**)
`radar_consultas` (uma linha por chamada: provedor, engine, origem, status `reservada/ok/erro/cache/bloqueada_orcamento/incerto`, créditos gastos, `finalizada_em`; é o cache e o medidor) e as funções `radar_reservar_consulta` e `radar_concluir_consulta` (só `service_role` executa), `radar_candidatos` (anúncios vistos, identidade, token, decisão) e `radar_historico` (observações, só de acréscimo). Recria `seguranca_estado()` com as três.

### Estado da ativação (atualizado em 12/11/2026, a partir do que o dono informou)
(1) **048 aplicada** e conferida em produção: 26 de 29 na primeira rodada (só `REFERENCES`/`TRIGGER`/`TRUNCATE` do `service_role`, padrão do Supabase; ver `conferencias/048_diagnostico_privilegios_service_role.sql`) e **29 de 29** com `conferencias/048_conferir_producao.sql` já ajustada (privilégios de plataforma só informativos). (2) **Função `radar` republicada** pelo dono, inclusive depois da correção de relevância sem modelo/EAN (commit `b056c43`); o repositório não tem como confirmar a versão publicada, só o que o dono informa. (3) **Teste real feito pelo dono na aba Descobrir** (busca e "Ver lojas"; contador do RAC 3 de 20 no dia e 3 de 200 no mês na primeira conferência). **Não está registrado** o confronto com a cota real do SerpApi (`cota_provedor`) antes e depois: é o único item de validação que ficou sem registro. (4) Commits e push feitos pelo dono (o último: redesign da Central de Compras, versão `2026-11-12.4`). Sem a 048 a aba avisa ("precisa da migration 048") e a função responde `migracao_pendente`.
**Limites conhecidos (documentação oficial, 11/11/2026):** a validade do `page_token` não é documentada; o custo em créditos de `google_immersive_product` e `google_product` não é informado (assumido 1); Pix, parcelamento, prazo de entrega e condição não são campos documentados das lojas; não se sabe se o link da loja é direto ou redirecionado. Testes: `radar_descoberta_ofertas`, `radar_descoberta`, `radar_descoberta_sql` (PGlite), `radar_orcamento` (concorrência, HTTP 200, falhas após a chamada, incertas; só mocks), `radar_orcamento_sql` (PGlite) e `radar_tela`.

## Custos e dependências
**Custo incorrido nesta etapa: R$ 0,00** (nenhuma chamada de IA, nenhum serviço contratado). A função `radar` está publicada (v20) e o agendamento 045 está ativo. Ainda dependem de decisão/ação do dono: 044 + republicar a `rac-ia` + ligar a ação (IA, paga por uso); credencial e ciclo OAuth do Mercado Livre; um link de produto da Americanas para validar.


## Estado de publicação conferido em 06/12/2026

A Edge Function `radar` aparece como ACTIVE, versão Supabase 20, no inventário de produção. O agendamento `radar-rotina` (045) está ativo, mas a consulta de 06/12/2026 não encontrou registros em `radar_coletas` nos 14 dias anteriores; portanto, a execução automática recente não está comprovada. A migration 048 está aplicada e a descoberta está implementada; o uso real depende de configuração/credencial SerpApi e orçamento. O comentário antigo no início de `supabase/functions/radar/index.ts` foi corrigido no repositório; a alteração é apenas comentário e não exige republicação. Ver Documento 24 em planejamento.


## Estado atual — pausado para melhorias (06/12/2026)

**O Radar está pausado para uso operacional e ficará reservado para melhorias futuras.** Não considerar a descoberta automática ou o monitoramento contínuo como serviço ativo. A investigação de 06/12/2026 confirmou que a rotina agendada executou, mas a descoberta retornou `pulada: desligada`; a configuração `radar-descoberta` não está cadastrada para a conta e o código assume a rotina desligada por padrão. Há quatro itens monitorados e três lojas ativas, mas nenhuma oferta cadastrada em `radar_ofertas` na consulta realizada. A coleta tradicional, portanto, também não tinha ofertas vinculadas para processar.

**Importante:** esta pausa é de produto/uso, não uma desativação técnica completa. O cron `radar-rotina` (045) continua ativo e pode executar a rotina; a descoberta SerpApi permanece desligada, sem ativação de configuração ou consumo intencional de créditos. Nenhuma credencial, limite, dado, função ou agendamento foi alterado nesta decisão. Antes de retomar: revisar arquitetura e fluxo de coleta, definir claramente fontes e ofertas monitoradas, validar execução real, orçamento e alertas, e só então reativar mediante decisão explícita do dono.

## Entrega 1 — o Radar volta como módulo próprio (14/12/2026)

**Decisões do dono** (Grill Me de 14/12/2026; registro completo em `docs/planejamento/19-registro-de-decisoes.md`, seção 23): evoluir o Radar existente (não recomeçar); supermercado primeiro; tudo o que foi comprado entra; Fernanda vê e mexe em tudo (sem push); orçamento total de US$ 5/mês; push imediato só para Urgente ou abaixo do preço-alvo, resumo às 8h e silêncio das 22h às 7h (Entrega 2); identificação só por regras, com IA em lote apenas se mais de 30% ficar "a conferir".

**O que a Entrega 1 entrega**
- **Módulo `#radar`** (`js/radar-precos.js`, rota da casa no menu Compras) com 4 abas: **Hoje** (produtos por prioridade, "pagou mais caro que o normal", "perto da recompra", ofertas = estado vazio honesto), **Produtos** (busca, filtros por prioridade, "A conferir", "Fora do Radar", novo produto por nome ou link), **Alertas** (as regras; nenhum alerta simulado) e **Ajustes** (sincronizar, Atalho do iPhone, link para o Radar clássico `#mercado/radar`, que continua com lojas, CEP e SerpApi até a Entrega 2).
- **Ficha do produto** (`#radar/produto/<id>`): prioridade manual × sugerida (com o motivo; "Seguir a sugestão" devolve a decisão à sugestão), preço-alvo com sugestão "Usar" (o menor preço já pago), favorito, "O que você pagou" (último, menor, médio, maior, compras, gasto, histórico ao vivo da Central com gráfico), dados do produto (medida, embalagem, EAN, marca; salvar marca "confirmada"), produtos parecidos ("É o mesmo" junta, "Não é" grava a decisão) e "Tirar do Radar" (nada é apagado).
- **A Central de Compras é a fonte de entrada:** o site lê as compras pela Central (`RACmercado.linhasCentral()`, com as junções do dono), resume por produto (`NUCLEO.rdiResumo`), identifica por regras (`rdiIdentificar`), sugere a prioridade (`rdiPrioridade`) e calcula o plano idempotente (`rdiPlano`). Grava só `radar_itens` e `radar_origens`; **nunca grava compra, nota, item, produto ou pedido** (há teste). Sincroniza sozinho a cada 6 horas e pelo botão.
- **Prioridade sugerida sem IA:** pontos por frequência (2/4/8 compras), gasto (R$ 30/80/200), recência (30/90 dias) e recompra perto (+2); alta com 8 pontos ou mais, normal com 4 ou mais, baixa no resto. Nunca sugere Urgente nem Pausada. Calibrada com as 299 compras reais: 13 alta, 43 normal, 243 baixa; 84 (28%) ficam "a conferir", abaixo dos 30%, então **sem IA**.
- **Banco: `supabase/093_radar_entrega1.sql` (APLICADA EM PRODUÇÃO em 14/12/2026).** `radar_itens` ganha prioridade manual/sugerida e motivo, preço-alvo, favorito, categoria, medida (g/ml) e embalagem, venda por kg, identificação, `removido_em` e `proxima_consulta_em` (Entrega 2). Tabelas novas: `radar_origens` (o resumo do que foi pago por produto da Central; sem apagar, sem cascata) e `radar_relacoes` (decisões "é o mesmo"/"não é"). Casa + trava "mfa", nada para anon, servidor só lê `radar_origens`; as duas entram no backup (`SEG_TABELAS`, `dep:"093"`) e no catálogo da auditoria.

**O que fica para depois:** Entrega 2 = coleta nas lojas aprovadas no teste técnico, comparação (mesma medida e embalagem; 500 g nunca com 300 g), push e religar o cron. Entrega 3 = SerpApi, prova de conceito do Mercado Livre (depois que o dono criar o aplicativo) e a lista da semana por mercado.

**Teste técnico das lojas** (`scripts/radar_sondar_sites.mjs` + workflow `radar-sondar-sites.yml`; tabela em `docs/radar-fontes.md`, "Teste técnico das lojas"): **Sam's Club e Atacadão leem preço** (API pública de catálogo VTEX, com EAN, sem login); Carrefour respondeu com desafio anti-robô e fica sem fonte; Pão de Açúcar, Confiança, Assaí e Chicarolli ficam sem fonte por enquanto (o Confiança e o Chicarolli dependem de achar o endereço de uma loja online).

## Entrega 2 — consulta das lojas, comparação e alertas (15/12/2026)

**O que a Entrega 2 entrega**
- **Catálogo das lojas aprovadas no teste técnico** (`supabase/functions/radar/catalogo.ts`, puro): Atacadão e Sam's Club, pela API pública de catálogo VTEX (hosts fixos; nada vem do usuário). A leitura (`lerJson` em `ssrf.ts`) tem as mesmas travas das páginas: só os domínios da lista, sem IP interno, `robots.txt` conferido (lido uma vez por rodada), 401/403/429/503 = parar a loja na rodada, nunca contornar.
- **Preço padrão do site, sem região** (conferido na 1ª rodada real, 15/12/2026): a API pública de catálogo devolve só o vendedor padrão do site, mesmo com a região do CEP (`regionId`); a loja da cidade aparece na consulta de regiões, mas o preço dela não sai pelo catálogo (só pela simulação de carrinho, que não é usada). Por isso a função **não lê o CEP** (a 095 retirou o acesso) e a evidência e a tela dizem "preço padrão do site; entrega à parte".
- **Preço VTEX:** `Price` vale por `measurementUnit`: nos anúncios por kg é o **preço do quilo** (ex.: limão R$ 7,90/kg com fração de 0,1 kg; mussarela em peça R$ 37,98/kg, peça de 4 kg = `FullSellingPrice` R$ 151,92); nos por unidade, o SKU custa `Price × unitMultiplier`. A 1ª versão dividia o preço do quilo pelo multiplicador (limão a R$ 79/kg); corrigido e coberto por teste com os casos reais.
- **Frequência pela prioridade** (Q15): Urgente a cada 2 dias, Alta toda semana, Normal a cada 15 dias, Baixa todo mês, Pausada nunca (`proxima_consulta_em`). No máximo 15 produtos por rodada e 80 s de orçamento; o cron `radar-rotina` passa a rodar a cada 3 horas (`20 */3 * * *`).
- **Só o que dá para comparar sem chute** (Q3): produto com medida (g/ml), com EAN ou vendido por kg. O resto fica só com o histórico, e a ficha diz o que falta completar.
- **Casamento só por regras** (Q14, sem IA): mesmo EAN = "confirmada"; mesma medida, mesma quantidade na embalagem, o 1º termo do nome no anúncio e o tipo do anúncio no nome, e 60% das palavras = "provável"; granel só casa com anúncio vendido por kg (preço por kg); a **forma** do produto tem de ser a mesma (fatiado, ralado, moído, em cubos, em pó: "mussarela fatiada" não casa com "mussarela em peça", caso real da 1ª rodada; "peça" nas notas é embalagem e não conta). O dono ou a casa confirmam ("É este produto") ou recusam ("Não é": o anúncio não volta a ser sugerido) na ficha.
- **Preço:** gravado em `radar_precos` (fonte `coleta`, à vista, frete desconhecido, "entrega à parte" na evidência), só quando muda ou depois de ~20 h.
- **Alertas** (`radar_alertas`, 094; decisão em `decidir`): abaixo do preço-alvo = push na hora (Baixa: só na tela); Urgente a partir de 5% e R$ 1,00 abaixo do último pago = push na hora; Alta e Normal a partir de 10% e R$ 1,00 = resumo das 8h; Baixa = só na tela; Pausada nunca. **Push só para oferta confirmada** (EAN ou o dono); a "provável" fica na tela. Das 22h às 7h o push vira resumo. A mesma oportunidade não é avisada de novo (só se o preço cair mais ou depois de 15 dias). Push só para o dono (`pushPara` com o uid do dono; a Fernanda vê tudo na tela).
- **Resumo das 8h:** cron `radar-resumo` (`3 11 * * *` UTC) chama a função com `{tipo:"resumo"}`; junta os alertas não enviados dos últimos 3 dias, um por produto, e marca como enviados só se chegou a algum aparelho.
- **Sem aviso duplicado:** as ofertas das lojas de catálogo ficam fora do aviso antigo (`avisosRadar`), e a loja de catálogo nasce com `coleta_permitida = false` (o leitor genérico de páginas não a lê).
- **Tela (`js/radar-precos.js`):** Hoje mostra "Abaixo do que você pagou" (uma oferta por produto, maior queda primeiro, com "Conferir" ou "Mesmo produto"); a ficha ganhou "Ofertas nas lojas" (preço, comparação, preço anterior, "Abrir na loja", "É este produto" / "Não é"); Alertas mostra o histórico (enviado, aguardando, só na tela) e as regras; Ajustes mostra as lojas consultadas e quantos produtos ficam sem consulta por falta de medida. Núcleo: `rdiOfertas`, `rdiAbaixo`, `rdiTextoAlerta`, `RDI_TIPO_ALERTA`.
- **Banco: `supabase/094_radar_entrega2.sql`.** `radar_alertas` (escrita só pelo servidor; dono e casa só leem; "mfa"; sem anon; um alerta por preço; backup e catálogo `dep:"094"`); ao servidor, só o mínimo: criar a loja de catálogo, criar a oferta e atualizar vendedor e código (nunca a equivalência), agendar `proxima_consulta_em` e gravar/marcar alertas; os dois agendamentos. **Aplicada em 15/12/2026.** A **`095_radar_sem_cep.sql`** retira o `select (dono, cep_padrao)` de `radar_config` que a 094 dava ao servidor (sem uso: o CEP não muda o preço lido).
- **Publicação da função:** workflow manual `.github/workflows/radar-publicar.yml` (só main, CLI com versão exata, testes antes e sem segredo, Environment `supabase-producao`).
- **Confiança:** ficou sem fonte nesta entrega. **Ligado em 02/01/2027** pelo vigia de preços (abaixo).

## Entrega 3 — lista da semana e busca geral sob demanda (15/12/2026)

**O que a Entrega 3 entrega**
- **Lista da semana por mercado** (Hoje, card próprio; núcleo `rdiSemana`, `RDI_SEMANA_DIAS = 14`): pega os produtos perto da recompra (`acabando`; pausados e arquivados ficam fora), procura a melhor oferta **disponível, lida nos últimos 14 dias**, e, quando ela é **mais barata que o último preço pago**, agrupa o produto naquele mercado: "No Sam's Club · economia estimada R$ X". Os outros ficam em "No <local> (onde você costuma comprar)". A economia é por unidade ou por 1 kg de cada (nunca a quantidade da compra) e as ofertas "prováveis" pedem conferência ("Confira antes de ir"). **Só leitura:** nada é comprado, nada vai para carrinho e não há simulação de checkout. Dono e Fernanda veem igual.
- **Busca geral (SerpApi / Google Shopping) sob demanda, na ficha do produto** (card "Outras lojas da internet"): reaproveita a aba Descobrir do Radar clássico (`rtMontarOfertas`, `js/radar.js`, a mesma da página de produto da Central), com o preço pago para comparar. Fica recolhida; ao abrir, o dono clica em "Buscar ofertas". Cada busca usa o orçamento atômico já existente (048: 200/mês e 20/dia internos, abaixo dos 250/mês gratuitos do SerpApi). "Acompanhar" guarda a oferta como **a conferir** (nada é comprado). A Fernanda vê o aviso de que só o dono faz a busca (a cota é da conta do dono); as ofertas acompanhadas aparecem para ela em "Ofertas nas lojas".
- **Por que não na rotina:** em produtos de supermercado o Google Shopping devolveu ~93% de anúncios de outro produto (9 consultas históricas, 220 candidatos); a descoberta automática (`rotina.ativa`) continua **desligada** e a configuração `radar-descoberta` não foi criada (valem os limites padrão).
- **Mercado Livre:** o coletor (`mercadolivre.ts`) existe, mas a prova de conceito depende do **aplicativo do dono** no portal de desenvolvedores do Mercado Livre, com `RADAR_ML_CLIENT_ID` e `RADAR_ML_CLIENT_SECRET` guardados em Edge Functions → Secrets (nunca no chat nem no repositório). Ajustes mostra "aguardando o aplicativo do dono".
- **Indicadores de Hoje clicáveis** (pedido do dono, 15/12/2026): "Produtos no Radar" abre Produtos sem filtro (`#radar/produtos/todos`), "Pagou mais caro que o normal" e "Perto da recompra" abrem Produtos com o filtro de mesmo nome (`#radar/produtos/caro`, `#radar/produtos/recompra`, lista completa com o detalhe de cada produto), "A conferir" segue em `#radar/produtos/conferir`; os cartões de Hoje mostram 8 e ganham "Ver todos (N)"; seta discreta nos indicadores que abrem lista.
- **Estilo dos cartões da busca dentro do Radar** (pedido do dono, 15/12/2026): o CSS do Radar clássico só valia em `#mercado`; os seletores ganharam o par em `#radar-view` (erro registrado em `erro/css-do-radar-classico-preso-ao-mercado`).
- **Sem migration e sem mudança na função** (a busca usa a ação já publicada). Site `2026-12-15.5`.

## Entrega 4 — fila "Confirmar ofertas" (16/12/2026)

**Por quê:** um dia depois da Entrega 2, a rotina tinha achado 103 ofertas, mas só 1 confirmada; 31 alertas gerados e nenhum push (o push só sai para oferta confirmada, e nenhum produto vindo das notas tem EAN). Confirmar abrindo ficha por ficha era lento demais.

**O que entrega**
- **Rota `#radar/confirmar`** (`rpzConfirmar`): uma oferta por vez, "Seu produto" (nome, medida, quanto pagou, onde e quando) × "Anúncio no <loja>" (título lido do link, preço, comparação com o que pagou, o motivo da sugestão e "Abrir na loja para conferir"), com **É este**, **Não é** e **Pular**. Depois de cada decisão, **Desfazer** devolve os campos de antes (equivalência, origem, data e evidências). Pular vale só nesta visita.
- **Ordem** (`NUCLEO.rdiFilaConfirmar`): primeiro as ofertas disponíveis mais baratas que o último preço pago (maior queda antes), depois os produtos que você mais compra. Entram as ofertas não confirmadas e não recusadas; produtos pausados e fora do Radar ficam fora.
- **Título do anúncio sem banco novo** (`NUCLEO.rdiTituloDoLink`): o último trecho do link da loja, sem o `/p` e sem o código numérico (ex.: "Feijao carioca emporio sao joao pacote 1kg"). Sem acento, porque vem do link.
- **Entrada pela aba Hoje:** aviso "N ofertas para confirmar" com o botão "Confirmar ofertas" (some quando a fila acaba).
- Dono e Fernanda usam igual (Q6). A gravação é a mesma da ficha (`rpzEquivGravar`), e a evidência registra "fila Confirmar ofertas". **Sem migration e sem mudança na função.** Site `2026-12-16.1`.

## Vigia de preços (02/01/2027)

**Pedido do dono:** verificar de tempos em tempos a mudança de preço e avisar, pelo que ele compra e pelas maiores mudanças na base dos mercados, gastando o mínimo de IA. **Resultado: zero IA e zero consulta paga.** Tudo é regra, no banco e na função que já existiam.

**O que lê** (`supabase/functions/radar/varredura.ts`)
- **Confiança (Sorocaba):** o catálogo inteiro, uma vez por dia, por categoria (17 categorias, cerca de 70 páginas de 250 produtos; 13.861 produtos em 02/01/2027).
- **Atacadão e Sam's Club:** as 250 maiores promoções do dia. Baixar tudo custaria centenas de páginas pesadas por dia.
- Nenhuma consulta leva o que a casa compra: a loja vê só alguém folheando categorias. A comparação é feita no nosso lado.

**Como roda:** o cron `radar-varredura` (`*/6 8-9 * * *` UTC, das 5h às 6h54 de Brasília) chama a função com `{tipo:"varredura"}`. Cada chamada faz uma fatia: lê páginas de uma loja por até 90 s, ou compara uma loja já lida. O ponto de parada fica em `radar_varreduras`. Recusa da loja (401, 403, 429, 503 ou robots.txt) para aquela loja no dia, sem contorno; falha passageira tenta de novo até 4 vezes; página que responde sem nenhum produto reconhecido vira `formato_mudou`, e não "li e não havia nada". Produto fora do padrão é descartado antes do banco (`sanear`), e falha de banco conta como falha do dia: um item estranho nunca trava a leitura das outras lojas.

**O que guarda** (migration `124`; só o servidor escreve, dono e casa leem; fora do backup, porque é dado público refeito todo dia)
- `radar_catalogo`: a foto de hoje, com o preço de agora, o "de", o do Clube (só se menor) e o de antes da última mudança.
- `radar_mudancas`: mudanças de 5% e R$ 0,10 ou mais, por 90 dias.
- `radar_varreduras`: quando cada loja foi lida, quanto e por que parou.

**O que compara:** a oferta já ligada a um produto é seguida pelo código da loja. Sem oferta, procura pelas regras da Entrega 2 (EAN confirma; medida e palavras dão "provável"). Produto por kg compara o quilo (preço ÷ peso do anúncio).
**Código de barras pelas notas:** `radar_ean_das_notas` preenche o EAN do produto quando a nota liga um único código válido a um único produto. Antes, nenhum dos 317 produtos tinha EAN, e por isso nenhum aviso saía. Produto sem medida que só dá para achar por esse código (ex.: de farmácia) não entra na busca da rotina no Atacadão e no Sam's Club; só o vigia o compara, aqui dentro.

**O que avisa:** nada novo no horário; tudo entra no resumo das 8h, num push só.
1. O que você compra: baixou ou subiu 10% ou mais (5% no Urgente) e R$ 0,50 ou mais desde a leitura anterior (motivos `caiu` e `subiu`). Vale também para prioridade Baixa; a regra "Baixa só na tela" continua para a comparação com o que você pagou. *Interpretação do agente do pedido de 02/01/2027.*
2. No mercado inteiro: as 3 maiores quedas (20% e R$ 2,00 ou mais) e quantas altas fortes houve.
3. Quantas ofertas esperam conferência. Push com nome de produto continua só para oferta confirmada.
4. Se o Confiança ficar 2 dias sem leitura completa, o resumo diz.

**Tela:** aba **Mudanças** (`#radar/mudancas`): Baixou ou Subiu, por loja; No que você compra, No mercado inteiro e Em promoção agora. Em Hoje, o indicador "Mudou de preço".

**Limites**
- A 1ª leitura é só a base de comparação; mudança aparece a partir da 2ª.
- O preço é o do site. Entrega à parte; a loja física pode ter outro. Estoque do Confiança não é informado.
- O servidor do Confiança recusa o nosso User-Agent comprido; usamos o curto (`RAC-Radar/1.0`), que continua dizendo quem somos. Os termos de uso do site não foram lidos.
- **Estado em 02/01/2027:** no ar (124 e 125 aplicadas, função `radar` v28, site 2027-01-02.6). Primeira leitura no mesmo dia, sem falha: Confiança 67 páginas e 13.861 produtos em cerca de 2 minutos; Atacadão 247 e Sam's Club 250 promoções. Dos 236 produtos comparáveis, 160 foram achados no Confiança (38 confirmados pelo código de barras); 52 produtos ganharam EAN pelas notas.
- Associação "provável" ainda erra em embalagem múltipla (6x85 g × 85 g) e em versão (zero × comum); por isso fica só na tela até alguém confirmar.
- Teto de tempo da função: 150 s por chamada e 2 s de processamento; por isso as fatias e o índice por palavra.

Testes: `tests/radar_vigia.test.mjs`. Agendamento: `supabase/125_radar_vigia_agenda.sql`.
