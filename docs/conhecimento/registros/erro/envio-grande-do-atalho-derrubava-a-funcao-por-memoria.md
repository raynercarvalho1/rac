---
titulo: Envio grande do atalho derrubava a função garmin por memória
tipo: erro
categoria: integracao
tags: atalhos, captura, garmin, limites
estado: ativo
origem: Registros da função garmin em 25/12/2026
data: 2026-12-25
relacionados: erro/atalhos-junta-varios-arquivos-num-campo-so
---

## Causa

A função lia o JSON inteiro (req.json) com todos os arquivos em Base64. Acima de 40 MB o código recusava (413); perto de 100 MB a plataforma encerrava (546, WORKER_RESOURCE_LIMIT: 256 MB de memória, 2 s de processamento).

## Solução

lerPedido (garmin/captura.ts) lê o corpo em fluxo e entrega cada arquivo ao terminar; limites em CAP_ARQ_TOTAL (150 MB por envio; 100 MB com o Base64 quebrado em linhas) e CAP_ARQ_MAX (25 MB por arquivo).

## Prevenção

Corpo grande em Edge Function se lê em fluxo, nunca com req.json. Nunca responder sem consumir o corpo (descartar): a plataforma segura a conexão até dar 502. Antes de subir os limites, medir processamento e memória com o código real.
