# RAC · 22 · Matriz de cobertura: registros em cartão e ícones por categoria (29/11/2026)

Resultado da inspeção de **todas as 40 rotas** do registro de rotas (`js/rotas.js`), pelo app completo com Supabase simulado, em desktop, tablet e celular, nos temas claro e escuro, como dono e como Fernanda (as 11 rotas dela). Fonte da contagem: DOM visível da seção aberta (listas `wl` e `rac-lista`, registros em cartão, ícones de categoria, cartões de outras famílias). O estado simulado é o do harness de testes; rota "vazia" não significa rota sem lista: significa que o teste não tinha dados para aquela tela.

## 1. Mapeamento de categorias (centralizado em `NUCLEO.catDe`, `nucleo.js`)
Ordem de decisão pelos **metadados reais** do registro: dono do registro (`quem`: Eddie = Animais; Civic/Moto/C3 = Veículos; Documentos), `categoria`, `area`, `tipo`, `dominio`, `origem` e, por último, a rota. O título **nunca** é lido. Sem categoria identificável: ícone neutro.

| Categoria | Ícone | Metadados que a identificam (exemplos reais) |
|---|---|---|
| Saúde | heart-pulse | área/tipo `saude`, `exame`, `vacina`, `consulta`, `peso`, `treino`; categoria do Mercado `Farmácia` |
| Esportes | activity | `esportes`, `beisebol`, `basquete`, `futebol` |
| Animais | paw-print | `quem = eddie` |
| Educação | graduation-cap | `mba`, `estudos`, timeline `estudos` |
| Finanças | wallet | `financas`, `fiscal` (notas fiscais), `gasto` |
| Compras | shopping-cart | `mercado`, `compras`, `pedido`, `lista`, `alimentacao`; categorias do Mercado (Mercearia, Padaria, Açougue/Frios, Hortifruti, Bebidas, Limpeza, Casa/Utilidades…) |
| Veículos | car-front | `veiculos`, `automotivo`, `km`; `quem = civic/moto/c3` |
| Agenda | calendar-days | `agenda`, `lembrete(s)`, `aniversario(s)` |
| Documentos | file-text | `documentos`, `garantia`, `contrato`, `apolice`; `quem = docs` |
| Carreira | briefcase-business | `carreira`, `vagas`, `rede`, `candidatura` |
| Família | house | `familia`, `casa`, `tarefas`, `bebe`; Mercado `Bebê/Infantil`; `quem = olivia` (sem tipo identificável) |
| Sistema | settings | `sistema`, `seguranca`, `monitor`, `ia`, `backup` |
| (neutro) | círculo | tipos sem categoria: `inbox.mensagem`, `newsletter.edicao`, `ideia`, `link`, `arquivo`, área `captura` |

Desenho: `js/categorias.js` (ícones SVG de 24×24, caixa de 40 px); cores: tokens `--rac-cat-<categoria>-bg/-fg` em `css/rac.css`, claro e escuro (contraste ≥ 3:1 testado em `tests/categorias.test.mjs`).

## 2. Famílias de componentes
| Família | Tratamento | Onde |
|---|---|---|
| Registro independente (lista padrão `ul.wl`, lista do Design System `rac-lista`) | Cartão: fundo próprio, borda 1 px, raio 8 px, 10 px entre cartões, 12 a 14 px por dentro, ícone da categoria antes do título | ≈ 110 listas em 34 módulos, automático |
| Atividade e histórico (`hjhist`, `iahist`, `abhist`, `nlguard`; Timeline e Busca) | Cartão compacto (32 px de ícone) | `.wl.compacto`, `.tl-ev`, `.bg-res` |
| Dados em linha (conta, ficha, jogos, fatos, mensagens) | Lista densa, sem cartão nem ícone (`denso`) | `alconta`, `ccconta`, `ccdocs`, `cadtxt`, `cadficha`, `hjfontes`, `tabjogos`… |
| Status e verificação | Cartão sem ícone de categoria (já tem ✓/⚠) | `sissaude`, `monint`, `monalert` |
| Lista de compras e de tarefas | Cartão por item, sem ícone (o checkbox é o controle) | `.listaul` |
| Tabelas | Preservadas | `<table>` |
| Navegação e menus | Estilo próprio (Metis) | barra lateral, abas |

## 3. Matriz por rota
| Rota | Tela | Ambiente | Categoria padrão | Resultado (dono) | Fernanda | Medição |
|---|---|---|---|---|---|---|
| `#inicio` | Início | Minha Casa | — | Aplicado e verificado com dados (23 ícone(s), 23 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#newsletter` | Newsletter | Descobrir | — | Aplicado e verificado com dados (90 ícone(s), 90 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#rachoje` | RAC Hoje | Minha Casa | — | Aplicado e verificado com dados (29 ícone(s), 29 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#workspace` | Minha Casa | Minha Casa | — | Os componentes trazem a categoria do próprio domínio (data-cat no contêiner); sem espaço no teste simulado, só o estado de erro foi visto; a regra tem teste próprio. | — | sem rolagem lateral, 0 erro(s) |
| `#timeline` | Timeline | Minha Casa | — | Aplicado e verificado com dados (13 ícone(s), 0 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#caixa` | Caixa de entrada | Minha Casa | — | Aplicado e verificado com dados (2 ícone(s), 0 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#sinais` | Sinais | Minha Casa | — | Aplicado e verificado com dados (3 ícone(s), 0 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#biblioteca` | Biblioteca | Minha Biblioteca | — | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#iacustos` | Custos de IA | Sistema | sistema | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#componentes` | Componentes | Sistema | sistema | Aplicado e verificado com dados (3 ícone(s), 3 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#conexoes` | Conexões do dia | Minha Vida | carreira | Aplicado e verificado com dados (33 ícone(s), 33 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#agenda` | Agenda | Minha Casa | agenda | Aplicado e verificado com dados (13 ícone(s), 0 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#inbox` | Inbox | Minha Vida | — | Lista de mensagens densa por natureza (denso) e tabela; sem cartão. | — | sem rolagem lateral, 0 erro(s) |
| `#monitor` | Monitor de integrações | Sistema | sistema | Cartões de status sem ícone de categoria (a linha já traz o status ✓/⚠), por regra do padrão. | — | sem rolagem lateral, 0 erro(s) |
| `#busca` | Busca | Minha Casa | — | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#resumo` | Resumo | Minha Casa | — | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#painel` | Produtividade | Minha Casa | — | Aplicado e verificado com dados (6 ícone(s), 6 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#esportes` | Esportes | Descobrir | esportes | Lista de jogos/times com logotipo próprio: cartão sem ícone de categoria (modo `sem`). | — | sem rolagem lateral, 0 erro(s) |
| `#x` | Perfis no X | Descobrir | — | Perfis (avatares e botões), não registros. | — | sem rolagem lateral, 0 erro(s) |
| `#saude` | Saúde e treinos | Minha Vida | saude | Aplicado e verificado com dados (7 ícone(s), 7 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#mapa` | Mapa | Minha Vida | — | Isenta: só tem a legenda do mapa (não é registro); a lista de lugares e percursos usa o componente do Mapa. | — | sem rolagem lateral, 0 erro(s) |
| `#mba` | MBA | Minha Vida | educacao | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#carreira` | Carreira | Minha Vida | carreira | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#rede` | Rede em Sorocaba | Minha Vida | carreira | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#mercado` | Central de Compras | Minha Vida | compras | **PENDENTE (próximo PR):** os registros do Mercado são linhas próprias (`kbloco`, `mknota`), não a lista padrão; exigem desenho dedicado e comparação da Fernanda. | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#alimentacao` | Pedido de delivery | Minha Vida | compras | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#compras` | Pedidos online | Minha Vida | compras | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#fiscal` | Central Fiscal | Minha Vida | financas | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#lista` | Lista de compras | Minha Casa | compras | Aplicado e verificado com dados (8 ícone(s), 8 registro(s) em cartão). | Verificada | sem rolagem lateral, 0 erro(s) |
| `#olivia` | Olivia | Minha Vida | familia | Aplicado e verificado com dados (2 ícone(s), 2 registro(s) em cartão). | Verificada | sem rolagem lateral, 0 erro(s) |
| `#eddie` | Eddie | Minha Vida | animais | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#aniversarios` | Aniversários | Minha Casa | agenda | Resumos de uma linha por pessoa (`bdmini`) mantidos como linhas; o calendário não é lista de registros. | — | sem rolagem lateral, 0 erro(s) |
| `#veiculos` | Veículos | Minha Vida | veiculos | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#documentos` | Documentos | Minha Vida | documentos | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | Verificada (vazia no teste) | sem rolagem lateral, 0 erro(s) |
| `#vagas` | Vagas | Descobrir | carreira | Cartão da vaga com ícone de Carreira; links de busca (`clean`) são navegação. | — | sem rolagem lateral, 0 erro(s) |
| `#estudos` | Estudos | Minha Vida | educacao | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#em-breve` | Em breve | Sistema | sistema | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#conhecimento` | RAC Knowledge | Sistema | sistema | Sem registros no estado simulado (vazio); regra genérica vale quando houver dados (listas `wl`/`rac-lista`). | — | sem rolagem lateral, 0 erro(s) |
| `#sistema` | Sistema | Sistema | sistema | Aplicado e verificado com dados (2 ícone(s), 2 registro(s) em cartão). | — | sem rolagem lateral, 0 erro(s) |
| `#seguranca` | Segurança | Sistema | sistema | Aplicado e verificado com dados (3 ícone(s), 3 registro(s) em cartão). | Verificada | sem rolagem lateral, 0 erro(s) |

## 4. Atualização de 29/11/2026 (versão 2026-11-29.7): Mercado, Central de Compras e rotas que estavam vazias
**Registros próprios convertidos** (mesmo cartão e mesmo ícone, para o dono e para a Fernanda; tabela `PROPRIOS` em `js/categorias.js` e módulos que já trazem a categoria real):
- Central de Compras: nota (`details.mknota` com a data no resumo), "Últimas compras" (`.mk-ultlin`), linha de produto/valor (`.plst > .plr`, com a categoria real do produto em `data-cat`), categoria e estabelecimento (`a.mkcat`).
- Central Fiscal: "Notas já gravadas" (`ul.fxlista`, Finanças). Estudos e aulas do MBA: item de estudo com caixa de marcar (`.exl > label`, Educação; a caixa continua na frente). Registro da família (Eddie, Olivia, Veículos, Documentos: `.famcard`, ícone por `quem` + `tipo`). RAC Knowledge (`a.kn-item`, Sistema). Aniversários (`.bdrow`, Agenda). Conexões (`.conx`, Carreira, no lugar do emoji 🔗).
- **Fora do padrão por natureza (justificado):** seletor de mês/área do Mercado (`kblocos`, botões de filtro), indicadores (KPI), itens dentro de uma nota aberta (`mkitem`, linhas de detalhe), tabelas, listas de links (`clean`), legenda do Mapa, resumos `bdmini`, linhas de estado com marcador próprio (✓/⚠/✗).

**Fernanda, antes × depois** (cópia limpa da `main` × esta versão, mesma simulação, 11 rotas × 2 combinações: computador claro e celular escuro; diferença de pixel acima de um limiar): mudaram só as telas com registros convertidos (Central de Compras: ícone nas últimas compras, 7.915 px; Eddie e Documentos: ícone no registro). Lista, Olivia, Segurança, Rede, Central Fiscal (sem notas no simulador), Compras online, Veículos e Alimentação ficaram iguais. Os ícones das notas fiscais gravadas dela só aparecem com notas reais.

**Menu lateral:** 32 combinações (dono e Fernanda × 8 tamanhos de tela × 2 temas, aberta e recolhida): rolagem própria, sem rolagem lateral, sem ficar atrás da barra inferior, página parada ao rolar o menu do dono.

### Matriz de cobertura por rota (40 rotas)
| Rota | Dono (4 combinações: celular/desktop × claro/escuro) | Fernanda | Situação |
|---|---|---|---|
| `#inicio` | 23 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#newsletter` | 90 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#rachoje` | 34 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#workspace` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: Minha Casa: cada widget é um cartão e as listas dentro dele recebem o ícone do domínio (testes do workspace). |
| `#timeline` | 10 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#caixa` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Implementado; validado por teste do componente: cartões da Caixa: testes da Caixa (fixtures próprias); vazia no simulador. |
| `#sinais` | 2 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#biblioteca` | 6 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#iacustos` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: tabelas de custo por ação/modelo: dado tabular, continua tabela. |
| `#componentes` | 3 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#conexoes` | 36 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#agenda` | 4 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#inbox` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Implementado; validado por teste do componente: mensagens: testes do Inbox (fixtures próprias); vazio no simulador. |
| `#monitor` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: linhas de estado (✓/⚠/✗) com marcador próprio: sem ícone de categoria (decisão documentada, `sem`). |
| `#busca` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Implementado; validado por teste do componente: resultados: testes da Busca (fixtures próprias); sem consulta no simulador. |
| `#resumo` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: indicadores e gráficos (KPI): não são registros. |
| `#painel` | 1 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#esportes` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: placar e jogos com logotipo e estado próprios: sem ícone de categoria (decisão documentada, `sem`). |
| `#x` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: cabeçalho de perfil e links: navegação. |
| `#saude` | 1 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#mapa` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: mapa, legenda e estatísticas: não são registros. |
| `#mba` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Implementado; validado por teste do componente: itens de aula (`.exl`) usam o mesmo componente do Estudos (validado); sem aulas no simulador. |
| `#carreira` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Pendente de conferir com dado real**: funil e e-mails das candidaturas vazios no simulador (os cartões de vaga, em Vagas, estão validados). |
| `#rede` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | 0 ícone(s), sem rolagem lateral, 0 erro(s) | **Pendente de conferir com dado real**: sem dados no simulador (conexões do LinkedIn). |
| `#mercado` | 41 ícone(s), sem rolagem lateral, 0 erro(s) | 41 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |
| `#alimentacao` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | 0 ícone(s), sem rolagem lateral, 0 erro(s) | **Pendente de conferir com dado real**: pedido de delivery: tela vazia no simulador. |
| `#compras` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | 0 ícone(s), sem rolagem lateral, 0 erro(s) | **Pendente de conferir com dado real**: pedidos online: o simulador não reproduz o formato dos pedidos e a tela mostrou o estado de erro (hipótese: dado fora do formato, não defeito; confirmar com dado real). |
| `#fiscal` | 6 ícone(s), sem rolagem lateral, 0 erro(s) | 6 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |
| `#lista` | 8 ícone(s), sem rolagem lateral, 0 erro(s) | 8 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |
| `#olivia` | 1 ícone(s), sem rolagem lateral, 0 erro(s) | 1 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |
| `#eddie` | 2 ícone(s), sem rolagem lateral, 0 erro(s) | 2 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |
| `#aniversarios` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Implementado; validado por teste do componente: linhas `.bdrow`: teste com marcação sintética (`registros_proprios`). |
| `#veiculos` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | 0 ícone(s), sem rolagem lateral, 0 erro(s) | Implementado; validado por teste do componente: mesmo cartão de registro da família do Eddie (validado); sem registros de veículo no simulador. |
| `#documentos` | 1 ícone(s), sem rolagem lateral, 0 erro(s) | 1 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |
| `#vagas` | 135 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#estudos` | 22 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#em-breve` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Por natureza: tela informativa. |
| `#conhecimento` | 0 ícone(s), sem rolagem lateral, 0 erro(s) | — | Implementado; validado por teste do componente: cartão `.kn-item`: teste com marcação sintética; vazio no simulador. |
| `#sistema` | 18 ícone(s), sem rolagem lateral, 0 erro(s) | — | **Validado com dados** |
| `#seguranca` | 3 ícone(s), sem rolagem lateral, 0 erro(s) | 1 ícone(s), sem rolagem lateral, 0 erro(s) | **Validado com dados** |

Resumo: validado com dados: 21 rotas; implementado e validado por teste do componente: 7; por natureza: 8; **pendente de conferir com dado real: 4** (carreira, rede, alimentacao, compras).

## 5. Pendências conhecidas (honestas)
1. As rotas marcadas "Pendente de conferir com dado real" precisam de dado de produção (o simulador não reproduz esses formatos); a regra é a mesma das demais listas e os componentes estão cobertos por teste.
2. Famílias fora do padrão por natureza: ver a lista justificada acima.
3. iPhone real: roteiro em `docs/roteiro-validacao-metis.md`.
