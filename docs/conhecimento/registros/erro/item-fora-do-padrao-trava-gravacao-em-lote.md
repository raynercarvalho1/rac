---
titulo: Um item fora do padrão numa gravação em lote trava a rotina inteira
tipo: erro
categoria: radar
tags: radar, cron, lote, ean, validacao
estado: ativo
origem: 02/01/2027, revisão do vigia de preços (antes de publicar)
data: 2027-01-02
relacionados: decisao/vigia-de-precos-foto-diaria-do-catalogo
---

O código de barras 0049000006346, sem os zeros, ficava com 11 números; o banco recusava a página de 250 produtos, a exceção saía antes de salvar o ponto de parada e toda chamada repetia a mesma página, deixando as outras lojas sem leitura.

## Causa

Limpeza do código diferente da regra do banco, e exceção de gravação fora da contagem de falhas.

## Solução

sanear() descarta ou corrige cada linha antes do banco; gtinValido tem uma forma só e aplicá-la de novo não muda; erro de gravação e de comparação conta como falha do dia e a rotina segue.

## Prevenção

Rotina em fatias: toda exceção salva o estado e conta; testar com a linha que o banco recusa, não só com dado bom.
