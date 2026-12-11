---
titulo: Migration com job que chama rotina nova precisa vir depois da função; teste do banco real exige as funções antes do merge
tipo: erro
categoria: publicacao
tags: migration, pg_cron, edge-function, ci
estado: ativo
origem: PR #254, 11/12/2026
data: 2026-12-11
---

## Causa

A 085 juntava funções SQL e o job rac-resumos. O teste tests/banco.test.mjs lê o banco real e reprova função do repositório ausente em produção, então a migration teria de ir antes do merge; mas o job chamaria a função garmin antiga, que trataria {tipo:resumo} como a rotina das 6h inteira (Garmin, push e backup de hora em hora).

## Solução

Dividir: 085 só com as funções (aplicada antes do merge) e 086 só com os jobs (aplicada depois da função publicada e conferida).

## Prevenção

Migration com cron.schedule que chama uma rotina nova vai em arquivo próprio e é aplicada só depois da função; funções SQL novas são aplicadas antes do merge para o teste do banco real passar.
