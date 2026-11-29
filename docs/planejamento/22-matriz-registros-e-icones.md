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

## 4. Pendências conhecidas (honestas)
1. **Mercado e Central de Compras:** os registros (últimas compras, notas, estabelecimentos) são linhas próprias; ficam para o próximo PR, com comparação da Fernanda, por serem a tela de abertura dela.
2. **Rotas "vazias no teste":** o padrão é genérico (lista `wl`/`rac-lista`), mas não foi visto com dados reais nessas telas; a conferência com dados de produção é do dono.
3. **Famílias fora do padrão por natureza:** legenda do Mapa, resumos `bdmini` de Aniversários, listas de links (`clean`), tabelas.
