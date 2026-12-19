---
titulo: Inbox: PDF pela impressão do navegador não funciona no app do iPhone, e e-mail largo arrastava a leitura
tipo: erro
categoria: inbox
tags: inbox, pdf, iphone, pwa, impressao, html, iframe
estado: ativo
origem: Validação do dono no iPhone, 19/12/2026 (Lote 2 da evolução do Inbox)
data: 2026-12-19
relacionados: estado/inbox-lote-2-da-evolucao-busca-contato-duplicadas-e-pdf-site-2
---

## Causa

(1) "Salvar PDF" chamava window.print(), que não faz nada no RAC aberto pela tela de início do iPhone (app instalado). (2) A folha do PDF usava html.imprimindo .app{display:none}, mas html.logado.rt .app{display:block} (RAC Tech) tem mais especificidade: a leitura continuava por baixo e a moldura do e-mail aparecia por cima da folha. (3) E-mail HTML com conteúdo de largura fixa (600 px) ficava mais largo que a tela e arrastava a leitura para os lados; no Chromium a tabela encolhia e o problema não aparecia.

## Solução

O PDF é gerado no aparelho (NUCLEO.inbPdfGerar, texto em Helvetica, sem biblioteca) e vai para navigator.share com o arquivo (Salvar em Arquivos), ou baixa. A regra de impressão vale também em html.imprimindo.logado.rt .app e esconde .inb-janela. O corpo do e-mail fica em #rac-caixa > #rac-corpo e é reduzido por transform: scale (NUCLEO.inbHtmlEscala); a moldura tem width:1px;min-width:100%. Site 2026-12-19.4.

## Prevenção

Nunca depender de window.print() para entregar arquivo no celular: gerar o arquivo e usar o Compartilhar. Regra de tela cheia ou de ocultar deve ser conferida contra html.logado.rt (mais específica). Validar e-mail HTML com conteúdo de largura fixa (min-width) no teste visual (scripts/validacao_visual_inbox_busca.mjs), não só tabela com width.
