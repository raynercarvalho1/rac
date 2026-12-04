---
titulo: Auditoria visual de 04/12/2026: barra de 5 itens e fundações de acessibilidade
tipo: decisao
categoria: design
tags: visual, navegacao, barra, acessibilidade
estado: ativo
origem: auditoria visual (Impeccable) aprovada pelo dono em 04/12/2026
data: 2026-12-04
relacionados: decisao/metis-3-6-0-e-a-referencia-visual-oficial-do-dono-aplicada-s
---

## Motivo

O dono aprovou a auditoria visual e decidiu a barra inferior do celular com 5 itens: Hoje, Inbox, Saúde, Compras e Esportes. Casa e MBA saem da barra (seguem no menu lateral); o botão Menu da barra sai (o menu abre pelo ☰ do cabeçalho). Só entra na barra a rota com o campo barra no registro. Lote 1 e 2 aplicados só em html.logado:not(.casa): borda de campo --rac-linha-campo com contraste mínimo de 3:1 (claro #7B8CA3, escuro #6A84A6; é um desvio consciente do Metis, que usava gray-300), texto de apoio nunca abaixo de 12 px, alvos de 44 px em .hb e links de seção no celular, ← flutuante escondido (fica o do cabeçalho), folga no fim da página para o botão + e NUCLEO.erroHumano para erro técnico do navegador. Lotes 3 a 6 (padrão de página, telas legadas, Mercado e densas, ícones SVG no lugar de emoji, unificação das duas camadas de tokens) seguem pendentes.
