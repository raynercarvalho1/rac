// Arquivos do celular primeiro em Capturas e o aviso deles no RAC Hoje (pedido do dono, 01/01/2027; js/captura.js, js/hoje.js, NUCLEO.cpArquivosAntes e cpAvisoArquivos). Nomes e lojas fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { pular, abrirApp } from "./_app_simulado.mjs";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, HOJE = "2027-01-01";
const it = (id, min, nome, tipo, extra = {}) => ({ id, estado: "pendente", tipo: nome ? "foto" : "texto", conteudo: nome ? "" : "anotação " + id, anexos: nome ? [{ path: "e/u/" + id + "/" + nome, nome, tipo }] : [], criado_em: new Date(Date.now() - min * 6e4).toISOString(), origem: "atalho", ...extra });

test("ordem: arquivos antes de textos, cada parte do mais novo ao mais antigo; a lista recebida não muda", () => {
  const l = [it("t1", 1), it("a1", 9, "a.jpg", "image/jpeg"), it("t2", 20), it("a2", 2, "b.pdf", "application/pdf")], antes = l.map((x) => x.id);
  assert.deepEqual(N.cpArquivosAntes(l).map((x) => x.id), ["a2", "a1", "t1", "t2"]); assert.deepEqual(l.map((x) => x.id), antes); assert.deepEqual(N.cpArquivosAntes(null), []);
});

test("aviso: conta só arquivos, diz fotos, vídeos e documentos; sem arquivo não há aviso", () => {
  const a = N.cpAvisoArquivos([it("t", 1), it("1", 5, "a.jpg", "image/jpeg"), it("2", 4, "b.jpg", "image/jpeg"), it("3", 3, "IMG_1.mov", ""), it("4", 2, "c.pdf", "application/pdf")], null, HOJE);
  assert.equal(a.n, 4); assert.equal(a.titulo, "4 arquivos para organizar"); assert.equal(a.resumo, "2 fotos, 1 vídeo e 1 documento"); assert.equal(a.itens[0].id, "4");
  const um = N.cpAvisoArquivos([it("1", 5, "a.jpg", "image/jpeg")], null, HOJE); assert.equal(um.titulo, "1 arquivo para organizar"); assert.equal(um.resumo, "1 foto");
  assert.equal(N.cpAvisoArquivos([it("t", 1)], null, HOJE), null); assert.equal(N.cpAvisoArquivos(null, null, HOJE), null);
});

test("Depois: esconde até o dia virar ou até chegar arquivo mais novo; desfeito ({}) volta", () => {
  const l = [it("1", 50, "a.jpg", "image/jpeg")], em = N.cpAvisoArquivos(l, null, HOJE).em, dep = { dia: HOJE, em };
  assert.equal(N.cpAvisoArquivos(l, dep, HOJE), null); assert.equal(N.cpAvisoArquivos(l, dep, "2027-01-02").n, 1);
  assert.equal(N.cpAvisoArquivos(l.concat(it("2", 1, "b.jpg", "image/jpeg")), dep, HOJE).n, 2); assert.equal(N.cpAvisoArquivos(l, {}, HOJE).n, 1);
  assert.equal(N.cpAvisoArquivos([it("0", 90, "z.jpg", "image/jpeg")], dep, HOJE), null, "organizar o mais novo não traz o aviso de volta");
});

const ITENS = () => [it("t1", 1), ...[1, 2, 3, 4, 5].map((n) => it("f" + n, n * 10, `IMG_${n}.jpg`, "image/jpeg", { leitura: { v: 1, data: `2026-12-${10 + n}T10:00:00`, lat: null, lon: null, doc: "nao" } })), it("v1", 4 * 1440 + 9, "IMG_8982.mov", "video/quicktime", { tipo: "arquivo" })];
const MSG = { id: "d1", conta_id: "c", pasta_id: "p", uid: 1, recebida_em: new Date(Date.now() - 2 * 864e5).toISOString(), assunto: "Seu pedido foi entregue", remetente_endereco: "a@lojaum.com.br", remetente_nome: "Loja Um" };
async function abrir(tema, hash, itens = ITENS(), msgs = [MSG]) {
  const a = await abrirApp({ tema, largura: 440, altura: 956, hash: "#componentes", tabelas: { pessoal: [], captura_itens: itens, inbox_mensagens_ref: msgs }, contexto: { isMobile: true, hasTouch: true } });
  await a.pag.evaluate(() => precisa(["inbox-servico"]).then(() => { window.inboxChamar = () => Promise.resolve({ ok: true, texto: "Total do pedido R$ 259,90" });
    const c = document.createElement("canvas"); c.width = c.height = 90; const x = c.getContext("2d"); x.fillStyle = "#3f8fd6"; x.fillRect(0, 0, 90, 90); x.fillStyle = "#d8b26a"; x.fillRect(0, 50, 90, 40); const u = c.toDataURL();
    SB.storage = { from: () => ({ createSignedUrl: () => Promise.resolve({ data: { signedUrl: u }, error: null }), createSignedUrls: (ps) => Promise.resolve({ data: ps.map((path) => ({ path, signedUrl: u, error: null })), error: null }), download: () => Promise.resolve({ data: null, error: { message: "sem arquivo" } }) }) }; }));
  await a.pag.evaluate((h) => { location.hash = h; }, hash); return a;
}
const medir = (pag, sel) => pag.evaluate((s) => ({ lado: document.documentElement.scrollWidth - innerWidth, baixos: [...document.querySelectorAll(s + " .rac-btn," + s + " .cx-mini")].filter((b) => b.offsetHeight && b.offsetHeight < 44).map((b) => b.textContent), cortados: [...document.querySelectorAll(s + " .rac-btn," + s + " h3," + s + " p")].filter((e) => e.scrollWidth > e.clientWidth + 1).length }), sel);
const foto = async (pag, nome) => { if (process.env.RAC_FOTOS) { fs.mkdirSync(process.env.RAC_FOTOS, { recursive: true }); await pag.screenshot({ path: `${process.env.RAC_FOTOS}/${nome}.png` }); } };
const topo = (pag, sel) => pag.evaluate((s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }, sel);

for (const tema of ["light", "dark"]) test(`Capturas no iPhone (${tema}): o primeiro arquivo aparece ao entrar; texto, aviso de dias, Arquivar tudo e e-mail vêm depois; a linha leva ao preparado`, { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir(tema, "#caixa");
  try {
    await pag.waitForSelector(".cx-prep .asg-item", { state: "attached", timeout: 20000 }); await pag.waitForSelector(".cx-prep-linha .rac-btn"); await pag.waitForSelector(".cxi");
    const o = await pag.evaluate(() => [...document.querySelectorAll(".cx-corpo>*, .cx-prep")].map((e) => e.className.split(" ")).map((c) => ["cx-prep", "cx-chips", "cxi", "cx-item", "rac-alerta", "cx-tudo"].find((k) => c.includes(k))));
    assert.deepEqual(o, ["cx-chips", "cxi", "cxi", "cxi", "cxi", "cxi", "cxi", "cx-item", "rac-alerta", "cx-tudo", "cx-prep"]);
    assert.ok(await topo(pag, ".cxi") < 956 * .38, "primeiro arquivo na metade de cima: " + await topo(pag, ".cxi")); assert.equal(await pag.textContent(".cx-prep-linha"), "1 item preparado do e-mail ↓");
    assert.equal(await pag.evaluate(() => new Set([...document.querySelectorAll(".cx-estados .rac-chip")].map((b) => b.getBoundingClientRect().top)).size), 1, "filtros numa linha só"); assert.equal(await pag.evaluate(() => [...document.querySelectorAll(".cx-estados .rac-chip")].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight < 44).length), 0);
    await foto(pag, "capturas-" + tema); assert.deepEqual(await medir(pag, "#caixa-view"), { lado: 0, baixos: [], cortados: 0 });
    await pag.tap(".cx-prep-linha .rac-btn"); await pag.waitForFunction(() => { const r = document.querySelector(".cx-prep").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }); await foto(pag, "preparado-" + tema);
    await pag.tap('button:text-is("Arquivar tudo")'); const c = pag.locator('button:text-is("Confirmar: arquivar 7 itens")'); assert.ok(await c.evaluate((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), "a confirmação continua à vista"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("#caixa/preparado abre com o preparado antes da lista, sem dizer que não achou o item; sem e-mail, a linha diz e não vira botão", { skip: pular, timeout: 90000 }, async () => {
  let a = await abrir("dark", "#caixa/preparado");
  try { await a.pag.waitForSelector(".cx-prep .asg-item", { timeout: 20000 }); await a.pag.waitForSelector(".cxi"); assert.ok(await topo(a.pag, ".cx-prep") < await topo(a.pag, ".cx-corpo")); assert.doesNotMatch(await a.pag.textContent("#caixa-view"), /Não achei esse item/); await foto(a.pag, "caixa-preparado"); assert.deepEqual(a.erros, []); } finally { await a.fechar(); }
  a = await abrir("light", "#caixa", ITENS(), []);
  try { await a.pag.waitForFunction(() => /Nada preparado/.test((document.querySelector(".cx-prep-linha") || {}).textContent)); assert.equal(await a.pag.locator(".cx-prep-linha button").count(), 0); } finally { await a.fechar(); }
});

for (const tema of ["light", "dark"]) test(`RAC Hoje no iPhone (${tema}): cartão logo abaixo da saudação; Depois esconde, Desfazer volta, arquivo novo volta; Organizar agora abre Capturas`, { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir(tema, "#rachoje");
  try {
    await pag.waitForSelector(".rh-arq", { timeout: 20000 }); const t = await pag.textContent(".rh-arq"); assert.match(t, /6 arquivos para organizar/); assert.match(t, /5 fotos e 1 vídeo/); assert.match(t, /\+2/); assert.equal(await pag.locator(".rh-arq .cx-mini").count(), 4); assert.equal(await pag.getAttribute(".rh-arq .cx-mini", "href"), "#caixa/f1");
    assert.ok(await pag.evaluate(() => document.querySelector(".rh-hero").nextElementSibling.classList.contains("rh-arq"))); await pag.waitForSelector(".rh-arq .cx-mini img"); await foto(pag, "hoje-" + tema);
    assert.deepEqual(await medir(pag, ".rh-arq"), { lado: 0, baixos: [], cortados: 0 });
    await pag.tap('.rh-arq button:text-is("Depois")'); assert.equal(await pag.locator(".rh-arq").count(), 0); assert.equal(await pag.evaluate(() => PESSOAL.capDepois.dia === hojeISO()), true);
    await pag.getByRole("button", { name: "Desfazer" }).tap(); await pag.waitForSelector(".rh-arq");
    await pag.tap('.rh-arq button:text-is("Depois")'); await pag.evaluate(() => { HJ.arq = HJ.arq.concat({ id: "novo", anexos: [{ path: "e/u/n/n.jpg", nome: "n.jpg", tipo: "image/jpeg" }], criado_em: new Date().toISOString() }); hjArqPintar(); });
    assert.match(await pag.textContent(".rh-arq"), /7 arquivos/); await pag.tap('.rh-arq a:text-is("Organizar agora")'); await pag.waitForSelector(".cxi"); assert.equal(await pag.evaluate(() => location.hash), "#caixa"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("RAC Hoje sem arquivo pendente (só texto): nenhum cartão", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir("light", "#rachoje", [it("t1", 1)], []);
  try { await pag.waitForSelector(".rh-faixa", { timeout: 20000 }); await pag.waitForFunction(() => HJ.arq && HJ.arq.length === 0); assert.equal(await pag.locator(".rh-arq").count(), 0); assert.deepEqual(erros, []); } finally { await fechar(); }
});

test("RAC Hoje: o vídeo também tem miniatura com o quadro dele; formato que o navegador não mostra cai na extensão", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrir("dark", "#componentes", [it("v1", 1, "IMG_1.mov", "video/quicktime"), it("v2", 2, "IMG_2.mov", "video/quicktime")]);
  try {
    await pag.evaluate((b) => { const v = URL.createObjectURL(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type: "video/mp4" })); SB.storage = { from: () => ({ createSignedUrls: (ps) => Promise.resolve({ data: ps.map((path, i) => ({ path, signedUrl: i ? "data:video/mp4;base64,AAAA" : v, error: null })), error: null }) }) }; location.hash = "#rachoje"; }, fs.readFileSync(new URL("./fixtures/video-exemplo.mp4", import.meta.url)).toString("base64"));
    await pag.waitForFunction(() => { const m = document.querySelectorAll(".rh-arq .cx-mini"), v = m[0] && m[0].querySelector("video"); return v && v.videoWidth === 160 && v.readyState >= 2 && m[1].textContent === "MOV"; }, null, { timeout: 20000 });
    assert.match(await pag.textContent(".rh-arq"), /2 vídeos/); assert.equal(await pag.evaluate(() => document.querySelector(".rh-arq video").muted), true); await foto(pag, "hoje-video"); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
