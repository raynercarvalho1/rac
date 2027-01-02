-- status: aplicada em 02/01/2027 (conferida por leitura: RLS, políticas, permissões por coluna, catálogo)
-- 123 · Regras de e-mail do RAC Inbox (decisão do dono, 02/01/2027; docs/inbox.md, "Regras"). Aditiva e pode rodar de novo sem erro.
-- O que muda:
--   1) inbox_regras: a regra escrita pelo dono: de quem vem (endereço, domínio ou qualquer um com palavra no assunto) e o que fazer (lida, estrela, categoria e UM destino).
--      conta_id vazio = todas as contas; a pasta do destino só existe com a conta escolhida. O site não grava a contagem nem o último erro: são do servidor.
--   2) inbox_regras_feitas: o que cada regra já tratou (chave = a mesma de NUCLEO.inbCatChave). Serve para não repetir: a mensagem que o dono devolve à entrada não é movida de novo.
--      "categoria" fica preenchida até o site gravar a categoria na preferência do dono (só o site escreve a preferência).
--   3) inbox_regra_norm e inbox_regra_casa: a comparação sem acento e sem caixa; a MESMA conta existe em NUCLEO.inbRegraCasa (prévia na tela), com teste de igualdade.
-- Quem aplica é a função rac-inbox (regras.ts), pela rotina de 2 min, com o mesmo caminho do "Mover" da tela. Excluir é sempre Lixeira.
-- Só o dono lê e grava (a casa fica de fora), com a trava "mfa"; nada para anon.
-- Rollback: drop table public.inbox_regras_feitas, public.inbox_regras; drop function public.inbox_regra_casa(text,text,text,text,text), public.inbox_regra_norm(text), public.inbox_regras_integridade(); delete from public.seguranca_catalogo where origem = '123';
-- Requer 051 (contas e pastas), 053 (cabeçalhos), 054, 002 (membros), 022 (rac_aal_ok) e 050 (catálogo).
begin;

create table if not exists public.inbox_regras (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conta_id      uuid,                                                       -- null = todas as contas
  ativa         boolean not null default true,
  ordem         integer not null default 0,                                 -- menor primeiro: se duas pegam a mesma mensagem, a primeira decide o destino
  tipo          text not null check (tipo in ('endereco', 'dominio', 'qualquer')),
  remetente     text check (remetente is null or (length(remetente) between 3 and 254 and remetente = lower(remetente) and remetente !~ '[[:space:]]')),
  assunto       text check (assunto is null or (length(btrim(assunto)) between 1 and 100 and assunto !~ '[[:cntrl:]]')),
  lida          boolean not null default false,
  estrela       boolean not null default false,
  categoria     text check (categoria is null or categoria ~ '^[A-Za-z0-9_-]{1,40}$'),
  destino       text check (destino is null or destino in ('arquivar', 'excluir', 'mover')),
  pasta_id      uuid,
  avisar        boolean not null default false,                             -- avisar mesmo que a regra marque como lida ou tire da entrada
  desde         timestamptz not null default now(),                         -- só mensagens que chegaram depois disso…
  reaplicar_em  timestamptz,                                                -- …e, se preenchido, também as que já estavam na entrada até este instante
  aplicadas     integer not null default 0 check (aplicadas >= 0),
  ultima_em     timestamptz,
  ultimo_erro   text check (ultimo_erro is null or ultimo_erro ~ '^[a-z][a-z0-9_]{1,40}$'),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz,
  unique (id, dono),
  constraint inbox_regras_conta foreign key (conta_id, dono) references public.inbox_contas (id, dono) on delete cascade,
  constraint inbox_regras_pasta foreign key (pasta_id, conta_id, dono) references public.inbox_pastas (id, conta_id, dono) on delete cascade,
  constraint inbox_regras_quem check (case tipo when 'endereco' then remetente is not null and remetente ~ '^[^@]+@[^@]+\.[^@]+$'
                                                when 'dominio' then remetente is not null and remetente ~ '^[^@]+\.[^@]+$'
                                                                 and remetente !~ '^((com|net|org|gov|edu|co|ac|mil)\.[a-z]{2}|(jus|leg|mp|adv|art|eng|ind|med|blog|inf|tv|app|dev|eco)\.br)$'   -- "com.br" pegaria meio mundo
                                                else remetente is null and assunto is not null and length(btrim(assunto)) >= 3 end),
  constraint inbox_regras_faz check (lida or estrela or categoria is not null or destino is not null),
  constraint inbox_regras_destino check ((pasta_id is not null) = (destino is not null and destino = 'mover') and (pasta_id is null or conta_id is not null))
);
create index if not exists inbox_regras_ordem on public.inbox_regras (dono, ordem, criado_em);

create table if not exists public.inbox_regras_feitas (
  regra_id   uuid not null,
  chave      text not null check (length(chave) between 5 and 300),
  dono       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  conta_id   uuid not null,
  categoria  text check (categoria is null or categoria ~ '^[A-Za-z0-9_-]{1,40}$'),
  estado     text not null check (estado in ('feita', 'falhou')),
  tentativas integer not null default 1 check (tentativas between 1 and 20),
  em         timestamptz not null default now(),
  primary key (regra_id, chave),
  constraint inbox_regras_feitas_regra foreign key (regra_id, dono) references public.inbox_regras (id, dono) on delete cascade,
  constraint inbox_regras_feitas_conta foreign key (conta_id, dono) references public.inbox_contas (id, dono) on delete cascade
);
create index if not exists inbox_regras_feitas_categoria on public.inbox_regras_feitas (dono) where categoria is not null;

do $$
declare t text;
begin
  foreach t in array array['inbox_regras', 'inbox_regras_feitas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "so o dono" on public.%I', t);
    execute format($p$create policy "so o dono" on public.%I for all to authenticated
      using (dono = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))
      with check (dono = (select auth.uid()) and not exists (select 1 from public.membros m where m.membro = (select auth.uid())))$p$, t);
    execute format('drop policy if exists "mfa" on public.%I', t);
    execute format('create policy "mfa" on public.%I as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;
-- o site escreve só o que é do dono; contagem, último erro, datas e a lista do que já foi feito são do servidor
grant select, delete on public.inbox_regras to authenticated;
grant insert (conta_id, ativa, ordem, tipo, remetente, assunto, lida, estrela, categoria, destino, pasta_id, avisar, reaplicar_em) on public.inbox_regras to authenticated;
grant update (conta_id, ativa, ordem, tipo, remetente, assunto, lida, estrela, categoria, destino, pasta_id, avisar, reaplicar_em) on public.inbox_regras to authenticated;
grant select on public.inbox_regras_feitas to authenticated;
grant update (categoria) on public.inbox_regras_feitas to authenticated;   -- só para o site baixar a categoria já gravada

/* o relógio é o do servidor: "desde" recomeça quando a regra passa a pegar outras mensagens ou volta da pausa; qualquer valor novo em reaplicar_em vira agora */
create or replace function public.inbox_regras_integridade() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.desde := now();
    if new.reaplicar_em is not null then new.reaplicar_em := now(); end if;
    return new;
  end if;
  if new.dono is distinct from old.dono then raise exception 'o dono do registro não pode mudar' using errcode = '42501'; end if;
  if (new.ativa and not old.ativa) or new.conta_id is distinct from old.conta_id or new.tipo is distinct from old.tipo or new.remetente is distinct from old.remetente or new.assunto is distinct from old.assunto then
    new.desde := now();
    new.ultimo_erro := null;
  end if;
  if new.destino is distinct from old.destino or new.pasta_id is distinct from old.pasta_id then new.ultimo_erro := null; end if;   -- o erro era do destino antigo
  if new.reaplicar_em is distinct from old.reaplicar_em and new.reaplicar_em is not null then new.reaplicar_em := now(); end if;
  new.atualizado_em := now();
  return new;
end $$;
revoke all on function public.inbox_regras_integridade() from public, anon, authenticated;
drop trigger if exists inbox_regras_integridade on public.inbox_regras;
create trigger inbox_regras_integridade before insert or update on public.inbox_regras
  for each row execute function public.inbox_regras_integridade();

/* sem acento e sem caixa: as mesmas letras de NUCLEO.inbNormalizar (as maiúsculas vão na lista porque lower() depende do idioma do banco) */
create or replace function public.inbox_regra_norm(t text) returns text
  language sql immutable parallel safe set search_path = '' as $$
  select translate(lower(coalesce(t, '')), 'àáâãäåèéêëìíîïòóôõöùúûüçñÀÁÂÃÄÅÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÇÑ', 'aaaaaaeeeeiiiiooooouuuucnaaaaaaeeeeiiiiooooouuuucn')
$$;
/* a mensagem bate com a regra? domínio pega também os subdomínios (loja.com pega avisos.loja.com) */
create or replace function public.inbox_regra_casa(p_tipo text, p_remetente text, p_assunto text, m_endereco text, m_assunto text) returns boolean
  language sql immutable parallel safe set search_path = '' as $$
  select (case p_tipo
            when 'endereco' then lower(coalesce(m_endereco, '')) = p_remetente
            when 'dominio' then right('.' || substring(lower(coalesce(m_endereco, '')) from '@([^@]*)$'), length(p_remetente) + 1) = '.' || p_remetente
            when 'qualquer' then true end) is true
     and (p_assunto is null or position(public.inbox_regra_norm(btrim(p_assunto)) in public.inbox_regra_norm(m_assunto)) > 0)
$$;
revoke all on function public.inbox_regra_norm(text) from public, anon, authenticated;
revoke all on function public.inbox_regra_casa(text, text, text, text, text) from public, anon, authenticated;

-- catálogo da auditoria (050)
do $$
begin
  if pg_catalog.to_regclass('public.seguranca_catalogo') is not null then
    insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values
      ('inbox_regras', true, true, '123', 'Regras de e-mail do Inbox (remetente, assunto e o que fazer); só o dono; só exporta no backup'),
      ('inbox_regras_feitas', true, true, '123', 'O que cada regra de e-mail já tratou (para não repetir); só o dono; só exporta no backup')
    on conflict (tabela) do nothing;
  else
    raise notice 'seguranca_catalogo ainda não existe (050 pendente): rode a 050 e depois este arquivo de novo';
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

-- conferir depois (só leitura):
--   select relname, relrowsecurity from pg_class where relname in ('inbox_regras', 'inbox_regras_feitas');
--   select tablename, policyname, permissive from pg_policies where tablename like 'inbox_regras%' order by 1, 2;   -- "so o dono" e "mfa" em cada uma
--   select public.inbox_regra_casa('dominio', 'loja.com', 'pedido', 'nao-responda@avisos.loja.com', 'Seu PEDIDO saiu');   -- true
