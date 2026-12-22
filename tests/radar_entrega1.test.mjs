// Radar de Preços · Entrega 1 (docs/radar.md, "Entrega 1"; decisões do Grill Me de 14/12/2026): núcleo (NUCLEO.rdi*: resumo da Central, identificação
// por regras, prioridade sugerida × manual, plano de sincronização idempotente, lista, validação), a migration 093 (texto e Postgres de verdade no PGlite:
// dono e casa leem e gravam, estranho e anon não, trava "mfa", sem apagar resumo, servidor só lê), as ligações (rota da casa, módulo, seção, versão),
// o DESACOPLAMENTO (o Radar não grava compra) e a tela no Chromium (dono e Fernanda, iPhone 16 Pro Max 440 × 956, temas claro e escuro).
// Dados fictícios; nenhuma chamada de rede real nem de IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import "../nucleo.js";
import { pular, abrirApp } from "./_app_simulado.mjs";

const N = globalThis.RACnucleo;
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const semComent = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/--.*$/gm, "");
const SQL = ler("supabase/093_radar_entrega1.sql");

/* linhas no formato de NUCLEO.cmLinhas (as da Central, com as junções do dono já aplicadas) */
const L = (produto, data, unitario, qtd = 1, unidade = "un", mercado = "Mercado Alfa", categoria = "Mercearia") =>
  ({ produto, data, quantidade: qtd, unidade, valor_unitario: unitario, valor_total: Math.round(unitario * qtd * 100) / 100, mercado, categoria });
const LINHAS = [
  L("Café Pilão 500g", "2026-09-01", 18.9), L("Café Pilão 500g", "2026-09-15", 19.5), L("Café Pilão 500g", "2026-10-01", 19.2), L("Café Pilão 500g", "2026-11-28", 23.9, 1, "un", "Mercado Beta"),
  L("Café Pilão 300g", "2026-11-02", 12.5),
  L("Banana Prata", "2026-11-20", 6.4, 1.2, "kg", "Mercado Alfa", "Hortifruti"), L("Banana Prata", "2026-11-27", 6.9, 1.1, "kg", "Mercado Alfa", "Hortifruti"), L("Banana Prata", "2026-12-04", 5.9, 1.4, "kg", "Mercado Alfa", "Hortifruti"),
  L("Banana Prata", "2026-12-06", 3.5, 2, "un", "Mercado Alfa", "Hortifruti"),
  L("Detergente Ypê Neutro", "2026-08-10", 2.79, 3, "un", "Mercado Alfa", "Limpeza")];
const HOJE = "2026-12-14";

/* ---------------- núcleo ---------------- */
test("resumo da Central por produto: unidade principal (kg e un nunca se misturam), último, menor, maior, médio, média anterior, gasto e intervalo", () => {
  const R = N.rdiResumo(LINHAS), por = Object.fromEntries(R.map((r) => [r.nome, r]));
  assert.equal(R.length, 4, "500 g e 300 g são produtos diferentes");
  const c = por["Café Pilão 500g"];
  assert.equal(c.chave, N.pcChave("Café Pilão 500g")); assert.equal(c.compras, 4); assert.equal(c.unidade, "un");
  assert.deepEqual([c.primeira_compra, c.ultima_compra, c.ultimo_preco, c.ultimo_local], ["2026-09-01", "2026-11-28", 23.9, "Mercado Beta"]);
  assert.deepEqual([c.menor_preco, c.menor_data, c.maior_preco], [18.9, "2026-09-01", 23.9]);
  assert.equal(c.media_anteriores, 19.2, "média das 3 compras antes da última"); assert.equal(c.gasto_total, 81.5); assert.equal(c.intervalo_dias, 16, "mediana de 14, 16 e 58 dias");
  const b = por["Banana Prata"]; assert.equal(b.unidade, "kg", "a unidade com mais compras manda"); assert.equal(b.ultimo_preco, 5.9, "o preço por unidade (3,50) não entra no kg");
  assert.ok(R.every((r) => N.RDI_CAMPOS.every((k) => k in r)), "o resumo tem exatamente os campos de radar_origens");
  assert.deepEqual(N.rdiResumo([]), []); assert.deepEqual(N.rdiResumo(null), []);
});

test("identificação por regras: só o que está no nome; 500 g ≠ 300 g; vendido por kg é comparável; sem medida fica 'a conferir'", () => {
  assert.deepEqual(N.rdiIdentificar("Leite Integral Italac 1L", "un"), { medida_valor: 1000, medida_unidade: "ml", qtd_embalagem: null, venda_por_kg: false, identificacao: "ok" });
  assert.equal(N.rdiIdentificar("Café Pilão 500g", "un").medida_valor, 500); assert.equal(N.rdiIdentificar("Café Pilão 300g", "un").medida_valor, 300);
  assert.equal(N.rdiIdentificar("Arroz Camil 5kg", "un").medida_valor, 5000);
  assert.deepEqual(N.rdiIdentificar("Água Mineral 12un 500ml", "un"), { medida_valor: 500, medida_unidade: "ml", qtd_embalagem: 12, venda_por_kg: false, identificacao: "ok" });
  assert.deepEqual(N.rdiIdentificar("Banana Prata", "kg"), { medida_valor: null, medida_unidade: null, qtd_embalagem: null, venda_por_kg: true, identificacao: "ok" });
  assert.equal(N.rdiIdentificar("Detergente Ypê Neutro", "un").identificacao, "conferir", "nada inventado");
});

test("prioridade sugerida sem IA: pontos de frequência, gasto, recência e recompra; nunca urgente nem pausada; a do dono sempre manda", () => {
  const R = N.rdiResumo(LINHAS), por = Object.fromEntries(R.map((r) => [r.nome, r]));
  for (const r of R) { const p = N.rdiPrioridade(r, HOJE); assert.ok(["alta", "normal", "baixa"].includes(p.nivel), r.nome); assert.ok(p.motivo.length <= 300 && /comprado \d+ vez/.test(p.motivo)); }
  const muito = { compras: 12, gasto_total: 400, ultima_compra: "2026-12-10", intervalo_dias: 7 };
  assert.equal(N.rdiPrioridade(muito, HOJE).nivel, "alta"); assert.equal(N.rdiPrioridade(muito, HOJE, { semFonte: true }).nivel, "baixa", "sem fonte online: só o histórico");
  assert.equal(N.rdiPrioridade(por["Detergente Ypê Neutro"], HOJE).nivel, "baixa");
  assert.equal(N.rdiPrioridade(null, HOJE).nivel, "baixa");
  assert.match(N.rdiPrioridade(por["Café Pilão 500g"], HOJE).motivo, /última em 28\/11/, "data fixa no motivo (não muda todo dia)");
  assert.equal(N.rdiEfetiva({ prioridade_manual: "pausada", prioridade_sugerida: "alta" }), "pausada");
  assert.equal(N.rdiEfetiva({ prioridade_manual: null, prioridade_sugerida: "baixa" }), "baixa");
  assert.equal(N.rdiEfetiva({}), "normal");
});

test("pagou mais caro, perto da recompra e preço-alvo sugerido (o menor pago, só vale com Usar)", () => {
  const por = Object.fromEntries(N.rdiResumo(LINHAS).map((r) => [r.nome, r]));
  assert.deepEqual(N.rdiPagouMais(por["Café Pilão 500g"]), { pct: 24, dif: 4.7, media: 19.2, ultimo: 23.9 });
  assert.equal(N.rdiPagouMais(por["Café Pilão 300g"]), null, "uma compra só não compara");
  assert.deepEqual(N.rdiAlvoSugerido(por["Café Pilão 500g"]), { valor: 18.9, data: "2026-09-01", unidade: "un" });
  const ac = N.rdiAcabando(por["Banana Prata"], HOJE); assert.ok(ac && ac.status === "acabando", "a cada 7 dias, última há 8");
  assert.equal(N.rdiAcabando({ compras: 4, intervalo_dias: 7, ultima_compra: "2026-08-01" }, HOJE), null, "parou de comprar: não avisa");
});

/* aplica um plano numa cópia (como o site grava) para provar a idempotência */
function aplicar(plano, itens, origens) {
  let n = 0;
  for (const x of plano.novos) { const id = "novo" + n++; itens.push({ id, ...x.item }); origens.push({ id: "o" + id, item_id: id, ...x.origem }); }
  for (const x of plano.ligar) origens.push({ id: "o" + x.item_id, item_id: x.item_id, ...x.origem });
  for (const x of plano.atualizar) Object.assign(origens.find((o) => o.id === x.id), x.campos);
  for (const x of plano.sugestoes) Object.assign(itens.find((i) => i.id === x.id), { prioridade_sugerida: x.nivel, prioridade_motivo: x.motivo });
}
test("plano de sincronização: cria, liga (vínculo antigo ou mesmo nome), atualiza; idempotente; nunca recria origem nem mexe na prioridade do dono", () => {
  const R = N.rdiResumo(LINHAS);
  const itens = [{ id: "m1", nome: "Café Pilão 300g", prioridade_manual: "urgente", ativo: true }, { id: "00000000-0000-4000-8000-0000000000b2", nome: "Banana nanica", prioridade_manual: "alta", ativo: true }];
  const vinc = { [N.pcChave("Banana Prata")]: "00000000-0000-4000-8000-0000000000b2" }, origens = [];
  const p1 = N.rdiPlano(R, itens, origens, vinc, HOJE);
  assert.deepEqual(p1.ligar.map((x) => x.item_id).sort(), ["00000000-0000-4000-8000-0000000000b2", "m1"], "liga pelo nome e pelo vínculo radar-vinculos");
  assert.equal(p1.novos.length, 2); assert.equal(p1.atualizar.length, 0);
  assert.ok(p1.novos.every((x) => x.item.origem === "comprado" && !("prioridade_manual" in x.item) && x.origem.fonte === "central"));
  assert.ok(p1.sugestoes.every((s) => Object.keys(s).join() === "id,nivel,motivo"), "a sugestão só grava os campos dela");
  aplicar(p1, itens, origens);
  assert.equal(itens.find((i) => i.id === "m1").prioridade_manual, "urgente", "a escolha do dono não muda");
  const p2 = N.rdiPlano(R, itens, origens, vinc, HOJE);
  assert.deepEqual([p2.novos.length, p2.ligar.length, p2.atualizar.length, p2.sugestoes.length], [0, 0, 0, 0], "rodar de novo não faz nada");
  /* uma compra nova atualiza só o resumo daquele produto */
  const R3 = N.rdiResumo([...LINHAS, L("Café Pilão 300g", "2026-12-12", 11.9)]), p3 = N.rdiPlano(R3, itens, origens, vinc, HOJE);
  assert.deepEqual([p3.novos.length, p3.ligar.length, p3.atualizar.length], [0, 0, 1]);
  /* o dono tirou o produto do Radar: a origem existe, então não volta sozinho nem duplica */
  const cafe = itens.find((i) => i.nome === "Café Pilão 500g"); cafe.removido_em = "2026-12-13T10:00:00Z"; cafe.ativo = false;
  const p4 = N.rdiPlano(R, itens, origens, vinc, HOJE); assert.equal(p4.novos.length + p4.ligar.length, 0);
  assert.deepEqual(N.rdiPlano([], [], [], null, HOJE), { novos: [], ligar: [], atualizar: [], sugestoes: [] });
});

test("lista e aba Hoje: fora do Radar separado, filtros, ordem por prioridade efetiva; contagens iguais às da lista", () => {
  const R = N.rdiResumo(LINHAS), itens = [], origens = []; aplicar(N.rdiPlano(R, itens, origens, null, HOJE), itens, origens);
  itens[0].prioridade_manual = "urgente"; itens[1].removido_em = "2026-12-01T00:00:00Z";
  const l = N.rdiLista(itens, origens, {}, HOJE);
  assert.equal(l.length, 3); assert.equal(l[0].efetiva, "urgente"); assert.equal(l[0].manual, true);
  assert.equal(N.rdiLista(itens, origens, { removidos: true }, HOJE).length, 1);
  assert.equal(N.rdiLista(itens, origens, { busca: "cafe" }, HOJE).every((x) => /Café/.test(x.item.nome)), true);
  assert.ok(N.rdiLista(itens, origens, { conferir: true }, HOJE).every((x) => x.item.identificacao === "conferir"));
  const hj = N.rdiHoje(l); assert.equal(hj.total, 3); assert.equal(Object.values(hj.cont).reduce((a, b) => a + b, 0), 3);
  assert.deepEqual(N.rdiHoje([]), { total: 0, cont: { urgente: 0, alta: 0, normal: 0, baixa: 0, pausada: 0 }, conferir: 0, pagouMais: [], acabando: [] });
});

test("validação da ficha: preço com vírgula, EAN, medida com valor e unidade juntos, embalagem e prioridade; nada além dos campos aceitos", () => {
  assert.deepEqual(N.rdiValidar({ preco_alvo: "7,99" }), { ok: true, campos: { preco_alvo: 7.99 } });
  assert.deepEqual(N.rdiValidar({ preco_alvo: "" }), { ok: true, campos: { preco_alvo: null } });
  for (const c of [{ preco_alvo: "0" }, { preco_alvo: "abc" }, { gtin: "123" }, { medida_valor: "500" }, { qtd_embalagem: 0 }, { prioridade_manual: "máxima" }, { nome: "  " }])
    assert.equal(N.rdiValidar(c).ok, false, JSON.stringify(c));
  assert.deepEqual(N.rdiValidar({ medida_valor: "500", medida_unidade: "g", qtd_embalagem: "6", gtin: "7891234567895" }).campos, { medida_valor: 500, medida_unidade: "g", qtd_embalagem: 6, gtin: "7891234567895" });
  assert.deepEqual(N.rdiValidar({ prioridade_manual: "" }).campos, { prioridade_manual: null }, "vazio = seguir a sugestão");
  assert.deepEqual(Object.keys(N.rdiValidar({ dono: "x", id: "y", nome: "Café" }).campos), ["nome"], "dono e id nunca passam");
});

/* ---------------- migration 093 (texto) ---------------- */
test("093 (texto): reexecutável, uma transação, nada destrutivo, desacoplada da Central, RLS da casa + mfa, sem anon, servidor só lê", () => {
  assert.match(SQL, /\nbegin;[\s\S]*\ncommit;/);
  const s = semComent(SQL);
  assert.ok(!/\b(drop\s+table|truncate|delete\s+from|update\s+public\.)/i.test(s), "não apaga nem altera dados");
  assert.ok(!/public\.(notas|itens|produtos|compras_online|pedidos|compras)\b/.test(s), "não referencia nenhuma tabela da Central");
  assert.ok(/add column if not exists prioridade_manual/.test(s) && /add column if not exists prioridade_sugerida/.test(s), "prioridade manual e sugerida separadas");
  assert.match(s, /prioridade_sugerida in \('alta', 'normal', 'baixa'\)/, "a sugestão nunca é urgente nem pausada");
  assert.ok((s.match(/drop constraint if exists/g) || []).length === (s.match(/add constraint/g) || []).length, "cada constraint pode ser recriada");
  assert.match(s, /foreign key \(item_id, dono\) references public\.radar_itens \(id, dono\)\n/, "origem sem cascata");
  assert.match(s, /create policy "mfa" on public\.%I as restrictive/); assert.match(s, /revoke all on public\.%I from public, anon, authenticated, service_role/);
  assert.match(s, /grant select, insert, update on public\.radar_origens to authenticated;/); assert.match(s, /grant select on public\.radar_origens to service_role;/);
  assert.ok(!/grant[^;]*anon/.test(s) && !/grant[^;]*radar_relacoes to service_role/.test(s));
  assert.match(s, /insert into public\.seguranca_catalogo[\s\S]*'radar_origens', true, true, '093'[\s\S]*'radar_relacoes', true, true, '093'/);
});

/* ---------------- migration 093 (Postgres de verdade) ---------------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${F}'), ('${X}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');
    create table public.seguranca_catalogo (tabela text primary key, trava_mfa boolean, backup boolean, origem text, motivo text);`);
  await db.exec(ler("supabase/043_radar_precos.sql"));
  await db.exec(trecho("supabase/057_casa_radar_fiscal.sql", "do $$", "end $$;"));   // o Radar da casa (dono = dono_da_casa())
  await db.exec(SQL); await db.exec(SQL);   // roda duas vezes sem erro
  return db;
}
async function como(db, uid, sql, params = [], aal = "aal1") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: uid ? "authenticated" : "anon", aal })]);
  await db.exec(uid === "service" ? "set role service_role" : uid ? "set role authenticated" : "set role anon");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro"); };

test("no CI o PGlite está instalado: os testes de banco da 093 não podem ser pulados", () => { if (process.env.CI) assert.ok(PGlite); });

test("093 no Postgres: dono e Fernanda leem e gravam o mesmo Radar; estranho e anon não; mfa; resumo sem apagar; servidor só lê; checks", { skip: !PGlite }, async () => {
  const db = await banco();
  const it = (await como(db, F, "insert into public.radar_itens (nome, origem, prioridade_sugerida, prioridade_motivo) values ('Café Pilão 500g', 'comprado', 'alta', 'comprado 4 vezes') returning id, dono, identificacao, favorito"))[0];
  assert.equal(it.dono, R, "a Fernanda grava no Radar da casa"); assert.equal(it.identificacao, "conferir"); assert.equal(it.favorito, false);
  const it2 = (await como(db, R, "insert into public.radar_itens (nome, origem) values ('Café Pilão 300g', 'comprado') returning id"))[0];
  const o = (await como(db, F, "insert into public.radar_origens (item_id, chave, nome, compras, ultimo_preco) values ($1, 'n:cafe pilao 500g', 'Café Pilão 500g', 4, 23.9) returning id, dono, fonte", [it.id]))[0];
  assert.deepEqual([o.dono, o.fonte], [R, "central"]);
  assert.equal((await como(db, R, "select count(*)::int n from public.radar_origens"))[0].n, 1, "o dono vê o que a Fernanda gravou");
  await como(db, R, "update public.radar_itens set prioridade_manual = 'urgente', preco_alvo = 19.9, favorito = true where id = $1", [it.id]);
  assert.equal((await como(db, F, "select prioridade_manual, prioridade_sugerida from public.radar_itens where id = $1", [it.id]))[0].prioridade_manual, "urgente");
  await como(db, F, "update public.radar_origens set ultimo_preco = 21.5 where id = $1", [o.id]);
  /* não apaga o resumo; o produto com resumo não some (sem cascata) */
  assert.match(String((await falha(como(db, R, "delete from public.radar_origens where id = $1", [o.id]))).message), /permission denied/);
  assert.match(String((await falha(como(db, R, "delete from public.radar_itens where id = $1", [it.id]))).message), /foreign key|violates/);
  /* "é o mesmo" / "não é": só a casa, par ordenado e único */
  const [a, b] = [it.id, it2.id].sort();
  await como(db, F, "insert into public.radar_relacoes (item_a, item_b, tipo) values ($1, $2, 'nao_equivalente')", [a, b]);
  assert.ok(await falha(como(db, F, "insert into public.radar_relacoes (item_a, item_b, tipo) values ($1, $2, 'equivalente')", [a, b])), "par repetido");
  assert.ok(await falha(como(db, F, "insert into public.radar_relacoes (item_a, item_b, tipo) values ($1, $2, 'equivalente')", [b, a])), "fora de ordem");
  assert.equal((await como(db, R, "select decidido_por from public.radar_relacoes"))[0].decidido_por, F);
  /* checks */
  for (const [sql, p] of [["update public.radar_itens set prioridade_sugerida = 'urgente' where id = $1", [it.id]], ["update public.radar_itens set medida_valor = 500 where id = $1", [it.id]],
    ["update public.radar_itens set preco_alvo = 0 where id = $1", [it.id]], ["update public.radar_itens set identificacao = 'talvez' where id = $1", [it.id]], ["update public.radar_itens set qtd_embalagem = 0 where id = $1", [it.id]]])
    assert.ok(await como(db, R, sql, p).then(() => null, (e) => e), "o check recusa: " + sql);
  await como(db, R, "update public.radar_itens set medida_valor = 500, medida_unidade = 'g', identificacao = 'confirmada' where id = $1", [it.id]);
  /* estranho e anon */
  assert.equal((await como(db, X, "select count(*)::int n from public.radar_origens"))[0].n, 0); assert.equal((await como(db, X, "select count(*)::int n from public.radar_relacoes"))[0].n, 0);
  assert.ok(await falha(como(db, X, "insert into public.radar_origens (dono, item_id, chave, nome) values ($1, $2, 'n:x', 'x')", [R, it.id])), "estranho não grava no Radar da casa");
  for (const t of ["radar_origens", "radar_relacoes"]) assert.match(String((await falha(como(db, null, `select * from public.${t}`))).message), /permission denied/, t);
  /* trava mfa: com fator confirmado, sem o código (aal1) não lê */
  await db.exec(`insert into auth.mfa_factors values ('${R}', 'verified')`);
  assert.equal((await como(db, R, "select count(*)::int n from public.radar_origens", [], "aal1"))[0].n, 0, "aal1 com MFA ligado não lê");
  assert.equal((await como(db, R, "select count(*)::int n from public.radar_origens", [], "aal2"))[0].n, 1);
  /* servidor: só lê o resumo; nada nas relações */
  assert.equal((await como(db, "service", "select count(*)::int n from public.radar_origens"))[0].n, 1);
  assert.ok(await falha(como(db, "service", "update public.radar_origens set compras = 9")));
  assert.ok(await falha(como(db, "service", "select * from public.radar_relacoes")));
  assert.equal((await db.query("select count(*)::int n from public.seguranca_catalogo where origem = '093'")).rows[0].n, 2);
  await db.close();
});

/* ---------------- ligações e desacoplamento ---------------- */
test("rota da casa (#radar), módulo sob demanda, seção, service worker e versão trocada junto", () => {
  const rotas = ler("js/rotas.js"), linha = rotas.split("\n").find((l) => /\{id:"radar",/.test(l));
  assert.ok(linha, "rota registrada"); assert.match(linha, /casa:true/, "a Fernanda vê e mexe"); assert.match(linha, /mods:\["radar-precos"\]/); assert.match(linha, /renderRadarPrecos\(/);
  assert.match(rotas, /\{id:"casa",nome:"Casa",itens:\[[^\]]*"radar"/);
  assert.match(ler("index.html"), /<section id="radar" hidden><div id="radar-view" class="stack"><\/div><\/section>/);
  const app = ler("js/app.js"), sw = ler("sw.js");
  assert.match(app, /"radar-precos":\["kit","graficos","radar"\]/); assert.match(sw, /"\.\/js\/radar-precos\.js"/);
  assert.equal(/MOD_VERSAO\s*=\s*"([^"]+)"/.exec(app)[1], /VERSAO\s*=\s*"([^"]+)"/.exec(sw)[1]);
  const js = ler("js/radar-precos.js"); assert.ok(!/=>|`|\blet\s|\bconst\s|\bclass\s/.test(js), "JavaScript ES5");
});

test("desacoplamento: o Radar só grava radar_*; nunca grava compra, nota, item, produto ou pedido; sem IA nesta entrega; nada inventado", () => {
  const js = ler("js/radar-precos.js");
  const tabelas = [...new Set([...js.matchAll(/SB\.from\("([a-z_]+)"\)/g)].map((m) => m[1]))];
  assert.ok(tabelas.length >= 3 && tabelas.every((t) => /^radar_/.test(t)), "só tabelas do Radar: " + tabelas);
  assert.ok(!/racIA|rac-ia|anthropic/i.test(js), "sem IA");
  assert.ok(!/Math\.random/.test(js), "nada sorteado na tela");
  /* a Central só é lida, pela função pública do Mercado */
  assert.match(js, /RACmercado\.linhasCentral\(\)/);
  assert.match(ler("mercado.js"), /linhasCentral: function \(\) \{ return client\(\)\.then\(function \(\) \{ return loadRows\(\); \}\)\.then\(function \(\) \{ return loadOnline\(\); \}\)\.then\(function \(\) \{ return NU\(\)\.cmLinhas\(centralDados\(\)\.compras\); \}\); \},/);
});

/* ---------------- tela (Chromium) ---------------- */
const ITENS = () => {
  const R = N.rdiResumo(LINHAS), itens = [], origens = []; aplicar(N.rdiPlano(R, itens, origens, null, HOJE), itens, origens);
  itens.forEach((i, k) => Object.assign(i, { id: "00000000-0000-4000-8000-00000000000" + k, ativo: true, removido_em: null, favorito: false, gtin: null, marca: null }));
  origens.forEach((o, k) => { o.item_id = itens[k].id; o.id = "10000000-0000-4000-8000-00000000000" + k; });
  return { radar_itens: itens, radar_origens: origens, radar_relacoes: [] };
};
const recente = (p) => p.addInitScript(() => { try { localStorage.setItem("rpz-sinc", String(Date.now())); } catch (e) {} });

for (const papel of ["dono", "casa"]) for (const tema of ["light", "dark"]) {
  test(`tela (${papel}, ${tema === "light" ? "claro" : "escuro"}, 440 × 956): 4 abas, contagens iguais ao núcleo, ficha com histórico e prioridade, sem rolagem lateral`, { skip: pular, timeout: 180000 }, async () => {
    const T = ITENS();
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#radar", tabelas: T, antesDeAbrir: recente });
    try {
      await pag.waitForSelector("#radar-view .rpz-kpis");
      const lista = N.rdiLista(T.radar_itens, T.radar_origens, {}, new Date().toISOString().slice(0, 10)), hj = N.rdiHoje(lista);
      const txt = await pag.locator("#radar-view .rpz-kpis").innerText();
      assert.ok(txt.includes(String(hj.total)), "total de produtos igual ao núcleo: " + txt);
      for (const [a, t] of [["produtos", "Café Pilão 500g"], ["alertas", "Alertas"], ["ajustes", "Sincronizar"], ["hoje", "Radar de Preços"]]) {
        await pag.click(`.rpz-abas a[href="#radar/${a}"]`);
        await pag.waitForFunction((x) => document.querySelector('.rpz-abas a[aria-current="page"]')?.getAttribute("href") === "#radar/" + x, a);
        await pag.waitForSelector(`#radar-view >> text=${t}`);
        const larg = await pag.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
        assert.ok(larg[0] <= larg[1], `aba ${a}: rolagem lateral ${larg}`);
      }
      assert.ok(await pag.locator("#radar-view >> text=Nenhum preço aqui é simulado").count() === 1, "ofertas: estado vazio honesto até a Entrega 2");
      await pag.goto(pag.url().replace(/#.*/, "#radar/produto/" + T.radar_itens.find((i) => i.nome === "Café Pilão 500g").id));
      await pag.waitForSelector("#radar-view >> text=O que você pagou");
      for (const t of ["Prioridade", "Preço-alvo", "Sugestão:", "Usar"]) assert.ok(await pag.locator(`#radar-view >> text=${t}`).count() > 0, t);
      assert.ok(await pag.locator("#radar-view >> text=R$ 18,90").count() > 0, "o menor preço pago aparece (preço-alvo sugerido)");
      const larg = await pag.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      assert.ok(larg[0] <= larg[1], "ficha sem rolagem lateral " + larg);
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}

/* ---------------- teste técnico das lojas (scripts/radar_sondar_sites.mjs) ---------------- */
test("sondagem das lojas: obedece ao robots.txt, para em bloqueio ou desafio, identifica-se, sem segredo, sem contorno", async () => {
  const S = await import("../scripts/radar_sondar_sites.mjs");
  assert.equal(S.LOJAS.length, 7);
  const r = S.robotsRegras("User-agent: *\nDisallow: /api/\nAllow: /api/catalog_system/pub/\n\nUser-agent: GPTBot\nDisallow: /");
  assert.deepEqual([S.robotsPermite(r, "/"), S.robotsPermite(r, "/api/x"), S.robotsPermite(r, "/api/catalog_system/pub/products/search/?ft=cafe")], [true, false, true]);
  assert.equal(S.robotsPermite(S.robotsRegras("User-agent: RAC-Radar\nDisallow: /\n\nUser-agent: *\nAllow: /"), "/"), false, "regra do nosso agente vence a do *");
  assert.equal(S.robotsPermite(S.robotsRegras("User-agent: *\nDisallow:"), "/"), true, "Disallow vazio não proíbe");
  for (const [st, c] of [[403, ""], [429, ""], [200, "<div class='g-recaptcha'>captcha</div>"], [200, "<title>Just a moment...</title>"]]) assert.ok(S.bloqueio(st, c, {}), st + c);
  assert.equal(S.bloqueio(200, "<html>ok</html>", {}), null);
  assert.deepEqual(S.precosVtex([{ productName: "Café 500g", items: [{ ean: "7891", sellers: [{ commertialOffer: { Price: 19.9, AvailableQuantity: 2 } }] }] }]), [{ nome: "Café 500g", preco: 19.9, ean: "7891", disponivel: true }]);
  const js = ler("scripts/radar_sondar_sites.mjs"), wf = ler(".github/workflows/radar-sondar-sites.yml");
  assert.match(js, /PAUSA_MS = 5000/); assert.match(js, /User-Agent": UA/); assert.match(js, /RAC-Radar\/1\.0/);
  assert.ok(!/proxy|puppeteer|playwright|captcha-solver|2captcha|retry|tentativas/i.test(js.replace(/\/\/.*$/gm, "").replace(/captcha\|cf-chl[^/]*\//, "")), "nada de contorno, navegador automatizado ou repetição");
  assert.ok(!/secrets\.|env:\s*\n\s+[A-Z_]+:\s*\$\{\{/.test(wf), "workflow sem nenhum secret"); assert.match(wf, /permissions:\n  contents: read/); assert.match(wf, /persist-credentials: false/);
  assert.ok(!/schedule:/.test(wf), "não roda sozinho");
});

test("investigação de loja (Confiança): sinais da plataforma, sitemap, página de produto e preço público; nunca envia CEP", async () => {
  const S = await import("../scripts/radar_sondar_sites.mjs");
  const si = S.sinais('<meta name="generator" content="X 1.0"><script src="https://cdn.vipcommerce.com.br/a.js"></script> Informe seu CEP "https://api.loja.com/api/v1/busca?q=1"');
  assert.deepEqual([si.marcas, si.gerador, si.hosts, si.apis, si.escolheLoja], [["vipcommerce"], "X 1.0", ["cdn.vipcommerce.com.br"], ["https://api.loja.com/api/v1/busca"], true]);
  assert.deepEqual(S.sitemapsDe("User-agent: *\nSitemap: https://a.com/sitemap.xml"), ["https://a.com/sitemap.xml"]);
  assert.deepEqual(S.urlsDoSitemap("<urlset><url><loc> https://a.com/produto/cafe </loc></url></urlset>"), ["https://a.com/produto/cafe"]);
  assert.equal(S.pareceProduto("https://a.com/produto/cafe-500g"), true); assert.equal(S.pareceProduto("https://a.com/institucional/sobre"), false);
  assert.deepEqual(S.precoNaPagina('<meta property="product:price:amount" content="19.90">'), { origem: "meta de preço", nome: null, preco: "19.90" });
  assert.equal(S.LOJAS.find((l) => l.chave === "confianca").hosts[0], "www.confianca.com.br");
  const js = ler("scripts/radar_sondar_sites.mjs");
  assert.ok(!/\b\d{5}-?\d{3}\b/.test(js), "nenhum CEP no script (o log do Actions é público)");
});

test("investigação · links de produto da página inicial e código do produto do Oracle Commerce", async () => {
  const S = await import("../scripts/radar_sondar_sites.mjs");
  assert.deepEqual(S.linksDeProduto('<a href="/cafe-pilao-500g/product/12345">x</a><a href="https://outra.com/product/9">y</a><a href="/institucional">z</a>', "www.loja.com.br"), ["https://www.loja.com.br/cafe-pilao-500g/product/12345"]);
  assert.deepEqual(S.linksDeProduto('{"route":"\\/arroz-5kg\\/product\\/77ab"}', "www.loja.com.br"), ["https://www.loja.com.br/arroz-5kg/product/77ab"], "caminho escapado dentro de JSON");
  assert.equal(S.idProdutoOcc("https://www.loja.com.br/cafe/product/12345"), "12345"); assert.equal(S.idProdutoOcc("https://www.loja.com.br/x"), null);
});
