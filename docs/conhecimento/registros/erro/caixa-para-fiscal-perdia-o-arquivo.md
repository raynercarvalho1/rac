---
titulo: Caixa → Central Fiscal abria a tela sem o arquivo anexado
tipo: erro
categoria: codigo
tags: captura, caixa, fiscal, anexo
estado: ativo
origem: revisão da Central de Ações, 21/12/2026
data: 2026-12-21
---

## Causa

Ao confirmar um item da Caixa sugerido como nota fiscal, cxConfirmar só navegava para #fiscal; o arquivo (foto, PDF ou XML) ficava no armazenamento da captura e a Central Fiscal abria vazia.

## Solução

cxParaFiscal junta os anexos (da fila local ou do bucket captura), monta os File e entrega à Central Fiscal por capPedir(rota,"fiscal","arquivos",{arquivos}); a tela lê sozinha quando todos são XML. Se o download falhar, avisa e navega mesmo assim.

## Prevenção

Toda passagem entre módulos com arquivo usa capPedir/capTomar levando os dados, nunca só o endereço; há teste em captura_contextual.test.mjs.
