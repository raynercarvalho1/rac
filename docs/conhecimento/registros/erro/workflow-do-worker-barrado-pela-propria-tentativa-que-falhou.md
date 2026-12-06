---
titulo: Workflow de publicação do Worker barrado pela própria tentativa que falhou
tipo: erro
categoria: inbox
tags: inbox, worker, workflow, publicacao
estado: resolvido
origem: publicação do Worker p9.6, 06/12/2026
data: 2026-12-06
relacionados: estado/inbox-lote-12-html-seguro-funcao-i4-11-site-2026-12-05-18
---

Sintoma: a 2ª execução de rac-inbox-worker-publicar.yml falhou com "Há verificação reprovada neste commit", embora o CI (testes) do commit estivesse verde.

## Causa

O workflow roda na ponta da main, que era o próprio commit a publicar. A 1ª execução falhou (versao_esperada ficou no padrão p9.5) e seus jobs "verificar"/"publicar" viraram check runs reprovados NESSE commit; a checagem "nenhuma verificação reprovada" passou a enxergá-los.

## Solução

A checagem ignora os jobs do próprio workflow (select(.name != "verificar" and .name != "publicar")), com teste em rac_inbox_worker_publicar_workflow; o padrão de versao_esperada passou para p9.6.

## Prevenção

Ao subir a versão do Worker, atualizar também o default do workflow.
