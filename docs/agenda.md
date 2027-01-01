# Agenda (`#agenda`) · RAC Modern Workspace

DS-4.1 (13/11/2026): a primeira página migrada para o Design System depois do piloto RAC Hoje. A página mostra tudo que tem data no site e só o dono a abre
(o registro de rotas não a dá à casa). **As regras de negócio não mudaram**: o que muda é a apresentação. Guia do Design System: [`docs/design-system.md`](design-system.md).

## O que a página mostra

| Bloco | O que é | De onde vem |
|---|---|---|
| Abertura azul | "Agenda", a data de hoje, **uma frase só com contagens que existem** ("1 item atrasado · 3 para hoje · 5 nos próximos 7 dias.") e o atalho "+ Novo compromisso" | `NUCLEO.agdResumo` e `NUCLEO.agdFrase` |
| Indicadores | Atrasados (com "o mais antigo venceu há N dias"), Hoje, Próximos 7 dias, Até 30 dias | os mesmos grupos da lista (`NUCLEO.agdGrupos`); sem indicadores quando a leitura falhou sem trazer nada |
| Próxima melhor ação | 1 destaque (só se urgente ou importante) com as ações rápidas, até 3 linhas secundárias e "e mais N na lista abaixo" | `proximasSelecao()` (a régua de sempre, `NUCLEO.pri*`; a mesma do cartão do Início e do resumo falado) |
| Filtro por área | chips com a contagem (Todas, Família, Veículos, MBA…); só aparece se há mais de uma área | `NUCLEO.agdAreas` e `NUCLEO.agdFiltrar`; o filtro só mexe na lista e sobrevive a redesenhar a página |
| Lista agrupada | Atrasados · Hoje · Próximos 7 dias · Até 30 dias · Depois (até 120 dias) · Candidaturas sem retorno; cada linha é um link inteiro, com marca de prioridade, ícone da área, texto, "quando" (palavra + cor + marca) e as ações rápidas | `NUCLEO.agdGrupos`, `NUCLEO.agdQuando`, `NUCLEO.agdTom` |
| Calendário do mês (RAC Tech, 05/12/2026) | mês inteiro em semanas começando no domingo, com ‹ › para trocar de mês sem reler as fontes; cada dia mostra a quantidade (mais azul = mais itens), hoje com contorno, o dia escolhido preenchido; toque escolhe o dia; dias de fora do mês levam ao mês deles; botão "Hoje" volta | `NUCLEO.agdMes`, `agdMesRef`, `agdMesMover` |
| Dia escolhido | ao lado do calendário (embaixo no celular): "Hoje · 5 de dezembro" ou o dia por extenso, a contagem e os itens do dia com as mesmas linhas da lista; estado vazio próprio | `NUCLEO.agdDoDia` |
| Por área | barras com a quantidade por área (kit de gráficos, toque mostra o valor) | `NUCLEO.agdAreas` e `rsBarras` |
| Compromisso (22/12/2026, pedido do dono) | "+ Novo compromisso" na abertura e dentro do calendário, já no dia escolhido; tocar num compromisso abre para editar ou excluir. Título, dia, dia inteiro ou hora, duração, alerta (na hora até 1 semana antes) e anotação. Um formulário só, na folha do +, em qualquer tela. O alerta é a notificação do RAC (`lembretes_devidos`, 110; conferida a cada 5 minutos) | `js/compromisso.js`, `NUCLEO.lembNovo`, `lembAlerta`, `lembQuandoAvisa`; grava em `PESSOAL.lembretes` (`dur`, `obs`, `alerta` opcionais) |
| Do seu e-mail (Lote 7 da auditoria, 20/12/2026) | **Assinaturas**: recibos do Inbox agrupados por serviço, ritmo (mensal, trimestral, anual), renovação provável, o valor lido do texto do recibo e o aviso quando o preço sobe; "É assinatura" (confirma e liga o aviso 3 dias antes de cada renovação; `docs/assinaturas.md`), "Abrir recibo" e "Não é assinatura". A renovação da confirmada aparece na Agenda, calculada, sem lembrete gravado. **Viagens**: reserva, check-in ou embarque dos últimos 120 dias; "Ler as datas" lê o texto, o dono confirma a data e põe na Agenda ou cria o álbum em Memórias (com Desfazer). Banco, cartão e compra avulsa ficam de fora; sem IA | `js/assinaturas.js` (sob demanda); `NUCLEO.assDetectar`, `assPreco`, `assSubiu`, `viaDetectar`, `viaDatas`; texto pelo `inboxChamar("ler_mensagem")` |

## No iPhone (uma coluna, até 1100 px; 21/12/2026)

- **Ordem**: abertura, indicadores, **Próxima melhor ação**, calendário com o dia escolhido, lista (`agdEstreita`). No computador continua a de antes.
- **Grupos recolhem** (`details.ag-rec`): abertos de início só Atrasados e Próximos 7 dias; Hoje fica recolhido porque já está no dia escolhido do calendário. O quadro do indicador abre o grupo dele; com filtro de área, tudo aberto. A escolha vale enquanto o site está aberto (`AGD.abertos`).
- **Item e ações são um bloco só**; a marca de prioridade é a borda esquerda, com a cor da urgência.
- **Desfazer** (todas as telas): Feito, Adiar e Sem retorno mostram um aviso por 8 s; Desfazer devolve só aquele item como era (`proximaCopia`, `proximaDesfazer`, js/sistema.js).
- Lembrete gravado pela folha do + avisa a página aberta (evento `rac-lembrete`), que relê.
- Abrir o app direto em `#agenda` (ou em qualquer página) começa no topo: `.main>section{scroll-margin-top}` em `css/rac.css`.

## Regras preservadas (a conferir se mexer na página)

- **Leitura**: só por `agendaColetarLeitura()` (fonte da Agenda, `js/fonte-agenda.js`). A página não acessa o banco nem a rede por conta própria (há teste). Exceção isolada (Lote 7): o cartão "Do seu e-mail" é um módulo à parte (`js/assinaturas.js`, só do dono), que lê o cache do Inbox e não entra nos grupos nem nas contagens da Agenda.
- **Grupos**: os critérios e a ordem de sempre (o teste `tests/nucleo.test.mjs` compara com os de antes, borda a borda). "Sem retorno" (follow-up com mais de 10 dias) **não é atraso**:
  fica no próprio grupo, sem alerta, com a explicação de sempre. O que passa de 120 dias continua fora da página, como antes.
- **Ações rápidas**: `proximaAcao` e `proximaAcoesDe` (js/sistema.js), os mesmos caminhos do funil e da Agenda. Feito = follow-up feito ou lembrete com `feito`; Adiar = "fazer follow-up em" no dia escolhido no calendário (`proximaAdiar` → `pendAdiar`);
  Sem retorno/Encerrar = resultado "sem retorno" + uma linha no histórico; nada é apagado. Depois do toque, os botões da linha ficam desligados até a página redesenhar (um toque duplo não adia duas vezes).
- **Leitura que falha não vira "nada"**: leitura parcial mostra "Agenda incompleta" com o texto de sempre; falha total mostra "Nenhum item na parte que foi lida (a leitura falhou…)" e **não** mostra indicadores zerados. Na parcial, a frase começa com "Leitura parcial." e os quadros zerados dizem "pode faltar item", nunca "nada atrasado".
- **Próxima melhor ação**: a IA não participa; a página só mostra a seleção da régua. Falhou? Só esse cartão avisa ("Não consegui montar agora."), a lista segue.
- **Links**: do próprio site (`#…`) ou de fora **só http/https**, em outra aba e sem referência; qualquer outro destino não vira link.

## Onde está o código

| O quê | Arquivo |
|---|---|
| Tela (`renderAgenda`) | `js/agenda.js` (módulo próprio desde a DS-4.1; depende de `sistema`, `kit` e `graficos`, ver `MOD_DEPS` em `js/app.js`) |
| Agrupar, contar, resumir, série, áreas, filtro, peso da linha | `nucleo.js` (`AGD_GRUPOS`, `agdGrupos`, `agdQuando`, `agdResumo`, `agdFrase`, `agdSerie`, `agdMes`, `agdMesRef`, `agdMesMover`, `agdDoDia`, `agdAreas`, `agdFiltrar`, `agdTom`; puras) |
| Régua, ações rápidas e cartões do **Início** (`wProxima`, `wAgenda`) | `js/sistema.js`, **sem mudança** (o Início ainda é do desenho antigo, ver a questão D-12) |
| Leitura | `js/fonte-agenda.js` (`agendaColetarLeitura`) e `NUCLEO.agendaItens` |
| Componentes e CSS | `js/kit.js` (`rk*`), `css/rac.css` (esqueleto `.rh-*` do piloto + seção 5 "AGENDA", classes `.ag-*`) |
| Rota e menu | `js/rotas.js` (`agenda`: área Hoje, atalho `curto` na barra inferior do celular) |

## Testes que protegem

`tests/agenda_iphone.test.mjs` (Chromium, 440 × 956: ordem, grupos, Desfazer, folha do lembrete, abertura no topo) · `tests/agenda_tela.test.mjs` (a tela de verdade num ambiente falso: abertura, indicadores, grupos, links, régua, ações rápidas, filtro, calendário do mês e dia escolhido, formulário, leitura parcial/vazia/falha, resposta atrasada, ausência de acesso próprio ao banco) ·
`tests/nucleo.test.mjs` (blocos `agd*`, com os critérios de antes copiados) · `tests/hoje.test.mjs` (régua, cartões do Início e ações rápidas) · `tests/rotas.test.mjs` (a rota carrega o módulo novo e o Sistema junto) ·
`tests/design_system.test.mjs` (ES5, nomes globais, sem cor escrita, cache offline).

## Limitações e o que vem depois

- O Início (`#inicio`) continua com os cartões antigos "Próxima melhor ação" e "Agenda" (questão D-12, Início × RAC Hoje, em aberto): migrar o Início é outra etapa.
- As classes `.rh-*` (abertura, indicadores, colunas 7/5) nasceram no piloto e foram **reaproveitadas** aqui; renomeá-las para um prefixo neutro é tarefa futura, sem mudança visual.
- Próxima área da DS-4: **Saúde** (não iniciada).

## Calendário do iPhone (22/12/2026)

O item recolhido **Ver também no Calendário do iPhone**, logo abaixo do calendário, cria um endereço secreto que o app Calendário assina. Ele mostra a Agenda dos últimos 30 dias ao próximo ano, só para ver, e o iPhone relê sozinho de tempos em tempos
(quem decide quando é o iOS). Lembrete com hora vira evento de 30 minutos no horário de Brasília; o resto ocupa o dia inteiro. Ficam de fora: contas, boletos, validade de remédio e avisos do sistema.

- O endereço funciona como uma senha: quem o tem vê a agenda sem login. Aparece uma vez só; o banco guarda apenas o SHA-256 (`pessoal.calendario`), que não entra em nenhum backup.
- **Criar outro endereço** ou **Desligar** corta o anterior na leitura seguinte (o iPhone pode manter o que já tinha baixado até a assinatura ser apagada nele).
- Endereço errado ou desligado: 404. Falha de leitura: 503, e o iPhone mantém o que já tinha em vez de esvaziar.
