---
titulo: Minhas Finanças: sem par no RAC, a natureza segue a categoria do Open Finance (Same person transfer e Credit card payment)
tipo: decisao
categoria: financas
tags: minhas-financas, pluggy, transferencias, categorias
estado: ativo
origem: 13/12/2026, primeira conexão real
data: 2026-12-13
relacionados: decisao/minhas-financas-modulo-so-do-dono-tabelas-mf-sem-service-rol
---

NUCLEO.mfClassificar procura primeiro o par entre as contas do RAC. Sem par: provedor_categoria Same person transfer vira transferência, e Credit card payment vira pagamento de fatura (conta saindo, cartão entrando). A natureza escolhida pelo dono vence sempre. Gambling e lottery vão para lazer; fees, overdraft e late payment para impostos (pluggy.ts, função v4, com os registros antigos recategorizados quando categoria_manual é falso).

## Motivo

Na primeira conexão real, 380 lançamentos vieram como Same person transfer (251 saídas e 129 entradas) e muitos não tinham par entre as contas conectadas (banco não conectado, investimento). Contados como receita e despesa, inflavam os dois lados. Credit card payment sem descrição reconhecível virava despesa ou estorno.
