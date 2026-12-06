# RAC · 24 · Auditoria de alinhamento entre repositório e produção

**Data:** 06/12/2026. **Commit main:** 8d01b6db093d9d32dd5f0d62de6f42a90e7e40ce (merge PR #215). Auditoria somente leitura; nenhum secret foi lido e nenhuma migration/função foi publicada nesta rodada.

## Resumo

| Camada | Evidência | Resultado |
|---|---|---|
| Site | sw.js e js/app.js = 2026-12-06.2 | Carimbos locais iguais; domínio não lido independentemente |
| Worker | rac-inbox-worker@p9.6, run #47696620942 | Publicado e confirmado |
| Migrations | 34 aplicadas | 071b/071c sem SQL-fonte versionado |
| Edge Functions | 9 registros ACTIVE; 8 funções operacionais + 1 neutralizada | `garmin-sonda` permanece registrada, mas não é utilizável |

## Site

sw.js declara VERSAO 2026-12-06.2; js/app.js declara MOD_VERSAO e VERSAO também em 2026-12-06.2. PR #213 consta mesclado e o histórico registra Pages publicado. A leitura direta de https://raynercarvalho.com.br/sw.js não foi concluída pela ferramenta disponível; portanto, não afirmo leitura independente do arquivo servido.

## Cloudflare · rac-inbox-worker

Run [#47696620942](https://github.com/raynercarvalho1/rac/actions/runs/47696620942), concluído com sucesso em 06/12/2026:
- Commit do pacote: 71707b528627bbaeafcf45d27fa19452c0fcbcec; carimbo rac-inbox-worker@p9.6.
- SHA-256: fa9109ee1cd72ab594125f178d8a08c3da94f4761f96e5093b2a421445349c5e.
- Deployment: 73b4b2bb-3738-44c0-9965-ce73a7956d5a; version ID: 8f35cc50-bd5d-4b03-b2a0-6fcae0f38992.
- RAC_CANAL_K1 presente antes/depois; migration_tag v1 conferida; nenhum secret criado, trocado ou removido.
- Health check aprovado: POST sem assinatura = 401 cabecalhos_invalidos; GET = 404. Jobs verificar e publicar = success.

O proprietário confirmou separadamente que a leitura de e-mail HTML do iCloud funcionou no RAC. O health check automatizado não abriu IMAP, não usou credencial iCloud e não enviou e-mail.

PR #215 corrigiu o gate de publicação: checks antigos/manuais deixaram de bloquear o deploy; o check oficial testes continua obrigatório. O run acima prova o fluxo corrigido.

## Supabase · migrations

list_migrations retornou 34 entradas aplicadas no projeto hofnhbxnfebfnncwxrds.

**[Resolvido no PR de recuperação] 071b e 071c:** os nomes e versões aplicadas foram confirmados no histórico Supabase (20261128111422 e 20261128111437). O commit histórico `85445510f585208355c5c48a3733c87b1adf7abe` preserva os comandos exatos integrados depois à 071: 071b revoga `PUBLIC`/`anon` em `bib_ref_valida(jsonb, uuid)` e concede EXECUTE a `authenticated`; 071c revoga `PUBLIC`/`anon` em `cap_item_guarda()` e `bib_item_guarda()`. Os arquivos foram recuperados como migrations próprias e cobertos por teste PGlite. Não reaplicar em produção: ambas já constam aplicadas. PR de recuperação registra o histórico e mantém os mesmos privilégios também na 071 para instalações novas.

**[Exceção intencional] 055 aplicada em supabase/propostas/:** os testes do Inbox/Monitor explicitamente tratam esse caminho como exceção histórica. O agendamento original de 10 min foi substituído pela migration 080 (2 min). Não mover sem ajustar testes e histórico.

**[Coerente]** 061 continua não aplicada, conforme decisão de manter consulta SEFAZ reservada. As migrations 080, 081 e 082 estão no repositório e em produção.

Histórico aplicado retornado: 051, 052, 053, 054, 055, 056, 057, 058, 059, 060, 062, 063, 064, 065, 066, 067, 068, 069, 050, 070, 071, 071b, 071c, 072, 073, 074, 075, 076, 077, 078, 079, 080, 081, 082. A 050 foi aplicada depois das 069; ordem de aplicação não precisa seguir a numeração. Ausência de 001–049 e 061 no histórico consultado não deve ser preenchida artificialmente.

## Supabase · Edge Functions

Produção lista 9 funções ACTIVE:

| Função | Revisão Supabase |
|---|---:|
| rac-ia | 27 |
| rac-newsletter | 16 |
| garmin | 32 |
| rac-arquivos | 5 |
| rac-inbox | 32 |
| rac-inbox-aviso | 3 |
| radar | 20 |
| monitor-alerta | 6 |
| garmin-sonda | 6 |

Revisões Supabase não são os carimbos funcionais do código. No repo foram confirmados rac-inbox@i4.11 e rac-arquivos@1.2; o histórico registra rac-inbox v32 e rac-arquivos v5.

**[Neutralizada · não utilizável] garmin-sonda:** ACTIVE v6 na produção, mas sem pasta correspondente na main. A fonte implantada encontrada é uma sonda temporária encerrada que responde HTTP 410; portanto, não oferece funcionalidade e não deve ser tratada como integração disponível. A função foi mantida registrada, sem exclusão. Na próxima auditoria, confirmar que continua respondendo 410, que não surgiram chamadas/dependências (incluindo pg_cron e funções SQL) e que permanece ausente da main. Só então reavaliar a remoção controlada. Não reativar nem substituir pela função `garmin`; são funções distintas.

**[Média] fiscal-consulta:** existe no repo, mas não aparece entre as funções ativas; coerente com a decisão de manter SEFAZ desligada.

**[Média] Radar:** supabase/functions/radar/index.ts diz “NÃO FOI PUBLICADA”, mas radar está ACTIVE v20. Comentário desatualizado. Isso não prova que todas as capacidades do Radar estejam ligadas: agendamento/descoberta dependem de migrations e configurações próprias.

**Limite:** inventário confirmou nome, estado, revisão e hash reportado, mas não houve comparação byte a byte de todos os bundles implantados contra a main.

## Documentos atualizados neste lote

Guia docs/inbox-worker-deploy.md (p9.6 e evidências), histórico diário, mapa, decisões/pendências, docs/radar.md e RAC Knowledge. Documento 24 concentra evidências e limites.

## Próximos passos

1. **Concluído no PR de recuperação:** restaurar os arquivos históricos 071b/071c e cobrir seus privilégios em teste.
2. **garmin-sonda neutralizada e documentada:** na próxima auditoria, repetir as verificações descritas acima; a remoção não está autorizada nem é necessária para considerá-la indisponível. Corrigir o comentário do Radar.
3. Comparar bundles das Edge Functions com a main, função por função.
4. Ler independentemente o sw.js servido pelo domínio.
5. Validar Inbox HTML no iPhone 16 Pro Max, se ainda não feito nesse aparelho.

**Conclusão:** Worker p9.6 publicado e confirmado; carimbos locais do site coerentes. A cadeia de migrations e o inventário de Edge Functions ainda têm divergências; a auditoria global não está encerrada.


**[Radar pausado para melhorias futuras — 06/12/2026]** A investigação confirmou execução técnica do cron, mas a descoberta retornou `pulada: desligada` (não há configuração `radar-descoberta` para a conta; padrão do código é desligado). A conta tem quatro itens monitorados, três lojas ativas e nenhuma oferta em `radar_ofertas` na consulta. O Radar fica marcado como pausado para uso operacional. **O cron 045 permanece ativo**; portanto, a pausa não é uma desativação técnica completa. Não foram alterados cron, credenciais, limites, funções ou dados. Retomar somente após melhoria e validação ponta a ponta, com decisão explícita do dono.
