---
titulo: Botões do Design System invisíveis: variantes rkBtn inexistentes (primario) e fantasma em fundo claro
tipo: erro
categoria: design-system
tags: rkbtn, design-system, memorias
estado: ativo
origem: RAC Memórias 02/12/2026
data: 2026-12-02
---

## Causa

rkBtn só monta a classe rac-btn--<tipo>; as variantes que existem em css/rac.css são pri, sec, ter, perigo, icone e fantasma (esta para fundo escuro/hero). Usar primario deixou o botão sem estilo e fantasma em fundo claro ficou quase invisível; os testes de tela passaram porque só conferem texto e tamanho.

## Solução

Trocar para pri (principal), sec, ter (discreto) e perigo (excluir).

## Prevenção

Antes de usar rkBtn/rkLink, conferir as variantes com grep -o 'rac-btn--[a-z]*' css/rac.css e validar com captura de tela (scripts/validacao_visual_*), não só com o teste de tela.
