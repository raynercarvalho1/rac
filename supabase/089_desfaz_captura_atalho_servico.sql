-- 089 · Desfaz permissões aplicadas por engano (12/12/2026).
-- APLICADA em produção em 12/12/2026 (Supabase MCP) e conferida por leitura: service_role sem select em espacos.dono e sem insert em captura_itens; execute em cap_atalho_arquivo mantido.
-- Pode rodar de novo sem erro.
-- Contexto: uma sessão paralela aplicou em produção a migration "085_captura_atalho_servico" (sem arquivo no repositório), que dava ao
-- service_role select em colunas de espacos e insert em captura_itens para a captura pelo Atalhos. A main já faz isso pelas funções
-- cap_atalho_criar (085) e cap_atalho_arquivo (088), security definer, sem grant de tabela. Esta migration volta ao estado anterior.
revoke select (id, tipo, dono, arquivado_em) on public.espacos from service_role;
revoke insert on public.captura_itens from service_role;
notify pgrst, 'reload schema';
