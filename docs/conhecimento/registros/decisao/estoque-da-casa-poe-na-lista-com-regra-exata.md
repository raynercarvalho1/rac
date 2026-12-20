---
titulo: Estoque da casa põe na Lista sozinho só o que é regular e já passou do intervalo, com Desfazer; remédio entra pelo "Acabou"
tipo: decisao
categoria: produto
tags: lista, estoque, remedios, automacao
estado: ativo
origem: Lote 5 da auditoria
data: 2026-12-20
relacionados: decisao/roteiro-10-lotes-auditoria-2026-12-20, decisao/retrospectiva-semanal-pelos-provedores-e-acabando-pela-mesma-regra, decisao/remedios-em-casa-tabela-da-casa-fernanda-ve-e-cadastra
---

Na Lista, na sessão do dono, NUCLEO.estoqueAutomaticos escolhe das sugestões de "Possivelmente acabando" só o que está "acabando", tem 4 compras ou mais e intervalos regulares (todos entre metade e 1,5 vez a mediana). Esses itens entram sozinhos na Lista, uma vez por ciclo (marca em pessoal.estoqueAuto com a última compra), com o aviso "O RAC pôs na Lista", Desfazer e a marca "pelo RAC". O resto continua sugestão. Na tela Remédios, "Acabou" sem outra caixa boa em casa põe o remédio na Lista com Desfazer (NUCLEO.remediosParaRepor); a Lista mostra "Remédios para repor" com "+ Lista" por clique, para dono e casa.

## Motivo

O roteiro aprovado pelo dono deixa a automação gravar direto só com regra exata e desfazer; com dúvida vira sugestão. Item da Lista pode ser tirado (diferente da nota fiscal), então há desfazer. A regra estrita evita pôr o que é irregular. Supera o "nada é adicionado sozinho" da Entrega 2 do assistente. As marcas são chave do dono (a casa não grava pessoal), por isso a adição sozinha roda só na sessão dele.
