// Lote 7 da excelência (22/12/2026): Calendário do iPhone. O arquivo (NUCLEO.agendaCalendario), o endereço secreto na função garmin e o cartão da Agenda. Dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { stripTypeScriptTypes } from "node:module";
import { pular, abrirApp } from "./_app_simulado.mjs";
import { agendaCalendario } from "../supabase/functions/garmin/nucleo_agenda.js";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const BASE = () => ({ hoje: "2026-12-22", agora: Date.parse("2026-12-22T21:00:00Z"), meds: [],
  regs: [{ id: 1, quem: "olivia", tipo: "vacina", data: "2026-11-01", titulo: "Reforço; dose 2, à noite, com uma observação bem comprida para a linha precisar ser dobrada", proxima: "2027-01-10", dados: {} }],
  pessoal: { lembretes: [{ id: "a", data: "2026-12-23", t: "Ligar para a escola", hora: "22:30" }, { id: "b", data: "2026-12-24", t: "Linha\nquebrada\r\nBEGIN:VEVENT" }, { id: "c", data: "2026-12-24", t: "Já feito", feito: true }, { id: "d", data: "2029-01-01", t: "Longe demais" }],
    contas: [{ id: "k", nome: "CONTA SECRETA", valor: 987, dia: 5, ativa: true }], aniversarios: [{ nome: "Fulana", dia: 5, mes: 6 }],
    mba: { financeiro: [{ parcela: 3, valor: 500, vencimento: "2027-01-05" }] } } });
const abertas = (t) => t.replace(/\r\n /g, "");

test("arquivo: válido, com lembrete no horário de Brasília, dia inteiro no resto, aniversário do ano, sem finanças nem quebra de linha escondida", () => {
  const t = agendaCalendario(BASE()), a = abertas(t);
  assert.ok(t.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n") && t.endsWith("END:VCALENDAR\r\n")); assert.ok(!/[^\r]\n/.test(t), "toda linha termina em CRLF");
  for (const l of t.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.match(a, /DTSTART:20261224T013000Z\r\nDTEND:20261224T020000Z\r\nSUMMARY:Ligar para a escola\r\n/, "22:30 de Brasília");
  assert.match(a, /DTSTART;VALUE=DATE:20270110\r\nDTEND;VALUE=DATE:20270111\r\nSUMMARY:Olivia: .*Reforço\\; dose 2\\, à noite/); assert.match(a, /SUMMARY:Aniversário de Fulana/);
  assert.match(a, /SUMMARY:Linha\\nquebrada\\nBEGIN:VEVENT\r\n/, "texto com quebra não cria evento"); assert.equal((a.match(/^BEGIN:VEVENT\r$/gm) || []).length, (a.match(/^END:VEVENT\r$/gm) || []).length);
  assert.doesNotMatch(a, /SECRETA|987|500|oleto|Já feito|Longe demais|backup/i, "conta, boleto, feito, longe e aviso do sistema ficam de fora");
  assert.equal(new Set(a.match(/^UID:.*$/gm)).size, a.match(/^UID:.*$/gm).length); assert.deepEqual(a.match(/^UID:.*$/gm), abertas(agendaCalendario(BASE())).match(/^UID:.*$/gm), "o mesmo evento mantém o mesmo número");
});

test("compromisso: duração e anotação vão para o iPhone; mudar a hora move o mesmo evento", () => {
  const com = (l) => { const b = BASE(); b.pessoal.lembretes = [{ id: "c1", data: "2026-12-23", t: "Consulta", hora: "14:00", dur: 90, obs: "Sala 2; térreo", ...l }]; return abertas(agendaCalendario(b)); }, a = com({}), b = com({ hora: "16:00", t: "Consulta nova" });
  assert.match(a, /DTSTART:20261223T170000Z\r\nDTEND:20261223T183000Z\r\nDESCRIPTION:Sala 2\\; térreo\r\nSUMMARY:Consulta\r\n/); const uid = (t) => t.match(/UID:(\S+)\r\nDTSTAMP:\S+\r\nDTSTART:20261223/)[1]; assert.equal(uid(a), uid(b));
});

/* a função calendario() de verdade, recortada do index.ts, com banco falso */
function endpoint({ linhas = [], erro = null, base = async () => ({ regs: [], meds: [], pessoal: {} }) } = {}) {
  const T = ler("supabase/functions/garmin/index.ts"), i = T.indexOf("async function calendario("), j = T.indexOf("/* pedidos dos atalhos", i), logs = [], pedidos = [];
  const q = { select: (c) => { pedidos.push(c); return q; }, eq: (c, v) => { pedidos.push([c, v]); return q; }, limit: async () => ({ data: erro ? null : linhas.filter((l) => l.hash === pedidos.at(-1)[1]), error: erro }) };
  const f = new Function("admin", "sha256hex", "agendaBase", "agendaCalendario", "agoraBrasilia", "console", stripTypeScriptTypes(T.slice(i, j)) + "\nreturn calendario;");
  return { chamar: f(() => ({ from: (t) => { pedidos.push(t); return q; } }), async (t) => createHash("sha256").update(t).digest("hex"), base, agendaCalendario, () => ({ dia: "2026-12-22" }), { error: (...a) => logs.push(a.join(" ")) }), logs, pedidos };
}
const TOK = "A".repeat(43), HASH = createHash("sha256").update(TOK).digest("hex");

test("endereço: só o segredo certo abre; errado, curto, vazio e desligado dão o mesmo 404; falha de leitura é 503 e não vaza nada", async () => {
  const e = endpoint({ linhas: [{ user_id: "u", hash: HASH }] }), r = await e.chamar(TOK);
  assert.equal(r.status, 200); assert.match(r.headers.get("content-type"), /^text\/calendar/); assert.match(r.headers.get("cache-control"), /no-store/); assert.match(await r.text(), /^BEGIN:VCALENDAR/);
  const corpos = [];
  for (const t of ["B".repeat(43), "", "curto", TOK + "=", "null", "undefined", HASH]) { const x = await endpoint({ linhas: [{ user_id: "u", hash: HASH }, { user_id: "v" }] }).chamar(t); assert.equal(x.status, 404, t); corpos.push(await x.text()); }
  assert.equal(new Set(corpos).size, 1); assert.equal((await endpoint({ linhas: [] }).chamar(TOK)).status, 404, "desligado");
  assert.equal((await endpoint({ linhas: [{ user_id: "u", hash: HASH }, { user_id: "v", hash: HASH }] }).chamar(TOK)).status, 404, "impressão repetida não escolhe ninguém");
  for (const f of [endpoint({ erro: { message: "x " + TOK } }), endpoint({ linhas: [{ user_id: "u", hash: HASH }], base: async () => { throw new Error("falhou " + TOK); } })]) {
    const x = await f.chamar(TOK); assert.equal(x.status, 503); assert.ok(!(await x.text()).includes(TOK)); assert.ok(!f.logs.join().includes(TOK), "o segredo não vai para o log"); }
});

test("travas: GET só serve o calendário; o site guarda só a impressão digital; módulo no aplicativo", () => {
  const T = ler("supabase/functions/garmin/index.ts"), c = ler("js/calendario.js");
  assert.match(T, /if \(req\.method === "GET"\) \{ const cal = new URL\(req\.url\)\.searchParams\.get\("cal"\); return cal === null \? responder\(\{ erro: "método não aceito" \}, 405\) : await calendario\(cal\); \}/);
  assert.match(c, /pessoalGravar\("calendario",\{hash:s\.hash,criado:/); assert.doesNotMatch(c, /localStorage|sessionStorage|logErro\([^)]*tok/); assert.match(c, /new Uint8Array\(32\)/);
  assert.match(ler("sw.js"), /"\.\/js\/calendario\.js"/); assert.match(ler("js/app.js"), /calendario:\["kit"\]/);
});

for (const tema of ["light", "dark"]) test(`cartão da Agenda no iPhone (${tema}): criar mostra o endereço uma vez, com a impressão certa guardada; desligar apaga; falha ao desligar avisa`, { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: 440, altura: 956, hash: "#agenda", tabelas: { pessoal: [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    pag.on("dialog", (d) => d.accept()); const c = pag.locator(".ag-iphone"); await c.locator("summary").tap({ timeout: 20000 }); await c.getByRole("button", { name: "Criar o endereço" }).waitFor({ timeout: 20000 });
    await pag.evaluate(() => { window.__falha = null; window.pessoalGravar = (k, v, p) => { window.PESSOAL[k] = v; setTimeout(() => p && p(window.__falha), 0); }; });
    await c.getByRole("button", { name: "Criar o endereço" }).tap(); const a = c.getByRole("link", { name: "Assinar no Calendário" }); await a.waitFor();
    const url = await a.getAttribute("href"), tok = url.split("?cal=")[1]; assert.match(url, /^webcal:\/\/[^/]+\/functions\/v1\/garmin\?cal=[\w-]{43}$/);
    const g = await pag.evaluate(() => PESSOAL.calendario); assert.equal(g.hash, createHash("sha256").update(tok).digest("hex")); assert.ok(!JSON.stringify(g).includes(tok));
    await c.scrollIntoViewIfNeeded(); if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/cal-${tema}.png` });
    const m = await pag.evaluate(() => ({ lado: document.documentElement.scrollWidth - innerWidth, baixos: [...document.querySelectorAll(".ag-iphone .rac-btn")].filter((b) => b.offsetHeight < 44).length })); assert.deepEqual(m, { lado: 0, baixos: 0 });
    await pag.evaluate(() => { window.__falha = "sem resposta"; }); await c.getByRole("button", { name: "Desligar" }).tap(); await pag.waitForFunction(() => /Ainda NÃO desligou/.test(document.querySelector(".ag-iphone").textContent)); assert.ok(await pag.evaluate(() => PESSOAL.calendario.hash));
    await pag.evaluate(() => { window.__falha = null; }); await c.getByRole("button", { name: "Desligar" }).tap(); await c.getByRole("button", { name: "Criar o endereço" }).waitFor(); assert.deepEqual(await pag.evaluate(() => PESSOAL.calendario), {}); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
