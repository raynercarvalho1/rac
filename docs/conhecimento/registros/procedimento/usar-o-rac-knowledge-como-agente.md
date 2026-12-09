---
titulo: Usar o RAC Knowledge como agente
tipo: procedimento
categoria: processo
tags: knowledge, agentes
estado: ativo
origem: docs/conhecimento.md
data: 2026-11-20
relacionados: regra/documentar-ao-concluir-o-lote
---

Antes de implementar numa área: `node scripts/conhecimento.mjs antes "a tarefa"` (ou Grep em `docs/conhecimento/registros`). Ao concluir, antes do commit: registrar o que é novo e reutilizável (decisão nova com motivo, erro relevante com causa-raiz, solução e prevenção, procedimento alterado, estado atualizado; `novo` ou editar o `.md`), rodar `indice` e `verificar`, e commitar tudo com o lote. Nada de novo: nada a registrar, sem linha obrigatória no relatório (desde 09/12/2026). O dono importa para o site em RAC Knowledge → ⇄ Repositório.
