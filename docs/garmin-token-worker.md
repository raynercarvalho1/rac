# Worker rac-garmin-token (token da Garmin pela Cloudflare)

**Estado (05/12/2026): em prova.** Só vira o caminho padrão depois de a sincronização real funcionar (ver o histórico diário).

## Problema
Desde 30/11/2026 o endpoint de token da Garmin Personal API respondia **HTTP 500 (corpo vazio)** à chave do dono quando o pedido saía do Supabase (Edge Function `garmin`). Provado pela sonda de 05/12/2026: a chave existe (133 caracteres, sem espaço nem aspas); uma chave falsa recebe **401** (o endpoint está no ar); a chave real recebe **500**, com ou sem User-Agent e com ou sem corpo. Logo não é formato do pedido nem queda geral da Garmin.

## Hipótese testada
O 500 depende da origem do pedido. O Worker repete o MESMO pedido a partir da Cloudflare.

## Desenho
- `experimentos/rac-garmin-token-worker/`: Worker com uma rota, `POST /token`. Destino fixo no código (não é proxy aberto). Sem log, sem armazenamento.
- **Autenticação Supabase → Worker:** assinatura ECDSA P-256 de `POST /token <segundos>` (vale 60 s). A chave **privada** fica em `rac_segredos` (chave `garmin_relay`, só o servidor lê); a **pública** é a variável `GARMIN_RELAY_PUBLICA` do `wrangler.jsonc`. Nenhum segredo precisa ser cadastrado na Cloudflare.
- **Chave da Garmin:** continua só no Supabase (`GARMIN_PERSONAL_API_KEY`). A função a manda ao Worker no cabeçalho `x-garmin-key` (TLS, nunca em URL); o Worker a usa uma vez e não a devolve nem registra.
- A função `garmin` pede o token ao Worker e, se ele não estiver disponível ou falhar, volta ao caminho direto de antes. O resto da integração não muda.
- **URL do Worker:** derivada de `RAC_INBOX_WORKER_URL` (mesmo subdomínio da conta); `GARMIN_TOKEN_WORKER_URL` a substitui se existir. Não vai a log nem ao repositório.

## Publicação
Workflow manual `.github/workflows/garmin-token-worker-publicar.yml` (só `main`, Environment `cloudflare-production`, Wrangler do lockfile). Testes: `tests/garmin_token_worker.test.mjs`.
