// A rotina da Olivia pelo CSV do Napper e a resposta de uma pendência (js/bebe.js, js/captura.js, js/pendencia.js; regras em nucleo.js). Dados inventados; sem rede nem banco.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { abrirApp, pular } from "./_app_simulado.mjs";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const CAB = "start,end,category,createdAt,breastLeftSeconds,breastRightSeconds,feedingAmount,bottleFeedingType,diaperContent,howBabySlept,howBabyWoke,comment";
const L = (ini, fim, cat, extra = ",,,,,,,") => [ini, fim, cat, ini].join(",") + extra;

test("Napper: planilha regravada com ponto e vírgula, cabeçalho em maiúsculas e vírgula decimal também entram", () => {
  const txt = ("﻿" + CAB + "\n" + L("2026-05-01T10:00:00.000Z", "2026-05-01T11:00:00.000Z", "NAP")).replaceAll(",", ";").replace("feedingAmount", "FEEDINGAMOUNT") + "\n2026-05-01T12:00:00.000Z;;BOTTLE;2026-05-01T12:00:00.000Z;;;120,5;FORMULA;;;;";
  const a = N.napperArquivo(txt); assert.equal(a.tipo, "registros"); assert.deepEqual(a.eventos.map((e) => e.tipo), ["sono", "mamadeira"]); assert.equal(a.eventos[1].dados.ml, 120.5);
  assert.equal(N.napperArquivo("nome;valor\nx;1"), null);
});
test("Napper: sono em andamento e data estragada ficam de fora (entram na próxima exportação); arquivo só com isso não é importado", () => {
  const a = N.napperArquivo([CAB, L("2026-05-01T10:00:00.000Z", "", "NAP"), L("ontem", "", "BED_TIME"), L("2026-05-01T22:00:00.000Z", "", "BED_TIME")].join("\n"));
  assert.deepEqual(a.eventos.map((e) => e.tipo), ["dormir"]); assert.equal(N.napperArquivo([CAB, L("2026-05-01T10:00:00.000Z", "", "NAP")].join("\n")), null);
  assert.equal(a.eventos[0].chave, "napper:BED_TIME:2026-05-01T22:00:00.000Z:2026-05-01T22:00:00.000Z", "a chave não pode mudar: é ela que evita duplicar");
});
const ev = (tipo, ini, fim, dados = {}) => ({ tipo, inicio: ini, fim: fim || ini, dados });
const DIAS = (n) => Array.from({ length: n }, (_, i) => { const d = String(10 + i); return [ev("acordar", `2026-05-${d}T10:00:00+00:00`), ev("sono", `2026-05-${d}T13:00:00+00:00`, `2026-05-${d}T14:30:00+00:00`), ev("mamadeira", `2026-05-${d}T15:00:00+00:00`, null, { ml: 150 }), ev("dormir", `2026-05-${d}T23:30:00+00:00`)]; }).flat();
test("rotina: o dia é o de Brasília (o que acontece depois das 21h não pula para o dia seguinte) e os horários típicos saem dos dias com registro", () => {
  assert.deepEqual(N.bebeLocal("2026-05-11T01:20:00+00:00"), { dia: "2026-05-10", min: 22 * 60 + 20 });
  const r = N.bebeRotina([...DIAS(4), ev("peito", "2026-05-14T01:00:00+00:00", "2026-05-14T01:15:00+00:00")], 7);
  assert.equal(r.ate, "2026-05-13"); assert.equal(r.de, "2026-05-10"); assert.deepEqual(r.ultimo, { data: "2026-05-13", min: 22 * 60 });
  assert.equal(r.acorda, 7 * 60); assert.equal(r.dorme, 20 * 60 + 30); assert.equal(r.sonecas, 1); assert.equal(r.sonecaMin, 90); assert.equal(r.mamadas, 1.3);
  assert.deepEqual(r.dias[0].eventos.map((e) => e.tipo), ["acordar", "sono", "mamadeira", "dormir", "peito"]); assert.equal(r.dias[0].eventos[4].dura, 15);
  assert.equal(N.bebeRotina(DIAS(9), 7).dias.length, 7); assert.equal(N.bebeRotina(DIAS(2), 7).mamadas, null, "com menos de 3 dias não há média de mamadas"); assert.equal(N.bebeRotina([], 7), null);
});

const FAM = { bebe: { n: "Bebê" }, carro: { n: "Carro", veic: true } }, HJ = "2026-05-20";
const ag = (regs, extra = {}) => N.agendaItens({ hoje: HJ, dono: true, regs, fam: FAM, tipoInfo: (t) => [t, t], ultimoBackup: HJ, ...extra });
const R = (id, tipo, data, titulo, proxima, dados = {}) => ({ id, quem: "bebe", tipo, data, titulo, proxima, dados });
test("pendência respondida some da Agenda; mudar a data do registro volta a avisar; o registro mais antigo não reaparece no lugar", () => {
  const velho = R("a", "exame", "2026-01-01", "Exame antigo", "2026-05-22"), r = R("b", "exame", "2026-02-01", "Exame", "2026-05-25"), feito = { pend: { p: { estado: "feito", data: "2026-05-25", em: HJ } } };
  assert.deepEqual(ag([r, velho]).map((e) => e.t), ["Exame"]); assert.deepEqual(N.pendIds(ag([r])[0]), { rid: "b", rq: "bebe", rt: "exame", rc: "p" });
  assert.deepEqual(ag([{ ...r, dados: feito }, velho]), []); assert.equal(ag([{ ...r, dados: feito, proxima: "2026-06-25" }]).length, 1);
  assert.equal(ag([{ ...r, proxima: null, dados: { vigenciaFim: "2026-05-30", pend: { v: { estado: "feito", data: "2026-05-30" } } } }]).length, 0);
});
test("duas vacinas do mesmo dia são duas pendências; a mais nova do mesmo tipo continua substituindo as anteriores", () => {
  const l = [R("a", "vacina", "2026-04-01", "Vacina A", "2026-05-25"), R("b", "vacina", "2026-04-01", "Vacina B", "2026-05-25"), R("c", "vacina", "2026-03-01", "Vacina C", "2026-05-26")];
  assert.deepEqual(ag(l).map((e) => e.t), ["Vacina A", "Vacina B"]);
  l[0].dados = { pend: { p: { estado: "nao", data: "2026-05-25" } } }; assert.deepEqual(ag(l).map((e) => e.t), ["Vacina B"]);
});
test("cada item do Hoje sabe o que está por trás dele e o que dá para responder", () => {
  const itens = N.hojeItens({ agenda: { ok: true, v: ag([R("b", "exame", "2026-02-01", "Exame", "2026-05-25")], { contas: [{ id: "conta|luz|2026-05", data: "2026-05-22", t: "Luz", sub: "" }], remedios: [{ id: "med|m1", data: "2026-05-23", t: "Xarope" }], aulas: [], avals: [{ id: "av1", t: "Prova", ate: "2026-05-24" }], fin: null }) } }, HJ);
  const por = (t) => itens.find((i) => i.titulo.includes(t)), k = (t) => (N.pendOpcoes(por(t)) || { acoes: [] }).acoes.map((a) => a.k);
  assert.deepEqual(k("Exame"), ["feito", "registrar", "data", "nao"]); assert.equal(por("Exame").rid, "b"); assert.deepEqual(k("Luz"), ["pago"]); assert.equal(por("Luz").ck, "luz|2026-05");
  if (por("Xarope")) assert.deepEqual(k("Xarope"), ["acabou", "descartado"]); assert.equal(N.pendOpcoes({ titulo: "Aula" }), null);
  for (const i of [{ lid: "l" }, { cid: "c" }, { tid: "t" }, { mk: "pg:1" }, { mk: "av:1" }, { ipva: 2027 }, { rid: "r", rc: "v" }, { rid: "r", rc: "g" }]) assert.ok(N.pendOpcoes(i).acoes.length, JSON.stringify(i));
});
test("adiar um aviso calculado (data sempre hoje) segura até o dia escolhido, mesmo com o número do título mudando; o item de registro segue pela data dele", () => {
  const a = { titulo: "Backup há 8 dias", data: HJ, area: "sistema" }, m = N.hojeAdiar({}, a, HJ, "2026-05-27");
  assert.equal(N.hojeSepararAdiados([{ titulo: "Backup há 9 dias", data: "2026-05-21", area: "sistema" }], m, "2026-05-21").adiados.length, 1); assert.equal(N.hojeSepararAdiados([a], m, "2026-05-27").itens.length, 1);
  assert.deepEqual(N.hojeAdiar(m, a, HJ, null), {}, "Desfazer limpa"); assert.deepEqual(Object.keys(N.hojeAdiar({}, { titulo: "Exame", data: HJ, rid: "b" }, HJ, "2026-05-21")), ["exame|" + HJ]);
});
test("contas e registros diferentes na mesma data nunca viram um item só, mesmo com um nome contendo o outro: a resposta não cai no errado", () => {
  const v = ag([R("a", "vacina", "2026-04-01", "Vacina", "2026-05-25"), R("b", "vacina", "2026-04-01", "Vacina 2ª dose", "2026-05-25")], { contas: ["a", "b"].map((i) => ({ id: `conta|${i}|2026-05`, data: "2026-05-22", t: i === "a" ? "Internet" : "Internet celular", sub: "" })) });
  const l = N.hojeItens({ agenda: { ok: true, v } }, HJ), por = (t) => l.filter((i) => i.titulo.endsWith(t));
  assert.equal(l.length, 4); assert.equal(por("Internet")[0].ck, "a|2026-05"); assert.equal(por("Internet celular")[0].ck, "b|2026-05"); assert.equal(por("2ª dose")[0].rid, "b");
  const M = { ok: true, v: { avals: [{ id: "x", t: "Prova", ate: "2026-05-24" }] } }; assert.equal(N.hojeItens({ agenda: { ok: true, v: ag([], { aulas: [], fin: null, avals: [{ id: "x", t: "Prova", ate: "2026-05-24" }] }) }, mba: M }, HJ).length, 1, "a mesma avaliação lida por duas fontes continua um item só");
});
test("adiar a aula de hoje não esconde a próxima aula de mesmo nome", () => {
  const aula = (data) => ({ titulo: "Finanças Corporativas", data, area: "mba", fontes: ["mba"] }), m = N.hojeAdiar({}, aula(HJ), HJ, "2026-06-19");
  assert.equal(N.hojeSepararAdiados([aula(HJ)], m, HJ).adiados.length, 1); assert.equal(N.hojeSepararAdiados([aula("2026-05-27")], m, "2026-05-27").itens.length, 1);
});
test("garmin: o CSV do Napper no meio de vários arquivos entra na Olivia e, se não gravar, vai para a Caixa", () => {
  const g = ler("supabase/functions/garmin/index.ts"), b = g.slice(g.indexOf("function envioDeArquivos("), g.indexOf("async function atalho("));
  assert.match(b, /doNapper\.push/); assert.match(b, /napperConfere\(adm, uid, nap\)[\s\S]*napperGuardar[\s\S]*capSubir\(adm, uid, e, f\)/); assert.match(g, /\[\.\.\.x\.napper, fraseVarios\(/);
});

/* ---------- telas, no navegador ---------- */
/* o navegador no fuso do dono: sem isso, das 21h à meia-noite a página já estava no dia seguinte (UTC) e o teste falhava */
const abrirBR = (o) => abrirApp({ ...o, contexto: { timezoneId: "America/Sao_Paulo" } });
const hojeBR = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), mais = (n) => new Date(Date.parse(hojeBR + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const REGS = [{ id: "rex", quem: "olivia", tipo: "exame", data: mais(-90), titulo: "Exame de rotina", valor: null, proxima: mais(2), dados: { obs: "fica" }, arquivos: [], criado_em: mais(-90) + "T12:00:00Z" }];
const BEBE = [3, 2, 1].flatMap((n) => [ev("acordar", mais(-n) + "T10:00:00+00:00"), ev("sono", mais(-n) + "T13:00:00+00:00", mais(-n) + "T14:30:00+00:00"), ev("dormir", mais(-n) + "T23:00:00+00:00")]).map((e) => ({ ...e, quem: "olivia" }));
/* o banco simulado passa a anotar o que foi gravado (e a aplicar o update em registros) */
const anotar = async (pag) => { await pag.addInitScript(() => { window.__g = []; const criar = window.supabase.createClient; window.supabase.createClient = (...a) => { const c = criar(...a), de = c.from; const regs = {};
  c.from = (t) => { const b = de(t), then = b.then; let alvo = null; b.limit = b.limit || (() => b); const eq = b.eq; b.eq = (k, v) => { if (k === "id") alvo = v; return eq(k, v); };
    for (const m of ["insert", "update", "upsert", "delete"]) b[m] = (d) => { window.__g.push({ t, m, d }); if (t === "registros" && m === "update") b.__mud = d; return b; };
    b.then = (ok, er) => then.call(b, (r) => { if (t === "registros") { if (b.__mud) regs[alvo] = Object.assign({}, regs[alvo], b.__mud); const p = (x) => x && regs[x.id] ? Object.assign({}, x, regs[x.id]) : x; r = { ...r, data: Array.isArray(r.data) ? r.data.map(p) : p(r.data) }; } return ok(r); }, er); return b; }; return c; }; }); };
const gravou = (pag, t, m) => pag.evaluate(([t, m]) => window.__g.filter((x) => x.t === t && x.m === m).map((x) => x.d), [t, m]);

test("Hoje no iPhone: tocar na pendência abre a folha; 'já foi feito' grava no registro certo, some da lista, e Desfazer devolve", { skip: pular }, async () => {
  const { pag, erros, fechar } = await abrirBR({ largura: 440, altura: 956, tabelas: { registros: REGS }, antesDeAbrir: anotar });
  try {
    const item = pag.locator("#rh-itens .rac-linha-item", { hasText: "Exame de rotina" }); await item.waitFor({ timeout: 15000 }); await item.click();
    const folha = pag.locator('.pd-folha[role="dialog"]'); await folha.waitFor(); assert.match(await folha.innerText(), /Isso já foi feito\?/); assert.equal(await pag.evaluate(() => location.hash), "#rachoje", "não sai da tela");
    const m = await folha.evaluate((f) => ({ lateral: f.scrollWidth - f.clientWidth, baixos: [...f.querySelectorAll("button,a")].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent) })); assert.deepEqual(m, { lateral: 0, baixos: [] });
    await folha.getByRole("button", { name: "Sim, já foi feito" }).click(); await folha.waitFor({ state: "detached" }); await item.waitFor({ state: "detached" });
    let g = await gravou(pag, "registros", "update"); assert.equal(g.length, 1); assert.deepEqual(g[0].dados.pend, { p: { estado: "feito", data: mais(2), em: hojeBR } }); assert.equal(g[0].dados.obs, "fica", "o resto do registro não muda"); assert.ok(!("proxima" in g[0]));
    await pag.getByRole("button", { name: /^Desfazer/ }).click(); await item.waitFor(); g = await gravou(pag, "registros", "update"); assert.deepEqual(g[1].dados, { obs: "fica" });
    assert.equal(await pag.evaluate(() => HOJE.quando), 0, "a próxima visita ao Hoje lê de novo");
    /* ainda não: outra data */
    await item.click(); await folha.getByRole("button", { name: "Ainda não: mudar a data" }).click(); await folha.getByRole("button", { name: "Em 7 dias" }).click(); await folha.waitFor({ state: "detached" });
    g = await gravou(pag, "registros", "update"); assert.deepEqual(g[2], { proxima: mais(7) }); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("a gravação falhou depois de a folha ser fechada: o erro aparece mesmo assim e a pendência continua", { skip: pular }, async () => {
  const { pag, fechar } = await abrirBR({ largura: 440, altura: 956, tabelas: { registros: REGS }, antesDeAbrir: anotar });
  try {
    const item = pag.locator("#rh-itens .rac-linha-item", { hasText: "Exame de rotina" }); await item.waitFor({ timeout: 15000 }); await item.click(); await pag.locator(".pd-folha").waitFor();
    await pag.evaluate(() => { window.pendGravar = () => new Promise((_, er) => { window.__falha = () => er(new Error("sem permissão")); }); }); await pag.getByRole("button", { name: "Sim, já foi feito" }).click();
    await pag.waitForFunction(() => window.__falha); await pag.locator(".pd-folha").getByRole("button", { name: "Fechar" }).click(); await pag.evaluate(() => window.__falha());
    await pag.locator(".ag-aviso", { hasText: "Não consegui salvar" }).waitFor(); assert.equal(await item.count(), 1);
  } finally { await fechar(); }
});
test("o IPVA já lançado não é lançado de novo", { skip: pular }, async () => {
  const { pag, fechar } = await abrirBR({ largura: 440, altura: 956, tabelas: { registros: [{ id: "z", quem: "civic", tipo: "documento", data: "2027-01-05", titulo: "IPVA 2027 pago", dados: {}, arquivos: [] }] }, antesDeAbrir: anotar });
  try {
    const r = await pag.evaluate(() => precisa(["pendencia"]).then(() => { const o = NUCLEO.pendOpcoes({ ipva: 2027, iq: "civic" }); return pendGravar({ titulo: "IPVA 2027", ipva: 2027, iq: "civic" }, o.acoes[0].k).then(() => "lançou", (e) => e.message); }));
    assert.match(r, /já está lançado/);
  } finally { await fechar(); }
});
test("a folha leva ao registro exato, na linha do tempo da pessoa", { skip: pular }, async () => {
  const { pag, erros, fechar } = await abrirBR({ largura: 440, altura: 956, tabelas: { registros: REGS }, antesDeAbrir: anotar });
  try {
    const item = pag.locator("#rh-itens .rac-linha-item", { hasText: "Exame de rotina" }); await item.waitFor({ timeout: 15000 }); await item.click();
    await pag.locator(".pd-folha").getByRole("button", { name: "Abrir o registro" }).click(); await pag.locator('#olivia-view [data-reg="rex"]').waitFor({ timeout: 15000 });
    assert.equal(await pag.evaluate(() => location.hash), "#olivia"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("Rotina no iPhone: números, dias e eventos; o arquivo .csv escolhido ali grava os registros", { skip: pular }, async () => {
  const { pag, erros, fechar } = await abrirBR({ largura: 440, altura: 956, hash: "#olivia", tabelas: { registros: REGS, bebe: BEBE }, antesDeAbrir: anotar });
  try {
    await pag.locator(".famvista button", { hasText: "Rotina" }).click(); const v = pag.locator("#olivia-view"); await v.locator(".beb-ev").first().waitFor({ timeout: 15000 });
    const t = await v.innerText(); assert.match(t, /07:00/); assert.match(t, /20:00/); assert.match(t, /Soneca/); assert.match(t, /1h30/); assert.match(t, /Atualizar a rotina/);
    assert.ok(await pag.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sem rolagem lateral");
    await v.locator('input[type="file"][accept*="csv"]').setInputFiles({ name: "napper.csv", mimeType: "text/csv", buffer: Buffer.from([CAB, L(hojeBR + "T10:00:00.000Z", "", "WOKE_UP")].join("\n")) });
    await pag.waitForFunction(() => window.__g.some((x) => x.t === "bebe" && x.m === "upsert")); const [l] = await gravou(pag, "bebe", "upsert"); assert.equal(l.length, 1); assert.equal(l[0].quem, "olivia"); assert.equal(l[0].tipo, "acordar"); await v.getByText(/registros? novos? na rotina/).last().waitFor(); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("pelo +, o CSV do Napper vai direto para a rotina, sem criar item na Caixa; outro CSV segue para a Caixa", { skip: pular }, async () => {
  const { pag, erros, fechar } = await abrirBR({ largura: 440, altura: 956, tabelas: { registros: REGS, bebe: BEBE }, antesDeAbrir: anotar });
  try {
    await pag.evaluate(() => abrirCaptura()); const inp = pag.locator('.cap-comp input[type="file"][multiple]'); await inp.waitFor({ state: "attached", timeout: 15000 });
    await inp.setInputFiles({ name: "export.csv", mimeType: "text/csv", buffer: Buffer.from([CAB, L(hojeBR + "T10:00:00.000Z", "", "WOKE_UP")].join("\n")) });
    const ver = pag.getByRole("link", { name: "Ver a rotina" }); await ver.waitFor({ timeout: 15000 }); assert.equal((await gravou(pag, "bebe", "upsert")).length, 1); assert.equal((await gravou(pag, "captura_itens", "upsert")).length, 0);
    await ver.click(); await pag.locator("#olivia-view .beb-ev").first().waitFor({ timeout: 15000 }); assert.deepEqual(erros, []);
    assert.equal(await pag.evaluate(() => capNapper([new File(["a,b\n1,2"], "x.csv")]).then((r) => r.textos.length + "/" + r.resta.length)), "0/1");
  } finally { await fechar(); }
});
