-- 078 · Aplicar a trava MFA ao catálogo 077 já existente em produção.
-- A 077 foi aplicada antes da identificação da exigência transversal de segurança.
begin;
do $$ declare t text; begin
 foreach t in array array['localidades_estados','localidades_municipios'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists "mfa" on public.%I',t);
  execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))',t);
 end loop;
end $$;
update public.seguranca_catalogo
 set trava_mfa=true, backup=true,
     motivo='Catálogo de referência; leitura autenticada com MFA; sem dados pessoais'
 where tabela in ('localidades_estados','localidades_municipios');
commit;
notify pgrst,'reload schema';
