---
titulo: Agenda dos avisos do servidor é NUCLEO.agendaAviso, a mesma regra do site
tipo: decisao
categoria: Arquitetura
tags: agenda, resumo, garmin, regra-unica
estado: ativo
origem: Lote 5 da excelência, 22/12/2026
data: 2026-12-22
relacionados: decisao/regra-do-servidor-gerada-do-nucleo
---

agendaAviso monta a entrada de agendaItens a partir do banco (registros, remédios e chaves de pessoal), filtra a janela de 7 dias atrás a 3 à frente e escreve o texto do aviso. O servidor só lê e chama a cópia gerada garmin/nucleo_agenda.js. Fora do aviso: contatos da rede e candidatura sem retorno; aniversário só na véspera e no dia. Fonte nova da Agenda entra em agendaItens e, se vier do banco, também em agendaAviso.

## Motivo

O servidor tinha uma cópia escrita à mão que divergia: aula passada virava atraso, garantia e IPVA não avisavam.
