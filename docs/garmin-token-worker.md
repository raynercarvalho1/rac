# Worker rac-garmin-token (token da Garmin pela Cloudflare)

**Estado (05/12/2026): validado em produção.** A função `garmin` v30 pede o token ao Worker primeiro; a rotina manual (`rotina_log` id 39) terminou `ok: true` com `garmin_token_via: "worker"`, 6 dias, 200 treinos, extras e rotas gravados, e `garmin_dia` voltou a avançar até 05/12.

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

## Função e rastreio
- `token()` tenta o Worker (pedido assinado) e, só se ele falhar, o caminho direto (4 tentativas em 5xx/429). A rotina grava `garmin_token_via` (`worker` ou `direto`) em `rotina_log.resumo`, nunca o token.
- Se o Worker sumir, a rotina continua pelo caminho direto (hoje devolve 500; o erro final cita as duas causas).
- O dono gravou `SUPABASE_ACCESS_TOKEN` no Environment `supabase-producao` em 11/12/2026. A CLI 3.6.0 pede confirmação antes de publicar e, sem terminal, não publica; por isso o comando do `garmin-publicar.yml` passou a levar `--yes`.
- O health check do workflow tenta por até ~60 s (a publicação demora a propagar).

## Repescagem à tarde (11/12/2026)

Mesmo com o Worker, a Garmin respondeu 500/504 pelos dois caminhos de 06 a 08/12/2026 e a rotina das 6h perdeu esses dias. A migration `supabase/084_garmin_repescagem.sql` cria o job `garmin-repescagem` (13h15 e 18h15 de Brasília), que chama a função `garmin` com `{"tipo":"garmin_repescagem"}` e a senha da rotina. A função (`repescagemGarmin` em `index.ts`) só age se `garmin_dia` não tiver nada gravado hoje; então roda só token, dias, treinos, extras e rotas, sem push, chuva, agenda nem backup, e não escreve no `rotina_log` (a 068 tira da função a leitura do resumo). Falha vai para `erros` com origem "rotina: … (repescagem)". Teste: `tests/garmin_repescagem.test.mjs`.
