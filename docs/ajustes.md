# Ajustes · Menu, Módulos e Barra do celular (Etapa B)

Pedido do dono de 17/12/2026: mudar o RAC pelo próprio site, sem pedir código. A página **Sistema → Ajustes** (`#ajustes`, só o dono) tem as abas Notificações e Histórico (Etapa A, `docs/notificacoes.md`), **Menu**, **Módulos** e **Barra do celular** (Etapa B, 18/12/2026), **Hoje e Início** (18/12/2026, abaixo) e **Pedidos** (`docs/pedidos.md`). Tudo vale na conta (todos os aparelhos). A Fernanda (papel casa) não tem esta página e o menu e a barra dela **nunca** mudam.

## O que cada aba faz

| Aba | O que muda | Onde fica guardado |
|---|---|---|
| Menu (`#ajustes/menu`) | ordem dos módulos (arrastar com mouse ou dedo; setas ↑ ↓ do teclado na alça; "Mover para"), grupos próprios (criar, renomear, subir/descer, apagar), ocultar e mostrar, grupo "aberto ao entrar". Prévia ao vivo no menu lateral; só vale com **Salvar**. **Cancelar** volta ao salvo; **Restaurar original** põe o padrão na prévia. Sair da aba sem salvar desfaz a prévia. | `pessoal.menu` = `{grupos:[{id,nome,aberto,itens}],ocultos:[ids]}`; `{}` = o original |
| Módulos (`#ajustes/modulos`) | pausar e retomar módulos (vale na hora). Pausado sai do menu e da barra; a página continua abrindo pela Busca e por links, com um aviso "está pausado" e o botão para retomar. Ajustes e Sistema não pausam. Vagas começa pausada (o antigo `RAC_EMPREGOS_PAUSADOS`); retomar Vagas volta os alertas dela ao abrir. Rotinas do servidor não mudam (isso é das Notificações). | `pessoal.modulos` = `{pausados:[ids]}`; sem nada salvo = Vagas pausada |
| Barra do celular (`#ajustes/barra`) | os 4 atalhos da barra de baixo (módulos não pausados ou o Capturar "+"); o "Mais" fica sempre no fim. Sem o Capturar na barra, o + volta a flutuar no canto. Prévia desenhada na aba; vale com **Salvar**. | `pessoal.barra` = `[4 ids]`; `[]` = o padrão (Hoje, Inbox, +, Compras) |

Ocultar (Menu) e pausar (Módulos) são diferentes: ocultar só tira do menu lateral; pausar tira do menu e da barra e mostra o aviso na página.

## Como está feito

- **Regras puras** em `nucleo.js` (`mnuPadrao`, `mnuNormalizar`, `mnuMover`, `mnuPasso`, `mnuGrupo*`, `mnuOcultar`, `mnuAberto`, `mnuOrdem`, `modNormalizar`, `barNormalizar`): o salvo é sempre conferido (id desconhecido, repetido ou nome inválido saem; módulo novo entra no grupo de origem; barra inválida vira o padrão).
- **Aplicação** em `js/rotas.js` (`rotasPersonalizar`, `rotasBarraAplicar`, `modAvisoPausa`, `rotasAjustesAplicar`), chamada em `iniciar()` (js/app.js) e ao salvar. O HTML padrão do menu **não muda**: a personalização só troca o `--o` (ordem por CSS), põe títulos próprios (`h4[data-mp]`, com botão de abrir e fechar) e esconde por classe (`mp-oculto`, `mp-fechado`). O + da barra é sempre o mesmo botão (só é movido ou escondido), para o ouvinte de `app.js` continuar valendo.
- **Tela** em `js/ajustes.js` (`ajMenu`, `ajArrastar`, `ajModulos`, `ajBarra`). O arrastar usa Pointer Events com os ouvintes no **documento** (mover a linha no DOM solta a captura do ponteiro).
- **Busca** acha as páginas pelo nome, inclusive ocultas e pausadas: provedor `js/prov-paginas.js` (só o dono, sem banco).
- Sem tabela nova nem migration: três chaves da tabela `pessoal` (só do dono; não entram em `PESSOAL_CASA`).

## Testes

`tests/ajustes_menu.test.mjs`: regras puras; código (só o dono, + reaproveitado, Vagas pelos Ajustes); Chromium do dono no computador (prévia, cancelar, ocultar, mover, novo grupo, arrastar com o mouse, teclado, salvar, sair sem salvar), menu salvo ao entrar, Restaurar original, Módulos (retomar Vagas, pausar Compras, aviso), Barra (atalhos salvos, + flutuante, repetido não salva), Busca de páginas, a casa sem mudança, iPhone 440 × 956 claro e escuro (sem rolagem lateral, sem texto cortado, alvos de 44 px) e arrastar com o dedo (toque).

## Hoje e Início (`#ajustes/inicio`, 18/12/2026)

Pedido do dono (item "e" da sessão de perguntas de 17/12: escolher e ordenar os cartões do Início e do RAC Hoje). Só o dono; a Fernanda nunca abre o Início nem o RAC Hoje (route() a leva ao Mercado) e nada dela muda.

| Parte | O que faz | Onde fica guardado |
|---|---|---|
| Tela de abertura | a página em que o app abre (e o botão de início do topo): qualquer página do menu do dono que não esteja pausada (menos Ajustes e Sistema) ou o Início. Vale na hora. Se a escolhida for pausada depois, o app volta a abrir no RAC Hoje sem apagar a escolha. | `pessoal.abertura` = id da rota; `""` = RAC Hoje |
| Cartões do RAC Hoje | 16 cartões (acessos rápidos, itens do dia, o que mudou, MBA, compras, Saúde, gastos, Sua semana, E-mail, Newsletter, Esportes, Notícias, Atividades, Análise da IA, Histórico, Fontes): ordem (arrastar, setas do teclado na alça, botões subir/descer) e ocultar. A saudação e o contexto do dia ficam sempre no topo. Cartões de meia largura vizinhos dividem a linha no computador. Oculto não é montado (não busca dado); com a **Análise da IA oculta, a análise automática não roda** (não cobra). | `pessoal.cartoes.hoje` = `{ordem,ocultos}` |
| Cartões do Início | os 12 cartões da página antiga `#inicio`: ordem e ocultar. | `pessoal.cartoes.inicio` |

Os cartões valem com **Salvar** (Cancelar e Restaurar original como no Menu); sair da aba sem salvar descarta o rascunho. Só a tela que difere do padrão é guardada (`{}` = tudo de fábrica).

**Como está feito:** catálogos e regras puras em `nucleo.js` (`CRT_HOJE`, `CRT_INICIO`, `crtNormalizar`, `crtPara`, `crtPasso`, `crtOcultar`, `crtTrechos`, `crtGravavel`, `crtAbertura`): o salvo é sempre conferido (id desconhecido ou repetido sai; cartão novo no catálogo entra logo depois do vizinho de cima do padrão). O RAC Hoje monta pela lista (`hjDesenhar` → `HJ_LARGOS` e `HJ_BLOCOS`, `js/hoje.js`); o Início por `INI_CARTOES`/`iniCartoes` (`js/app.js`); a abertura por `rotaInicial`/`rotasAberturaOpcoes` (`js/rotas.js`). No computador largo, Itens do dia e O que mudou só ficam lado a lado quando estão vizinhos na ordem (CSS com `:has`). Sem migration (tabela `pessoal`). Desde 18/12/2026 o primeiro cartão do RAC Hoje é a **Nota** (`nota`, `pessoal["nota-hoje"]`, editável no próprio cartão; veio da nota fixa da Minha Casa).

**Testes:** `tests/ajustes_cartoes.test.mjs` (regras puras; código; Chromium do dono: ocultar, teclado, arrastar com o mouse, salvar e o RAC Hoje na ordem nova, Restaurar original; tela de abertura e pausa; Início salvo e todos ocultos; a casa sem mudança; iPhone 440 × 956 claro e escuro na aba e no RAC Hoje reordenado) e `tests/hoje.test.mjs` (a ordem padrão).

**Personalizar dentro do próprio RAC Hoje (22/12/2026, Lote 3 da excelência):** o botão "Personalizar esta tela", no fim do RAC Hoje, abre o mesmo editor sem sair da página (`ajPersonalizarHoje`, `js/ajustes.js`) e acrescenta "Adicionar à tela": os componentes só de leitura do catálogo (`js/widgets*.js`), um de cada tipo, até 12, com as opções de cada um. Guardado em `pessoal.cartoes.hoje`: o id é `w:<tipo>` na `ordem` e a configuração fica em `widgets`. A Minha Casa (pausada pelo dono) segue abrindo pelo endereço.

**Uso das telas (Ajustes → Módulos, 22/12/2026):** quantas vezes o dono abriu cada página, só a contagem por mês (3 meses), em `pessoal["uso-<aparelho>"]`, uma chave por aparelho. A Fernanda não é medida.
