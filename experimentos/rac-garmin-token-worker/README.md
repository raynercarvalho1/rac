# rac-garmin-token (Worker)

Intermedia **só** o pedido de token da Garmin Personal API (`POST /token`). Motivo e decisão: `docs/garmin-token-worker.md`.
Publicação: workflow manual `.github/workflows/garmin-token-worker-publicar.yml` (só `main`, Environment `cloudflare-production`).
Código: `src/index.mjs`. Testes: `tests/garmin_token_worker.test.mjs`.
