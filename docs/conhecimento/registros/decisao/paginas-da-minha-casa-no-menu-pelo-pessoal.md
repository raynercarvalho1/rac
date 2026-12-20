---
titulo: Páginas da Minha Casa no menu ficam em pessoal.menuPaginas, não no banco do Workspace
tipo: decisao
categoria: arquitetura
tags: workspace, menu, rotas, pessoal
estado: ativo
origem: Lote 3 da auditoria
data: 2026-12-20
relacionados: decisao/roteiro-10-lotes-auditoria-2026-12-20
---

O atalho de uma página da Minha Casa no menu lateral é preferência do dono, guardada em pessoal.menuPaginas ([{id, titulo}], até 8) e desenhada por rotasPaginasMenu (js/rotas.js), logo abaixo da Minha Casa e escondida se ela estiver pausada. Renomear e arquivar a página acertam o atalho (wkMenuSincronizar).

## Motivo

A coluna workspace_paginas.ambiente tem check com outro significado (ambientes do novo RAC) e o menu já é personalização pessoal do dono (pessoal.menu, pessoal.modulos); assim não precisa de migration e o menu da casa (Fernanda) nunca muda.
