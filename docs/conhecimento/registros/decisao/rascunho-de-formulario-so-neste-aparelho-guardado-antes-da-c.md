---
titulo: Rascunho de formulário só neste aparelho, guardado antes da câmera e apagado só com o Salvar confirmado
tipo: decisao
categoria: interface
tags: mobile, rascunho, formulario, camera
estado: ativo
origem: 11/12/2026, Lote 4 do RAC Mobile
data: 2026-12-11
relacionados: decisao/rac-mobile-pwa-instalada-camada-mobile-no-mesmo-codigo-sem-c
---

## Motivo

O iPhone pode recarregar o app instalado com a câmera ou a galeria abertas; o que estava digitado e as fotos já escolhidas se perdiam. Rascunho no banco exigiria tabela, RLS e backup, e a perda acontece neste aparelho. Regra: texto em localStorage (rac-rasc:<pessoa>:<formulário>) e fotos em IndexedDB (rac-rascunho); guardar no pointerdown/click que abre a câmera ou a galeria, a cada digitação e no visibilitychange/pagehide; apagar só com o Salvar confirmado pelo banco, Cancelar ou Descartar; validade de 7 dias; por pessoa; apagado ao sair da conta. Formulário novo usa RACrascunho.ligar(chave,{raiz,campos,arquivos,abre,extra,aplicar,aviso}) e lê as fotos por r.arquivos(nome). Leitura por IA nunca recomeça sozinha na recuperação. O id do lançamento vai no rascunho para a repetição não duplicar.
