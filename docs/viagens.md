# Viagens (`#viagens`, dono e casa; 27/12/2026)

Responde duas perguntas de uma viagem com data marcada: **quanto custa a viagem inteira** e **é hora de comprar**. Escopo aprovado pelo dono em 27/12/2026 (três rodadas de Grill Me). Tela em `js/viagens.js` e `js/viagens-mais.js` (frente a frente, milhas, hotel, calendário e depois da compra), regras em `nucleo.js` (`vi*`, `VI_*`), servidor em `supabase/functions/viagens/`, banco na `116` (tabelas, avisos, IA), na `117` (agendamento), na `118` (ver preços sem criar a viagem), na `119` (calendário, hotel e bilhete) e na `120` (destinos e feriados).

## Como a tela se organiza (redesenho de 29/12/2026, a pedido do dono)
- **Três telas sempre à vista** (30/12/2026, `vjNav`): Acompanhando (com a contagem), Feriados e Nova viagem. A página de uma viagem volta para Acompanhando.
- **Acompanhando** (`#viagens`, `vjAcomp`): todas as viagens com o preço de hoje, o que fazer e o motivo, e o gráfico dos 12 meses da rota (ANAC) com a linha do preço de hoje, quanto costuma custar e o mês mais barato e o mais caro para comprar. O mês é o da compra. O desenho das barras é um só (`vjBarrasAno`), usado aqui e na aba Preços.
- **Uma viagem nunca aparece sem preço à toa:** `vjPrecoDe` usa a leitura mais nova da mesma busca, inclusive a do levantamento de feriados.
- **Resposta primeiro:** o topo da viagem diz "Vale comprar", "Bom momento para comprar", "Dá para esperar" ou "Vale esperar", com o motivo. Vale o parecer da IA quando ele é do preço atual; senão, a conta fixa `NUCLEO.viConselho`, com a faixa normal que o Google informa para as datas (`viTipico`).
- **Um preço só:** tudo no total do grupo, ida e volta, com taxas. "Por trecho" e "1 adulto" ficam só dentro das contas.
- **Companhias lado a lado** (29/12/2026): cada uma com o preço e o total já com as malas e a ida ao aeroporto. Tocar troca a página inteira (voo, tarifas, compra e custo). O alerta continua olhando o menor de todas. Trocar é grátis; buscar volta, tarifas e compra daquele voo gasta até 3 consultas.
- **Quatro abas:** Voo, Custo, Hotel e Preços. Ficam presas no topo ao rolar, com uma faixa de companhia, preço, total e Comprar, que só aparece depois do começo da aba (não cobre título).
- **Todo gráfico diz, em cima, o trecho, o período e para quantas pessoas é o valor.**
- **Formulário:** datas, horários, pessoas, voo direto e companhias num cartão só.
- **Preço-alvo sem adivinhar:** o campo mostra o preço de hoje, o normal e valores prontos para tocar (`NUCLEO.viAlvos`), no formulário e na própria página da viagem.

## Palavras
**Companhia** voa. **Vendedor** cobra: a própria companhia ou uma agência. **Tarifa** é o pacote vendido (Light, Standard…), com regras de mala, troca, reembolso e assento. **Trajeto** é a ida de Sorocaba ao aeroporto (carro, ônibus ou Uber), não o voo.

## O que faz
- **Ver os preços agora:** no formulário, com trajeto e datas, mostra todas as companhias sem criar a viagem. Só no toque, 1 consulta. A mesma busca vale 30 minutos e é aproveitada se a viagem for criada (`118`).
- **Detalhe do voo:** número, avião, duração, espaço entre as poltronas, conexões, a que horas sair de Sorocaba, tarifas com as regras em português. Só o que a fonte informar.
- **Comprar:** o botão principal leva à companhia; as agências ficam embaixo, com a diferença e um aviso. O assento se escolhe no site da companhia: nenhuma fonte grátis permite escolher aqui.
- **Criar** (formulário ou uma frase lida por IA): até 3 aeroportos de cada lado, ida, volta (ou só ida), adultos, crianças, bebês de colo, malas, preferências e preço-alvo. O ano da rota aparece antes de salvar. Salvar já liga o acompanhamento e busca sozinho a volta e os vendedores do voo mais barato.
- **A conta aberta:** o valor grande de cada companhia é só a passagem, com taxas. O total com mala e ida ao aeroporto é tocável e abre cada parcela, com de onde veio e a soma exata (`viPorCia(...).linhas`, `vjComoDeu`), tanto em "Ver os preços agora" quanto na página da viagem.
- **Quando foi cada valor do ano:** o menor diz o mês em que foi comprado, e a tela diz os meses mais barato e mais caro para comprar, com o gráfico mês a mês junto. A ANAC publica o mês da venda, nunca o dia.
- **Voos:** o mais barato de cada companhia e o mais barato "do seu jeito". Horário, escala e companhia são **preferência, não filtro**: a tela sempre diz quanto o seu jeito custa a mais.
- **"Estou comprando bem?"**: faixa do preço de hoje contra os últimos 12 meses da rota: **ótimo** (10% mais baratas), **bom** (25%), **normal** e **caro** (25% mais caras). A aba Preços abre os 12 meses, por aeroporto e por companhia.
- **Custo da viagem:** passagens + malas despachadas + trajeto Sorocaba ↔ aeroporto + carro alugado + hospedagem (sai da conta em "Ficamos na casa de alguém"). Carro, ônibus e Uber aparecem sempre os três, com a conta aberta (litros, cada pedágio, diárias); entra no total o que estiver marcado, e o padrão é o carro. Sem preço aparece como **"falta cotar", nunca zero**. Cada linha diz se é confirmado, cotado, informado ou estimado. Um print de cotação pode ser lido por IA; o que ela leu vai para o formulário e só grava no Salvar.
- **Avisos** (dono e Fernanda, cada um silencia os seus): preço-alvo a **qualquer hora**; novo menor preço ou queda de 10% ou mais, só **das 7h em diante** (o que aparece de madrugada espera e é conferido de novo). "Menor preço" é contra o último avisado, então uma queda lenta também avisa; envio que falhou é tentado de novo na rodada seguinte. O texto do aviso não traz datas nem quem viaja, porque aparece na tela bloqueada.
- **Comprar ou esperar:** parecer automático da IA, no máximo um por dia por viagem e só se o preço mudou.
- **Comprei:** guarda o preço pago, encerra as consultas, mostra a economia contra o preço do meio do ano e põe ida e volta na Agenda do dono.
- **Mala:** o RAC escolhe o mais barato entre pagar por fora e subir para uma tarifa que já inclui (`viMala`). Vale o preço da mala que a fonte der em reais; senão, a referência da companhia. Preço de agência não ganha a mala da tarifa da companhia, e depois da compra trocar de tarifa deixa de ser opção. Companhia sem referência = falta cotar.
- **Frente a frente:** até 3 companhias em colunas, com "menor" em cada linha. Total com mais itens a cotar nunca ganha de total mais completo. Não gasta consulta.
- **Milhas ou dinheiro:** a pessoa digita quantas milhas o programa pede; o RAC diz quanto cada mil milhas está valendo e compara com o preço de comprar milhas hoje (`VI_MILHA`). Diferença de até 5% = tanto faz. A conta guardada vale só para aquela companhia e aquelas datas.
- **Calendário de preços:** o total de cada dia de ida, com a mesma quantidade de noites (ou uma a mais ou a menos), 1 consulta por duração. A leitura guarda a janela (`serie.de`/`ate`): se a ida mudar para fora dela, o RAC pede outra (`viCalCobre`). O "Mudando as datas" do topo só usa leitura de até 48 h. Tocar num dia mostra a diferença; "Usar estas datas" muda a viagem e avisa o que foi cotado para as datas antigas.
- **Hotel:** 1 consulta por busca, com o lugar digitado (cidade, bairro, ponto turístico, endereço ou CEP). "Usar no total" grava a hospedagem como custo cotado.
- **Depois da compra:** código da reserva para copiar, horários de ida e volta (editáveis), check-in com link e aviso quando abre, prazo de 24 horas para desistir sem custo, lista "Antes de sair" e lembrete na véspera. **Bebê de colo:** avisa se faz 2 anos antes da volta.
- **Feriados do ano** (`#viagens/feriados`, `js/viagens-feriados.js`; Grill Me de 29/12/2026, que mudou a decisão anterior de deixar feriados de fora): a casa cadastra só a cidade (até 8, `viagens_destinos`) e o RAC lê a passagem de cada feriado dos próximos 12 meses. Ida na véspera da folga e volta no último dia dela, emendando até 2 dias (`VI_EMENDA`); também mostra o mais barato saindo depois das 17h. Feriado no sábado ou domingo fica de fora, menos Natal e Ano Novo; o que as companhias ainda não vendem (11 meses) entra sozinho quando abrir. Ordem pela passagem; o total com mala e aeroporto abre no toque. O mesmo grupo e as mesmas saídas valem para todos os destinos, senão não dá para comparar. 1 consulta por destino e feriado, 3 por vez com a tela aberta (`tipo: "feriados"`, até 30 consultas no dia) e o resto pela rotina, que fica com metade do dia quando há viagem acompanhada (a outra metade é da viagem, `viFerParte`). O levantamento da tela para antes de comer as consultas das viagens (2 por dia até o mês virar, `viSobra`). Relê a cada 15 dias, ou um pouco mais quando a cota aperta. **Aviso** (tipo `preco`, das 7h em diante, um por rodada) quando baixa 10% ou mais contra a referência guardada em `avisado`, que só baixa quando o aviso sai (`viFerQuedas`); o texto não diz o feriado, porque aparece na tela bloqueada. "Acompanhar este feriado" cria a viagem no toque, com o grupo e as malas do destino, consulta o preço e leva para Acompanhando (30/12/2026: antes só abria o formulário, e a viagem parecia sumir). Já acompanhado, o botão vira "✓ Acompanhando: abrir". Se a gravação falhar, diz ali mesmo, e tocar de novo não duplica (mesmo `id`).
- **Fora, por decisão do dono:** ir de carro ou ônibus até o destino, compra automática e robô em site que bloqueia robôs.

## De onde vêm os preços
| Histórico | O que é | Limite |
|---|---|---|
| **ANAC** (12 meses) | Microdados públicos das tarifas domésticas vendidas, somando ida e volta do par. `scripts/voos_anac.py` gera `dados/voos/`; o robô `voos-anac.yml` refaz nos dias 5 e 15 | Cerca de 1 mês de atraso; o mês é o da **venda**, não o do voo; por adulto e por trecho, sem taxa de embarque, sem milhas; só voo doméstico |
| **Google Flights** (60 dias) | Série de preço das datas exatas, pela SerpApi | Só existe para 1 adulto e um aeroporto de cada lado: usa o par do voo mais barato, dito na tela |
| **RAC** | Cada consulta feita para o grupo inteiro (`viagens_precos`) | Começa no dia em que a viagem é criada |

**Comparação com o ano:** por dentro, o total do grupo vira "por adulto e por trecho" (`NUCLEO.viTrecho`): tira a taxa de embarque média (`VI_TAXA`) e conta o bebê de colo como 10% da tarifa. É uma aproximação, dita na tela.

**Consultas:** plano grátis da SerpApi, 250 por mês, das quais **30 ficam reservadas para o Radar**. `NUCLEO.viProxima` escolhe no máximo uma por rodada (de hora em hora), espalha pelo dia, faz no máximo 8 automáticas por dia e para na reserva. O dia inteiro (automáticas e pedidos da tela) tem teto de 20. Quem garante é o banco: toda busca passa por `viagens_reservar`, que confere o teto e a reserva e abre a linha de uma vez; o gasto do dia fica em `viagens_uso` e não some quando a viagem é apagada. Sem saber quanto resta, não gasta. Plano pago só se o dono pedir.

## Comprar: a ponte `comprar.html`
O link da fonte não é um endereço comum: é um formulário (POST) que o Google recebe e que abre o vendedor com o voo escolhido. A CSP do `index.html` só deixa enviar formulário ao próprio site, e continua assim. Quem envia é `comprar.html` (`js/comprar.js`), página separada, com CSP própria, sem login e sem ler dado guardado; o destino é fixo no HTML; do endereço (depois do `#`, que não vai ao servidor) vêm só o código do voo e o nome da companhia, mostrado apenas se for LATAM, Gol ou Azul.
Os links ficam em `viagens_precos.opcoes.links` da consulta de detalhe e valem um dia na tela; sem link, o botão abre a página inicial da companhia. **Ainda não provado com uma compra real:** se algum vendedor não abrir, o caminho é Atualizar tarifas ou Google Flights.

## Referências do custo (`VI_REF`, coletadas em 29/12/2026)
Estimativas para não deixar a conta vazia; a tela mostra a data e o botão para trocar pelo valor real.

| | Viracopos | Congonhas | Guarulhos |
|---|---|---|---|
| Distância e tempo por trecho | 73 km, 57 min | 100 km, 1h50 | 123 km, 2h |
| Pedágio, ida e volta | R$ 48,10 | R$ 38,90 | R$ 38,90 |
| Ônibus, por pessoa e trecho | R$ 36,15 (VB) | R$ 105,20 (troca em Guarulhos) | R$ 88 (Cometa, direto) |
| Uber, por trecho | R$ 161 (média vista) | R$ 225 (conta) | R$ 276 (conta) |

- **Pedágio:** Castello Branco: Itu 13,20 e Barueri 4,20 na ida; Osasco 4,20, Itapevi 9,80 e Sorocaba/Castelinho 7,50 na volta (guiapedagio.com.br, 26/12/2026). O valor anterior, R$ 31,40, esquecia a Castelinho. Viracopos: Indaiatuba 20,30 por sentido (transitoagora.com.br; não confirmado se cobra nos dois) mais a Castelinho na volta. **Vai mudar:** a Castello passa a pórticos eletrônicos, com cobrança prevista para 30/03/2027 (tarifas de R$ 0,60 a R$ 4,50); revisar `VI_PED_CASTELLO` nessa data.
- **Combustível:** 12 km/l, informado pelo dono em 29/12/2026, e o preço do litro do último abastecimento. Os dois se mudam na tela (`pref.kml`, `pref.litro`).
- **Uber estimado:** R$ 5 mais R$ 2,20 por km.
- **Estacionamento:** diárias dos sites dos estacionamentos; a oficial de Guarulhos segue a tabela por faixa de gru.com.br (01/12/2026 a 30/11/2027), até 6 dias; depois disso não estima.
- **Hora de sair:** 2 horas antes do voo no aeroporto, mais o tempo de estrada e 30 minutos para estacionar.
- **Mala despachada de 23 kg, por trecho, comprada com mais de 48 h (29/12/2026):** Gol R$ 130, LATAM R$ 150 (varia de R$ 100 a R$ 200), Azul R$ 200 (varia de R$ 175 a R$ 220). Fonte: 123milhas; só a faixa da LATAM foi confirmada na página oficial. É estimativa.
- **Milheiro (29/12/2026):** LATAM Pass R$ 24 a 25, Smiles R$ 15 a 16, Azul Fidelidade R$ 13 a 15 (preço de compra de milhas visto em notícias e sites do ramo).
- **Check-in:** abre 48 h antes na Gol e na LATAM e 72 h na Azul; fecha 60, 120 e 90 minutos antes (páginas oficiais). Desistência em 24 h com 7 dias ou mais de antecedência: ANAC, Resolução 400.
- **Sem fonte automática:** aluguel de carro, Uber e ônibus do dia. Os sites bloqueiam robôs ou não têm API aberta: há links para cotar, e o valor entra digitado ou por print.

## IA (tudo por `rac-ia`, teto de US$ 5 por mês do módulo)
`viagens.parecer` (só a rotina do dono), `viagens.cotacao` e `viagens.frase` (dono e casa). A IA não calcula preço: recebe os números prontos, e o parecer com número que não estava nos dados é recusado.

## Banco e segurança (`116`)
`viagens` e `viagens_custos`: dono e casa editam. `viagens_precos` e as colunas do servidor (`menor_visto`, `avisado`, `pendente`, `parecer`, `detalhe`): só o servidor escreve. `viagens_silencio`: cada um a sua. `viagens_uso`: só o servidor. Uma prévia (`tipo = 'previa'`, sem viagem) só o servidor lê; some em 40 dias. Trava "mfa" em todas; nada sem login. `viagens.bilhete` (`119`): código da reserva (`loc`) e itens já feitos (`feito`); o banco recusa qualquer outra chave ou texto livre. O localizador só aparece na tela da casa: **nunca** vai a aviso, IA, fonte externa, cópia de segurança ou arquivo exportado, e a função do servidor lê só os itens feitos (há teste). Gravação pela função `viagens_bilhete`, que muda só um pedaço (dois aparelhos não se sobrescrevem). Mudar trajeto, datas ou pessoas zera o acompanhamento (gatilho `viagens_guarda`).
A função `viagens` aceita a rotina (cabeçalho `x-rac-rotina`) ou o login de quem está na tela, e lê a viagem com esse login. A chave da SerpApi é a mesma do Radar, em Edge Functions → Secrets.
Para a SerpApi vão só o trajeto, as datas e quantos adultos, crianças e bebês; nenhum nome, e-mail ou identificador. Para o hotel vai também o lugar que a pessoa digitou, e a tela diz isso; o RAC só recusa vazio, link e marcação.
**Backup:** viagens, preços e custos entram no arquivo exportado, mas não há restauração automática pela tela (o site não tem permissão de escrever as colunas do servidor).

## Operação
- Fonte do calendário (prova real de 29/12/2026): só responde com UM aeroporto de cada lado, por isso usa o par do voo mais barato; devolve o preço do grupo, até 90 dias por consulta. Hotéis: crianças vão como 8 anos e bebês como 1 (a viagem não guarda idade), dito na tela.
- Os avisos de check-in saem na mesma rotina de hora em hora, das 7h às 22h, e não gastam consulta.
- Publicar: `funcoes-publicar.yml` (escolha `viagens`). Ordem: 116 → função → site → 117; na etapa de 29/12, 118 → função → site; na das sete melhorias, 119 → `viagens` e `rac-ia` → site. A 119 recria a lista de tipos de aviso: se a 116 for reexecutada, rode a 118 e a 119 depois.
- Desligar as consultas: `select cron.unschedule('viagens-rotina');`. Pausar uma viagem: botão Pausar.
- Testes: `viagens.test.mjs` (regras), `viagens_servidor.test.mjs` (função, IA e banco), `viagens_tela.test.mjs` (Chromium, 440 × 956).
