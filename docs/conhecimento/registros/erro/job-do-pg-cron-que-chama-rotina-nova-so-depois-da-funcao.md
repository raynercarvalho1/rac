---
titulo: Job do pg_cron que chama rotina nova só depois da Edge Function publicada; funções do banco antes do merge
tipo: erro
categoria: publicacao
tags: pg_cron, edge-function, ci, ordem
estado: ativo
origem: PR #254, 11/12/2026
data: 2026-12-11
---

## Causa

O arquivo 085 juntava as funções cap_* e o job rac-resumos. O teste tests/banco.test.mjs reprova função do repositório ausente no banco real, então elas tinham de existir antes do merge; mas o job chamaria a função garmin antiga, que trataria {tipo:resumo} como a rotina das 6h inteira (Garmin, push e backup de hora em hora).

## Solução

Separar em dois arquivos: 085 só com as funções (antes do merge) e 086 só com o agendamento (depois da Edge Function publicada e conferida).

## Prevenção

cron.schedule que chama uma rotina nova vai em arquivo próprio, aplicado só depois da função; funções do banco que o site ou a função usam vão antes do merge para o teste do banco real passar.
