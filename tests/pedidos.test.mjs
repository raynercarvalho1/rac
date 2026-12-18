/* Pedidos ao RAC (097, 18/12/2026; docs/pedidos.md): a fila de mudanças que o dono pede pelo site. Regras puras (NUCLEO.ped*), o banco no Postgres de verdade
   (PGlite, dados fictícios: RLS, colunas que o site pode tocar, regras de estado, a casa recusada) e a aba no Chromium (dono, casa e iPhone 440 × 956). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const S97 = ler("supabase/097_pedidos_rac.sql");

test("pedValidar: texto aparado, tamanho, tipo e página conferidos", () => {
  assert.deepEqual(N.pedValidar({ texto: "  mudar o topo  \r\n", tipo: "erro", pagina: "mercado", urgente: 1 }).valor, { texto: "mudar o topo", tipo: "erro", pagina: "mercado", urgente: true });
  assert.ok(N.pedValidar({ texto: " a " }).erro); assert.ok(N.pedValidar({ texto: "x".repeat(4001) }).erro);
  assert.equal(N.pedValidar({ texto: "abc", tipo: "hack" }).valor.tipo, "mudanca");
  assert.equal(N.pedValidar({ texto: "abc", pagina: "../x" }).valor.pagina, null);
  assert.deepEqual(N.PED_TIPOS.map((t) => t[0]), [...S97.match(/tipo in \(([^)]*)\)/)[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]), "os tipos do site são os do banco");
  assert.deepEqual(Object.keys(N.PED_ESTADOS), [...S97.match(/estado in \(([^)]*)\)/)[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]), "os estados do site são os do banco");
  assert.equal(N.PED_MAX, +S97.match(/between 3 and (\d+)/)[1]);
});

test("ordem da fila, contagem, filtros e o que o site pode fazer em cada estado", () => {
  const l = [{ id: "a", estado: "novo", criado_em: "2026-12-18T10:00:00Z" }, { id: "b", estado: "novo", urgente: true, criado_em: "2026-12-18T11:00:00Z" },
    { id: "c", estado: "em_andamento", criado_em: "2026-12-17T10:00:00Z" }, { id: "d", estado: "feito", visto: false, criado_em: "2026-12-10T10:00:00Z", atendido_em: "2026-12-18T09:00:00Z" },
    { id: "e", estado: "cancelado", criado_em: "2026-12-11T10:00:00Z", atualizado_em: "2026-12-12T10:00:00Z" }];
  assert.deepEqual(N.pedOrdenar(l).map((x) => x.id), ["b", "c", "a", "d", "e"], "urgente na frente; depois o mais antigo; atendidos do mais recente");
  assert.deepEqual(N.pedContar(l), { abertos: 3, atendidos: 2, novidades: 1, todos: 5 });
  assert.deepEqual(N.pedFiltrar(l, "atendidos").map((x) => x.id), ["d", "e"]); assert.equal(N.pedFiltrar(l, "todos").length, 5);
  assert.ok(N.pedPodeEditar(l[0]) && !N.pedPodeEditar(l[2]) && !N.pedPodeEditar(l[3]));
  assert.ok(N.pedPodeReabrir(l[3]) && N.pedPodeReabrir(l[4]) && !N.pedPodeReabrir(l[2]));
  assert.deepEqual(N.pedEstado({ estado: "feito" }), ["ok", "Feito"]);
});

test("097 no código: RLS, trava mfa, sem anon, casa recusada, colunas do site, catálogo e backup", () => {
  assert.match(S97, /alter table public\.pedidos_rac enable row level security/);
  assert.match(S97, /create policy "mfa" on public\.pedidos_rac as restrictive/);
  assert.match(S97, /revoke all on public\.pedidos_rac from public, anon, authenticated, service_role/);
  assert.match(S97, /grant insert \(texto, tipo, pagina, urgente\) on public\.pedidos_rac to authenticated/);
  assert.match(S97, /grant update \(texto, tipo, pagina, urgente, estado, visto\) on public\.pedidos_rac to authenticated/);
  assert.doesNotMatch(S97, /grant[^;]*(resposta|pr_url|atendido_em)[^;]*to authenticated/, "o site nunca escreve a resposta");
  assert.match(S97, /not exists \(select 1 from public\.membros m where m\.membro = auth\.uid\(\)\)/);
  assert.match(S97, /\('pedidos_rac', true, true, '097'/);
  assert.ok(N.SEG_TABELAS.some((t) => t.t === "pedidos_rac" && t.so === "exportar"), "no backup (só exporta: a restauração não reescreve as respostas)");
  const aj = ler("js/ajustes.js"); assert.doesNotMatch(aj.slice(aj.indexOf("Pedidos ao RAC (097")), /resposta:|pr_url:|atendido_em:/, "a tela não grava a resposta");
});

/* ---------- no Postgres de verdade ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const R = "11111111-1111-4111-8111-111111111111", FE = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (a, de, ate) => { const t = ler(a), i = t.indexOf(de), j = t.indexOf(ate, i); return t.slice(i, j + ate.length); };
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${FE}'), ('${X}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(ler("supabase/050_seguranca_catalogo.sql"));
  await db.exec(`insert into public.membros (membro, dono) values ('${FE}', '${R}');`);
  await db.exec(S97); await db.exec(S97);   // reexecutável
  return db;
}
async function como(db, uid, sql, params = [], papel = "authenticated") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(uid ? { sub: uid, role: papel, aal: "aal1" } : papel === "postgres" ? {} : { role: papel })]);
  if (papel !== "postgres") await db.exec("set role " + papel);
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro"); };

test("097: o dono cria, edita na fila, cancela e pede de novo; não escreve resposta nem pula para feito; a casa e outra conta não veem nem criam", { skip: !PGlite }, async () => {
  const db = await banco();
  const [p] = await como(db, R, "insert into public.pedidos_rac (texto, tipo, pagina) values ('Quero o total do mês no topo', 'mudanca', 'mercado') returning id, estado, user_id, visto");
  assert.equal(p.estado, "novo"); assert.equal(p.user_id, R); assert.equal(p.visto, true);
  await falha(como(db, R, "insert into public.pedidos_rac (texto, estado) values ('pular a fila', 'feito')"));
  await falha(como(db, R, "insert into public.pedidos_rac (texto, resposta) values ('com resposta', 'x')"));
  await falha(como(db, FE, "insert into public.pedidos_rac (texto) values ('da casa')"));
  assert.equal((await como(db, FE, "select count(*)::int n from public.pedidos_rac"))[0].n, 0, "a casa não vê");
  assert.equal((await como(db, X, "select count(*)::int n from public.pedidos_rac"))[0].n, 0, "outra conta não vê");
  await falha(como(db, null, "select * from public.pedidos_rac", [], "anon"));
  await como(db, R, "update public.pedidos_rac set texto = 'Quero o total do mês no topo, em azul' where id = $1", [p.id]);
  await falha(como(db, R, "update public.pedidos_rac set resposta = 'eu mesmo' where id = $1", [p.id]));
  await falha(como(db, R, "update public.pedidos_rac set estado = 'feito' where id = $1", [p.id]));
  await falha(como(db, R, "update public.pedidos_rac set estado = 'em_andamento' where id = $1", [p.id]));
  await como(db, R, "update public.pedidos_rac set estado = 'cancelado' where id = $1", [p.id]);
  await falha(como(db, R, "update public.pedidos_rac set texto = 'mudei' where id = $1", [p.id]));
  await como(db, R, "update public.pedidos_rac set estado = 'novo' where id = $1", [p.id]);
  /* o agente (conector: postgres) atende */
  await como(db, null, "update public.pedidos_rac set estado = 'em_andamento' where id = $1", [p.id], "postgres");
  await falha(como(db, R, "update public.pedidos_rac set estado = 'cancelado' where id = $1", [p.id]));
  await falha(como(db, R, "update public.pedidos_rac set texto = 'mudei' where id = $1", [p.id]));
  await como(db, null, "update public.pedidos_rac set estado = 'feito', resposta = 'Feito: total no topo.', pr_url = 'https://github.com/exemplo/rac/pull/1' where id = $1", [p.id], "postgres");
  let [v] = await como(db, R, "select estado, visto, atendido_em, resposta from public.pedidos_rac where id = $1", [p.id]);
  assert.equal(v.estado, "feito"); assert.equal(v.visto, false, "resposta nova"); assert.ok(v.atendido_em); assert.equal(v.resposta, "Feito: total no topo.");
  await falha(como(db, null, "update public.pedidos_rac set pr_url = 'javascript:alert(1)' where id = $1", [p.id], "postgres"));
  await como(db, R, "update public.pedidos_rac set visto = true where id = $1", [p.id]);
  await como(db, R, "update public.pedidos_rac set estado = 'novo' where id = $1", [p.id]);
  [v] = await como(db, R, "select estado, atendido_em from public.pedidos_rac where id = $1", [p.id]);
  assert.equal(v.estado, "novo"); assert.equal(v.atendido_em, null, "pedir de novo volta à fila");
  await como(db, R, "delete from public.pedidos_rac where id = $1", [p.id]);
  assert.equal((await db.query("select count(*)::int n from public.pedidos_rac")).rows[0].n, 0);
  assert.deepEqual((await db.query("select tabela, trava_mfa, backup from public.seguranca_catalogo where tabela = 'pedidos_rac'")).rows, [{ tabela: "pedidos_rac", trava_mfa: true, backup: true }]);
});

/* ---------- no navegador ---------- */
const { pular: semNavegador, abrirApp } = await import("./_app_simulado.mjs");
const PEDS = () => [
  { id: "p1", criado_em: "2026-12-18T10:00:00Z", atualizado_em: "2026-12-18T10:00:00Z", texto: "Quero o total do mês no topo do Mercado.", tipo: "mudanca", pagina: "mercado", urgente: true, estado: "novo", resposta: null, pr_url: null, atendido_em: null, visto: true },
  { id: "p2", criado_em: "2026-12-15T10:00:00Z", atualizado_em: "2026-12-17T10:00:00Z", texto: "O gráfico da Saúde corta no celular.", tipo: "erro", pagina: "saude", urgente: false, estado: "feito", resposta: "Corrigido: o gráfico agora cabe na tela.", pr_url: "https://github.com/exemplo/rac/pull/9", atendido_em: "2026-12-17T10:00:00Z", visto: false },
  { id: "p3", criado_em: "2026-12-14T10:00:00Z", atualizado_em: "2026-12-14T12:00:00Z", texto: "Ideia antiga.", tipo: "ideia", pagina: null, urgente: false, estado: "cancelado", resposta: null, pr_url: null, atendido_em: null, visto: true }];

test("aba Pedidos (dono, computador): formulário, fila, respondidos com link, filtros, editar e a página de onde veio", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#mercado", tabelas: { pedidos_rac: PEDS() } });
  try {
    await pag.waitForTimeout(600); await pag.evaluate(() => { location.hash = "#ajustes/pedidos"; });
    await pag.waitForSelector("#ajustes-view .aj-ped");
    assert.equal(await pag.inputValue("#aj-ped-pagina"), "mercado", "o pedido novo já vem com a página anterior");
    const t = await pag.textContent("#ajustes-view");
    assert.match(t, /Na fila \(1\)/); assert.match(t, /Atendidos \(2\)/); assert.match(t, /1 pedido respondido/); assert.match(t, /Quero o total do mês/); assert.match(t, /Urgente/);
    assert.doesNotMatch(t, /gráfico da Saúde/, "atendidos ficam no outro filtro");
    await pag.getByRole("button", { name: "Atendidos (2)" }).click();
    const a = await pag.textContent("#ajustes-view .aj-ped-lista");
    assert.match(a, /Corrigido: o gráfico agora cabe na tela/); assert.match(a, /Novo/);
    assert.equal(await pag.getAttribute("#ajustes-view .aj-ped-link", "href"), "https://github.com/exemplo/rac/pull/9");
    assert.equal(await pag.locator('#ajustes-view .aj-ped[data-id="p2"] button', { hasText: "Pedir de novo" }).count(), 1);
    assert.equal(await pag.locator('#ajustes-view .aj-ped[data-id="p3"] button', { hasText: "Voltar para a fila" }).count(), 1);
    await pag.getByRole("button", { name: "Na fila (1)" }).click();
    await pag.locator('#ajustes-view .aj-ped[data-id="p1"] button', { hasText: "Editar" }).click();
    assert.equal(await pag.inputValue('#ajustes-view .aj-ped[data-id="p1"] textarea'), PEDS()[0].texto);
    await pag.locator('#ajustes-view .aj-ped[data-id="p1"] button', { hasText: "Desistir" }).click();
    await pag.getByRole("button", { name: "Enviar pedido" }).click(); assert.match(await pag.textContent("#ajustes-view .aj-status"), /pelo menos 3 letras/);
    await pag.fill("#aj-ped-texto", "Mostrar a previsão do tempo no RAC Hoje.");
    await pag.getByRole("radio", { name: "Ideia" }).click(); assert.equal(await pag.getAttribute('#ajustes-view [role="radio"][aria-checked="true"]', "aria-label") ?? await pag.textContent('#ajustes-view [role="radio"][aria-checked="true"]'), "Ideia");
    await pag.getByRole("button", { name: "Enviar pedido" }).click();
    await pag.waitForFunction(() => /Pedido na fila/.test(document.querySelector("#ajustes-view .aj-status").textContent));
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("a casa (Fernanda) não tem a aba Pedidos", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "casa", hash: "#ajustes/pedidos", tabelas: { pedidos_rac: PEDS() } });
  try {
    await pag.waitForTimeout(900);
    assert.equal(await pag.locator("#ajustes-view .aj-ped, #ajustes-view .aj-ped-form").count(), 0);
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("aba Pedidos no iPhone 16 Pro Max (440 × 956), claro e escuro: sem rolagem lateral, sem texto cortado, alvos de 44 px", { skip: semNavegador, timeout: 150000 }, async () => {
  for (const tema of ["dark", "light"]) {
    const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/pedidos", tabelas: { pedidos_rac: PEDS() }, tema, largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
    try {
      for (const f of ["Na fila (1)", "Atendidos (2)"]) {
        await pag.waitForSelector("#ajustes-view .aj-ped"); await pag.getByRole("button", { name: f }).click();
        const med = await pag.evaluate(() => {
          const vis = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent);
          return { lateral: document.documentElement.scrollWidth - innerWidth,
            cortados: vis("#ajustes-view .rac-btn, #ajustes-view .rac-selo, #ajustes-view .rac-chip, #ajustes-view h2, #ajustes-view h3").filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
            pequenos: vis("#ajustes-view .rac-btn, #ajustes-view .rac-chip, #ajustes-view .aj-chave, #ajustes-view select").filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent || e.className),
            fora: vis("#ajustes-view *").filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.className).slice(0, 5) };
        });
        assert.equal(med.lateral, 0, tema + " " + f); assert.deepEqual(med.cortados, [], tema + " " + f); assert.deepEqual(med.pequenos, [], tema + " " + f); assert.deepEqual(med.fora, [], tema + " " + f);
      }
      assert.deepEqual(erros, [], "console limpo");
    } finally { await fechar(); }
  }
});
