---
titulo: Memórias: aviso de sucesso sumia antes de ser lido
tipo: erro
categoria: interface
tags: memorias, aviso
estado: ativo
origem: Lote 26/12/2026
data: 2026-12-26
---

## Causa

mmDesenhar apagava MMS.msg no primeiro desenho, que era o de carregando; o desenho com os dados saía sem o aviso.

## Solução

O aviso só é apagado quando não está carregando; quem troca de rota não chama mmCarregar, porque a rota já recarrega.

## Prevenção

Aviso de tela que recarrega só sai depois do desenho final; teste espera o texto do aviso.
