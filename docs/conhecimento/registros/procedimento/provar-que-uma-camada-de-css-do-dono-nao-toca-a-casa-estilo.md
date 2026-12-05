---
titulo: Provar que uma camada de CSS do dono não toca a casa: estilo calculado com e sem a folha
tipo: procedimento
categoria: visual
tags: rac-tech, casa, validacao, css
estado: ativo
origem: PR #174, 04/12/2026
data: 2026-12-04
---

Para camada nova do dono (ex.: css/rac-tech.css): no Chromium (tests/_app_simulado.mjs, papel casa), ler getComputedStyle (cor, fundo e imagem de fundo, cor e raio da borda, fonte, tamanho e peso, espaçamento, sombra, display e largura) de todos os elementos com a folha ligada e com link.disabled=true, nos dois temas, em 1440 e 440, e exigir igualdade. Complementa a comparação de capturas antes × depois (scripts/validacao_visual_comparar.py). Exemplo pronto em tests/rac_tech.test.mjs. Cuidado: filhos de um contêiner flex têm display calculado block, não inline; para conferir se um elemento aparece, medir getBoundingClientRect.
