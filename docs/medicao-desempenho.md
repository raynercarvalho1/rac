# Medição de desempenho no iPhone 16 Pro Max (Fase 1 · O1 da Auditoria de Consolidação)

> **FASE 1 ENCERRADA em 30/11/2026, por decisão expressa do responsável pelo projeto: completa e bem-sucedida.** Os cenários **S1 a S7** foram realizados no iPhone 16 Pro Max; o responsável relata **funcionamento normal, sem problemas percebidos de desempenho, navegação, rolagem ou estabilidade**. O **S8** (Wi-Fi × rede móvel × dados reduzidos × offline) está **dispensado por decisão do responsável**. A validação real foi **predominantemente qualitativa: não há tempos, volumes de transferência nem outras métricas quantitativas medidas no aparelho, e nenhuma foi inventada ou estimada a partir do relato.** Os resultados **simulados** (laboratório) e **calculados** (inventário) foram preservados e continuam identificados como tais. **Nenhuma otimização é consequência automática desta fase.** Este protocolo **não deve ser repetido por rotina**: qualquer investigação futura de desempenho parte de um **problema concreto observado**. As seções 1 a 8 ficam como registro do que foi proposto, não como pendência.

Protocolo para o proprietário medir o RAC no aparelho dele e para o agente analisar. Origem: `docs/planejamento/21-auditoria-de-consolidacao.md` (itens 10 a 13, risco R3). Versão do site medida: **2026-11-29.10**. Aparelho de referência: **iPhone 16 Pro Max (440 × 956 pt, 3x)**.

## 0. Regras desta fase
1. **Não alterar código durante a medição.** A versão do site fica fixa (`2026-11-29.10`); nenhuma mudança é publicada até o fim das medições. As ferramentas deste protocolo ficam em `scripts/` e **não tocam no site**.
2. **Sem otimizações preventivas.** Nada é "arrumado de antemão"; cada otimização só vem depois, justificada pelos números.
3. **Sem serviços ou ferramentas pagas, e nada instalado.** Só o que já existe no iPhone e no Safari do Mac (gratuito), mais os scripts deste repositório.
4. **Não modificar produção.** Medir é só abrir e navegar; nada se grava (não salvar notas, não importar, não "estou de acordo", não apagar).
5. **Evidências separadas por natureza, nunca misturadas numa mesma tabela:**
   - **REAL**: medido no iPhone 16 Pro Max, na rede real, com o site real.
   - **CALCULADO**: derivado dos arquivos do repositório (tamanhos, declarações de dependência). Não é medição de rede.
   - **SIMULADO**: laboratório (Chromium emulando o tamanho do iPhone, com rede e CPU limitadas). Serve para localizar o peso e para comparar antes/depois; **nunca** para dizer "o iPhone abre em X segundos".
6. **Registrar as condições de cada execução** (seção 3). Execução sem ficha não conta.
7. **O HAR bruto de uma sessão logada tem token e dado pessoal e nunca vai para o repositório** (`*.har` está no `.gitignore` e há teste). Só o resumo agregado (`scripts/medicao_har_resumo.mjs`) é guardado.

## 1. O que queremos descobrir (hipóteses da auditoria e fatos novos)
| Id | Hipótese ou fato | Natureza hoje | Como se confirma no aparelho |
|---|---|---|---|
| H1 | O núcleo (`nucleo.js`, ≈ 244 KB gzip) e o `mercado.js` (≈ 62 KB gzip) pesam a maior parte da carga inicial e `mercado.js` vem em **toda** página | CALCULADO | Network: tamanho transferido e ordem de chegada (S1) |
| H2 | **O service worker baixa 72 arquivos (≈ 981 KB gzip) na primeira visita**, em segundo plano, competindo com a carga da página | CALCULADO (SHELL do `sw.js`) e SIMULADO (≈ 0,64 a 0,87 MB em laboratório, parte repetida com o que a página já baixou) | Network, alvo do service worker, ou uso de dados celulares por app (S1) |
| H3 | Abrir o RAC Hoje puxa **módulos além do que ele declara** (laboratório: `inbox`, `sistema`, `esportes`, `mba`, `newsletter`, `saude`, `familia`…; declarados: 9) | SIMULADO | Lista de scripts em S4 |
| H4 | Há 8 hosts externos no carregamento (fontes, ESPN, MLB, Open-Meteo, Google) e 5 famílias de fonte pedidas | CALCULADO | Network, filtro por host (S1, S4) |
| H5 | Abrir pelo ícone com cache (carga quente) é rápido, mas faz dezenas de perguntas ao servidor (uma por arquivo) | SIMULADO | S2 com Wi-Fi e rede móvel |
| H6 | Em rede móvel o RAC Hoje demora bem mais que no Wi-Fi | desconhecido | S1, S2 e S4 nas duas redes (S8) |
| H7 | A rolagem e a navegação são fluidas no aparelho real, mesmo com dados reais (anos de compras) | desconhecido | S5, S6 |
| H8 | O app não recarrega sozinho nem perde a posição ao voltar do segundo plano | desconhecido | S3, S7 |

## 2. Definições (para todos medirem igual)
- **Toque inicial:** o instante em que o dedo toca no ícone do RAC (PWA) ou em "Ir" no endereço (Safari).
- **Tela de entrada visível:** aparece a tela de login (ou, com sessão, a primeira tela do RAC).
- **RAC Hoje pronto:** o primeiro instante em que o cartão azul "Boa tarde/Boa noite, …" **e** o cartão "Itens do dia" estão na tela, sem "carregando".
- **Interativo:** o primeiro toque que responde (toque em "Menu" abre a gaveta em menos de 0,1 s).
- **Carga fria:** nada guardado do site no aparelho (ver S1). **Carga quente:** já visitado, aberto de novo.
- **Mediana:** o valor do meio das repetições (resiste a uma execução ruim). Reportamos sempre mediana, mínimo e máximo.

## 3. Condições de cada execução (preencher a Ficha, uma por execução)
Copie a Ficha abaixo para uma nota do iPhone ou do computador; uma linha por execução. **Todos os campos.**

| Campo | Como obter |
|---|---|
| Execução (ex.: S1-wifi-03) | cenário, rede, número da repetição |
| Data e hora | relógio do aparelho |
| Aparelho e iOS | Ajustes → Geral → Sobre (iPhone 16 Pro Max; versão do iOS) |
| Onde abriu | Safari (aba normal), Safari (aba privada) ou ícone na tela de início (PWA) |
| Versão do site | no RAC: Sistema → "Versão do site"; tem de ser **2026-11-29.10** (se for outra, parar e avisar) |
| Rede | **Wi-Fi** (nome da rede, 2,4 ou 5 GHz, barras) ou **rede móvel** (5G ou LTE, barras) |
| Velocidade no momento | abrir fast.com no Safari e anotar Mbit/s e latência (sem instalar nada), **antes** de medir |
| Modo de dados reduzido / Baixo Consumo | Ajustes → Celular → Opções de dados / Bateria: ligado ou desligado |
| Bateria e temperatura | % e "morno/quente ao toque" |
| Cache | **frio** ou **quente** (seção S1/S2) |
| Sessão | com login feito ou sem |
| Observações | qualquer coisa estranha (tela branca, recarregou, travou) |

Medir com o aparelho parado, na mesma posição, sem outros apps pesados abertos e sem carregador (ou sempre com ele, mas anotar).

## 4. Dois caminhos de medição (escolha o que seu equipamento permite)
**Caminho A: com um Mac (recomendado, dá números reais completos).** Gratuito e sem instalar nada:
1. No iPhone: Ajustes → Safari → Avançado → ligar **Inspetor Web**.
2. No Mac: Safari → Ajustes → Avançado → marcar "Mostrar recursos para desenvolvedores web".
3. Conectar o iPhone ao Mac por cabo; abrir o RAC no iPhone (aba do Safari ou o ícone da tela de início).
4. No Mac: menu **Desenvolver** → nome do iPhone → a página do RAC. Abre o Inspetor Web.
5. Aba **Rede**: desmarcar "Desativar caches" (queremos o comportamento real), manter o registro. Depois de cada execução: ver o resumo no rodapé (requisições, transferido, DOMContentLoaded, Load) e tirar **captura de tela** do inspetor; exportar o **HAR** (Salvar como HAR) e enviar ao agente **no chat** (nunca para o repositório). O agente gera o resumo sem dado pessoal com `scripts/medicao_har_resumo.mjs`.
6. Aba **Cronologias** (opcional, para S6): gravar "Layout e renderização" + "JavaScript e eventos" durante a rolagem; tirar captura do gráfico de quadros por segundo.

**Caminho B: sem Mac (dá tempos percebidos reais, não os bytes).**
1. Gravação de tela do iPhone (Central de Controle → botão de gravar). Uma gravação por cenário, começando **antes** do toque inicial e terminando quando a tela assentar.
2. Enviar o vídeo no chat. O agente mede os tempos **quadro a quadro** (ffmpeg) até "RAC Hoje pronto" e a fluidez da rolagem.
3. Dados celulares gastos: Ajustes → Celular → anotar o consumo de **Safari** (ou do ícone do RAC) **antes e depois** de uma carga fria em rede móvel (resolução de ≈ 0,1 MB; só serve para a ordem de grandeza). No Wi-Fi não há medidor de bytes no iPhone: sem o Caminho A, os bytes no Wi-Fi ficam **CALCULADOS/SIMULADOS**, nunca REAIS.

Se puder, faça o **Caminho A**; se não, o B, e o relatório dirá claramente o que ficou sem medição real.

## 5. Cenários (cada um com a Ficha da seção 3)
Repetições: **S1 = 3** (cada uma exige entrar de novo); **S2 e S4 = 5**; os demais = 3. Intercalar Wi-Fi e rede móvel (ex.: Wi-Fi, móvel, Wi-Fi…), com 2 minutos entre execuções.

**S1 · Carga fria (primeira visita), Wi-Fi e rede móvel.** Em **aba normal do Safari** (não no ícone): Ajustes → Safari → Avançado → Dados de Sites → buscar "raynercarvalho" → Remover (isso apaga o login deste aparelho: será preciso entrar de novo, uma vez por execução). Fechar o Safari. Abrir o endereço do RAC. Medir: toque inicial → tela de entrada visível; depois de entrar (Face ID/senha) → **RAC Hoje pronto** (medir as duas fases separadas). Caminho A: anotar requisições, MB transferidos, Load, e se há tráfego do service worker.

**S2 · Carga quente pelo ícone (PWA).** App já instalado e usado hoje. Fechar o app (arrastar para cima), esperar 10 s, tocar no ícone. Medir: toque inicial → RAC Hoje pronto. Repetir também depois de **5 minutos** e depois de **1 hora** fechado.

**S3 · Voltar do segundo plano.** Com o RAC Hoje aberto, ir para outro app por 30 s, 5 min e 30 min, e voltar. Anotar: voltou na mesma posição? recarregou (a tela pisca ou volta ao topo)? quanto tempo até responder ao toque?

**S4 · Abertura do RAC Hoje e módulos carregados.** A partir de qualquer tela, tocar em "Hoje" na barra inferior; medir até o RAC Hoje pronto. Caminho A: **anotar a lista de arquivos `.js` que chegaram** (Rede → filtro "JS"): é assim que se confirma H3 (módulos além do necessário) e H4 (hosts externos).

**S5 · Navegação entre telas.** Em sequência, tocar: Menu → Agenda, Saúde, Compras (Central de Compras), Timeline, Minha Casa, Hoje. Medir cada uma (do toque até a tela com conteúdo) e anotar se algum módulo novo baixou (Caminho A) e se a barra inferior e o botão "+" ficaram no lugar.

**S6 · Rolagem.** No RAC Hoje, rolar devagar de cima até o fim e voltar; depois rolar rápido (arrastos fortes). Repetir na Central de Compras (dados reais, são os maiores) e na Timeline. Anotar travadas, "pulos", conteúdo que demora a aparecer. Caminho A: captura de quadros por segundo; Caminho B: o vídeo.

**S7 · Estabilidade em uso (10 minutos).** Usar o RAC normalmente por 10 minutos (alternando telas, abrindo a captura "+" sem gravar, voltando). Contar: recarregamentos inesperados, telas brancas, perda de posição, avisos de memória, o app "voltar ao início" sozinho.

**S8 · Rede: Wi-Fi × rede móvel × restrita × offline.** Repetir S2 e S4 em quatro condições: Wi-Fi, rede móvel (5G/LTE), rede móvel com **Modo de dados reduzido** ligado (Ajustes → Celular → Opções de dados) e **modo avião** (offline: o app deve abrir a casca e mostrar o que já estava guardado, sem tela em branco). Voltar tudo ao normal depois.

## 6. Resultados e evidências
- **Nome dos arquivos de evidência:** `AAAA-MM-DD_iphone16pm_<rede>_<cenário>_<nn>.<ext>` (ex.: `2026-12-01_iphone16pm_wifi_S4_03.mov`).
- **Onde ficam:** vídeos, capturas e HAR vão **no chat** com o agente. O repositório recebe apenas **os resumos agregados** em `docs/medicoes/AAAA-MM-DD-<aparelho>/` (nunca `.har`, nunca vídeo com dados pessoais; capturas só depois de conferir que não mostram dado pessoal).
- **Planilha de resultados (modelo).** Uma linha por execução:

| Execução | Natureza | Rede | Cache | Toque→entrada (s) | Entrada→Hoje pronto (s) | Requisições | Transferido (MB) | Módulos .js | Observações |
|---|---|---|---|---|---|---|---|---|---|
| S1-wifi-01 | REAL | Wi-Fi | frio | | | | | | |

- O agente consolida em **mediana, mínimo e máximo** por cenário e rede, separa REAL de SIMULADO e entrega a **linha de base** (seção 9).

## 7. Como o agente vai analisar (sem alterar o site)
- **Resumo do HAR:** `node scripts/medicao_har_resumo.mjs <arquivo.har> resumo.json` (só números: requisições, bytes, tipos, hosts, módulos do site, linha do tempo; sem cabeçalhos, cookies, corpos nem parâmetros).
- **Vídeos:** tempos quadro a quadro com ffmpeg (primeiro quadro com o cartão "Boa …" visível; quadros repetidos na rolagem como indicador de travada).
- **Inventário calculado:** `node scripts/medicao_inventario.mjs` (tamanhos por arquivo, SHELL, dependências declaradas por tela).
- **Laboratório (SIMULAÇÃO):** `bash scripts/nuvem_testes.sh --node scripts/medicao_laboratorio.mjs <saida> <wifi|lte|3g|sem-limite> <cpu> <repetições>` e `node scripts/medicao_relatorio.mjs <pasta>`; usado para **explicar onde está o peso** e para validar uma otimização antes de ir ao aparelho. O laboratório não substitui o aparelho.

## 8. Referências para ler os números (não são metas do projeto)
Valores de referência públicos de experiência móvel (Core Web Vitals): LCP até 2,5 s (bom), INP até 200 ms (bom), CLS até 0,1 (bom). Para decisão, a regra desta fase é outra: **só se otimiza o que os números REAIS mostrarem como gargalo percebido** (por exemplo, "RAC Hoje pronto" acima de ≈ 3 s em rede móvel, abertura quente acima de ≈ 1 s, travada visível na rolagem, recarregamento inesperado) ou transferência inicial desproporcional. O limite exato é uma decisão do proprietário depois de ver a linha de base.

## 9. Linha de base e encerramento (resultado desta fase)
- **SIMULADO (laboratório) · feito em 30/11/2026:** `docs/medicoes/2026-11-30-laboratorio/linha-de-base.md` (tabelas, scripts por tela e gargalos candidatos). Brutos em `laboratorio-*.json` na mesma pasta. **Preservado como simulação; não vale como medição do iPhone.**
- **CALCULADO (inventário):** saída de `node scripts/medicao_inventario.mjs`, resumida na linha de base. **Preservado como cálculo; não é medição de rede.**
- **REAL (iPhone 16 Pro Max): qualitativo.** S1 a S7 executados pelo responsável, com funcionamento normal e **sem problemas percebidos** de desempenho, navegação, rolagem ou estabilidade. **Sem métricas quantitativas reais.** Os "gargalos candidatos" da linha de base simulada (G1 a G7) **ficam como hipóteses registradas, não como defeitos confirmados**: a experiência real relatada não os confirma como problema.
- **S8: dispensado por decisão do responsável.** Não será solicitada nenhuma nova medição, gravação, teste de rede ou validação.

## 11. Encerramento da Fase 1 (30/11/2026)
1. **Situação:** Fase 1 **encerrada**, completa e bem-sucedida, por decisão do responsável.
2. **O que não acontece como consequência:** nenhuma otimização de desempenho, nenhuma mudança de código de produção, nenhuma nova rodada de testes e nenhum início automático da Fase 2.
3. **Regra para o futuro:** só se investiga desempenho a partir de **um problema concreto observado** (por exemplo, uma lentidão, travada ou recarregamento visto no uso). Nesse caso, as ferramentas de `scripts/medicao_*.mjs` e o laboratório estão disponíveis para **localizar a causa**; este protocolo completo **não é repetido** por rotina.
4. **Pendências de desempenho:** nenhuma. G1 a G7 são hipóteses guardadas, sem prioridade.

## 10. Limites conhecidos
- O laboratório usa Chromium (não o WebKit do iPhone), banco simulado com resposta instantânea, servidor local que imita o GitHub Pages sem a latência real do CDN de lá, e as APIs externas não respondem lá. Os números simulados são **relativos**, não absolutos.
- Sem o Caminho A não há bytes REAIS no Wi-Fi.
- Os dados reais (anos de compras, registros) são maiores que os do simulador: telas como a Central de Compras podem custar mais no aparelho do que no laboratório. Por isso S5 e S6 incluem dados reais.
- Safari pode se comportar diferente em aba normal, aba privada e ícone na tela de início (PWA): a ficha registra onde foi medido.
