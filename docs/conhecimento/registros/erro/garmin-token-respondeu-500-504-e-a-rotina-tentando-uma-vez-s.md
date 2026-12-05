---
titulo: Garmin: token respondeu 500/504 e a rotina, tentando uma vez só, ficou 5 dias sem sincronizar
tipo: erro
categoria: garmin
tags: garmin, token, rotina
estado: ativo
origem: Saúde 05/12/2026
data: 2026-12-05
---

## Causa

De 30/11 a 05/12/2026 a Garmin respondeu 504 (e depois 500) ao pedir o token; a rotina das 9h UTC pedia uma vez só, falhava e pulava dias, treinos, extras e rotas. Antes disso o 504 já tinha ocorrido em 25/11 e 01/12. Leitura em rotina_log (garmin_token.erro); sem 401, então a chave não expirou.

## Solução

token() em supabase/functions/garmin/index.ts tenta até 4 vezes (pausas 0, 2, 5 e 9 s) em 5xx, 429 e falha de rede; 401 e outros 4xx param na hora; o erro final traz o último status e o número de tentativas.

## Prevenção

Se continuar falhando depois das tentativas, o problema é da Garmin ou da chave: conferir rotina_log e o painel de chaves da Garmin antes de mexer no código.

## Atualização (05/12/2026)

Função garmin v29 publicada pelo conector (o workflow garmin-publicar falhou por falta do segredo SUPABASE_ACCESS_TOKEN no Environment). Rotina disparada à mão: as 4 tentativas voltaram 500 (rotina_log id 38, "após 4 tentativas"). Logo o 500 é persistente, não passageiro: as novas tentativas não resolvem sozinhas. Hipóteses a conferir pelo dono: chave pessoal da Garmin revogada ou regenerada, ou queda do serviço da Garmin. Próximo passo: gerar chave nova na Garmin e gravar em Edge Functions → Secrets (GARMIN_PERSONAL_API_KEY).
