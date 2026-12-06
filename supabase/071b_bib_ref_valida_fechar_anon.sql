-- 071b · complementa a 071: fecha a função de validação de referências para anon.
-- Aplicada em produção em 28/11/2026 (versão registrada: 20261128111422).
-- A função é usada pelas constraints da Biblioteca; authenticated precisa manter EXECUTE.
-- Reaplicável: REVOKE/GRANT são idempotentes.
begin;

revoke all on function public.bib_ref_valida(jsonb, uuid) from public, anon;
grant execute on function public.bib_ref_valida(jsonb, uuid) to authenticated;

commit;
