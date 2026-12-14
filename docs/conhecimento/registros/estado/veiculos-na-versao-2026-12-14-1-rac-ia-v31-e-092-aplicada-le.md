---
titulo: Veículos na versão 2026-12-14.1: rac-ia v31 e 092 aplicada (leitura real do abastecimento para dono e casa)
tipo: estado
categoria: veiculos
tags: veiculos, versao, estado, rac-ia
estado: ativo
origem: 14/12/2026, PR #270 (85f4b4d), migration 092; ajuste do iPhone na 2026-12-14.2
data: 2026-12-14
relacionados: estado/minhas-financas-na-versao-2026-12-13-1-091-aplicada-funcao-m
---

Supera estado/minhas-financas-na-versao-2026-12-13-1-091-aplicada-funcao-m quanto à versão do site (Minhas Finanças segue como lá descrito). Site 2026-12-14.1 no ar (sw.js conferido). rac-ia versão 31 publicada pelo workflow rac-ia-publicar.yml, 9 arquivos iguais à main, verify_jwt desligado. 092 aplicada: abastecimento.interpretar em acoes_reais, acoes_casa e acoes_reais_casa, modo REAL, limite R$ 50. Primeira leitura real com foto feita pelo dono no iPhone e aprovada (preencheu litros, total, preço, hora e posto e apontou a data diferente). O teste no iPhone mostrou data e hora invadindo o campo vizinho, corrigido na versão 2026-12-14.2 (erro/data-e-hora-nativas-do-iphone-invadem-o-campo-vizinho-na-grade), no ar desde o PR #272 (6e1a87d) e conferida pelo dono no iPhone. Conferir pela versão ativa da rac-ia, por ia_config e pelo sw.js servido.
