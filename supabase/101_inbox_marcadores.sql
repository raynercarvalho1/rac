-- 101 · RAC Inbox, Evolução Lote 4 (roteiro decidido pelo dono em 19/12/2026): marcadores do Gmail, categorias do Outlook e "Importante" do provedor no CACHE de cabeçalhos.
-- APLICADA em produção em 19/12/2026 (conferida por leitura: colunas jsonb e boolean, índice parcial, RLS mantido). Aditiva e pode rodar de novo sem erro.
-- O que muda (só public.inbox_mensagens_ref, que já tem RLS só do dono, trava "mfa", backup só-exportar e catálogo):
--   marcadores  jsonb   a lista que o provedor dá à mensagem (até 20 textos de até 100 caracteres): no Gmail, o ID dos marcadores do usuário ("Label_…", o nome vem de inbox_pastas)
--                       e das abas (CATEGORY_SOCIAL, CATEGORY_PROMOTIONS, CATEGORY_UPDATES, CATEGORY_FORUMS); no Outlook, o nome das categorias. iCloud: nulo (o IMAP não tem).
--   importante  boolean o "Importante" do provedor: Gmail = marcador IMPORTANT; Outlook = importância alta. Nulo quando o provedor não informa (iCloud).
-- Continua NUNCA entrando: corpo, HTML, prévia, anexos, imagens, credencial. Escrito só pela Edge Function "rac-inbox" (sem update para o navegador: grant da 051 inalterado).
-- Rollback: alter table public.inbox_mensagens_ref drop column if exists marcadores, drop column if exists importante;
-- Requer a 051 e a 053.
begin;

alter table public.inbox_mensagens_ref
  add column if not exists marcadores jsonb check (marcadores is null or (jsonb_typeof(marcadores) = 'array' and jsonb_array_length(marcadores) <= 20)),
  add column if not exists importante boolean;

-- a caixa "Importantes" lê só as marcadas
create index if not exists inbox_ref_importante on public.inbox_mensagens_ref (conta_id, recebida_em desc) where importante;

commit;

-- conferir depois (só leitura):
--   select column_name, data_type from information_schema.columns where table_name = 'inbox_mensagens_ref' and column_name in ('marcadores','importante');   -- 2 linhas (jsonb, boolean)
--   select indexname from pg_indexes where indexname = 'inbox_ref_importante';                                                                               -- 1 linha
