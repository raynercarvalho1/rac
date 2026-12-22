---
titulo: Calendário do iPhone por endereço secreto, sem finanças e fora do backup
tipo: decisao
categoria: agenda
tags: calendario, iphone, seguranca
estado: ativo
origem: Lote 7 da excelência, 22/12/2026
data: 2026-12-22
---

GET ?cal=<segredo de 256 bits> na função garmin devolve a Agenda em iCalendar (NUCLEO.agendaCalendario). O banco guarda só o SHA-256 em pessoal.calendario; a chave fica fora do backup do site (SEG_CHAVES_FORA) e do servidor (migration 109). Contas, boletos, validade de remédio e avisos do sistema não saem.

## Motivo

Escolha do dono: calendário assinado só de leitura, sem senha da Apple. Restaurar um backup antigo não pode reabrir um endereço já desligado.
