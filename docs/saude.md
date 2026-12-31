# Saúde (`#saude`) · hub de recuperação, sono, treino e condicionamento (DS-4.3)

Guia funcional da Saúde no RAC Modern Workspace. Especificação: [Documento 09](planejamento/09-auditoria-saude-garmin.md) (seções 5 a 13, 16 e 18 e a seção 19, que registra esta entrega).
Só o dono vê a página (a Fernanda não tem a rota; as tabelas têm RLS só do dono). Sem IA, sem chamada paga e sem escrever nas tabelas do relógio.

## Arquitetura

| Peça | Arquivo | Papel |
|---|---|---|
| Fonte única | `js/fonte-saude.js` | Única leitura de `garmin_dia` e `garmin_ativ` para análise: paginação (`dadosPaginar`), classificação `NUCLEO.sauClassificar` (só 01/01/2026 em diante é "meu"), leituras simultâneas iguais compartilham a consulta, estado completa/vazia/parcial/falha, último dia, origem e hora da atualização. `saudeLer()` mantém o contrato de Painel e Resumo |
| Regras puras | `nucleo.js`, prefixo `sau*` | Sinais, qualidade dos dados, indicadores, carga, musculação, VO₂ máx, intensidade, eficiência, S5, S8, S11, preferências. Testadas em `tests/saude_regras.test.mjs` |
| Tela | `js/saude-hub.js` | Abertura, 4 abas e a engrenagem dos Ajustes, filtros, ocultar valores. Usa `js/kit.js` (`rk*`) e `js/graficos.js` (`rs*`); todo gráfico com `racDica` |
| Treino | `js/saude.js` | Página `#saude/treino/ID` (mapa, percurso, séries, gráficos, voltas), sincronização, recuperação do histórico |
| Estilo | `css/rac.css`, seção 6 | Faixa de abas, 5 indicadores, estágios do sono (só tokens de cor) |

Consumidores que passaram à fonte única, sem mudar contrato nem resultado: RAC Hoje (`js/hoje.js`), Sistema (prontidão e busca de treinos), Carreira, Painel e Resumo (via `saudeLer`/`saudeCarregar`). O Monitor do Sistema continua lendo só `atualizado` (mede a integração, não é análise); backup e função guardam tudo, de propósito.

## Rotas

`#saude` (Hoje), `#saude/sono` (Sono e recuperação), `#saude/treinos`, `#saude/evolucao`, `#saude/ajustes` (a engrenagem ⚙ da abertura) e `#saude/treino/ID` (como sempre). As abas usam o 2º trecho da rota do roteador existente. Os endereços antigos continuam abrindo a área que herdou o conteúdo (`SH_ALIAS`): `geral`→Hoje, `recuperacao`→Sono e recuperação, `atividades`→Treinos, `condicionamento` e `tendencias`→Evolução, `inteligencia`→Ajustes.

## As abas (redesenho de 18/12/2026, decisões do dono)

**Estado (19/12/2026): Lote Saúde PRONTO.** Lotes 1 (limpeza e 4 abas), 2 (séries de força, peso digitado, mapa de calor, km das caminhadas) e 3 (IA da Saúde) com implementação, publicação e validação em iPhone real concluídas.

Regras do redesenho: **cada informação aparece uma vez**; **nenhum cartão de alerta** (sinais persistentes, "Atenção neste dia", recomendação do dia, faixas de cobertura e de atraso saíram da tela); os textos fixos de explicação (subtítulo e origem de cada quadro) ficam recolhidos no **ⓘ** do cabeçalho (`shCard`/`shInfo`); o aviso médico fica só no rodapé. As regras dos sinais continuam no núcleo (o RAC Hoje e os widgets ainda as usam), só não aparecem na Saúde.

- **Abertura**: título, data, botão "Atualizar agora", engrenagem ⚙ e **um selo** com a hora do último dado ("Dados de dd/mm, hh:mm"); com mais de 24 h sem sincronizar o selo vira "⚠ Relógio sem sincronizar há X" (`sh-chip-atraso`). A origem dos dados fica no ⓘ.
- **Hoje**: 6 indicadores (Prontidão, Sono, Score do sono, VFC, FC de repouso, Body Battery) com o seu normal, último treino, Esta semana (treinos "x de meta", dias ativos e km de caminhada, `NUCLEO.sauKmCaminhada`), atividade da semana, resumo da semana (IA só no botão) e diário de humor.
- **Sono e recuperação**: indicadores do sono, score do sono, tendências, estágios (estimativa do relógio, não exame), horários e regularidade, meta e déficit, sono × VFC; depois a Prontidão explicada (cálculo do RAC, fórmula inalterada), VFC, FC de repouso, Body Battery, estresse e o glossário.
- **Treinos**: filtros de modalidade e período, mapa geral, lugares, consistência, **histórico com as caminhadas do mesmo dia numa linha só** (`NUCLEO.sauAgruparCaminhadas`; o toque abre a mais longa), carga semanal, musculação e esforço.
- **Evolução**: tendências (8 métricas em 30 dias, 3 meses e 1 ano), 4 semanas × 4 anteriores, minutos de intensidade; VO₂ máx, eficiência aeróbica e idade do condicionamento **só quando há dado** (o fēnix 6S Pro do dono não dá VO₂ em musculação e caminhada).
- **Ajustes** (⚙): metas e preferências, saúde dos dados (cobertura), dados extras do relógio e o histórico anterior à posse.

**Séries de força (Lote 2, parte 2a, 18/12/2026):** tabela `garmin_series` (migration 098, só do dono, com mfa, no backup), uma linha por treino de força com as séries ativas do .FIT (`{ex, cat, reps, kg, seg}`, `supabase/functions/garmin/series.ts`) e a coluna `ajustes` (o que o dono digita por série; a função nunca grava nela). A função `garmin` preenche pelo tipo `series` (site), pelo passo `garmin_series` da rotina diária e da repescagem, e pela chamada à parte `{"tipo":"garmin_series"}` da rotina (recuperação dos treinos antigos, em blocos de até 10, com pausa). Só acrescenta.

**Tela do Lote 2 (parte 2b, 18/12/2026):** em **Treinos**, o cartão **Exercícios de força** (só o dono) lê `garmin_series` uma vez por visita (`saudeSeriesLer`, `SAUDE.series`) e mostra, por exercício escolhido nos chips, sessões, última data, séries, maior peso, o gráfico das 12 últimas sessões (maior peso quando ao menos metade tem peso, senão repetições) e a tendência (`NUCLEO.sauForca`); o mapa geral ganhou o modo **Calor** (`saudeMapaCalor`, `NUCLEO.sauCalorPontos`). Na página de cada treino de força, **Pesos e exercícios** (só o dono) deixa digitar o peso e corrigir o exercício por série (`saudePesosCard` em `saude-hub.js`, que lê por `saudeSerieLer` e grava por `saudeAjusteGravar` de `saude.js`, só a coluna `ajustes`). Em **Evolução**, **Caminhadas: km por semana** (`NUCLEO.sauKmSemanas`, 12 semanas). Validação visual: `scripts/validacao_visual_saude_lote2.mjs`.

**IA da Saúde (Lote 3, 19/12/2026; exceção do dono em `docs/rac-intelligence.md`):** três ações só REAL e só do dono na `rac-ia` (`saude.dia`, `saude.treino`, `saude.pergunta`, modelo Haiku), com teto rígido de **US$ 5/mês** para `saude.*` no banco (`ia_config.limites_modulo_usd.saude`, conferido por `ia_reservar`). O resultado fica na tabela `saude_ia` (migration 099, só do dono, com mfa, no backup só para exportar): o gatilho `saude_ia_conferir` só aceita linha que corresponde a uma chamada concluída da mesma ação e chave em `ia_uso` e recusa alteração; `saude_ia_podar` mantém só as 10 perguntas mais recentes.
- **Resumo da manhã (`saude.dia`):** feito pela função `garmin` na rotina horária `{"tipo":"resumo"}` (job `rac-resumos`, minuto 20), uma vez por dia entre 6h e 12h, assim que o sono da noite chegou (normalmente 6h20, depois da sincronização das 6h; quando o relógio manda o sono depois das 6h, a repescagem das 8h15 e 10h15 busca os dias de novo enquanto o sono de hoje faltar); a linha curta entra na notificação da manhã ("🧠 …", seção `saudeia` da Central de Notificações). Fatos montados por `fatosDia` em `supabase/functions/garmin/saude_ia.ts` (sono, VFC, FC de repouso, Body Battery, passos, treinos dos 7 dias). No site: cartão **Resumo da manhã** na aba Hoje.
- **Análise do treino (`saude.treino`):** a mesma rotina analisa os treinos de força dos últimos 3 dias que ainda não têm análise (no máximo 2 por rodada e 4 por dia), com as séries efetivas (o que o dono digitou vale sobre o relógio) e as 2 sessões anteriores de cada exercício (`fatosTreino`). No site: cartão **Análise do treino** na página do treino, acima de Pesos e exercícios.
- **Pergunte à IA (`saude.pergunta`):** no clique, na aba Hoje; fatos agregados pelo site (`NUCLEO.sauFatosPergunta`: 7 dias, médias de 30 e 90 dias, treinos, caminhadas e exercícios de força), sem repetir depois de erro. Só resposta REAL é guardada; as 10 últimas aparecem no cartão.
- Toda resposta só pode citar números que estão nos fatos (validação em `acoes.ts`). A pergunta traz à parte `geral`, a informação que não vem do relógio (o que é a medida, faixa de referência, sintoma, exame, remédio), que a tela mostra como "Informação geral". A IA explica com a incerteza dita, sem fechar diagnóstico nem decidir remédio, e indica profissional quando o caso pede (`SAUDE_POSTURA`). O aviso médico fixo é um só, no fim da página. Uma chamada por chave (`saude-dia-AAAA-MM-DD`, `saude-treino-<id>`): a rotina confere `ia_uso` antes e nunca repete depois de erro. Validação visual: `scripts/validacao_visual_saude_lote3.mjs`.

## Regras dos sinais (todas em `nucleo.js`)

Cada sinal diz: observação, comparação com o seu normal, janela e amostra, **hipótese** (rotulada) e orientação leve. Nunca diagnostica. Limite fixo: "O relógio não substitui avaliação médica…".

| Sinal | Dispara quando | Cobertura exigida |
|---|---|---|
| S1 VFC | ≥3 das últimas 5 noites abaixo da faixa da Garmin; ou média de 7 dias < mediana (60 dias) − desvio robusto (mín. 3 ms) com ≥3 dessas noites abaixo do limite | ≥4 de 5 noites; ≥14 de base |
| S2 FC de repouso | ≥5 bpm acima da mediana de 30 dias em ≥3 dos últimos 5 dias | ≥4 de 5; ≥14 de base |
| S3 Estresse | média de 7 dias ≥ mediana (60 dias) + 10 e ≥5 de 7 dias elevados | ≥5 de 7; ≥14 de base |
| S4 Sono | <6 h em ≥3 das últimas 5 noites; ou horário de dormir com desvio >60 min em 14 noites (≥8 horários) **e** média de 7 dias abaixo da meta (7 h, editável) | ≥4 de 5 |
| S12 Dados | último dado/atualização >24 h suprime **todos** os sinais; cobertura <70% em 14 dias é avisada e suprime o sinal da medida | — |

**Histerese**: o sinal liga no primeiro dia do critério e só desliga depois de 2 dias normais seguidos (dia sem dado não conta como normal). O histórico guarda cada episódio.

Análises: **S5** sono × VFC (8 semanas, ≥8 pares, |r| ≥ 0,4; sempre associação); **S6** carga semanal na escala da Garmin (nunca preenchida com minutos; ≥3 treinos com carga nas 4 semanas de referência; persistente = 2 semanas completas ≥1,3× ou ≤0,7× a média; pico isolado ≥1,5× não vira sinal); **S8** dias até a VFC voltar à mediana depois de treino forte (percentil 60 da carga diária, ≥5 treinos analisados); **S9** intervalo entre sessões de musculação (sem grupo muscular); **S10** mediana móvel de 4 semanas do VO₂ máx, tendência só com ≥1 ponto em duas janelas; **S11** 4 semanas × 4 anteriores com limiar por medida, tendência só se repetir numa janela deslocada 2 semanas.

## Preferências e privacidade

Guardadas em `PESSOAL.saudePrefs` (mecanismo `pessoalGravar` já existente; sem tabela, migration ou SQL): meta de sono (7 h), meta de treinos (3 por semana; **caminhada não conta** para a meta, na Visão geral e na aba Atividades, e continua na lista e no histórico; `NUCLEO.sauContaTreino`), **ocultar valores** (máscara de apresentação: valores, dicas dos gráficos e detalhes dos sinais; dados e contas não mudam) e **esconder o local** (telas e busca global). Local, coordenadas e rotas nunca entram em sinais, textos de análise, testes, logs ou notificações.

## Fora do escopo desta entrega

Mapas e trajetos históricos (S7 do roadmap), IA de Saúde (S8), coleta extra da Garmin (S6 do roadmap), qualquer alteração em `supabase/functions/garmin`, SQL, secrets, cron ou workflows, e a recuperação do histórico anterior a 01/11/2025 (opcional, adiada pelo dono).

## Dados extras do relógio (Lote 2, corrigido em 23/11/2026)
A função `garmin` tem o tipo `extras` (`supabase/functions/garmin/extras.ts` + `sincExtras` em `index.ts`), com os **endpoints oficiais da Personal API** (conferidos no cliente Python publicado pela Garmin, `github.com/garmin/connect-personal-api-python`):

| Dado | Endpoint | Consulta |
|---|---|---|
| Batimentos | `GET /wellness-service/wellness/dailyHeartRate?date=` | por data |
| SpO₂ | `GET /wellness-service/wellness/daily/spo2acclimation/{data}` | por data |
| Estresse | `GET /usersummary-service/stats/stress/daily/{ini}/{fim}` | por intervalo |
| Body Battery | `GET /wellness-service/wellness/bodyBattery/reports/daily?startDate=&endDate=` | por intervalo |
| Peso | `GET /weight-service/weight/range/{ini}/{fim}?includeAll=true` | por intervalo |
| VO₂ máx | `GET /metrics-service/metrics/maxmet/daily/{ini}/{fim}` | só sondagem (formato não confirmado; não grava) |

- **Intervalos:** uma consulta por janela de até 28 dias (hipótese conservadora, o mesmo limite dos resumos diários), nunca uma por dia. Por data: 7 em paralelo.
- **Fora da Personal API:** Training Status e Training Readiness (e o tempo de recuperação deles) **não têm endpoint documentado**: não são chamados nem gravados; a sondagem os lista em `fora_da_api_pessoal`. Respiração segue vindo dos resumos diário e de sono já coletados.
- **Gravação:** só `garmin_dia.dados.extras` (chaves `fc`, `spo2`, `estresse`, `bb`, `peso`), acrescentando; nunca apaga nem troca; nunca grava resposta vazia; só atualiza dias que já têm linha. Cada consulta é isolada; HTTP 204 e corpo vazio = "sem dado", diferente de "erro NNN" e de "falha de rede".
- **Formato das respostas:** o cliente da Garmin devolve o JSON bruto e não o descreve; os leitores aceitam os nomes conhecidos e não inventam número. **A sondagem (Inteligência → Dados extras do relógio → Testar) devolve só a estrutura (nomes e tipos, sem valores)**, inclusive dos três conjuntos já coletados (resumo diário, sono, VFC), para ajustar os leitores e achar campos úteis antes de ampliar o que se grava.
- A função precisa ser **republicada** depois de cada mudança aqui. Testes: `tests/garmin_extras.test.mjs`.

## Mapa geral dos percursos (Lote 3, 23/11/2026)
Saúde → Atividades → **Mapa geral dos percursos** (só o dono; desligado quando "esconder o local" está ativo nos Ajustes). Mostra num só mapa (Leaflet/OpenStreetMap) as rotas dos treinos do filtro de modalidade e período da aba, em linhas finas e translúcidas (onde mais se anda fica mais forte), com o ponto de partida de cada treino.
- **Dados:** tabela nova `garmin_rotas` (migration `supabase/065_garmin_rotas.sql`, aditiva, RLS só do dono + trava "mfa", sem anon, no backup): uma linha por treino com até 150 pontos `[lat, lon]` (5 casas, cerca de 1 m). Treino sem GPS grava `pontos = []`.
- **Quem grava:** a função `garmin`, tipo `rotas` (`sincRotas`, `rotas.ts`): baixa o .FIT dos treinos que ainda não têm linha, em blocos de até 10, e a rotina diária busca os novos. O site só **lê** a tabela. O botão "Buscar rotas dos treinos" recupera os treinos antigos (uma vez só).
- **Ordem de publicação:** SQL 065 → função `garmin` → site. A função antiga é denunciada pela resposta sem `restantes`.
- Testes: `tests/garmin_rotas.test.mjs`.

## Publicar a função garmin sem colar arquivos (workflow manual)
`.github/workflows/garmin-publicar.yml` (manual, só main, Environment `supabase-producao` com o segredo `SUPABASE_ACCESS_TOKEN`). Passos únicos do dono: (1) criar um token de acesso pessoal no Supabase; (2) no GitHub, criar o Environment `supabase-producao`, aceitando só a `main`, e guardar o token como segredo; (3) em Actions → "Publicar a função garmin" → Run workflow, informando a versão exata da CLI. **Não foi testado em produção.**

## Recomendação do dia (Lote 4, 23/11/2026)
Saúde → Visão geral (cartão **Recomendação do dia**, logo abaixo dos indicadores) e RAC Hoje (linha "Hoje: …" no cartão Saúde e treino). Regra pura do RAC em `NUCLEO.sauRecomendacao` (`nucleo.js`), **sem IA, sem custo e sem chamada nova ao relógio**: usa os mesmos `garmin_dia` e `garmin_ativ` já lidos.
- **Base:** a prontidão do RAC (VFC, FC de repouso, sono e Body Battery contra o seu normal de 60 dias): ≥ 70 forte, 45 a 69 leve, < 45 descanso.
- **Ajustes, só para baixo (nunca eleva):** carga dos 3 últimos dias ≥ 1,5× a sua média de 28 dias (mín. 4 dias com carga); treino forte ontem (carga no quintil superior dos últimos 120 dias, mín. 8 dias); 4 ou mais dias seguidos de treino; 2 ou mais alertas da prontidão. **Caminhada não conta como treino** em nenhum desses cálculos.
- **Sem dados:** sem prontidão (falta sono/VFC/base de 10 dias) ou último dia do relógio com mais de 1 dia de atraso, mostra "Sem dados para recomendar" e o motivo.
- Cada motivo traz o número que o gerou. É uma regra de apoio do RAC. Com "ocultar valores" nos Ajustes, o cartão mostra só a decisão.
- **O que a Personal API não dá:** Training Status/Readiness e tempo de recuperação da Garmin não existem nela; por isso a recomendação usa a carga das atividades já guardadas. Quando houver mais dados (extras, peso, Body Battery detalhado), a regra pode refiná-los em lote próprio.
- Testes: `tests/saude_recomendacao.test.mjs`.

## Limite de pedidos da Garmin e formato real das respostas (23/11/2026)
- **HTTP 429:** a recuperação das rotas parou em 168 de 987 treinos porque a Garmin limita pedidos seguidos (também recusou o token). Agora a função baixa em blocos de 4 treinos, com pausa de 0,9 s entre os downloads, e **para sem erro** ao receber 429 (`limitado: true`); os extras fazem 4 consultas por data por vez, com pausa, e também avisam `limitado`. O site espera entre as rodadas (2,5 s nas rotas, 1,5 s nos extras) e, no 429, mostra "A Garmin pediu uma pausa" (o que já foi buscado fica guardado): é só tocar de novo depois de alguns minutos, que continua de onde parou.
- **Formato confirmado pela sondagem real:** estresse (`calendarDate` + `values` com durações e nível), batimentos (`heartRateValues` com ~560 pares), SpO₂ (`averageSpO2`, `lowestSpO2`, `avgSleepSpO2`, médias por hora), Body Battery (`date`, `charged`, `drained`, `bodyBatteryValuesArray`), peso (`dailyWeightSummaries`, vazio na conta: sem balança) e VO₂ máx (vazio nesses dias). Os horários de início vêm como **texto** ("2026-11-22T03:00:00.0", sem fuso); `extras.ts` aceita texto e número (`tms`).
- **Campos que a sondagem mostrou nos conjuntos já coletados e que o RAC ainda não guarda** (candidatos, sem decisão): hidratação (`hydration`), proporções e durações do estresse, `bodyBattery.latestValue`, qualificadores dos escores de sono (profundo, REM, leve, agitação, estresse, despertares), cochilo (`napTimeSeconds`), FC média no sono (`averageSpO2HRSleep`), faixas da VFC (`baseline`) e a frase de feedback da Garmin.

## Lugares: compras e passeios no mapa (Lote 5, 23/11/2026)
Saúde → Atividades → cartão **Lugares: compras e passeios** (só o dono; desligado com "esconder o local"). Botão "Mostrar lugares" lê as compras do Mercado (`compras`: data, mercado, número, valor) e as rotas (`garmin_rotas`) e desenha o mapa (Leaflet/OpenStreetMap).
- **Mercados:** lista por mercado (compras, total gasto, local). O local é **marcação do dono** (botão "Marcar no mapa": toque no mapa; "Trocar no mapa"; "Remover") guardada em `PESSOAL.saudeLugares.mercados[nome] = {lat, lon}` (tabela `pessoal`, só do dono, entra no backup; **nenhuma tabela nova**). Sem marcação, o RAC **sugere** pelo GPS dos treinos: o ponto de partida ou chegada de um treino que se repete em 2 ou mais dias de compra daquele mercado e quase só aparece nesses dias (`lift` ≥ 0,5; a casa, que aparece em todo dia, nunca vira sugestão); confiança "alta" com 3+ dias e lift ≥ 0,6, senão "média". **A sugestão nunca grava sozinha:** só o botão "Confirmar aqui" grava.
- **Passeios:** treinos com nome de local do relógio (`dados.local`), agrupados por nome (contagem e posição da partida do treino mais recente com GPS).
- **Busca por CEP ou endereço (24/11/2026, pedido do dono; substitui o "sem serviço externo" do Lote 5):** ao tocar em "Marcar no mapa" ou "Trocar no mapa" aparece um campo para digitar o **CEP** (consultado no ViaCEP, `viacep.com.br`) ou o **endereço** (consultado no Nominatim do OpenStreetMap, só no Brasil). O mapa vai para o ponto achado, com um marcador verde; você confere, toca no mapa para ajustar e usa "Usar este ponto" para gravar. **Só o texto digitado sai do RAC**, e só quando você toca em "Buscar" (nunca sozinho nem a cada letra); nenhum nome de mercado, compra, treino ou coordenada sua vai junto. Sem resultado, avisa e você marca no mapa como antes.
- **O RAC acha o endereço sozinho (24/11/2026, pedido do dono: "você marca no mapa e eu só confirmo"):** as notas não guardam o endereço como texto, mas os mercados têm CNPJ (7 de 9) e cidade no nome. Ao tocar em "Mostrar lugares", para cada mercado **sem local**, o RAC consulta o **cadastro público do CNPJ** (BrasilAPI, `brasilapi.com.br`: rua, número, bairro, cidade, UF), localiza o endereço no Nominatim e mostra o ponto como **sugestão** ("endereço do cadastro do CNPJ: …", confiança alta). Sem CNPJ, ou se o cadastro falhar, usa **nome + cidade/UF** do nome do mercado ("Nome (Sorocaba/SP)"), marcado como menos certo. Prioridade da sugestão: endereço do CNPJ, depois o GPS dos treinos, depois o nome. **Uma vez por mercado:** o resultado (ou a falha) fica em `PESSOAL.saudeLugares.enderecos` e não é pedido de novo; 1 consulta a cada 1,2 s (política do Nominatim). **Nunca grava o local sozinho:** só "Confirmar aqui" grava em `mercados`. Só o CNPJ (dado público da empresa) ou o nome do mercado sai do navegador; nenhuma compra, treino ou coordenada sua. As sugestões dependem de as rotas dos treinos já estarem buscadas ("Buscar rotas dos treinos").
- Regras puras em `nucleo.js` (`lugNotas`, `lugMercados`, `lugPontosDia`, `lugSugerir`, `lugPasseios`, `lugValida`). Testes: `tests/lugares.test.mjs`.

### O Mapa próprio (Lote 6 do novo RAC, 28/11/2026)
Os lugares ganharam módulo próprio, o **Mapa** (`#mapa`; `docs/rac-mapa.md`). O cartão acima e o "Mapa geral dos percursos" **continuam como são** (mesma regra, mesmos botões, mesma gravação em `PESSOAL.saudeLugares`); só ganharam o botão **Abrir no Mapa**. As 6 marcações existentes foram copiadas para a tabela `lugares` (migration 073, `origem_ref 'saudeLugares:mercados:…'`) sem apagar nada daqui. Marcações novas feitas neste cartão entram no Mapa pelo botão Importar; o Mapa é o caminho para criar, editar e remover lugares em geral.

## Resumo da semana com IA no clique (Lote 6, 23/11/2026)
Saúde → Visão geral → cartão **Resumo da semana** (logo abaixo da Recomendação do dia).
- **Texto por regras, sempre, sem custo:** `NUCLEO.sauResumoSemana` compara os 7 últimos dias com os 7 anteriores (sono, VFC, FC de repouso, passos, treinos sem caminhada, carga, minutos, prontidão de hoje). Com menos de 4 dias de dado, pede para sincronizar o relógio.
- **Resumo com IA só a pedido do dono:** botão "✨ Resumir com IA" (com confirmação: chamada paga ao Claude Haiku, uns centavos, dentro do limite mensal que já existe; **nenhum teto foi alterado**). Uma chamada por clique, nunca repetida sozinha, pela `rac-ia` (ação `saude.resumo`, Haiku 5.5, só dono, **só REAL**: em DEMO a função responde `sem_real`). O servidor recebe **só agregados numéricos** (`fatos`: médias, contagens, carga; nenhum local, nome, foto ou valor bruto). A resposta só vale se **todo número do texto estiver nos fatos** (ou for contagem de até 7 dias), sem links, com resumo, destaques e próximo passo; senão a IA é recusada e nada é mostrado.
- **A IA nunca grava:** o texto aparece e só o botão "Guardar este resumo" o salva (`PESSOAL.saudeResumos`, por semana, só do dono, 8 semanas). "Gerar de novo" faz outra chamada paga, com nova confirmação. O consumo aparece em Custos de IA (módulo `saude`).
- **Produção:** a ação precisa estar liberada no banco (**migration 066**, no molde da 028: acrescenta `saude.resumo` a `acoes_reais`, nunca à casa) e a **`rac-ia` republicada**; sem isso o botão avisa e nada é cobrado. Ordem: SQL → função → site.
- Testes: `tests/saude_resumo.test.mjs`.

## Score do sono (24/11/2026)
A nota de 0 a 100 que o relógio dá a cada noite (`garmin_dia.dados.sono.nota`, com o rótulo `qualidade` da Garmin) ganhou lugar de destaque:
- **Visão geral:** indicador "Score do sono" ao lado do Sono, com a nota, a comparação com o seu normal de 60 dias e o dia.
- **Aba Sono:** cartão **Score do sono** (última noite com o rótulo: excelente, bom, regular ou ruim; média de 7 e de 30 noites; melhor e pior das 14 últimas; escores por fase quando já buscados) e o gráfico "Score do sono: tendência" (30 noites). Faixas da Garmin: excelente a partir de 90, bom de 80 a 89, regular de 60 a 79, ruim abaixo de 60.
- **Escores por fase** (duração, sono profundo, REM, sono leve, despertares, agitação e estresse: excelente/bom/regular/ruim) vêm de `dados.extras.sono`, gravados pela função `garmin` (`lerSonoIntervalo`, o mesmo endpoint de sono já coletado, **uma consulta por janela de 28 dias**, sem chamada nova por dia). Aparecem para os dias já completados em Inteligência → Dados extras do relógio → "Completar", e a rotina diária os grava dos dias novos. **Exige republicar a função `garmin`.**
- Regra pura `NUCLEO.sauScoreSono`; só lê, sem IA e sem custo; sem nota o RAC não inventa. Com "ocultar valores" nos Ajustes, os detalhes ficam ocultos. Testes: `tests/saude_score_sono.test.mjs`.

## Minha Casa (Lote 2 do novo RAC, 27/11/2026)
Três widgets resumidos da Saúde (`saude.indicadores`, `saude.atividades`, `saude.evolucao`) leem pela fonte da Saúde, só do dono e **nunca em espaço compartilhado** (o motor recusa antes de consultar); respeitam "Ocultar valores" dos Ajustes e não inventam números (dia sem registro fica em branco; menos de 4 dias na semana, sem médias). A Saúde segue dona de todas as funções.
