---
titulo: Lembrete com hora: push só do dono, sem tabela nova
tipo: decisao
categoria: Arquitetura
tags: lembrete, notificacao, agenda, cron
estado: ativo
origem: supabase/107_lembrete_com_hora.sql
data: 2026-12-22
---

O lembrete ganhou o campo opcional hora em pessoal.lembretes (NUCLEO.lembNovo). O job rac-lembretes confere no banco a cada 5 minutos (lembretes_devidos) e só chama a garmin quando há um devido na última hora. A marca do que já foi avisado fica em pessoal.lembretesAvisados, gravada depois do envio (até 3 tentativas). Agendamento separado na 108, só depois da função publicada. O arquivo do Napper avisa por casa.napper, sem os números.

## Motivo

O dono escolheu aviso na hora marcada; conferir no banco evita chamar a função 288 vezes por dia
