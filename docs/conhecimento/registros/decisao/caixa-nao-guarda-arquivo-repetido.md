---
titulo: Caixa de entrada não guarda arquivo repetido; foto parecida só é avisada
tipo: decisao
categoria: produto
tags: caixa, atalho, memorias, duplicidade
estado: ativo
origem: Pedido do dono 24/12/2026
data: 2026-12-24
relacionados: decisao/caixa-inteligente-e-gps-exato-das-fotos
---

O dono pediu garantia de não duplicar o que envia do celular. cap_repetido (113) compara o conteúdo (hash igual ao de public.arquivos) com Memórias e com a Caixa, no atalho e no site. Descartado e lixeira não contam. Item sem o arquivo no bucket também não conta: recusar o reenvio perderia o arquivo. Mesma data e hora com conteúdo diferente (foto reenviada com local, editada, convertida) entra e ganha o aviso "Pode ser repetida"; nunca é descartada sozinha.

## Motivo

O iPhone muda o nome do arquivo, então nome não serve. Fotos em sequência caem no mesmo segundo, então a data só serve de aviso. Só o aviso é escolha técnica; o pedido do dono foi não duplicar.
