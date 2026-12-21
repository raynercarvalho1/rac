---
titulo: Central Fiscal: a nota lida fica logo abaixo do envio, com itens e valores à vista (21/12/2026)
tipo: decisao
categoria: fiscal
tags: fiscal, ux, central-fiscal
estado: ativo
origem: pedido do dono, 21/12/2026
data: 2026-12-21
relacionados: decisao/entrada-de-nota-curta-resumo-salvar-compra-e-detalhes-recolh
---

Arquivos: js/fiscal.js (fxItensLista, fxCartao, renderFiscal), js/fiscal-email.js (fxeMontar, fxeMostrar), css/rac.css. Site 2026-12-21.3. Ajusta a entrada curta de 30/11/2026: os itens saem de Detalhes; o resto continua recolhido.

## Motivo

O dono lia a nota e precisava rolar por outros quadros para achá-la, e "Ver os itens" não trazia valor unitário nem total. Decidido: nada entre a escolha do arquivo e a nota lida, e a lista de itens com quantidade, unitário, desconto e total sempre à vista. O corte em 12 itens (acima de 15) é escolha técnica, para o "Estou de acordo" não ficar longe.
