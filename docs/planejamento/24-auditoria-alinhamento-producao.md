# RAC · 24 · Auditoria de alinhamento entre repositório e produção

**Data:** 06/12/2026. **Commit main:** 8d01b6db093d9d32dd5f0d62de6f42a90e7e40ce (merge PR #215). Auditoria somente leitura; nenhum secret foi lido e nenhuma migration/função foi publicada nesta rodada.

## Resumo

| Camada | Evidência | Resultado |
|---|---|---|
| Site | sw.js e js/app.js = 2026-12-06.2 | Carimbos locais iguais; versão servida confirmada pelo proprietário no navegador |
| Worker | rac-inbox-worker@p9.6, run #47696620942 | Publicado e confirmado |
| Migrations | 34 aplicadas | 071b/071c sem SQL-fonte versionado |
| Edge Functions | 9 registros ACTIVE; 8 funções operacionais + 1 neutralizada | `garmin-sonda` permanece registrada, mas não é utilizável |

## Site

sw.js declara VERSAO 2026-12-06.2; js/app.js declara MOD_VERSAO e VERSAO também em 2026-12-06.2. PR #213 consta mesclado e o histórico registra Pages publicado. A leitura direta de https://raynercarvalho.com.br/sw.js não foi concluída pela ferramenta disponível. Em 06/12/2026, o proprietário conferiu o arquivo no navegador e confirmou que `VERSAO` exibida é `2026-12-06.2`, igual ao `sw.js` e `js/app.js` da `main`. Esta confirmação é feita pelo proprietário; não equivale a uma captura independente automatizada do conteúdo pelo assistente.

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

**[Resolvido documentalmente] Radar:** a auditoria de código confirmou que as diferenças entre o `index.ts` implantado e a `main` são apenas três comentários antigos (status de publicação, migration 045 e inclusão da descoberta). O código funcional e os demais arquivos comparados coincidem. O comentário foi corrigido na main; nenhuma republicação é necessária para essa correção.

**Auditoria de arquivos-fonte concluída em 06/12/2026:** foram comparados 56 arquivos retornados pelo Supabase para as oito funções com pasta correspondente na `main`: 52 idênticos caractere por caractere; 2 diferem apenas por CRLF/LF (`rac-newsletter/index.ts` e `rac-newsletter/rotina.ts`); 1 (`garmin/index.ts`) tem duas diferenças de representação Unicode equivalentes; e 1 (`radar/index.ts`) tem somente três comentários desatualizados, já corrigidos na `main`. A função `radar` v20 contém 16 arquivos e não inclui `mercadolivre.ts`. A ausência é intencional no estado atual: `radar/index.ts` não importa esse módulo, e a busca no repositório encontrou seu uso apenas nos testes; o arquivo é um mapeador isolado da API oficial, ainda sem integração OAuth/credencial e sem chamada operacional. Portanto, não é uma divergência funcional entre produção e `main`, mas uma implementação parcial planejada e testada com dados fictícios. `garmin-sonda` continua sem pasta na `main`, como esperado para a sonda encerrada. `fiscal-consulta` está no repositório, mas não aparece no inventário de funções ativas. A comparação é dos arquivos-fonte retornados pela API do Supabase, não de um bundle compilado independente.

## Documentos atualizados neste lote

Guia docs/inbox-worker-deploy.md (p9.6 e evidências), histórico diário, mapa, decisões/pendências, docs/radar.md e RAC Knowledge. Documento 24 concentra evidências e limites.

## Próximos passos

1. **Concluído no PR de recuperação:** restaurar os arquivos históricos 071b/071c e cobrir seus privilégios em teste.
2. **garmin-sonda neutralizada e documentada:** na próxima auditoria, repetir as verificações descritas acima; a remoção não está autorizada nem é necessária para considerá-la indisponível. Corrigir o comentário do Radar.
3. **Concluído em 06/12/2026:** comparar os arquivos-fonte das oito Edge Functions operacionais com a main; nenhuma diferença funcional foi encontrada. Manter a comparação como etapa de rotina antes de futuras publicações.
4. **Concluído em 06/12/2026:** proprietário confirmou no navegador `VERSAO = 2026-12-06.2` no `sw.js` servido pelo domínio, alinhado com a `main`.
5. **Concluído em 06/12/2026:** proprietário confirmou que já realizou o teste no iPhone 16 Pro Max e que a leitura de e-mail HTML funciona corretamente.

**Conclusão — auditoria encerrada em 06/12/2026:** Worker p9.6 publicado e confirmado; carimbos locais do site coerentes; arquivos-fonte das oito Edge Functions operacionais alinhados com a main, sem divergências funcionais identificadas; versão do `sw.js` servido confirmada pelo proprietário no navegador; e leitura de e-mail HTML validada pelo proprietário no iPhone 16 Pro Max. Não restam pendências desta auditoria. A leitura automatizada independente do `sw.js` não foi possível, limitação registrada acima.


**[Radar pausado para melhorias futuras — 06/12/2026]** A investigação confirmou execução técnica do cron, mas a descoberta retornou `pulada: desligada` (não há configuração `radar-descoberta` para a conta; padrão do código é desligado). A conta tem quatro itens monitorados, três lojas ativas e nenhuma oferta em `radar_ofertas` na consulta. O Radar fica marcado como pausado para uso operacional. **O cron 045 permanece ativo**; portanto, a pausa não é uma desativação técnica completa. Não foram alterados cron, credenciais, limites, funções ou dados. Retomar somente após melhoria e validação ponta a ponta, com decisão explícita do dono.
