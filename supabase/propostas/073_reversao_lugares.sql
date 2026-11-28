-- 073 · REVERSÃO (Lote 6). Desfaz SÓ o que a 073 criou. A origem (PESSOAL.saudeLugares, tabela pessoal) nunca foi alterada: depois da reversão o cartão Lugares da Saúde segue idêntico.
-- Perde: lugares criados ou editados no Mapa depois da 073 e o cache novo de geocodificação. Faça o backup do site (Segurança) antes, se houver lugares novos.
-- Os vínculos mercados.lugar_id somem junto com a coluna; nenhuma compra, nota ou mercado é tocado além dessa coluna.
begin;
drop trigger if exists lug_mercado_guarda on public.mercados;
drop function if exists public.lug_mercado_guarda();
drop index if exists public.mercados_lugar;
alter table public.mercados drop column if exists lugar_id;
drop function if exists public.lug_publicos(uuid);
drop table if exists public.lugares_geocache;
drop table if exists public.lugares;
drop function if exists public.lug_guarda();
delete from public.seguranca_catalogo where tabela in ('lugares', 'lugares_geocache') and origem = '073';
commit;
notify pgrst, 'reload schema';
