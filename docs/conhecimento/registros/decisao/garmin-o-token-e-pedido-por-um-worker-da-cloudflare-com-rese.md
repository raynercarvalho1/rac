---
titulo: Garmin: o token é pedido por um Worker da Cloudflare, com reserva direta
tipo: decisao
categoria: garmin
tags: garmin, cloudflare, worker, token
estado: ativo
origem: Garmin 05/12/2026
data: 2026-12-05
relacionados: erro/garmin-token-respondeu-500-504-e-a-rotina-tentando-uma-vez-s
---

## Motivo

O endpoint de token da Garmin responde 500 à chave do dono só quando o pedido sai do Supabase (chave falsa recebe 401; pela Cloudflare a chave real recebe 200). A função garmin pede o token ao Worker rac-garmin-token com pedido assinado (ECDSA P-256; privada em rac_segredos chave garmin_relay, pública em GARMIN_RELAY_PUBLICA no wrangler.jsonc) e só cai no pedido direto se o Worker falhar. A chave Garmin vai só no cabeçalho x-garmin-key. Validado em produção: rotina_log 39 ok com garmin_token_via worker. Detalhe em docs/garmin-token-worker.md.
