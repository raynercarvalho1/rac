---
titulo: Nota fixa saiu da Minha Casa e virou o cartão Nota do RAC Hoje, logo abaixo do tempo (18/12/2026)
tipo: decisao
categoria: interface
tags: hoje, nota, minha-casa, cartoes
estado: ativo
origem: pedido do dono, 18/12/2026
data: 2026-12-18
relacionados: decisao/nota-fixa-se-edita-direto-na-minha-casa-e-capturar-mostra-o
---

Cartão 'nota' é o primeiro de NUCLEO.CRT_HOJE (aparece logo depois da faixa do tempo; com ordem salva, o crtNormalizar o põe no topo). Guardado na chave 'nota-hoje' (PESSOAL, {titulo, texto}, só do dono, já entra no backup); escreve e edita no próprio cartão (hjNotaPintar em js/hoje.js) e grava ao Salvar por pessoalGravar. O widget nota.fixa da página Minha Casa do dono foi retirado e o texto passou para a chave 'nota-hoje'; o tipo de widget nota.fixa continua no catálogo para outras páginas.

Desde 30/12/2026 a nota fica depois dos acessos rápidos, e vazia ocupa só uma linha (decisao/validacao-de-design-topo-do-hoje-capturas-e-voltar-flutuante).

## Motivo

Pedido do dono: ver a nota (lembretes do dia) na tela Hoje, abaixo da caixa azul do tempo. Ficar fora da Minha Casa também evita que um recado particular apareça em página que pode ser compartilhada.
