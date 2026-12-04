-- 075 · RAC Memórias: separar captura, data da memória e data do momento.
-- Aplicada em produção em 02/12/2026 (versão 20261202224150); reexecutável.
-- Aditiva: preserva arquivos, originais no R2 e timestamps de captura já existentes.
-- Data efetiva para linha do tempo/busca: memoria_em explícita > data do momento > capturado_em.
begin;

alter table public.mem_midias
  add column if not exists titulo text not null default '' check (length(titulo) <= 160),
  add column if not exists descricao text not null default '' check (length(descricao) <= 4000),
  add column if not exists memoria_em timestamp;

-- O site já pode editar metadados da mídia sob RLS do espaço Casa.
grant update (momento_id, favorito, legenda, pessoas, titulo, descricao)
  on public.mem_midias to authenticated;
-- memoria_em não é gravável diretamente pelo cliente: só a RPC validada arq_corrigir_data pode alterá-la.

-- Compatibilidade: mantém o nome RPC usado pela interface, mas corrigir a data da memória
-- NUNCA altera arquivos.capturado_em (a captura original permanece imutável).
create or replace function public.arq_corrigir_data(p_id uuid, p_data timestamp) returns void
  language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  select * into a from public.arquivos where id = p_id;
  if not found then raise exception 'nao_encontrado' using errcode = 'P0002'; end if;
  perform public.arq_exigir(a.espaco_id, 'editar');
  if p_data is not null and (p_data < '1900-01-01' or p_data > now() + interval '1 day') then
    raise exception 'data_invalida' using errcode = '23514';
  end if;
  update public.mem_midias set memoria_em = p_data where arquivo_id = p_id;
  if not found then raise exception 'midia_nao_encontrada' using errcode = 'P0002'; end if;
end $$;

revoke all on function public.arq_corrigir_data(uuid, timestamp) from public, anon;
grant execute on function public.arq_corrigir_data(uuid, timestamp) to authenticated;

commit;
