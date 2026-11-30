---
titulo: Bloco @media duplicado sem a chave final aninhou a regra da Fernanda e mudou o menu dela
tipo: erro
categoria: visual
tags: metis, css, fernanda
estado: ativo
origem: Metis Etapa 5
data: 2026-11-29
guarda: tests/guardas_erros.test.mjs
---

Sintoma: no desktop, o menu lateral da Fernanda mostrou os títulos de grupo do dono (Minha Casa, Minha Biblioteca, Descobrir, Minha Vida, Sistema). Visto na comparação pixel a pixel antes do PR; os testes estáticos passavam.

## Causa

Ao duplicar por script as regras do #mercado, o trecho do @media (max-width:860px) foi copiado sem a chave de fechamento, e as regras seguintes (inclusive html.casa #navgrp h4.areat{display:none}) ficaram aninhadas no media.

## Solução

Chave restaurada; o teste design_system passou a exigir que a regra da casa esteja no nível principal da folha; tests/mercado_visual.test.mjs confere o menu da Fernanda no navegador.

## Prevenção

Depois de qualquer edição de CSS por script, conferir o equilíbrio de chaves e comparar capturas da Fernanda contra a main (script com rolagem normalizada).
