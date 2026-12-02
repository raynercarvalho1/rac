---
titulo: Barra inferior fixa sobe até o meio da tela no iPhone (Segurança)
tipo: erro
categoria: interface
tags: iphone, barra, position-fixed, safari, rolagem
estado: ativo
origem: js/app.js
data: 2026-11-25
---

No iPhone, a barra inferior e os botões flutuantes (←, ↑, +) ficavam no meio da tela e só voltavam ao rolar a página (visto na Segurança, 25/11/2026). Já houve um caso parecido no Inbox (versão 2026-11-24.9), tratado com camada própria (`translate3d`) em `css/rac.css`; sozinha ela não bastou.

## Causa

Hipótese, não confirmada no aparelho: o Safari do iPhone deixa a janela "encolhida" depois do teclado (código do MFA, nome da passkey), do Face ID ou de uma rolagem suave programática (`scrollIntoView` com `smooth`); os elementos `position:fixed` ficam deslocados até a próxima rolagem.

## Solução

Em `js/app.js`, um vai-e-volta de 1px na rolagem depois de `focusout`, `pageshow` e `resize` do `visualViewport` (sem foco em campo); em `js/seguranca.js`, `scrollIntoView` com `behavior:"auto"`. Versão 2026-11-25.1.

## Prevenção

Evitar rolagem suave programática e manter a camada própria da barra; se voltar, o dono deve dizer o que fez antes (teclado, Face ID, toque em Prévia) para localizar a causa real.

## Atualização 02/12/2026 (volta na Olivia; causa identificada no código, a confirmar no aparelho)

O sintoma voltou na página da Olivia (captura do dono: barra e botões flutuantes cerca de 320 pt acima do fundo, a altura de um teclado). Auditoria: nenhum ancestral de `#barra` tem `transform`, `filter`, `perspective`, `contain` nem `overflow` que mude o `position:fixed`; o CSS da barra (fixa, `translate3d`, área segura) estava íntegro. A falha estava no ajuste de `js/app.js` (`iosAjuste`):
1. o vai-e-volta `scrollTo(y+1); scrollTo(y)` rodava no mesmo instante, então se anulava sem rolagem real entre dois quadros e o WebKit não refazia a posição dos elementos fixos (por isso o erro "voltava");
2. o ajuste desistia sempre que um `INPUT`, `TEXTAREA` ou `SELECT` estava em foco, mas o `select` mantém o foco depois de escolher e o campo de horário/data também (seletor nativo): o formulário de medicação (3 selects e um horário) abria esse caminho;
3. ao salvar, o formulário saía do DOM com o campo ainda em foco, e o teclado podia fechar sem `focusout`.

Solução (2026-12-02.2): `iosAjuste` agora rola de verdade em dois quadros (`requestAnimationFrame`), usa o sentido para cima no fim da página, só adia com teclado de verdade (campo de texto em foco, não `select` nem data/hora) e também reage a `change`; `renderFamilia` tira o foco antes de redesenhar. Prevenção: `tests/barra_ios_ajuste.test.mjs` (Chromium: rolagem real, select e horário em foco, fim da página, teclado aberto; reprova no código antigo) e asserções estáticas em `tests/olivia_inicio.test.mjs` (CSS da barra e forma do ajuste). Limite: o deslocamento em si só aparece no WebKit do iPhone (sem WebKit na nuvem); a confirmação é do dono no aparelho. Se voltar, anotar o que foi feito antes (seletor, teclado, salvar formulário).
