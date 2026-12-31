---
titulo: Saúde: a IA explica exames, remédios e sintomas; a informação geral sai separada; um aviso médico só
tipo: decisao
categoria: produto
tags: saude, ia, rac-ia, pergunta
estado: ativo
origem: dono, revisão de autonomia e governança (31/12/2026)
data: 2026-12-31
relacionados: decisao/pergunte-ao-rac-pagina-propria-com-fontes, decisao/recomendacao-do-dia-regra-pura-do-rac-so-reduz-a-prontidao-s
---

SAUDE_POSTURA (acoes.ts) vale para saude.*, sinais.explicar e rac.pergunta: explica com a incerteza dita, sem fechar diagnóstico nem decidir remédio, e indica profissional quando o caso pede. saude.pergunta e rac.pergunta devolvem também geral, a informação que não vem dos registros; a tela mostra num bloco rotulado (iaGeral). O aviso médico fixo é só o do fim da página Saúde.

## Motivo

O dono quer explicação útil, sem aviso genérico repetido. Os números de resposta continuam conferidos com os fatos; os de geral não, por isso ficam separados.
