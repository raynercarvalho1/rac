# Ajustes · Menu, Módulos e Barra do celular (Etapa B)

Pedido do dono de 17/12/2026: mudar o RAC pelo próprio site, sem pedir código. A página **Sistema → Ajustes** (`#ajustes`, só o dono) tem cinco abas: Notificações e Histórico (Etapa A, `docs/notificacoes.md`) e, desde 18/12/2026, **Menu**, **Módulos** e **Barra do celular**. Tudo vale na conta (todos os aparelhos). A Fernanda (papel casa) não tem esta página e o menu e a barra dela **nunca** mudam.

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
