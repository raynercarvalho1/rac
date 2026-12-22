---
titulo: Regra usada no site e no servidor é gerada do nucleo.js, nunca copiada à mão
tipo: decisao
categoria: arquitetura
tags: nucleo, edge functions, compras, napper
estado: ativo
origem: plano de excelência, 22/12/2026
data: 2026-12-22
relacionados: decisao/fernanda-recebe-so-o-gasto-da-semana
---

scripts/nucleo_servidor.mjs recorta de nucleo.js as funções pedidas com as dependências e grava supabase/functions/garmin/nucleo_compras.js e nucleo_napper.js. tests/regra_unica.test.mjs reprova se ficarem diferentes. Mudou o núcleo nessas funções: rode o script e publique a garmin.

## Motivo

Duas cópias da regra de gasto davam totais diferentes entre a tela e o aviso.
