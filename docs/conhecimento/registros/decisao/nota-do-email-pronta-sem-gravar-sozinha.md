---
titulo: Nota fiscal do e-mail chega lida e pronta, mas não grava sozinha; a Lista dá baixa sozinha com Desfazer
tipo: decisao
categoria: produto
tags: fiscal, inbox, lista, automacao
estado: ativo
origem: Lote 4 da auditoria
data: 2026-12-20
relacionados: decisao/roteiro-10-lotes-auditoria-2026-12-20, decisao/cartoes-e-financas-fora-das-automacoes
---

A Central Fiscal procura no Inbox do dono os e-mails com cara de nota (120 dias). O XML anexo é baixado e lido sozinho, e a nota aparece pronta para o "Estou de acordo". O PDF só é lido pela IA com o toque, e o e-mail sem anexo vira atalho. Depois do "Estou de acordo", os itens a comprar da Lista que a nota comprou são marcados como comprados, com Desfazer (NUCLEO.lstBaixaDaNota, regra conservadora). Código: js/fiscal-email.js.

## Motivo

A nota fiscal gravada é imutável no banco (o gatilho notas_fiscais_docs_imutavel impede apagar documento registrado), então gravar sozinho não teria desfazer. A regra aprovada no roteiro deixa a automação gravar direto só com regra exata e desfazer, e o "Estou de acordo" é a única confirmação humana (decisão de 16/11/2026). Em 20/12/2026 o dono confirmou: prefere manter o "Estou de acordo" também para as notas XML do e-mail (decisão do dono).
