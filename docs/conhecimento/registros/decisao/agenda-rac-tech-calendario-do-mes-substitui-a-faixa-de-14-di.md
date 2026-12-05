---
titulo: Agenda RAC Tech: calendário do mês substitui a faixa de 14 dias
tipo: decisao
categoria: visual
tags: rac-tech, agenda, etapa-d
estado: ativo
origem: Etapa D, 05/12/2026
data: 2026-12-05
relacionados: estado/rac-tech-publicado-pr-174-mesclada-dcea357-versao-2026-12-05
---

Na Agenda (#agenda, só do dono) a faixa Próximos 14 dias virou o calendário do mês (semanas de domingo a sábado, quantidade por dia, hoje com contorno, dia escolhido preenchido) com o painel do dia escolhido ao lado (embaixo no celular). Regras puras no núcleo: agdMes, agdMesRef, agdMesMover, agdDoDia (semRetorno fica fora). Trocar de mês não relê as fontes (usa AGD.ult). Contraste: no fundo accent-soft-2 a quantidade usa a cor de texto, e dias de fora do mês com itens usam text-muted, porque accent e subtle não chegam a 4,5:1 nesses fundos. A agdSerie continua no núcleo com o seu teste, sem uso em tela (não foi removida; pode servir a outro bloco).

## Motivo

A prancha aprovada pelo dono traz o calendário mensal com o painel do dia; ele cobre os 14 dias e mostra o mês inteiro.
