# Viagens (`#viagens`, dono e casa; 27/12/2026)

Responde duas perguntas de uma viagem com data marcada: **quanto custa a viagem inteira** e **é hora de comprar**. Escopo aprovado pelo dono em 27/12/2026 (três rodadas de Grill Me). Tela em `js/viagens.js`, regras em `nucleo.js` (`vi*`, `VI_*`), servidor em `supabase/functions/viagens/`, banco na `116` (tabelas, avisos, IA) e na `117` (agendamento).

## Como a tela se organiza (redesenho de 29/12/2026, a pedido do dono)
- **Resposta primeiro:** o topo da viagem diz "Vale comprar", "Bom momento para comprar", "Dá para esperar" ou "Vale esperar", com o motivo. Vale o parecer da IA quando ele é do preço atual; senão, a conta fixa `NUCLEO.viConselho`, com a faixa normal que o Google informa para as datas (`viTipico`).
- **Um preço só:** tudo no total do grupo, ida e volta, com taxas. "Por trecho" e "1 adulto" ficam só dentro das contas.
- **Três abas:** Voos (ida, volta e onde comprar), Custo total e Histórico.
- **Todo gráfico diz, em cima, o trecho, o período e para quantas pessoas é o valor.**
- **Formulário:** datas, horários, pessoas, voo direto e companhias num cartão só.
- **Preço-alvo sem adivinhar:** o campo mostra o preço de hoje, o normal e valores prontos para tocar (`NUCLEO.viAlvos`), no formulário e na própria página da viagem.

## O que faz
- **Criar** (formulário ou uma frase lida por IA): até 3 aeroportos de cada lado, ida, volta (ou só ida), adultos, crianças, bebês de colo, malas, preferências e preço-alvo. O ano da rota aparece antes de salvar. Salvar já liga o acompanhamento e busca sozinho a volta e os vendedores do voo mais barato.
- **Voos:** o mais barato de todos e o mais barato "do seu jeito". Horário, escala e companhia são **preferência, não filtro**: a tela sempre diz quanto o seu jeito custa a mais.
- **"Estou comprando bem?"**: faixa do preço de hoje contra os últimos 12 meses da rota: **ótimo** (10% mais baratas), **bom** (25%), **normal** e **caro** (25% mais caras). A aba Histórico abre os 12 meses, por aeroporto e por companhia.
- **Custo da viagem:** passagens + malas despachadas + trajeto Sorocaba ↔ aeroporto (carro próprio, ônibus ou Uber) + carro alugado. Sem preço aparece como **"falta cotar", nunca zero**. Cada linha diz se é confirmado, cotado, informado ou estimado. Um print de cotação pode ser lido por IA; o que ela leu vai para o formulário e só grava no Salvar.
- **Avisos** (dono e Fernanda, cada um silencia os seus): preço-alvo a **qualquer hora**; novo menor preço ou queda de 10% ou mais, só **das 7h em diante** (o que aparece de madrugada espera e é conferido de novo). "Menor preço" é contra o último avisado, então uma queda lenta também avisa; envio que falhou é tentado de novo na rodada seguinte. O texto do aviso não traz datas nem quem viaja, porque aparece na tela bloqueada.
- **Comprar ou esperar:** parecer automático da IA, no máximo um por dia por viagem e só se o preço mudou.
- **Comprei:** guarda o preço pago, encerra as consultas, mostra a economia contra o preço do meio do ano e põe ida e volta na Agenda do dono.
- **Datas vizinhas:** só quando pedido (4 consultas). **Bebê de colo:** avisa se faz 2 anos antes da volta.
- **Fora, por decisão do dono:** calendário de feriados, ir de carro ou ônibus até o destino, compra automática e robô em site que bloqueia robôs.

## De onde vêm os preços
| Histórico | O que é | Limite |
|---|---|---|
| **ANAC** (12 meses) | Microdados públicos das tarifas domésticas vendidas, somando ida e volta do par. `scripts/voos_anac.py` gera `dados/voos/`; o robô `voos-anac.yml` refaz nos dias 5 e 15 | Cerca de 1 mês de atraso; o mês é o da **venda**, não o do voo; por adulto e por trecho, sem taxa de embarque, sem milhas; só voo doméstico |
| **Google Flights** (60 dias) | Série de preço das datas exatas, pela SerpApi | Só existe para 1 adulto e um aeroporto de cada lado: usa o par do voo mais barato, dito na tela |
| **RAC** | Cada consulta feita para o grupo inteiro (`viagens_precos`) | Começa no dia em que a viagem é criada |

**Comparação com o ano:** por dentro, o total do grupo vira "por adulto e por trecho" (`NUCLEO.viTrecho`): tira a taxa de embarque média (`VI_TAXA`) e conta o bebê de colo como 10% da tarifa. É uma aproximação, dita na tela.

**Consultas:** plano grátis da SerpApi, 250 por mês, das quais **30 ficam reservadas para o Radar**. `NUCLEO.viProxima` escolhe no máximo uma por rodada (de hora em hora), espalha pelo dia, faz no máximo 8 automáticas por dia e para na reserva. O dia inteiro (automáticas e pedidos da tela) tem teto de 20. Quem garante é o banco: toda busca passa por `viagens_reservar`, que confere o teto e a reserva e abre a linha de uma vez; o gasto do dia fica em `viagens_uso` e não some quando a viagem é apagada. Sem saber quanto resta, não gasta. Plano pago só se o dono pedir.

## Referências do custo (`VI_REF`, coletadas em 27/12/2026)
Estimativas para não deixar a conta vazia; a tela mostra a data e o botão para trocar pelo valor real.
- Distância Sorocaba → Viracopos 73 km; → Congonhas cerca de 100 km.
- Pedágio ida e volta: Viracopos R$ 48,10 (Indaiatuba R$ 20,30 por sentido, não confirmado se cobra nos dois, mais Castelinho R$ 7,50); Congonhas R$ 31,40 (Castello Branco).
- Estacionamento: diárias publicadas no Parkopedia. Ônibus para Viracopos: VB Transportes, média R$ 36,15 por pessoa e trecho. Para Congonhas não foi encontrada linha direta.
- Uber: Viracopos cerca de R$ 161 por trecho; Congonhas R$ 225 é **conta estimada**, não cotação.
- Combustível: consumo e preço do litro dos abastecimentos do Civic; sem dois tanques cheios com a quilometragem, supõe 12 km/l e diz isso.
- **Sem fonte automática:** mala despachada, aluguel de carro, Uber e ônibus do dia. Os sites bloqueiam robôs ou não têm API aberta: há links para cotar, e o valor entra digitado ou por print.

## IA (tudo por `rac-ia`, teto de US$ 5 por mês do módulo)
`viagens.parecer` (só a rotina do dono), `viagens.cotacao` e `viagens.frase` (dono e casa). A IA não calcula preço: recebe os números prontos, e o parecer com número que não estava nos dados é recusado.

## Banco e segurança (`116`)
`viagens` e `viagens_custos`: dono e casa editam. `viagens_precos` e as colunas do servidor (`menor_visto`, `avisado`, `pendente`, `parecer`, `detalhe`): só o servidor escreve. `viagens_silencio`: cada um a sua. `viagens_uso`: só o servidor. Trava "mfa" em todas; nada sem login. Mudar trajeto, datas ou pessoas zera o acompanhamento (gatilho `viagens_guarda`).
A função `viagens` aceita a rotina (cabeçalho `x-rac-rotina`) ou o login de quem está na tela, e lê a viagem com esse login. A chave da SerpApi é a mesma do Radar, em Edge Functions → Secrets.
Para a SerpApi vão só o trajeto, as datas e quantos adultos, crianças e bebês; nenhum nome, e-mail ou identificador.
**Backup:** viagens, preços e custos entram no arquivo exportado, mas não há restauração automática pela tela (o site não tem permissão de escrever as colunas do servidor).

## Operação
- Publicar: `funcoes-publicar.yml` (escolha `viagens`). Ordem: 116 → função → site → 117.
- Desligar as consultas: `select cron.unschedule('viagens-rotina');`. Pausar uma viagem: botão Pausar.
- Testes: `viagens.test.mjs` (regras), `viagens_servidor.test.mjs` (função, IA e banco), `viagens_tela.test.mjs` (Chromium, 440 × 956).
