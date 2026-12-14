# Veículos: abastecimentos, consumo e custos

Os veículos (hoje Civic e Moto) são entradas da lista `FAM` em `js/fonte-familia.js`; as telas, o "+" e o resumo leem a lista de lá
(veículo novo = uma linha em `FAM`). O C3 saiu da frota em 14/12/2026 (não tinha nenhum registro nem arquivo no banco). Placa, ano e cor
ficam num registro com `dados.ficha`, na conta, e nunca no código (o repositório é público).

## Onde ficam os dados

Não há tabela nova. Cada abastecimento é uma linha da tabela `registros` (004), com `tipo = "abastecimento"` e os detalhes na coluna
JSON `dados` (005). O RLS, o backup (`NUCLEO.SEG_TABELAS`) e a trava "mfa" (022) dessa tabela já valiam antes.

| Campo | Onde | Observação |
|---|---|---|
| identificador | `id` | gerado na tela, uma vez por formulário (ver Duplicidade) |
| veículo | `quem` | uma chave de `FAM` com `veic` (`civic`, `moto`) |
| data | `data` | data do abastecimento |
| hora | `dados.hora` | opcional, `HH:MM` |
| hodômetro | `dados.km` | opcional; inteiro, o ODO (nunca o Trip); nunca inventado |
| combustível | `dados.combustivel` | gasolina comum, gasolina aditivada, etanol ou diesel (os antigos podem ter só "gasolina") |
| litros | `dados.litros` | |
| preço por litro | `dados.precoLitro` | só quando anotado (o da bomba); a conta total ÷ litros é mostrada e nunca gravada |
| total | `dados.custo` | é este valor que entra nos gastos, uma vez |
| posto | `valor` | texto livre |
| pagamento | `dados.pagamento` | texto livre (ex.: "Crédito Mastercard"); nunca o número do cartão |
| tanque | `dados.tanque` | `cheio` ou `parcial`; ausente = **não informado** |
| origem | `dados.origem` | `manual`, `ia` (RAC Intelligence) ou `claude` (resposta colada, só em registros antigos) |
| luzes do painel | `dados.alertas` | só quando a leitura por IA as viu |
| fotos | `arquivos` | cofre privado `familia` |
| criação | `criado_em` | nunca muda |
| edição | `dados.atualizadoEm` e `dados.versoes` | a cada edição, os valores anteriores vão para `versoes` (até 10) |
| observações | `detalhes` | |

## A tela (Design System, 14/12/2026)

No topo do veículo, o cartão **Combustível** (`veicTopo`): gasto do mês com a comparação com o mês anterior (`rkDelta`), último
abastecimento, consumo médio (só com base válida, com "base: N trechos"), preço médio dos 12 meses e o **gráfico do gasto dos últimos
12 meses** (`rsColunas`, valor e rótulo em cada barra, dica com litros e quantidade). As contas são `NUCLEO.abTopo`. Depois vêm
"Como está" (manutenção, seguro, km) e o histórico **Abastecimentos**, agrupado por mês.

O botão principal do cabeçalho é **⛽ Abastecer**; **Atualizar km** continua como botão secundário. O "+" tem o atalho
**⛽ Abastecimento** para o dono e para a Fernanda (`#veiculos/abastecer`: abre o último veículo usado com o formulário aberto).

## O fluxo (⛽ Abastecer)

1. **Obrigatórios:** veículo (botões, vem o da tela), data (vem hoje), combustível (vem o último usado no veículo; sem histórico, é
   para escolher), litros e total pago. Tudo editável.
2. **Opcionais à vista:** quilometragem ("total do painel, não o Trip; dá para informar depois"), **Completei o tanque** (desligado =
   não informado) e **Fotos** (um campo só, várias fotos: painel, bomba, cupom; ficam como comprovante).
3. **Mais detalhes** (recolhido): hora, posto, forma de pagamento, preço por litro da bomba e observações.
4. O **preço por litro** aparece como conta (total ÷ litros) quando não é anotado, e não é gravado.
5. **Salvar** fica desligado até os obrigatórios estarem válidos, e a linha acima dele diz o que falta. Só o Salvar grava.

Data e hora usam a regra do Design System para o iPhone (`.rac-campo-entrada[type=date|time]` sem a aparência nativa): com ela, o
campo obedece à coluna em vez de invadir o vizinho (versão 2026-12-14.2, achado no teste do dono).

**Validação** (`NUCLEO.abConferir`): litros e total maiores que zero; combustível escolhido (lançamento novo); data não futura; com
preço anotado, litros × preço igual ao total, com tolerância de R$ 0,10 ou 1%. Avisos que não bloqueiam: sem km (entra nos gastos,
não no consumo), km menor que a anotada antes ou maior que a anotada depois (`NUCLEO.abKmVizinhos`), salto de mais de 5.000 km. Na
edição de um registro antigo, só é exigido o que ele já tinha. Litros e preço aceitam 3 casas (4,581 l).

**Leitura com IA (opcional):** o botão **✨ Ler as fotos com IA** só aparece quando a leitura é real para quem está usando: a tela lê
`ia_config` e aplica a mesma regra do servidor (`NUCLEO.iaAcaoReal`): modo REAL, ação em `acoes_reais` e, para a casa, em
`acoes_casa` e `acoes_reais_casa` (migration 092). Sem leitura real, não há botão nem texto de demonstração. A leitura (ação
`abastecimento.interpretar`, só as fotos, sem campo de texto) **só preenche os campos vazios**; o que diverge do digitado aparece com
**Usar os valores da foto**; se o veículo parecer outro, pergunta "A foto parece ser do X. Trocar?". Preço e total que a foto não
mostra não são calculados no campo. Falha da IA não bloqueia: "nada foi alterado, preencha à mão". A IA nunca grava. O caminho
antigo de colar a resposta do Claude saiu.

## Histórico

Cada linha mostra data, hora e km; litros, preço (anotado ou calculado), combustível, posto e pagamento; o consumo do trecho (ou
"Referência para o próximo tanque cheio", ou o motivo de ficar fora); o total e o selo do tanque. Sem km: a marcação discreta
**sem km** e o botão **Informar km** (só a km, conferida com as vizinhas: fora da ordem pede um segundo toque; grava com versão).
Tocar na linha abre a edição, que tem **Apagar** (dois toques; as fotos saem do cofre junto). Não mostra quem lançou.

## Duplicidade

- **Toque duplo:** o botão trava na hora do primeiro toque (`salvando`) e fica desabilitado.
- **Nova tentativa depois de falha de rede:** o insert leva o `id` gerado na tela; se o banco disser que o id já existe (23505),
  é a mesma gravação, e nada é gravado de novo.
- **Mesmo abastecimento lançado de novo** (`NUCLEO.abDuplicado`, consulta ao banco antes de gravar, mesmo veículo e data):
  mesma km = é o mesmo, **não grava**; só o mesmo total e litros = **pergunta**, com **Salvar mesmo assim**.
- **Painel:** cada abastecimento entra uma vez nos gastos (`NUCLEO.pnDespesas`); registro com `dados.compra` (veio de uma nota do
  Mercado) não conta de novo.
- **Sem internet:** o Salvar avisa e não tenta gravar; os dados continuam na tela e no rascunho do aparelho (sem fila offline).

## Cálculos (`nucleo.js`, testados em `tests/veiculos.test.mjs`)

- **Consumo (método do tanque cheio):** entre dois abastecimentos de tanque cheio **com km** do mesmo veículo (as âncoras), km
  rodados ÷ litros colocados depois do primeiro (os do meio e o segundo cheio). A primeira âncora é só referência.
- **Menos restritivo (14/12/2026):** um cheio sem km vira abastecimento do meio (não quebra o trecho); um abastecimento do meio só
  precisa dos litros (sem marcação de tanque, conta como parcial).
- **Trecho descartado (nunca estimado):** a km não aumentou; km de um abastecimento do meio fora de ordem; faltam os litros de algum
  abastecimento; ou consumo fora de 3 a 70 km/l. O motivo aparece na linha do histórico.
- **Média do período:** ponderada = soma dos km ÷ soma dos litros dos trechos válidos; a simples aparece separada, com o nome.
- **Custo de combustível por km:** total pago nos trechos válidos ÷ km desses trechos (trecho com algum total faltando sai do custo).
- **Preço por litro:** ponderado = total pago ÷ litros (só registros com os dois); simples = média dos preços (anotados ou calculados).
- **Topo** (`NUCLEO.abTopo`): gasto e litros do mês, do mês anterior e a variação; os 12 meses; o último abastecimento; o consumo.
- **Por período:** só entram trechos inteiros dentro do período.
- Consumo e custo por km são sempre **por veículo** (moto e carro não se misturam).

## Registros antigos

Ficam como estão. Sem tanque, contam como abastecimento do meio; sem km, entram nos gastos e ficam fora do consumo até a km ser
informada (Informar km). Nada é alterado sozinho.

## Painel de Produtividade → Finanças

- **Combustível:** gasto do período e comparação com o período anterior, litros, preço médio ponderado (e simples), gasto por mês,
  preço por litro do mês e os últimos abastecimentos.
- **Consumo e custo por km:** por veículo, com a metodologia escrita no quadro; sem dois cheios seguidos, o quadro avisa.
- **Despesas dos veículos:** por veículo e categoria (Combustível, Manutenção, Seguro, Impostos e licenciamento, Outros).
- **Categorias de despesas:** os registros dos veículos aparecem como "Veículos · Combustível" e "Veículos · Manutenção".

## Manutenção (já existe; próximos passos planejados)

Já existem os tipos Revisão, Troca de óleo, Manutenção, Pneu, Bateria, Seguro e Licenciamento/IPVA, com "próxima com X km" e
"próxima data", previsão pelo ritmo de uso e lembretes na Agenda. Planejado: quadro de custo de manutenção por km, lembrete de pneu
por km, e o seguro/IPVA anual como compromisso recorrente.
