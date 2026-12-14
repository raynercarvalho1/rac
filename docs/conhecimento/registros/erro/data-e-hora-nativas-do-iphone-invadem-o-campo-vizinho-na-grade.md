---
titulo: Data e hora nativas do iPhone invadem o campo vizinho na grade
tipo: erro
categoria: site
tags: iphone, css, formulario, design-system
estado: ativo
origem: Teste do dono no iPhone, 14/12/2026
data: 2026-12-14
relacionados: estado/veiculos-na-versao-2026-12-14-1-rac-ia-v31-e-092-aplicada-le
---

## Causa

No Safari do iPhone, input type=date e type=time com a aparência nativa ignoram a largura da coluna (width, min-width:0 e max-width:100% não bastam) e ficam mais largos que a célula da grade .two: no formulário de abastecimento, Data cobria Combustível e Hora cobria Posto. O Chromium não reproduz.

## Solução

Regra do Design System em css/rac.css: .rac-campo-entrada[type=date|time] com -webkit-appearance:none, appearance:none, display:block, min-width:0, max-width:100% e box-sizing:border-box, e ::-webkit-date-and-time-value com text-align:left e min-height:1.5em (campo vazio não encolhe). O seletor do sistema continua abrindo. Versão 2026-12-14.2; teste em tests/veiculos.test.mjs.

## Prevenção

Campo de data ou hora em grade usa rac-campo-entrada (ganha a regra). A medição no Chromium não prova o iPhone: para data e hora, a palavra final é o iPhone real.
