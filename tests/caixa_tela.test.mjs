// Capturas inteligente na tela (24/12/2026; js/caixa.js), no Chromium, com banco, armazenamento, IA e R2 simulados. Fotos desenhadas aqui e coordenadas inventadas.
// Cobre: foto com data e região, sugestão de memória, criar memória preenchida, grupo de fotos, desfazer; documento identificado sozinho UMA vez, receita com dose e dias conferidos, gravação só no Salvar,
// falha da IA sem repetição, abastecimento e nota levando o arquivo; 440 × 956 sem rolagem lateral, claro e escuro. Sem Playwright, é pulado.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrir } from "./_timeline_comum.mjs";
import { exifJpeg } from "./_exif.mjs";

const ESP = "aaaaaaaa-0000-4000-8000-0000000000e1", CASA = "aaaaaaaa-0000-4000-8000-0000000000e2", USR = "bbbbbbbb-0000-4000-8000-0000000000d1", id = (n) => "cccccccc-0000-4000-8000-" + String(n).padStart(12, "0");
const P = { lat: -10.123456, lon: -20.654321 };
function instalarBanco(cfg) {
  const db = window.__bd = { t: Object.assign({ captura_itens: [], mem_momentos: [], mem_midias: [], lugares: [], registros: [], lugares_geocache: [], ia_config: [{ modo: "REAL", acoes_reais: ["caixa.identificar"], acoes_casa: [], acoes_reais_casa: [] }] }, cfg.t), ops: [], ia: [], iaResp: cfg.ia || {}, rpc: [], obj: {}, busca: [] };
  const clone = (x) => JSON.parse(JSON.stringify(x)), res = (data, error) => Promise.resolve({ data: data === undefined ? null : data, error: error || null, count: Array.isArray(data) ? data.length : 0 });
  function B(t) { const q = { op: "select", f: [], um: false, sel: false }; const tab = () => db.t[t] || (db.t[t] = []);
    const api = { select: (c, o) => { q.sel = true; q.head = o && o.head; return api; }, eq: (c, v) => (q.f.push((r) => r[c] === v), api), neq: (c, v) => (q.f.push((r) => r[c] !== v), api), in: (c, v) => (q.f.push((r) => v.includes(r[c])), api), not: (c) => (q.f.push((r) => r[c] != null), api),
      or: () => api, is: () => api, gte: () => api, lte: () => api, order: () => api, limit: () => api, range: () => api, single: () => (q.um = true, api), maybeSingle: () => (q.um = true, api),
      insert: (p) => (q.op = "insert", q.p = p, api), upsert: (p) => (q.op = "insert", q.p = p, api), update: (p) => (q.op = "update", q.p = p, api), delete: () => (q.op = "delete", api),
      then: (ok, no) => { const casa = (r) => q.f.every((f) => f(r)); let l; if (q.op !== "select") db.ops.push(t + "." + q.op);
        if (q.op === "insert") { l = [].concat(q.p).map((r) => Object.assign({ id: crypto.randomUUID() }, clone(r))); if (l.some((r) => tab().some((x) => x.id === r.id))) return res(null, { code: "23505", message: "duplicate key" }).then(ok, no); tab().push(...l); }
        else { l = tab().filter(casa); if (q.op === "update") l.forEach((r) => Object.assign(r, clone(q.p))); if (q.op === "delete") db.t[t] = tab().filter((r) => !casa(r)); }
        return res(q.um ? clone(l)[0] || null : clone(l)).then(ok, no); } }; return api; }
  window.SB = { from: B, rpc: (n, p) => { db.rpc.push([n, p]); if (n === "arq_lixeira") db.t.arquivos = (db.t.arquivos || []).filter((a) => a.id !== p.p_id); return res(n === "rac_iniciar_espacos" ? [{ id: cfg.esp, tipo: "pessoal", nome: "Pessoal", papel: "proprietario" }] : n === "mem_espaco_casa" ? cfg.casa : true); },
    storage: { from: (b) => ({ createSignedUrl: (p) => res({ signedUrl: db.obj[b + "/" + p] ? URL.createObjectURL(db.obj[b + "/" + p]) : "x" }), download: (p) => res(db.obj[b + "/" + p], db.obj[b + "/" + p] ? null : { message: "sem arquivo" }), createSignedUrls: () => res([]),
      upload: (p, f) => { db.obj[b + "/" + p] = f; return res({ path: p }); }, remove: (ps) => { ps.forEach((p) => delete db.obj[b + "/" + p]); return res([]); } }) },
    functions: { invoke: (n, o) => { if (n === "rac-ia") { db.ia.push(o.body); return res(db.iaResp); } return res(null); } } };
  window.EU = { id: cfg.usr, email: "dono@teste" }; window.DONO = cfg.usr;
  const f0 = window.fetch; window.fetch = (u, o) => { if (/nominatim/.test(String(u))) { db.busca.push(String(u)); return Promise.resolve(new Response(JSON.stringify({ address: { suburb: "Centro", city: "Cidade Exemplo", state: "Estado", country: "Brasil" } }))); } return f0(u, o); };
}
/* desenha na página: "cena" (foto comum) ou "papel" (cupom sobre a mesa, levemente torto) */
const desenhar = (pag, tipo) => pag.evaluate(async (tipo) => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const x = c.getContext("2d");
  if (tipo === "cena") { const g = x.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, "#3f8fd6"); g.addColorStop(.55, "#cfe6f5"); g.addColorStop(.56, "#d8b26a"); g.addColorStop(1, "#8f6a30"); x.fillStyle = g; x.fillRect(0, 0, 900, 1200); for (let i = 0; i < 60; i++) { x.fillStyle = `hsl(${i * 37 % 360} 60% 45%)`; x.beginPath(); x.arc((i * 131) % 900, 650 + (i * 71) % 500, 20 + i % 30, 0, 7); x.fill(); } }
  else { x.fillStyle = "#6b4a2f"; x.fillRect(0, 0, 900, 1200); x.translate(450, 600); x.rotate(.04); x.fillStyle = "#efece4"; x.fillRect(-340, -560, 680, 1120); x.fillStyle = "#33322f"; x.font = "26px monospace"; for (let i = 0; i < 30; i++) x.fillText("ITEM " + i + " ARROZ TIPO 1 5KG  2 UN  " + (i * 3.7).toFixed(2), -310, -510 + i * 36); }
  const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", .85)), u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, tipo);
/* vídeo de 2 s desenhado pelo ffmpeg, com a hora e o ponto (inventados) nos campos que o iPhone usa */
const VIDEO = fs.readFileSync(new URL("./fixtures/video-exemplo.mp4", import.meta.url));
const video = (n) => ({ n, tipo: "video", item: { tipo: "arquivo", anexos: [{ path: `${ESP}/${USR}/${id(n)}/IMG_${n}.mov`, nome: `IMG_${n}.mov`, tipo: "video/quicktime", tamanho: VIDEO.length }] } });
const item = (n, extra = {}) => ({ id: id(n), espaco_id: ESP, criado_por: USR, criado_em: new Date(Date.now() - n * 1000).toISOString(), tipo: "foto", conteudo: "", anexos: [{ path: `${ESP}/${USR}/${id(n)}/f${n}.jpg`, nome: `f${n}.jpg`, tipo: "image/jpeg", tamanho: 9 }], estado: "pendente", origem: "atalho", destino: null, leitura: null, ...extra });
/* fotos = [{n, tipo, data, lat, lon}] */
async function ambiente(fotos, t = {}, ia = null, opc = {}) {
  const a = await abrir({}, { hash: "#componentes", largura: 440, altura: 956, ...opc }), { pag } = a;
  await pag.evaluate(instalarBanco, { esp: ESP, casa: CASA, usr: USR, ia, t: { captura_itens: fotos.map((f) => item(f.n, f.item)), ...t } });
  for (const f of fotos) { if (f.tipo === "video") { await pag.evaluate(([p, b]) => { window.__bd.obj["captura/" + p] = new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: "video/mp4" }); }, [f.item.anexos[0].path, VIDEO.toString("base64")]); continue; }
    const corpo = Buffer.from(await desenhar(pag, f.tipo || "cena"), "base64"), jpg = f.data ? exifJpeg({ data: f.data, lat: f.lat, lon: f.lon, corpo }) : corpo;
    await pag.evaluate(([p, b]) => { window.__bd.obj["captura/" + p] = new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: "image/jpeg" }); }, [item(f.n).anexos[0].path, jpg.toString("base64")]); }
  await pag.evaluate(async () => { localStorage.removeItem("rac-fila"); await precisa(["arquivos"]); let n = 0; window.__env = []; RACarquivos.config.fetch = () => Promise.resolve({ status: 200 });
    RACarquivos.config.invocar = (c) => { window.__env.push(c); if (window.__r2erro) return Promise.resolve({ ok: false, erro: "rede" }); if (c.operacao === "iniciar_envio") { const i = "dddddddd-0000-4000-8000-" + String(++n).padStart(12, "0"); window.__bd.t.mem_midias.push({ arquivo_id: i, momento_id: null }); (window.__bd.t.arquivos = window.__bd.t.arquivos || []).push({ id: i }); return Promise.resolve({ ok: true, id: i, partes: [{ n: 1, url: "https://r2" }] }); }
      if (c.operacao === "concluir_envio") Object.assign(window.__bd.t.mem_midias.find((x) => x.arquivo_id === c.id), { momento_id: c.momento_id }); return Promise.resolve({ ok: true }); }; });
  await pag.evaluate(() => { location.hash = "#caixa"; }); await pag.waitForSelector(".cxi"); return a;
}
const bd = (pag) => pag.evaluate(() => JSON.parse(JSON.stringify({ t: window.__bd.t, ops: window.__bd.ops, ia: window.__bd.ia, rpc: window.__bd.rpc, busca: window.__bd.busca, obj: Object.keys(window.__bd.obj), env: window.__env })));
const esp = (pag, fn, arg) => pag.waitForFunction(fn, arg, { timeout: 15000 });
const semSobra = async (pag, nome) => { const r = await pag.evaluate(() => ({ l: document.documentElement.scrollWidth - innerWidth, p: [...document.querySelectorAll("#caixa-view button, #caixa-view input:not([type=checkbox]), #caixa-view select")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent || e.id) })); assert.ok(r.l <= 0, nome + ": rolagem lateral de " + r.l); assert.deepEqual(r.p, [], nome + ": alvos menores que 44"); };
const foto = async (pag, nome) => { if (process.env.RAC_FOTOS) { fs.mkdirSync(process.env.RAC_FOTOS, { recursive: true }); await pag.screenshot({ path: `${process.env.RAC_FOTOS}/${nome}.png`, fullPage: true }); } };
const REC = { ok: true, versao: 1, modo: "REAL", avisos: [], resultado: { tipo: "receita", quem: "olivia", titulo: "Receita de exemplo", data: "2026-12-20", validade: "", profissional: "Dra. Exemplo", estabelecimento: "", valor_total: 0, resumo: "Tomar com água.", medicamentos: [{ nome: "Remédio X 100 mg/ml", dose: "5 ml", como: "de 8 em 8 horas", dias: 0, continuo: false }] } };

test("foto com data e local: mostra a região, cria a memória preenchida, guarda o ponto exato, sai de Pendentes e desfaz", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([{ n: 1, data: "2026:12:24 10:09:33", ...P }, { n: 2, data: "2026:12:24 10:30:00", ...P }]);
  try {
    await esp(pag, () => { const c = document.querySelectorAll(".cxi"); return c.length === 1 && /região de Centro, Cidade Exemplo/.test(c[0].textContent); });   /* o grupo se forma quando a segunda foto termina de ser lida */
    assert.equal(await pag.locator(".cxi").count(), 1, "as duas fotos do mesmo passeio num cartão só");
    const tx = await pag.textContent(".cxi"); assert.match(tx, /24 de dezembro de 2026/); assert.match(tx, /2 fotos · 10:09 a 10:30/);
    let b = await bd(pag); assert.equal(b.busca.length, 1, "a segunda foto usa o cache"); assert.match(b.busca[0], /lat=-10\.12&lon=-20\.65$/); assert.deepEqual(b.ia, [], "foto comum não chama IA"); assert.deepEqual(b.t.mem_momentos, []);
    await semSobra(pag, "foto"); await foto(pag, "foto");
    await pag.click('.cxi button:text-is("Criar memória")'); assert.equal(await pag.inputValue(`#cxi-t-${id(1)}`), "Cidade Exemplo, 24 de dezembro"); assert.equal(await pag.inputValue(`#cxi-d-${id(1)}`), "2026-12-24"); assert.equal(await pag.inputValue(`#cxi-c-${id(1)}`), "Cidade Exemplo");
    await pag.click('.cxi .mm-chip:text-is("Olivia")'); await semSobra(pag, "criar"); await foto(pag, "criar"); await pag.click('.cxi button:text-is("Criar memória")');
    await esp(pag, () => window.__bd.t.captura_itens.every((i) => i.estado === "classificado")); b = await bd(pag);
    assert.equal(b.t.mem_momentos.length, 1); assert.equal(b.t.mem_momentos[0].espaco_id, CASA); assert.deepEqual(b.t.mem_momentos[0].pessoas, ["Olivia"]); assert.equal(b.t.mem_momentos[0].estado, "Estado"); assert.equal(b.t.mem_midias.length, 2);
    for (const m of b.t.mem_midias) { assert.ok(Math.abs(m.lat - P.lat) < 2e-6); assert.match(m.local_texto, /^Centro\|/); assert.equal(m.momento_id, b.t.mem_momentos[0].id); }
    assert.equal(b.env[0].capturado_em, "2026-12-24T10:09:33"); assert.equal(b.t.captura_itens[0].destino.modulo, "memorias");
    await pag.click('.cx-chips button:has-text("Encaminhados")'); assert.equal(await pag.getAttribute('.cx-item a:text-is("Abrir")', "href"), "#memorias/momento/" + b.t.mem_momentos[0].id);
    await pag.locator('.cx-item button:text-is("Desfazer")').first().click(); await esp(pag, () => window.__bd.t.captura_itens.some((i) => i.estado === "pendente")); b = await bd(pag);
    assert.ok(b.rpc.some((r) => r[0] === "arq_lixeira" && r[1].p_sim === true)); assert.equal(b.t.mem_momentos.length, 1, "a outra foto ainda usa a memória"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("foto que pode ser repetida: avisa, mostra qual, e descartar tira só ela (a que tem local fica); a que já está em Memórias também avisa", { skip: pular, timeout: 120000 }, async () => {
  for (const tema of ["claro", "escuro"]) {
    const { pag, erros, fechar } = await ambiente([{ n: 1, data: "2026:12:24 10:09:33", ...P }, { n: 2, data: "2026:12:24 10:09:33" }, { n: 3, data: "2026:12:20 08:00:00" }, { n: 4, data: "2026:12:19 08:00:00" }], { arquivos: [{ id: "x", estado: "pronto", capturado_em: "2026-12-20T08:00:00", excluido_em: null }] });
    try {
      if (tema === "escuro") await pag.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      await esp(pag, () => document.querySelectorAll(".cxi-rep").length === 2); await semSobra(pag, "repetida"); await foto(pag, "repetida-" + tema);
      assert.equal(await pag.locator(`.cxi:has([data-id="${id(4)}"]) .cxi-rep, .cxi[data-id="${id(4)}"] .cxi-rep`).count(), 0);
      await pag.locator(".cxi-rep button", { hasText: "Descartar" }).first().click(); await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "descartado").length === 1);
      assert.deepEqual((await bd(pag)).t.captura_itens.filter((i) => i.estado === "descartado").map((i) => i.id), [id(2)]); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("mesmo conteúdo guardado sem conferir (sem internet): documento e foto sem data avisam; o aviso some quando a cópia de Memórias sai", { skip: pular, timeout: 120000 }, async () => {
  const h = (c) => c.repeat(64), pdf = (n, hash) => ({ n, item: { tipo: "arquivo", anexos: [{ path: `${ESP}/${USR}/${id(n)}/f${n}.jpg`, nome: `f${n}.pdf`, tipo: "application/pdf", tamanho: 9, hash }] } });
  const { pag, erros, fechar } = await ambiente([pdf(1, h("a")), pdf(2, h("a")), { n: 3, item: { anexos: [{ ...item(3).anexos[0], hash: h("b") }] } }, pdf(4, h("c"))], { arquivos: [{ id: "x", estado: "pronto", hash: h("b"), excluido_em: null }] });
  const marcados = () => pag.evaluate(() => [...document.querySelectorAll(".cxi-rep")].map((e) => e.closest(".cx-item").dataset.id).sort());
  try {
    await esp(pag, () => document.querySelectorAll(".cxi-rep").length === 2); assert.deepEqual(await marcados(), [id(1), id(3)], "entre pendentes iguais fica a mais antiga"); await semSobra(pag, "documento repetido"); await foto(pag, "repetido-documento");
    assert.match(await pag.locator(".cxi-rep").first().textContent(), /O mesmo conteúdo já está no RAC/);
    await pag.evaluate(() => { window.__bd.t.arquivos = []; cxiAbrir(); }); await esp(pag, () => document.querySelectorAll(".cxi-rep").length === 1); assert.deepEqual(await marcados(), [id(1)]); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("memória da mesma data é sugerida em primeiro; falha no envio deixa a foto pendente e tentar de novo não duplica", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([{ n: 1, data: "2026:12:24 10:09:33" }], { mem_momentos: [{ id: id(90), titulo: "Natal em família", data: "2026-12-24", data_fim: null, criado_em: "2026-12-24" }, { id: id(91), titulo: "Outra", data: "2020-01-01" }] }, null, { tema: "dark" });
  try {
    const b1 = '.cxi .rac-btn--pri:has-text("Pôr em “Natal em família”")'; await pag.waitForSelector(b1); await esp(pag, () => /sem local no arquivo/.test(document.querySelector(".cxi").textContent)); await semSobra(pag, "sugestão"); await foto(pag, "sugestao-escuro");
    await pag.evaluate(() => { window.__r2erro = true; }); await pag.click(b1); await esp(pag, () => /Não consegui guardar/.test(document.querySelector(".cxi").textContent)); assert.equal((await bd(pag)).t.captura_itens[0].estado, "pendente");
    await pag.evaluate(() => { window.__r2erro = false; }); await pag.waitForSelector(b1); await pag.click(b1); await esp(pag, () => window.__bd.t.captura_itens[0].estado === "classificado");
    const b = await bd(pag); assert.equal(b.t.mem_midias.length, 1); assert.equal(b.t.mem_midias[0].momento_id, id(90)); assert.equal(b.t.mem_momentos.length, 2); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("papel com texto: a IA identifica sozinha uma única vez; a receita só grava no Salvar, com os dias conferidos; Desfazer apaga", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([{ n: 1, tipo: "papel", data: "2026:12:24 10:09:33" }], {}, REC);
  try {
    await pag.waitForSelector('.cxi button:text-is("Conferir e salvar")'); let b = await bd(pag); assert.equal(b.ia.length, 1); assert.equal(b.ia[0].acao, "caixa.identificar"); assert.equal(b.ia[0].idempotencia, "caixa-" + id(1)); assert.equal(b.ia[0].entrada.imagens.length, 1); assert.deepEqual(b.t.registros, [], "a IA não grava");
    await foto(pag, "receita-cartao"); await pag.click('.cxi button:text-is("Conferir e salvar")'); await semSobra(pag, "receita"); await foto(pag, "receita-form");
    await pag.click('.cxi button:text-is("Salvar em Olivia")'); assert.match(await pag.textContent(".cxi"), /Diga por quantos dias é “Remédio X/); assert.deepEqual((await bd(pag)).t.registros, []);
    await pag.fill(`#cxi-med-0-${id(1)}-q`, "7"); await pag.click('.cxi button:text-is("Salvar em Olivia")'); await esp(pag, () => window.__bd.t.captura_itens[0].estado === "classificado"); b = await bd(pag);
    const r = b.t.registros[0]; assert.equal(b.t.registros.length, 1); assert.deepEqual([r.quem, r.tipo, r.data, r.valor], ["olivia", "tratamento", "2026-12-20", "Dra. Exemplo"]); assert.deepEqual(r.dados.meds, [{ nome: "Remédio X 100 mg/ml", dose: "5 ml", como: "de 8 em 8 horas", inicio: "2026-12-20", dias: 7 }]); assert.equal(r.arquivos.length, 1);
    await pag.evaluate(() => { location.hash = "#componentes"; }); await pag.waitForTimeout(200); await pag.evaluate(() => { location.hash = "#caixa"; }); await pag.waitForTimeout(600); assert.equal((await bd(pag)).ia.length, 1, "abrir de novo não chama a IA");
    await pag.click('.cx-chips button:has-text("Encaminhados")'); await pag.click('.cx-item button:text-is("Desfazer")'); await esp(pag, () => window.__bd.t.registros.length === 0); assert.equal((await bd(pag)).obj.filter((x) => x.startsWith("familia/")).length, 0); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("falha da IA não se repete sozinha, DEMO não preenche, e o papel pode virar memória; nota e abastecimento levam o arquivo", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([{ n: 1, tipo: "papel" }], {}, { ok: true, versao: 1, modo: "DEMO", resultado: { ...REC.resultado, _demo: true }, avisos: [] });
  try {
    await pag.waitForSelector('.cxi button:text-is("Tentar de novo")'); assert.equal((await bd(pag)).ia.length, 1); await pag.evaluate(() => { cxiAbrir(); }); await pag.waitForTimeout(300); assert.equal((await bd(pag)).ia.length, 1);
    await pag.evaluate((r) => { window.__bd.iaResp = r; }, { ...REC, resultado: { ...REC.resultado, tipo: "abastecimento", medicamentos: [] } });
    await pag.click('.cxi button:text-is("Tentar de novo")'); await pag.waitForSelector('.cxi button:text-is("Lançar o abastecimento")'); assert.equal((await bd(pag)).ia.length, 2);
    await pag.click('.cxi button:text-is("Mais opções")'); await semSobra(pag, "mais"); await foto(pag, "mais"); await pag.click('.cxi button:text-is("É uma foto para Memórias")'); await pag.waitForSelector('.cxi button:text-is("Criar memória")');
    await pag.click('.cxi button:text-is("Mais opções")'); await pag.click('.cxi button:text-is("Identificar documento")'); await pag.click('.cxi button:text-is("Lançar o abastecimento")');
    await pag.waitForSelector(".abform"); assert.match(await pag.textContent(".abform"), /1 foto veio de Capturas/); assert.deepEqual((await bd(pag)).t.registros, []); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("grupo travado do começo ao fim, digitação preservada no redesenho, dois toques = uma memória, observação vira legenda, e desfazer o grupo inteiro tira a memória", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([{ n: 1, data: "2026:12:24 10:09:33", item: { conteudo: "No parque" } }, { n: 2, data: "2026:12:24 10:30:00" }]);
  try {
    await esp(pag, () => document.querySelectorAll(".cxi").length === 1 && /2 fotos/.test(document.querySelector(".cxi").textContent)); await pag.click('.cxi button:text-is("Criar memória")');
    await pag.fill(`#cxi-t-${id(1)}`, "Título meu"); await pag.click('.cxi .mm-chip:text-is("Eddie")'); await pag.click(".cxi .mm-chip--mais"); await pag.fill(`#cxi-p-${id(1)}-nova`, "Tio Zé"); await pag.press(`#cxi-p-${id(1)}-nova`, "Enter"); await semSobra(pag, "pessoas"); await pag.evaluate(() => cxDesenhar()); assert.equal(await pag.getAttribute('.cxi .mm-chip:text-is("Tio Zé")', "aria-pressed"), "true", "o nome novo sobrevive ao redesenho"); assert.equal(await pag.inputValue(`#cxi-t-${id(1)}`), "Título meu"); assert.equal(await pag.getAttribute('.cxi .mm-chip:text-is("Eddie")', "aria-pressed"), "true");
    await pag.focus(`#cxi-t-${id(1)}`); await pag.evaluate(() => { document.activeElement.dataset.eu = "1"; cxiDes(); }); assert.equal(await pag.evaluate(() => document.activeElement.dataset.eu), "1", "o redesenho de fundo espera quem está digitando");
    /* segura o segundo envio no meio: nenhum botão ativo no cartão */
    await pag.evaluate(() => { const f = RACarquivos.config.invocar; let n = 0; window.__solta = null; RACarquivos.config.invocar = (c) => (c.operacao === "iniciar_envio" && ++n === 2 ? new Promise((ok) => { window.__solta = () => ok(f(c)); }) : f(c)); });
    await pag.evaluate(() => { const b = [...document.querySelectorAll(".cxi button")].find((x) => x.textContent === "Criar memória"); b.click(); b.click(); });
    await esp(pag, () => !!window.__solta); await pag.evaluate(() => cxDesenhar()); assert.equal(await pag.locator(".cxi .cx-acoes button").count(), 0, "travado"); assert.match(await pag.textContent(".cxi"), /2 de 2/); await pag.evaluate(() => window.__solta());
    await esp(pag, () => window.__bd.t.captura_itens.every((i) => i.estado === "classificado")); const b = await bd(pag); assert.equal(b.t.mem_momentos.length, 1); assert.equal(b.t.mem_momentos[0].titulo, "Título meu"); assert.deepEqual(b.t.mem_midias.map((m) => m.legenda || ""), ["No parque", ""]); assert.equal(b.t.captura_itens[0].destino.legenda, true);
    /* na lixeira simulada o arquivo sai da lista (é o que o filtro excluido_em faz); a segunda responde "não encontrado" (apagada de vez) */
    await pag.evaluate(() => { const r0 = SB.rpc; SB.rpc = (n, p) => (n === "arq_lixeira" && p.p_id.endsWith("2") ? Promise.resolve({ data: null, error: { message: "nao_encontrado" } }) : r0(n, p)); });
    await pag.click('.cx-chips button:has-text("Encaminhados")'); await pag.locator('.cx-item button:text-is("Desfazer")').first().click(); await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "pendente").length === 1); assert.equal((await bd(pag)).t.mem_momentos.length, 1);
    await pag.evaluate(() => { window.__bd.t.arquivos = []; }); await pag.click('.cx-chips button:has-text("Encaminhados")'); await pag.locator('.cx-item button:text-is("Desfazer")').first().click(); await esp(pag, () => window.__bd.t.mem_momentos.length === 0 && window.__bd.t.captura_itens.every((i) => i.estado === "pendente")); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("arquivo ilegível não gasta a vez dos outros documentos", { skip: pular, timeout: 120000 }, async () => {
  const { pag, fechar } = await ambiente([{ n: 1, tipo: "papel", item: { leitura: { v: 1, data: null, lat: null, lon: null, doc: "sim" }, anexos: [{ path: "nao/existe.jpg", nome: "x.jpg", tipo: "image/jpeg", tamanho: 1 }] } }, { n: 2, tipo: "papel" }], {}, REC);
  try { await pag.waitForSelector('.cxi button:text-is("Conferir e salvar")'); const b = await bd(pag); assert.equal(b.ia.length, 1); assert.equal(b.ia[0].idempotencia, "caixa-" + id(2)); assert.equal(await pag.locator('.cxi button:text-is("Tentar de novo")').count(), 1); } finally { await fechar(); }
});

test("bomba e painel juntos: o grupo inteiro vai para o formulário de abastecimento, sem gravar nada", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([{ n: 1, data: "2026:12:24 10:09:33" }, { n: 2, data: "2026:12:24 10:10:00" }]);
  try {
    await esp(pag, () => /2 fotos/.test(document.querySelector(".cxi").textContent) && document.querySelectorAll(".cxi").length === 1); await pag.click('.cxi button:text-is("Mais opções")'); await semSobra(pag, "grupo"); await pag.click('.cxi button:text-is("É um abastecimento")');
    await pag.waitForSelector(".abform"); assert.match(await pag.textContent(".abform"), /2 fotos vieram de Capturas/); const b = await bd(pag); assert.deepEqual(b.t.registros, []); assert.ok(b.t.captura_itens.every((i) => i.destino.modulo === "veiculos")); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
test("vídeo: miniatura com o quadro dele, data e local lidos por partes, vira memória com quem aparece, e desfaz; álbum não aparece em Capturas", { skip: pular, timeout: 120000 }, async () => {
  for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente([video(1)], {}, null, { tema, fuso: "America/Sao_Paulo" });
    try {
      await esp(pag, () => window.__bd.t.captura_itens[0].leitura); let b = await bd(pag), l = b.t.captura_itens[0].leitura;
      assert.equal(l.data, "2026-12-31T20:15:42"); assert.equal(l.lat, -10.1234); assert.equal(l.lon, -20.6543); assert.equal(l.doc, "nao"); assert.match(l.local, /^Centro\|/); assert.equal(b.ia.length, 0, "vídeo não vai para a IA");
      await esp(pag, () => { const v = document.querySelector(".cxi .cx-mini video"); return v && v.readyState >= 2 && v.videoWidth === 160 && v.currentTime > 0; });
      const t = await pag.textContent(".cxi"); assert.match(t, /31 de dezembro de 2026/); assert.match(t, /Vídeo · 20:15/); assert.doesNotMatch(t, /Biblioteca/); await semSobra(pag, "vídeo"); await foto(pag, "video-" + tema);
      await pag.click('.cxi button:text-is("Mais opções")'); assert.deepEqual(await pag.locator('.cxi button:text-is("Identificar documento"), .cxi button:text-is("É um abastecimento")').count(), 0); await pag.click('.cxi button:text-is("Menos opções")');
      assert.equal(await pag.locator('.cxi button:text-is("Pôr em memória existente")').count(), 0, "sem memória nenhuma não há o que escolher"); assert.doesNotMatch(await pag.textContent("#caixa-view"), /álbum/i);
      await pag.click('.cxi button:text-is("Criar memória")'); await pag.fill(`#cxi-t-${id(1)}`, "Virada"); await pag.click('.cxi .mm-chip:text-is("Olivia")'); await pag.click('.cxi .cx-painel button:text-is("Criar memória")'); await esp(pag, () => window.__bd.t.captura_itens[0].estado === "classificado"); b = await bd(pag);
      assert.deepEqual(b.t.mem_momentos.map((m) => [m.titulo, m.data, m.espaco_id]), [["Virada", "2026-12-31", CASA]]); assert.equal(b.t.captura_itens[0].destino.momento_id, b.t.mem_momentos[0].id); assert.ok(!("album_id" in b.t.captura_itens[0].destino)); assert.equal((b.t.mem_album_itens || []).length, 0);
      const ini = b.env.find((e) => e.operacao === "iniciar_envio"), fim = b.env.find((e) => e.operacao === "concluir_envio"); assert.equal(ini.capturado_em, "2026-12-31T20:15:42"); assert.equal(ini.largura, 160); assert.equal(ini.duracao, 2); assert.deepEqual(fim.pessoas, ["Olivia"]); assert.equal(b.t.mem_midias[0].lat, -10.1234);
      assert.match(await pag.textContent("#caixa-view"), /Vídeo guardado em “Virada”/);
      await pag.click('.cx-chips button:has-text("Encaminhados")'); assert.equal(await pag.getAttribute('.cx-item a:text-is("Abrir")', "href"), "#memorias/momento/" + b.t.mem_momentos[0].id);
      await pag.click('.cx-item button:text-is("Desfazer")'); await esp(pag, () => window.__bd.t.captura_itens[0].estado === "pendente"); assert.ok((await bd(pag)).rpc.some((r) => r[0] === "arq_lixeira" && r[1].p_sim === true)); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("falha no envio mantém pendente e a memória escolhida; tentar de novo termina; durante o envio a tela diz que pode usar o RAC e a versão nova espera", { skip: pular, timeout: 120000 }, async () => {
  const mem = [{ id: id(91), espaco_id: CASA, titulo: "Ceia", data: "2026-12-24", lugar_id: null, criado_em: "2026-12-24T10:00:00Z" }];
  for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente([video(1), { n: 2, data: "2026:12:31 20:20:00" }], { mem_momentos: mem }, null, { tema, fuso: "America/Sao_Paulo" }), guardar = async () => pag.click('.cxi button:text-is("Guardar na memória")');
    try {
      await esp(pag, () => window.__bd.t.captura_itens.every((i) => i.leitura)); await esp(pag, () => /1 foto e 1 vídeo/.test(document.querySelector(".cxi").textContent)); assert.equal(await pag.locator(".cxi").count(), 1, "mesmo dia = um cartão");
      await pag.evaluate(() => { window.__r2erro = true; }); await pag.click('.cxi button:text-is("Pôr em memória existente")'); await pag.selectOption(`#cxi-a-${id(1)}`, id(91)); await guardar();
      await esp(pag, () => /Toque em “Pôr em memória existente” para tentar de novo/.test(document.querySelector(".cxi").textContent)); assert.ok((await bd(pag)).t.captura_itens.every((i) => i.estado === "pendente")); assert.equal(await pag.evaluate(() => Object.keys(ATU.tarefas).length), 0, "a falha também encerra a tarefa");
      await pag.evaluate(() => { window.__r2erro = false; const f = RACarquivos.config.invocar; let n = 0; RACarquivos.config.invocar = (c) => (c.operacao === "iniciar_envio" && ++n === 1 ? new Promise((ok) => { window.__solta = () => ok(f(c)); }) : f(c)); });
      await pag.click('.cxi button:text-is("Pôr em memória existente")'); assert.equal(await pag.inputValue(`#cxi-a-${id(1)}`), id(91)); await guardar(); await esp(pag, () => window.__solta);
      assert.match(await pag.textContent(".cxi"), /Guardando em Memórias \(1 de 2\)….*Pode usar o RAC enquanto isso\. Só não feche o site nem bloqueie o celular\./s); await semSobra(pag, "envio"); await foto(pag, "envio-" + tema);
      assert.equal(await pag.evaluate(() => { let pediu = 0; const f = window.fetch; window.fetch = (u, o) => { if (/sw\.js/.test(u)) pediu++; return f(u, o); }; return versaoChecar(true).then((r) => { window.fetch = f; return String(r) + pediu; }); }), "false0", "não recarrega no meio do envio");
      await pag.evaluate(() => window.__solta()); await esp(pag, () => window.__bd.t.captura_itens.every((i) => i.estado === "classificado")); const b = await bd(pag); assert.deepEqual(b.t.mem_midias.map((m) => m.momento_id), [id(91), id(91)]); assert.equal(await pag.evaluate(() => Object.keys(ATU.tarefas).length), 0); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("a lista traz só as memórias (álbum não), nada vem escolhido e a parte selecionada vai para a memória, com quem aparece", { skip: pular, timeout: 120000 }, async () => {
  const mem = [["Ceia", "2026-12-24", 91], ["Virada na praia com a família inteira e um título bem comprido para caber na tela", "2026-12-31", 92]].map(([titulo, data, n]) => ({ id: id(n), espaco_id: CASA, titulo, data, lugar_id: null, criado_em: "2026-12-24T10:00:00Z" }));
  for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente([1, 2, 3].map((n) => ({ n, data: `2026:11:02 08:2${n}:00`, item: { leitura: { v: 1, data: `2026-11-02T08:2${n}:00`, lat: null, lon: null, doc: "nao" } } })), { mem_momentos: mem, mem_albuns: [{ id: id(95), espaco_id: CASA, nome: "Coleção", ordem: 0 }] }, null, { tema });
    try {
      await pag.click('.cxi button:text-is("Selecionar")'); await pag.evaluate(() => ["f1.jpg", "f2.jpg"].forEach((x) => document.querySelector(`.cxi-sel [aria-label="Selecionar ${x}"]`).click())); await pag.click('.cxi button:text-is("Pôr em memória existente")');
      const s = pag.locator(`#cxi-a-${id(1)}`); assert.deepEqual(await s.locator("option").allTextContents(), ["Escolha…", mem[1].titulo + " · 31/12/2026", "Ceia · 24/12/2026"]); assert.equal(await s.inputValue(), "");
      await pag.click('.cxi button:text-is("Guardar na memória")'); assert.match(await pag.textContent(".cxi"), /Escolha uma memória\./); assert.equal((await bd(pag)).env.length, 0);
      await s.selectOption(id(92)); await pag.click('.cxi .mm-chip:text-is("Olivia")'); await semSobra(pag, "existente"); await foto(pag, "existente-" + tema);
      await pag.click('.cxi button:text-is("Guardar na memória")'); await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "classificado").length === 2); const b = await bd(pag);
      assert.deepEqual(b.t.mem_midias.map((m) => m.momento_id), [id(92), id(92)]); assert.equal((b.t.mem_album_itens || []).length, 0); assert.deepEqual(b.env.filter((e) => e.operacao === "concluir_envio").map((e) => e.pessoas), [["Olivia"], ["Olivia"]]); assert.equal(b.t.captura_itens.filter((i) => i.estado === "pendente").length, 1); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("pessoas novas: nomes escritos com vírgula valem mesmo sem tocar em Criar, e na próxima foto já aparecem para marcar (o dono perdeu três nomes assim)", { skip: pular, timeout: 120000 }, async () => {
  const mem = [{ id: id(91), espaco_id: CASA, titulo: "Ceia", data: "2026-12-24", lugar_id: null, criado_em: "2026-12-24T10:00:00Z", pessoas: [] }], lei = (d) => ({ leitura: { v: 1, data: d, lat: null, lon: null, doc: "nao" } });
  for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente([{ n: 1, item: lei("2026-11-02T08:20:00") }, { n: 2, item: lei("2026-10-02T08:20:00") }], { mem_momentos: mem }, null, { tema });
    await pag.evaluate(() => { const f = RACarquivos.config.invocar; RACarquivos.config.invocar = (c) => f(c).then((r) => { if (c.operacao === "concluir_envio") window.__bd.t.mem_midias.find((x) => x.arquivo_id === c.id).pessoas = c.pessoas; return r; }); });
    const cartao = (n) => `.cxi[data-id="${id(n)}"]`, abrir = async (n) => { await pag.click(`${cartao(n)} button:text-is("Pôr em memória existente")`); await pag.selectOption(`#cxi-a-${id(n)}`, id(91)); }, on = (n) => pag.locator(`${cartao(n)} .mm-chip--on`).allTextContents();
    try {
      await abrir(1); await pag.click(`${cartao(1)} .mm-chip--mais`); const campo = `#cxi-ap-${id(1)}-nova`; assert.equal(await pag.locator(`${cartao(1)} .mm-chip:text-is("Olivia")`).count(), 1, "quem está na fileira não se repete embaixo");
      await pag.locator(campo).pressSequentially("Bruno, Carla, Davi"); assert.deepEqual(await on(1), ["Bruno", "Carla"], "a vírgula já marca"); assert.equal(await pag.inputValue(campo), "Davi"); await semSobra(pag, "nomes"); await foto(pag, "pessoas-" + tema);
      await pag.click(`${cartao(1)} button:text-is("Guardar na memória")`); await esp(pag, () => window.__bd.t.captura_itens[0].estado === "classificado"); assert.deepEqual((await bd(pag)).t.mem_midias[0].pessoas, ["Bruno", "Carla", "Davi"]);
      await abrir(2); await pag.waitForSelector(`${cartao(2)} .mm-chip:text-is("Carla")`); for (const n of ["Bruno", "Davi"]) await pag.click(`${cartao(2)} .mm-chip:text-is("${n}")`); await foto(pag, "pessoas-proxima-" + tema);
      await pag.click(`${cartao(2)} .mm-chip--mais`); await pag.fill(`#cxi-ap-${id(2)}-nova`, "Tia Ana"); await pag.evaluate(() => document.activeElement.blur()); await esp(pag, () => [...document.querySelectorAll(".mm-chip--on")].some((b) => b.textContent === "Tia Ana"));
      await pag.fill(`#cxi-ap-${id(2)}-nova`, "carla"); await pag.click(`${cartao(2)} button:text-is("Pronto")`); assert.deepEqual((await on(2)).sort(), ["Bruno", "Carla", "Davi", "Tia Ana"], "Pronto também marca, com a grafia que já existe");
      /* foto que já estava em Memórias: soma as pessoas; o Desfazer tira só as postas agora */
      await pag.evaluate((a) => { window.__bd.t.mem_midias.push({ arquivo_id: a, momento_id: null, pessoas: ["Olivia", "Bruno"] }); const f = RACarquivos.config.invocar; RACarquivos.config.invocar = (c) => c.operacao === "iniciar_envio" ? Promise.resolve({ ok: true, id: a, existente: true }) : f(c); }, id(77));
      await pag.click(`${cartao(2)} button:text-is("Guardar na memória")`); await esp(pag, () => window.__bd.t.captura_itens.every((i) => i.estado === "classificado")); const ja = async () => (await bd(pag)).t.mem_midias.find((m) => m.arquivo_id === id(77));
      assert.deepEqual([...(await ja()).pessoas].sort(), ["Bruno", "Carla", "Davi", "Olivia", "Tia Ana"]); await pag.click('.cx-chips button:has-text("Encaminhados")'); await pag.click(`[data-id="${id(2)}"] button:text-is("Desfazer")`); await esp(pag, () => window.__bd.t.captura_itens[1].estado === "pendente"); assert.deepEqual([(await ja()).pessoas, (await ja()).momento_id], [["Olivia", "Bruno"], null]); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("grupo do mesmo dia em partes: blocos por horário, uma parte vai para uma memória existente, outra para uma memória nova e o resto continua; cancelar volta ao conjunto", { skip: pular, timeout: 120000 }, async () => {
  const HORAS = ["08:20:00", "19:29:00", "19:37:00", "19:38:00", "20:14:00", "20:17:00", "20:30:00", "20:31:00", "20:32:00", "20:33:00"];
  for (const tema of ["light", "dark"]) {
    const { pag, erros, fechar } = await ambiente(HORAS.map((h, i) => ({ n: i + 1, data: "2026:12:31 " + h, item: { leitura: { v: 1, data: "2026-12-31T" + h, lat: null, lon: null, doc: "nao" } } })), { mem_momentos: [{ id: id(91), espaco_id: CASA, titulo: "Família", data: "2026-01-10", lugar_id: null, criado_em: "2026-01-10T10:00:00Z" }] }, null, { tema });
    const marcar = (...n) => pag.evaluate((l) => l.forEach((x) => document.querySelector(`.cxi-sel [aria-label="Selecionar f${x}.jpg"]`).click()), n), pend = async () => (await bd(pag)).t.captura_itens.filter((i) => i.estado === "pendente").map((i) => +i.id.slice(-2)).sort((a, b) => a - b);
    try {
      await esp(pag, () => /08:20 a 20:33/.test(document.querySelector(".cxi").textContent)); assert.equal(await pag.locator(".cxi .cx-mini").count(), 8); assert.equal(await pag.textContent(".cxi .cxi-resto"), "+3"); await foto(pag, "grupo-" + tema);
      await pag.click(".cxi .cxi-resto"); assert.equal(await pag.locator(".cxi .cx-mini").count(), 10);
      await pag.click('.cxi button:text-is("Selecionar")'); assert.deepEqual(await pag.locator(".cxi-bloco b").allTextContents(), ["08:20", "19:29 a 19:38", "20:14 a 20:33"]); assert.equal(await pag.locator('.cxi button:text-is("Criar memória")').count(), 0, "sem escolha não há ação");
      await pag.evaluate(() => { document.querySelector(".cxi-sel .cx-mini img").dataset.eu = "1"; }); await pag.click(".cxi-bloco >> nth=1"); assert.match(await pag.textContent(".cxi-conta"), /3 de 10 selecionados/); assert.equal(await pag.locator(".cxi-sel .cx-mini[aria-pressed=true]").count(), 3);
      await marcar(2); assert.match(await pag.textContent(".cxi-conta"), /2 de 10/); assert.equal(await pag.getAttribute(".cxi-bloco >> nth=1", "aria-pressed"), "false"); assert.equal(await pag.locator(".cxi-sel img[data-eu]").count(), 1, "as miniaturas não recarregam a cada toque"); await semSobra(pag, "selecionar"); await foto(pag, "grupo-selecao-" + tema);
      await pag.evaluate(() => scrollTo(0, 0)); assert.ok(await pag.evaluate(() => { const b = document.querySelector(".cxi-conta").getBoundingClientRect(); return b.top > 0 && b.bottom < innerHeight; }), "o total e o destino acompanham a rolagem"); if (process.env.RAC_FOTOS) await pag.screenshot({ path: `${process.env.RAC_FOTOS}/grupo-topo-${tema}.png` });
      await pag.click('.cxi button:text-is("Escolher destino ↓")'); assert.ok(await pag.locator('.cxi button:text-is("Pôr em memória existente")').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight - 70; }), "os destinos ficam à vista");
      /* parte 1: memória que já existe */
      await pag.click('.cxi button:text-is("Pôr em memória existente")'); await pag.selectOption(".cxi .cx-painel select", id(91)); await pag.click('.cxi button:text-is("Guardar na memória")'); await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "classificado").length === 2 && document.querySelector(".cxi-sel")); assert.deepEqual(await pend(), [1, 2, 5, 6, 7, 8, 9, 10]);
      assert.equal(await pag.locator(".cxi-sel .cx-mini[aria-pressed=true]").count(), 0, "o resto volta sem nada marcado");
      /* parte 2: memória nova; quem sai da escolha com o formulário aberto não leva o id dela */
      await marcar(1, 5, 6); await pag.click('.cxi button:text-is("Criar memória")'); await pag.fill('.cxi input[maxlength="160"]', "Réveillon"); await marcar(5); assert.equal(await pag.inputValue('.cxi input[maxlength="160"]'), "Réveillon", "mudar a escolha não apaga o que foi digitado"); await pag.click('.cxi .cx-painel button:text-is("Criar memória")');
      await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "classificado").length === 4); assert.deepEqual(await pend(), [2, 5, 7, 8, 9, 10]);
      await esp(pag, () => document.querySelector(".cxi-sel")); await marcar(5); await pag.click('.cxi button:text-is("Criar memória")'); await pag.fill('.cxi input[maxlength="160"]', "Brinde"); await pag.click('.cxi .cx-painel button:text-is("Criar memória")'); await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "classificado").length === 5);
      const b = await bd(pag); assert.deepEqual(b.t.mem_momentos.map((m) => m.titulo), ["Família", "Réveillon", "Brinde"]); const de = (t) => b.t.mem_midias.filter((m) => m.momento_id === b.t.mem_momentos.find((x) => x.titulo === t).id).length; assert.deepEqual([de("Família"), de("Réveillon"), de("Brinde")], [2, 2, 1]);
      await esp(pag, () => document.querySelector(".cxi-sel")); await pag.click('.cxi button:text-is("Cancelar")'); assert.equal(await pag.locator(".cxi-sel").count(), 0); assert.match(await pag.textContent(".cxi"), /5 fotos/); assert.deepEqual(erros, []);
    } finally { await fechar(); }
  }
});
test("o mesmo vídeo enviado duas vezes avisa; vídeo e foto na mesma hora (foto ao vivo) não", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await ambiente([video(1), video(2), { n: 3, data: "2026:12:31 20:15:42" }], {}, null, { fuso: "America/Sao_Paulo" });
  try { await esp(pag, () => /Pode ser repetido/.test(document.querySelector(".cxi").textContent)); assert.match(await pag.textContent(".cxi-rep"), /outro vídeo que já está no RAC/); assert.equal(await pag.locator(".cxi-rep .cx-mini").count(), 1);
    await pag.click('.cxi button:text-is("Descartar o repetido")'); await esp(pag, () => window.__bd.t.captura_itens.filter((i) => i.estado === "descartado").length === 1); assert.equal((await bd(pag)).t.captura_itens.find((i) => i.estado === "descartado").id, id(1), "fica o mais antigo"); await esp(pag, () => !document.querySelector(".cxi-rep")); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
