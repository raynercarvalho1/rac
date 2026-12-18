---
paths:
  - "supabase/**"
---
# Banco e Edge Functions (regra por caminho; o resumo e o porquê estão no CLAUDE.md)

- Banco: arquivo numerado em `supabase/` (pode rodar de novo sem erro), RLS ligado, `revoke all ... from anon`, tabela em `tests/seguranca.test.mjs`; tabela pessoal nova entra no backup (`NUCLEO.SEG_TABELAS`) e ganha a trava "mfa" da 022. Procedimento completo em `docs/nuvem.md` (seção de operação de produção).
- Produção na ordem SQL → função → site: leia o estado real antes (`list_migrations`, `list_tables`, versão ativa da função) e confira por leitura depois. `apply_migration` usa o texto do arquivo `supabase/NNN_*.sql`; depois troque o cabeçalho para "aplicada" com a data.
- Edge Function: publique pelo workflow da `main` quando existir (`garmin-publicar.yml`, `rac-ia-publicar.yml`, `radar-publicar.yml`, `funcoes-publicar.yml`) e confira a versão ativa. Toda notificação passa por `public.notif_destinos` (nenhuma função lê `push_inscricoes`; há teste). Toda IA passa pela `rac-ia`.
- Isolamento: a Fernanda (papel casa) nunca recebe notificação nem vê Minhas Finanças, custos de IA, saúde ou e-mail; política nova confere o papel no banco, não só na tela.
- Antes do merge, peça a revisão do subagente `revisor-rac`.
