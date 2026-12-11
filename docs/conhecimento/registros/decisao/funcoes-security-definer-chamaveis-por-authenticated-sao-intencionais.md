---
titulo: Funções SECURITY DEFINER chamáveis por authenticated são intencionais (aviso do Supabase revisado)
tipo: decisao
categoria: seguranca
tags: supabase, advisors, security-definer, rls
estado: ativo
origem: Faxina, 11/12/2026
data: 2026-12-11
---

## Decisão

O aviso "Signed-In Users Can Execute SECURITY DEFINER Function" do Supabase (24 funções em 11/12/2026) fica como está: nenhuma permissão revogada.

## Motivo

Revisão uma a uma (site, regras de RLS e outras funções): 12 são chamadas pelo site (memorias, fiscal, sistema, seguranca, prov-lugares e o rac_iniciar_espacos); rac_aal_ok, dono_da_casa, rac_pode_no_espaco, rac_papel_no_espaco, ws_pode_na_pagina, cap_arquivo_pode e nf_path_registrado são usadas em políticas de RLS e precisam de EXECUTE para o papel authenticated; rac_espaco_criar, _arquivar, _membro_definir, _membro_remover, _membros e rac_meus_espacos são a API de espaços da 070, conferem auth.uid(), papel e MFA dentro da função e têm teste (tests/espacos_sql.test.mjs). anon não executa nenhuma. Revogar quebraria o RLS ou a API sem ganho de segurança.

## Relacionados

Também ficam como estão: pg_net no schema public (a extensão não pode ser movida de schema) e rac_segredos e seguranca_catalogo sem política (de propósito: ninguém de fora lê). A proteção contra senha vazada (Leaked password protection) só existe no plano Pro do Supabase; o projeto está no plano Free, então o aviso do linter fica aceito (decisão do dono, 11/12/2026). Compensa: MFA (TOTP) exigido pela trava "mfa" da 022 nas tabelas pessoais.
