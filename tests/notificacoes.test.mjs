// Central de Notificações (096, 17/12/2026; docs/notificacoes.md): o catálogo igual no site e no banco, o carteiro (notif_destinos) no Postgres de verdade
// (PGlite, dados fictícios), a casa (Fernanda) sem nenhuma notificação, as seções do resumo, e nenhuma função lendo aparelhos sem passar pelo carteiro.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { lembreteTentaDeNovo, SECOES_RESUMO, secoesDoResumo, filtrarResumo, montarManha } from "../supabase/functions/garmin/resumos.ts";
import { pushPara } from "../supabase/functions/radar/push.ts";
import { entregar } from "../supabase/functions/rac-inbox/push.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const S96 = ler("supabase/096_central_notificacoes.sql"), S106 = ler("supabase/106_aviso_da_casa_e_napper.sql"), S107 = ler("supabase/107_lembrete_com_hora.sql");
/* a lista de tipos vigente é a da 112 (casa.guarda) */
const S112 = ler("supabase/112_caixa_inteligente_e_gps.sql"), TIPOS112 = S112.slice(S112.indexOf("create or replace function public.notif_tipo_valido"), S112.indexOf("revoke all on function public.notif_tipo_valido"));
/* a 116 (Viagens) recria as duas funções; a 119 recria a lista de tipos (check-in): são as vigentes */
const S116 = ler("supabase/116_viagens.sql"), S119 = ler("supabase/119_viagens_completo.sql"), VIGENTE116 = "create table if not exists public.viagens_silencio (user_id uuid primary key);\n" + ["notif_tipo_valido", "notif_permitido"].map((f) => { const S = f === "notif_tipo_valido" ? S119 : S116, j = S.indexOf("create or replace function public." + f); return S.slice(j, S.indexOf("revoke all on function public." + f, j)); }).join("\n");

const S110 = ler("supabase/110_compromisso_alerta.sql");
const S108 = ler("supabase/108_lembrete_agendamento.sql");

/* ---------- o catálogo ---------- */
test("os tipos que mandam push são os mesmos no site (NUCLEO) e no banco (notif_tipo_valido da 119)", () => {
  const corpo = VIGENTE116.slice(0, VIGENTE116.indexOf("function public.notif_permitido"));
  const sql = [...corpo.matchAll(/\('([a-z_]+)', '([a-z_]+)'\)/g)].map((m) => m[1] + "." + m[2]).sort();
  assert.deepEqual(sql, N.ntfTiposPush().sort());
});

test("cada seção do resumo (garmin/resumos.ts) é um tipo 'resumo' do catálogo, e cada tipo 'resumo' tem a sua seção", () => {
  const doCat = [];
  N.NTF_CATALOGO.forEach((c) => c.tipos.forEach((t) => { if (t.canal === "resumo") doCat.push(c.k + "." + t.k); }));
  assert.deepEqual(Object.values(SECOES_RESUMO).map((x) => x.join(".")).sort(), doCat.sort());
});

test("catálogo: Minhas Finanças aparece sem aviso (exclusivo do dono); e-mail novo é conta externa; nenhum tipo inventado", () => {
  const f = N.ntfCatDef("financas");
  assert.equal(f.tipos.length, 0); assert.match(f.semAviso, /nunca vão para a Fernanda/);
  assert.equal(N.ntfCatDef("inbox").externo, true);
  assert.equal(N.ntfEstadoCat({}, "financas"), "sem_aviso");
  for (const c of N.NTF_CATALOGO) for (const t of c.tipos) assert.ok(["push", "resumo"].includes(t.canal), c.k + "." + t.k);
});

/* ---------- as regras puras ---------- */
test("ntfPrefs: o que falta vale como ligado; ntfAlterar devolve objeto novo e só muda o caminho pedido", () => {
  const p = N.ntfPrefs(null);
  assert.equal(p.ativo, true); assert.equal(p.cats.radar.push, true); assert.equal(p.cats.radar.tipos.alertas, true);
  const base = {}, a = N.ntfAlterar(base, "radar.tipos.oportunidades", false);
  assert.deepEqual(base, {}, "não altera o recebido");
  assert.equal(a.cats.radar.tipos.oportunidades, false); assert.equal(a.cats.radar.tipos.alertas, true); assert.equal(a.ativo, true);
  assert.equal(N.ntfAlterar(a, "ativo", false).ativo, false);
  assert.equal(N.ntfAlterar(a, "radar.interno", false).cats.radar.interno, false);
  assert.deepEqual(N.ntfAlterar(a, "naoexiste.ativo", false), N.ntfAlterar(a, "radar.tipos.xyz", false), "caminho desconhecido não muda nada");
  assert.equal(N.ntfEstadoCat(a, "radar"), "parcial");
  assert.equal(N.ntfEstadoCat(N.ntfAlterar({}, "radar.ativo", false), "radar"), "desligada");
  assert.equal(N.ntfEstadoCat(N.ntfAlterar({}, "ativo", false), "radar"), "desligada");
  assert.equal(N.ntfEstadoCat({}, "radar"), "ativa");
});

test("ntfStatus: a frase de cada situação do histórico, sem inventar entrega", () => {
  assert.equal(N.ntfStatus({ status: "enviado", aparelhos: 2, entregues: 2 }).texto, "Chegou a 2 de 2 aparelhos");
  assert.equal(N.ntfStatus({ status: "enviado", aparelhos: 1, entregues: 0 }).tipo, "erro");
  assert.equal(N.ntfStatus({ status: "enviado", aparelhos: 1, entregues: null }).texto, "Enviado para 1 aparelho");
  assert.match(N.ntfStatus({ status: "so_interno" }).texto, /Só no RAC/);
  assert.match(N.ntfStatus({ status: "bloqueado", motivo: "categoria desligada" }).texto, /categoria desligada/);
  assert.match(N.ntfStatus({ status: "sem_aparelho" }).texto, /Nenhum aparelho/);
});

test("seções do resumo: desligar a categoria ou o tipo tira a linha; o geral desligado tira tudo", () => {
  const dia = "2026-12-17";
  const d = { dia, chuva: "☔ Chuva hoje.", agenda: [{ data: dia, t: "Olivia: vacina", casa: true }, { data: dia, t: "MBA: aula" }], acabando: ["Leite"], diasSemTreino: 5, garminDesde: "2026-12-10T09:00:00Z", capturas: 2, sinais: ["Monitor: inbox"], saudeIA: "Noite boa: 7.5 h de sono." };
  const tudo = secoesDoResumo({});
  assert.ok(Object.values(tudo).every(Boolean));
  assert.deepEqual(filtrarResumo(d, tudo), d);
  const semSaude = filtrarResumo(d, secoesDoResumo({ cats: { saude: { ativo: false } } }));
  assert.equal(semSaude.diasSemTreino, null); assert.equal(semSaude.garminDesde, null); assert.equal(semSaude.saudeIA, null, "Saúde desligada tira também a linha da IA (Lote 3)");
  assert.equal(filtrarResumo(d, secoesDoResumo({ cats: { saude: { tipos: { ia: false } } } })).saudeIA, null); assert.match(montarManha(filtrarResumo(d, tudo)).corpo, /🧠 Noite boa: 7\.5 h de sono\./); assert.equal(semSaude.capturas, 2);
  const semCasa = filtrarResumo(d, secoesDoResumo({ cats: { casa: { tipos: { eventos: false } } } }));
  assert.deepEqual(semCasa.agenda.map((e) => e.t), ["MBA: aula"]);
  const semChuva = filtrarResumo(d, secoesDoResumo({ cats: { agenda: { tipos: { chuva: false } } } }));
  assert.equal(semChuva.chuva, null); assert.equal(semChuva.agenda.length, 2);
  const nada = filtrarResumo(d, secoesDoResumo({ ativo: false }));
  assert.equal(montarManha(nada), null, "nada a dizer = nada enviado");
});

/* ---------- o envio passa pelo carteiro ---------- */
const VAPID = null;
function bancoFalso(status, aparelhos = []) {
  const ent = []; return { ent, vapid: async () => VAPID, destinos: async (uid, cat, tipo) => ({ registro: 7, status, motivo: status === "bloqueado" ? "categoria desligada" : null, aparelhos, cat, tipo }), entregue: async (r, n) => { ent.push([r, n]); }, apagarInscricao: async () => {} };
}
test("Radar: 'só no RAC' e 'bloqueado' voltam como tratados, sem chamar a rede; sem aparelho é dito como antes", async () => {
  const semRede = async () => { throw new Error("não devia chamar a rede"); };
  assert.match(await pushPara(bancoFalso("so_interno"), "dono", { titulo: "t", corpo: "c" }, "radar", "alertas", semRede), /^só no RAC \(/);
  assert.match(await pushPara(bancoFalso("bloqueado"), "dono", { titulo: "t", corpo: "c" }, "radar", "alertas", semRede), /^bloqueado \(categoria desligada\)/);
  assert.equal(await pushPara(bancoFalso("sem_aparelho"), "dono", { titulo: "t", corpo: "c" }, "radar", "alertas", semRede), "nenhum aparelho com notificações ativas");
  const { lerResultadoPush } = await import("../supabase/functions/radar/avisos.ts");
  assert.deepEqual(lerResultadoPush("só no RAC (push desligado nesta categoria)"), { ok: 1, total: 1 }, "conta como tratado: a origem não repete");
  assert.deepEqual(lerResultadoPush("bloqueado (categoria desligada)"), { ok: 1, total: 1 });
  assert.deepEqual(lerResultadoPush("nenhum aparelho com notificações ativas"), { ok: 0, total: 0 });
});
test("Inbox e Monitor: a Central tratou = central preenchido e nenhum aparelho; a rotina marca como avisado", async () => {
  const e = await entregar(bancoFalso("so_interno"), "dono", { titulo: "t", corpo: "c" }, "inbox", "email", async () => { throw new Error("rede"); });
  assert.deepEqual(e, { aparelhos: 0, enviados: 0, removidas: 0, semChaves: false, central: "so_interno" });
  const sv = ler("supabase/functions/monitor-alerta/servico.ts");
  assert.match(sv, /if \(e\.enviados > 0 \|\| e\.central\)/);
});

test("nenhuma função lê os aparelhos (push_inscricoes) para enviar: só pelo carteiro, sempre com categoria e tipo do catálogo", () => {
  const dir = new URL("../supabase/functions/", import.meta.url), arqs = [];
  for (const f of fs.readdirSync(dir)) { const d = new URL(f + "/", dir); if (fs.statSync(d).isDirectory()) for (const a of fs.readdirSync(d)) if (a.endsWith(".ts")) arqs.push(f + "/" + a); }
  const validos = new Set(N.ntfTiposPush());
  for (const a of arqs) {
    const t = ler("supabase/functions/" + a);
    assert.ok(!/push_inscricoes"\)\.select\("id,endpoint|select[^"]*endpoint[^"]*from public\.push_inscricoes/.test(t), a + " lê aparelhos direto");
    for (const m of t.matchAll(/(?:pushPara|entregar)\([^;]*?"([a-z_]+)", "([a-z_]+)"/g)) assert.ok(validos.has(m[1] + "." + m[2]), a + ": " + m[1] + "." + m[2]);
    for (const m of t.matchAll(/p_cat: "([a-z_]+)", p_tipo: "([a-z_]+)"/g)) assert.ok(validos.has(m[1] + "." + m[2]), a + ": " + m[1] + "." + m[2]);
  }
  const G = ler("supabase/functions/garmin/index.ts");
  assert.ok(!/montarCasa|resumos-casa|for \(const m of casa\)/.test(G), "a garmin não manda mais resumo para a casa");
  /* o Telegram da manhã (canal antigo) obedece à Central: sem bot não processa nada; com bot, só as seções ligadas (revisão de 18/12/2026) */
  const rot = G.slice(G.indexOf("const comTelegram"), G.indexOf('await passo("alertas_preco"'));
  assert.match(rot, /secoesDoResumo\(/); assert.match(rot, /if \(s\?\.chuva\) await passo\("chuva"/); assert.match(rot, /if \(s\?\.acabando\) await passo\("acabando"/);
  assert.match(rot, /if \(!comTelegram\) return/); assert.match(rot, /desligado na Central de Notificações/); assert.match(rot, /e\.casa === true \? s\.casa : s\.compromissos/);
  assert.ok(rot.indexOf("if (!comTelegram) return") < rot.indexOf("agendaServidor("), "nada é lido antes de saber se o canal existe e está ligado");
  assert.match(rot, /const \{ data: pn, error \} = [^\n]+\n\s*if \(error\) throw error;/, "Central ilegível = nada sai (falha fechada)"); assert.match(rot, /domingo && \(s\?\.treino \|\| s\?\.garmin \|\| s\?\.acabando\)/, "a semana só com Saúde ou Compras ligadas");
  assert.match(G, /if \(erroPref\) \{[^\n]*return responder\(\{ ok: false/, "resumo agendado: preferências ilegíveis = nada sai");
  assert.match(G, /"resumos", tipo\)/); assert.match(G, /"compras", "precos"/); assert.match(G, /"sistema", "teste"/);
});

/* ---------- o site ---------- */
test("site: Ajustes é só do dono, a casa perdeu o painel de notificações e a chave resumos-casa; Sistema aponta para a Central", () => {
  const rotas = ler("js/rotas.js"), app = ler("js/app.js"), seg = ler("js/seguranca.js"), sis = ler("js/sistema.js"), sw = ler("sw.js"), idx = ler("index.html");
  const r = rotas.split("\n").find((l) => l.includes('{id:"ajustes"'));
  assert.ok(r && !/casa:true/.test(r), "rota ajustes sem casa:true");
  assert.ok(!/pushPainel/.test(seg + sis), "o painel antigo saiu");
  assert.ok(!/"resumos-casa"/.test(app));
  assert.match(sis, /#ajustes\/notificacoes/);
  assert.match(sw, /"\.\/js\/ajustes\.js"/); assert.match(idx, /<section id="ajustes" hidden><div id="ajustes-view"/);
  assert.match(app, /function ntfSinoContar\(\)\{if\(!isOwner\(\)\)return/);
  const aj = ler("js/ajustes.js");
  assert.match(aj, /if\(!isOwner\(\)\)\{root\.appendChild\(rkEstado\("aviso"/);
  assert.ok(!/panel\(|ghostbtn/.test(aj), "tela nova só com o Design System");
});

/* ---------- o banco (PGlite) ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const R = "11111111-1111-4111-8111-111111111111", FE = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };

test("no CI o PGlite está instalado: os testes da 096 não podem ser pulados", () => {
  if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI");
});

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
    insert into auth.users values ('${R}'), ('${FE}'), ('${X}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(ler("supabase/050_seguranca_catalogo.sql"));
  await db.exec(`insert into public.membros (membro, dono) values ('${FE}', '${R}');`);
  await db.exec(ler("supabase/003_pessoal.sql"));
  await db.exec(ler("supabase/011_push.sql"));
  await db.exec(ler("supabase/088_assistente_casa_e_arquivos.sql").split("create or replace function public.cap_atalho_espaco")[0]);   // a política da casa como estava (com resumos-casa)
  await db.exec(`
    insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ('${R}', 'https://push.exemplo.net/r1', 'p', 'a'), ('${R}', 'https://push.exemplo.net/r2', 'p', 'a'), ('${FE}', 'https://push.exemplo.net/f', 'p', 'a');
    insert into public.pessoal (user_id, chave, valor) values ('${R}', 'resumos-casa', '{}'), ('${R}', 'resumosEnviados-casa', '{}');
  `);
  await db.exec(S96); await db.exec(S96);   // reexecutável
  return db;
}
async function como(db, uid, sql, params = [], papel = "authenticated") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(uid ? { sub: uid, role: papel, aal: "aal1" } : { role: papel })]);
  await db.exec("set role " + papel);
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro"); };
const destinos = async (db, uid, cat, tipo, titulo = "Título", corpo = "Corpo", url = "./#radar") =>
  (await como(db, null, "select public.notif_destinos($1, $2, $3, $4, $5, $6) as d", [uid, cat, tipo, titulo, corpo, url], "service_role"))[0].d;
const pref = (db, v) => db.query("insert into public.pessoal (user_id, chave, valor) values ($1, 'notificacoes', $2) on conflict (user_id, chave) do update set valor = excluded.valor", [R, JSON.stringify(v)]);

test("096: a casa perde as inscrições, a chave resumos-casa e a política; nova inscrição dela é recusada", { skip: !PGlite }, async () => {
  const db = await banco();
  assert.deepEqual((await db.query("select user_id from public.push_inscricoes order by id")).rows.map((x) => x.user_id), [R, R]);
  assert.equal((await db.query("select count(*)::int n from public.pessoal where chave like 'resumos%casa'")).rows[0].n, 0);
  const pol = (await db.query("select pg_get_expr(polqual, polrelid) q from pg_policy where polname = 'casa compartilha'")).rows[0].q;
  assert.ok(!pol.includes("resumos-casa")); assert.ok(pol.includes("radar-config"));
  await falha(como(db, FE, "insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ($1, 'https://push.exemplo.net/f2', 'p', 'a')", [FE]));
  await como(db, R, "insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ($1, 'https://push.exemplo.net/r3', 'p', 'a')", [R]);
});

test("096: o carteiro decide igual ao site (ntfDecidir), registra no sino e só devolve aparelhos quando o push pode sair", { skip: !PGlite }, async () => {
  const db = await banco();
  const casos = [{}, { ativo: false }, { cats: { radar: { ativo: false } } }, { cats: { radar: { push: false } } }, { cats: { radar: { push: false, interno: false } } },
    { cats: { radar: { tipos: { alertas: false } } } }, { cats: { radar: { tipos: { oportunidades: false } } } }, { cats: { compras: { ativo: false } } }];
  for (const c of casos) {
    await pref(db, c);
    const sql = (await como(db, null, "select public.notif_permitido($1, 'radar', 'alertas') as d", [R], "service_role"))[0].d;
    assert.deepEqual(sql, N.ntfDecidir(c, "radar", "alertas", false), JSON.stringify(c));
  }
  assert.deepEqual((await como(db, null, "select public.notif_permitido($1, 'radar', 'alertas') as d", [FE], "service_role"))[0].d, N.ntfDecidir({}, "radar", "alertas", true));
  await pref(db, {});
  let d = await destinos(db, R, "radar", "alertas");
  assert.equal(d.status, "enviado"); assert.equal(d.aparelhos.length, 2); assert.ok(d.registro);
  await como(db, null, "select public.notif_entregue($1, 1)", [d.registro], "service_role");
  await pref(db, { cats: { radar: { push: false } } });
  d = await destinos(db, R, "radar", "alertas");
  assert.equal(d.status, "so_interno"); assert.deepEqual(d.aparelhos, []);
  await pref(db, { ativo: false });
  d = await destinos(db, R, "radar", "oportunidades");
  assert.equal(d.status, "bloqueado"); assert.deepEqual(d.aparelhos, []);
  await pref(db, {});
  d = await destinos(db, FE, "radar", "alertas");
  assert.equal(d.status, "bloqueado"); assert.equal(d.registro, null, "a casa: nada enviado e nada registrado");
  d = await destinos(db, R, "inbox", "email", "Fulano <f@exemplo.com>", "Assunto secreto\nprévia do texto");
  d = await destinos(db, R, "sistema", "teste");
  assert.equal(d.status, "enviado"); assert.equal(d.registro, null, "o teste não vai para o histórico");
  await pref(db, { ativo: false });
  assert.equal((await destinos(db, R, "sistema", "teste")).status, "enviado", "o teste sai mesmo com tudo desligado");
  await falha(destinos(db, R, "radar", "inventado"));
  const reg = (await db.query("select cat, tipo, titulo, corpo, status, interno, aparelhos, entregues from public.notif_registro order by id")).rows;
  assert.deepEqual(reg.map((r) => r.status), ["enviado", "so_interno", "bloqueado", "enviado"]);
  assert.equal(reg[0].entregues, 1); assert.equal(reg[0].aparelhos, 2);
  assert.equal(reg[1].interno, true); assert.equal(reg[2].interno, false, "bloqueado não aparece no sino");
  assert.equal(reg[3].titulo, "E-mail novo"); assert.equal(reg[3].corpo, null, "remetente, assunto e prévia nunca são guardados");
  assert.ok(!reg.some((r) => r.cat === "sistema"));
});

test("096: só o servidor usa o carteiro; o dono só lê, marca como lido e apaga o próprio histórico", { skip: !PGlite }, async () => {
  const db = await banco();
  await destinos(db, R, "radar", "alertas");
  for (const sql of ["select public.notif_destinos($1, 'radar', 'alertas', 't')", "select public.notif_permitido($1, 'radar', 'alertas')", "select public.notif_entregue(1, 1)"])
    await falha(como(db, R, sql.includes("$1") ? sql : sql, sql.includes("$1") ? [R] : []));
  const meu = await como(db, R, "select id, lido from public.notif_registro");
  assert.equal(meu.length, 1);
  assert.equal((await como(db, X, "select id from public.notif_registro")).length, 0, "outra conta não vê");
  assert.equal((await como(db, FE, "select id from public.notif_registro")).length, 0, "a casa não vê");
  await como(db, R, "update public.notif_registro set lido = true");
  assert.equal((await db.query("select lido from public.notif_registro")).rows[0].lido, true);
  await falha(como(db, R, "update public.notif_registro set titulo = 'x'"));
  await falha(como(db, R, "insert into public.notif_registro (user_id, cat, tipo, titulo, status) values ($1, 'radar', 'alertas', 'x', 'enviado')", [R]));
  await como(db, R, "delete from public.notif_registro");
  assert.equal((await db.query("select count(*)::int n from public.notif_registro")).rows[0].n, 0);
  const cat = (await db.query("select trava_mfa, backup from public.seguranca_catalogo where tabela = 'notif_registro'")).rows[0];
  assert.deepEqual(cat, { trava_mfa: true, backup: false });
});

/* ---------- 106: o único aviso da Fernanda ---------- */
test("106: a casa recebe só compras.semana_casa, sem registro; o dono não recebe esse e é ele quem desliga; igual ao site", { skip: !PGlite }, async () => {
  const db = await banco();
  await db.exec("create table if not exists public.compras (id int); create table if not exists public.bebe (id int); create table if not exists public.registros (id int);");
  await db.exec(S106); await db.exec(S106); await db.exec(S107); await db.exec(TIPOS112); await db.exec(VIGENTE116);
  await como(db, FE, "insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ($1, 'https://push.exemplo.net/f2', 'p', 'a')", [FE]);
  await falha(como(db, FE, "insert into public.push_inscricoes (user_id, endpoint, p256dh, auth) values ($1, 'https://push.exemplo.net/f3', 'p', 'a')", [R]));
  let d = await destinos(db, FE, "compras", "semana_casa");
  assert.equal(d.status, "enviado"); assert.equal(d.aparelhos.length, 1); assert.equal(d.registro, null);
  for (const t of N.ntfTiposPush().filter((x) => x !== "compras.semana_casa" && !x.startsWith("viagens."))) assert.equal((await destinos(db, FE, ...t.split("."))).status, "bloqueado", t);
  assert.equal((await destinos(db, FE, "viagens", "alvo")).status, "enviado", "Viagens (116): decisão do dono em 27/12/2026");
  d = await destinos(db, R, "compras", "semana_casa"); assert.equal(d.status, "bloqueado"); assert.deepEqual(d.aparelhos, []);
  assert.equal((await db.query("select count(*)::int n from public.notif_registro")).rows[0].n, 0);
  assert.equal((await destinos(db, R, "radar", "alertas")).status, "enviado", "os avisos do dono seguem iguais");
  for (const v of [{}, { ativo: false }, { cats: { compras: { ativo: false } } }, { cats: { compras: { tipos: { semana_casa: false } } } }]) {
    await pref(db, v);
    for (const [u, casa] of [[FE, true], [R, false]]) for (const t of ["semana_casa", "precos"]) 
      assert.deepEqual((await como(db, null, "select public.notif_permitido($1, 'compras', $2) as d", [u, t], "service_role"))[0].d, N.ntfDecidir(v, "compras", t, casa), JSON.stringify([v, casa, t]));
  }
  assert.equal((await destinos(db, FE, "compras", "semana_casa")).status, "bloqueado");
});

/* ---------- 107: o lembrete com hora e o aviso do Napper ---------- */
test("107: só o lembrete com hora vencido há menos de 1 hora, aberto, do dono e ainda não avisado é devido; dado estragado não derruba os outros", { skip: !PGlite }, async () => {
  const db = await banco();
  await db.exec("create table if not exists public.compras (id int); create table if not exists public.bebe (id int); create table if not exists public.registros (id int);");
  await db.exec(S106); await db.exec(S107); await db.exec(S107);
  const br = (min) => { const d = new Date(Date.now() - 3 * 3600e3 + min * 60e3).toISOString(); return { data: d.slice(0, 10), hora: d.slice(11, 16) }; };
  const devidos = async (u = null) => (await como(db, null, "select public.lembretes_devidos($1) as d", [u], "service_role"))[0].d;
  const gravar = (u, chave, v) => db.query("insert into public.pessoal (user_id, chave, valor) values ($1, $2, $3) on conflict (user_id, chave) do update set valor = excluded.valor", [u, chave, JSON.stringify(v)]);
  assert.deepEqual(await devidos(), []);
  const a = { id: "a", t: "Remédio", ...br(-3) };
  await gravar(R, "lembretes", [{ id: "x", t: "Data que não existe", data: "2026-02-30", hora: "10:00" }, "texto solto", null, a, { id: "b", t: "Futuro", ...br(10) }, { id: "c", t: "Velho", ...br(-75) },
    { id: "d", t: "Feito", feito: br(0).data, ...br(-3) }, { id: "e", t: "Sem hora", data: br(-3).data }, { id: "f", t: "Hora inválida", data: br(-3).data, hora: "25:00" }]);
  await gravar(FE, "lembretes", [{ id: "g", t: "Da casa", ...br(-3) }]);
  let d = await devidos(); assert.deepEqual(d.map((x) => x.id), ["a"]); assert.equal(d[0].chave, `a|${a.data}T${a.hora}`); assert.equal(d[0].user_id, R);
  assert.deepEqual(await devidos(X), []);
  await gravar(R, "lembretesAvisados", { feitos: { [d[0].chave]: new Date().toISOString() } }); assert.deepEqual(await devidos(), [], "avisado não repete");
  await gravar(R, "lembretes", [{ ...a, ...br(-1) }]); assert.equal((await devidos()).length, 1, "mudou a hora: avisa de novo");
  await falha(como(db, R, "select public.lembretes_devidos(null)"));
  await db.query("delete from public.pessoal where chave = 'notificacoes'");
  for (const [c, t] of [["agenda", "lembrete"], ["casa", "napper"]]) { assert.equal((await destinos(db, R, c, t)).status, "enviado"); assert.equal((await destinos(db, FE, c, t)).status, "bloqueado", "a Fernanda não recebe"); }
});

test("110: o alerta sai na antecedência escolhida, igual à conta do site; o que já existia continua igual", { skip: !PGlite }, async () => {
  const db = await banco(); await db.exec("create table if not exists public.compras (id int); create table if not exists public.bebe (id int); create table if not exists public.registros (id int);");
  await db.exec(S106); await db.exec(S107); await db.exec(S110); await db.exec(S110);
  const br = (min) => { const d = new Date(Date.now() - 3 * 3600e3 + min * 60e3).toISOString(); return { data: d.slice(0, 10), hora: d.slice(11, 16) }; };
  const devidos = async () => (await como(db, null, "select public.lembretes_devidos(null) as d", [], "service_role"))[0].d;
  const gravar = (chave, v) => db.query("insert into public.pessoal (user_id, chave, valor) values ($1, $2, $3) on conflict (user_id, chave) do update set valor = excluded.valor", [R, chave, JSON.stringify(v)]);
  const agora = new Date(Date.now() - 3 * 3600e3), noDia = -(agora.getUTCHours() * 60 + agora.getUTCMinutes()) + 2;   /* dia inteiro com o alerta há 2 minutos */
  const L = [N.lembNovo("velho", br(-3).data, "Na hora", br(-3).hora), N.lembNovo("antes", br(28).data, "30 antes", br(28).hora, { alerta: "30", dur: 60 }), N.lembNovo("cedo", br(40).data, "Ainda não", br(40).hora, { alerta: "30" }),
    N.lembNovo("sem", br(-3).data, "Sem alerta", br(-3).hora, { alerta: "sem" }), N.lembNovo("semana", br(10078).data, "1 semana", br(10078).hora, { alerta: "10080" }), { id: "dia", data: br(0).data, t: "Dia inteiro", alerta: String(noDia) },
    N.lembNovo("diaMudo", br(0).data, "Dia sem alerta", "", { alerta: "sem" }), { id: "ruim", data: br(0).data, t: "x", hora: br(0).hora, alerta: "abc" }, { id: "ruim2", data: br(0).data, t: "x", alerta: "1; drop" }];
  await gravar("lembretes", L); const d = await devidos();
  const esperado = L.filter((l) => { const q = /^(sem|-?\d+)$/.test(l.alerta ?? "0") && N.lembQuandoAvisa(l), t = q && Date.parse(q + ":00Z") + 3 * 3600e3; return q && t <= Date.now() && t > Date.now() - 3600e3; }).map((l) => l.id);
  assert.deepEqual(d.map((x) => x.id), ["velho", "antes", "semana", "dia"].filter((x) => esperado.includes(x))); assert.deepEqual(esperado.sort(), ["antes", "dia", "semana", "velho"], "o site faz a mesma conta");
  assert.equal(d[0].chave, `velho|${L[0].data}T${L[0].hora}`, "a chave antiga não muda: nada repete"); assert.match(d[1].chave, /\|30$/);
  await gravar("lembretesAvisados", { feitos: Object.fromEntries(d.map((x) => [x.chave, "2026-12-22"])) }); assert.deepEqual(await devidos(), []);
  await gravar("lembretes", [{ ...L[1], ...br(-1), alerta: undefined }]); assert.equal((await devidos()).length, 1, "trocou o alerta: avisa de novo"); await falha(como(db, R, "select public.lembretes_devidos(null)"));
});

test("107: o servidor marca só depois de enviar, a rotina tem o seu tipo e o aviso do Napper não leva os números para a tela bloqueada", () => {
  const G = ler("supabase/functions/garmin/index.ts"), f = G.slice(G.indexOf("async function lembretesComHora"), G.indexOf("/* pedidos dos atalhos"));
  assert.ok(f.indexOf("pushPara(") < f.indexOf("feitos[l.chave] =")); assert.match(G, /corpoRotina\?\.tipo === "lembretes"/); assert.match(G, /!TIPOS_ROTINA\.includes\(corpoRotina\.tipo\)\) return responder/);
  const usados = new Set([...G.matchAll(/corpoRotina\?\.tipo === "([a-z_]+)"/g)].map((x) => x[1])); usados.add("rotina"); assert.deepEqual(JSON.parse(G.match(/const TIPOS_ROTINA = (\[[^\]]+\])/)[1]).sort(), [...usados].sort(), "todo tipo tratado está na lista");
  assert.deepEqual([["falhou", 0], ["0 de 2 aparelhos", 1], ["0 de 2 aparelhos", 2], ["1 de 2 aparelhos", 0], ["nenhum aparelho com notificações ativas", 0], ["bloqueado (x)", 0]].map((x) => lembreteTentaDeNovo(...x)), [true, true, false, false, false, false]);
  assert.doesNotMatch(S107, /cron\.schedule/, "o agendamento só na 108, depois da função"); assert.match(S108, /'\{"tipo":"lembretes"\}'/); assert.match(S108, /where public\.lembretes_devidos\(\) <> '\[\]'::jsonb/);
  const m = "Napper: 2 medidas novas da Olivia. A mais recente, de 14/12: 7,5 kg.";
  assert.match(G, /texto\.replace\(\/\^Napper: \/, ""\)\.replace\(\/ A mais recente, de \.\*\$\/, ""\)/); assert.equal(m.replace(/^Napper: /, "").replace(/ A mais recente, de .*$/, ""), "2 medidas novas da Olivia.");
});

test("lembNovo: a hora é opcional e a inválida é ignorada; a Agenda mostra a hora", () => {
  assert.deepEqual(N.lembNovo("l1", "2026-12-23", " Dentista ", "14:30"), { id: "l1", data: "2026-12-23", t: "Dentista", hora: "14:30" });
  assert.deepEqual(N.lembNovo("a", "2026-12-23", "X", "14:30", { dur: "60", alerta: "30", obs: " Sala 2 " }), { id: "a", data: "2026-12-23", t: "X", hora: "14:30", dur: 60, obs: "Sala 2", alerta: "30" });
  assert.deepEqual(N.lembNovo("a", "2026-12-23", "X", "", { dur: "60", alerta: "sem", obs: "" }), { id: "a", data: "2026-12-23", t: "X" }, "o padrão não é gravado; dia inteiro não tem duração"); assert.equal("alerta" in N.lembNovo("a", "2026-12-23", "X", "10:00", { alerta: "1;x" }), false);
  assert.equal(N.lembQuandoAvisa({ data: "2026-12-23", hora: "00:10", alerta: "30" }), "2026-12-22T23:40"); assert.equal(N.lembQuandoAvisa({ data: "2026-12-23", alerta: "-540" }), "2026-12-23T09:00"); assert.equal(N.lembQuandoAvisa({ data: "2026-12-23", alerta: "900" }), "2026-12-22T09:00"); assert.equal(N.lembQuandoAvisa({ data: "2026-12-23" }), null);
  assert.deepEqual([["2026-12-22", "14:30"], ["2026-12-23", "14:30"], ["2026-12-29", ""]].map(([data, hora]) => N.lembAvisoCorpo({ data, hora }, "2026-12-22")), ["Hoje às 14:30", "Amanhã às 14:30", "29/12"]);
  for (const x of ["", null, undefined, "24:00", "9:00"]) assert.equal("hora" in N.lembNovo("l1", "2026-12-23", "A", x), false);
});

/* ---------- Chromium: a página Ajustes de verdade (dados fictícios) ---------- */
const { pular: semNavegador, abrirApp } = await import("./_app_simulado.mjs");
const agoraMenos = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const HIST = () => [
  { id: 3, quando: agoraMenos(1), cat: "compras", tipo: "precos", titulo: "Preço caiu: Café 500 g", corpo: "R$ 18,90 no Atacadão", url: "./#mercado", status: "enviado", motivo: null, interno: true, aparelhos: 2, entregues: 2, lido: false },
  { id: 2, quando: agoraMenos(5), cat: "resumos", tipo: "manha", titulo: "Bom dia", corpo: "2 compromissos hoje", url: "./#rachoje", status: "so_interno", motivo: "push desligado nesta categoria", interno: true, aparelhos: 0, entregues: null, lido: true },
  { id: 1, quando: agoraMenos(30), cat: "inbox", tipo: "email", titulo: "E-mail novo", corpo: null, url: "./#inbox", status: "sem_aparelho", motivo: "nenhum aparelho com notificações ativas", interno: true, aparelhos: 0, entregues: null, lido: true },
  { id: 0, quando: agoraMenos(60), cat: "sistema", tipo: "monitor", titulo: "Rotina atrasada", corpo: null, url: null, status: "enviado", motivo: null, interno: false, aparelhos: 1, entregues: 1, lido: true }];
const TABS = () => ({ notif_registro: HIST(), inbox_contas: [{ id: "c1", provedor: "gmail", apelido: "Pessoal", endereco: "pessoa@exemplo.com", estado: "ativa", notificar: true }], push_inscricoes: [], rotina_log: [] });

test("tela (dono): Notificações com chave geral, canais honestos, categorias e contas externas; o histórico mostra o status de cada aviso", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/notificacoes", tabelas: TABS() });
  try {
    await pag.waitForSelector("#ajustes-view .aj-cats");
    const txt = await pag.textContent("#ajustes-view");
    assert.match(txt, /Bancos e cartões conectados em Minhas Finanças[^]*Open Finance sincroniza os dados, mas os bancos não mandam avisos/, "bancos: a conexão existe, o aviso não (revisão de 18/12/2026)"); assert.doesNotMatch(txt, /funciona por importação, sem conexão/);
    assert.match(txt, /Notificações do RAC/); assert.match(txt, /Não disponível/); assert.doesNotMatch(txt, /Minhas Finanças•Sem avisos[^]*?Chega pelos resumos[^]*?Sinais e IA/, "Finanças sem aviso não diz que chega pelos resumos"); assert.match(txt, /Não suportado/); assert.match(txt, /Fernanda/);
    for (const c of Object.values(N.NTF_CATALOGO)) assert.ok(txt.includes(c.nome), "categoria na tela: " + c.nome);
    assert.ok(await pag.locator('#ajustes-view input[role="switch"]').count() >= 10, "interruptores acessíveis");
    await pag.getByRole("tab", { name: "Histórico" }).click();
    await pag.waitForSelector("#ajustes-view .aj-hist li");
    const h = await pag.textContent("#ajustes-view");
    assert.match(h, /fora do sino/, "aviso com o sino desligado aparece marcado no Histórico");
    for (const r of HIST()) { assert.ok(h.includes(r.titulo)); assert.ok(h.includes(N.ntfStatus(r).texto), "status: " + N.ntfStatus(r).texto); }
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("tela (casa): a Fernanda não tem Ajustes nem item de menu, e o sino dela continua sendo o de Sinais", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "casa", hash: "#ajustes/notificacoes", tabelas: TABS() });
  try {
    await pag.waitForTimeout(800);
    assert.equal(await pag.locator("#ajustes-view .aj-cats").count(), 0, "sem a Central para a casa");
    assert.equal(await pag.locator('.side a[data-k="ajustes"]:visible').count(), 0);
    assert.equal(await pag.getAttribute(".hd-sinais", "href"), "#sinais");
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("Ajustes no iPhone 16 Pro Max (440 × 956), tema escuro: sem rolagem lateral, sem texto cortado, interruptores e botões com 44 px", { skip: semNavegador, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ hash: "#ajustes/notificacoes", tabelas: TABS(), tema: "dark", largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    for (const aba of ["Notificações", "Histórico"]) {
      if (aba === "Histórico") { await pag.getByRole("tab", { name: aba }).click(); await pag.waitForSelector("#ajustes-view .aj-hist li"); } else await pag.waitForSelector("#ajustes-view .aj-cats");
      const med = await pag.evaluate(() => {
        const vis = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent);
        return { lateral: document.documentElement.scrollWidth - innerWidth,
          cortados: vis("#ajustes-view .rac-btn, #ajustes-view .rac-selo, #ajustes-view .rac-chip, #ajustes-view h2, #ajustes-view h3").filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
          pequenos: vis("#ajustes-view .rac-btn, #ajustes-view .rac-chip, #ajustes-view .aj-chave").filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => e.textContent || e.className) };
      });
      assert.equal(med.lateral, 0, aba + ": sem rolagem lateral"); assert.deepEqual(med.cortados, [], aba + ": sem texto cortado"); assert.deepEqual(med.pequenos, [], aba + ": alvos de 44 px");
    }
    assert.deepEqual(erros, [], "console limpo");
  } finally { await fechar(); }
});

test("publicação das funções sem workflow próprio: manual, só main, lista fechada, JWT como em produção, testes antes e sem segredo", () => {
  const w = ler(".github/workflows/funcoes-publicar.yml");
  assert.match(w, /^on:\n  workflow_dispatch:/m); assert.ok(!/\n  push:|pull_request|schedule:/.test(w), "nada publica sozinho");
  assert.match(w, /refs\/heads\/main/); assert.match(w, /\^\[0-9\]\+\\\.\[0-9\]\+\\\.\[0-9\]\+\$/);
  assert.match(w, /permissions: \{\}/); assert.equal((w.match(/environment: supabase-producao/g) || []).length, 1);
  const verificar = w.slice(w.indexOf("  verificar:"), w.indexOf("  publicar:"));
  assert.ok(!/secrets\.|environment:/.test(verificar), "o job de testes não tem segredo");
  assert.match(w, /functions deploy rac-inbox --project-ref hofnhbxnfebfnncwxrds --yes/, "rac-inbox com o JWT ligado, como em produção");
  assert.match(w, /functions deploy rac-arquivos --project-ref hofnhbxnfebfnncwxrds --yes/, "rac-arquivos com o JWT ligado");
  assert.match(w, /functions deploy rac-newsletter --project-ref hofnhbxnfebfnncwxrds --no-verify-jwt --yes/);
  assert.match(w, /functions deploy viagens --project-ref hofnhbxnfebfnncwxrds --no-verify-jwt --yes/);
  assert.match(w, /functions deploy monitor-alerta --project-ref hofnhbxnfebfnncwxrds --no-verify-jwt --yes/);
  assert.ok(!/\$\{\{ inputs\.funcao \}\}[^\n]*functions deploy|deploy "\$F"|deploy \$F/.test(w), "a função nunca vai direto do clique para o comando");
  assert.ok(!/echo[^\n]*SUPABASE_ACCESS_TOKEN\b(?!")/.test(w.replace(/test -n "\$SUPABASE_ACCESS_TOKEN"[^\n]*/, "")), "o segredo nunca é impresso");
  for (const u of w.match(/uses: \S+/g)) assert.match(u, /@[0-9a-f]{40}$/, "ações fixadas por SHA: " + u);
});
