// Consolidação Técnica · C6: integridade (SRI) das bibliotecas de CDN carregadas por <script>.
// Parte estática (sem rede): toda biblioteca de CDN do código tem hash na tabela NUCLEO.SRI_LIBS e os três carregadores a usam com crossOrigin anônimo; o cache de bibliotecas do service worker foi renomeado.
// Parte com rede (só roda onde as CDNs respondem, ex.: no GitHub; local na nuvem é pulada): a hash confere com o arquivo de verdade (reprova se a CDN mudar) e o navegador carrega cada biblioteca com o SRI
// e RECUSA com hash errada.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { pular, abrirApp, raiz } from "./_app_simulado.mjs";

createRequire(import.meta.url)("../nucleo.js");
const SRI = globalThis.RACnucleo.SRI_LIBS;
const ler = (a) => fs.readFileSync(raiz + a, "utf8");
const fontes = fs.readdirSync(raiz + "js").filter((f) => f.endsWith(".js")).map((f) => ["js/" + f, ler("js/" + f)]).concat([["mercado.js", ler("mercado.js")]]);

test("C6 · toda biblioteca de CDN carregada por <script> tem hash SRI (versão exata, sha384 em base64)", () => {
  const achadas = new Set();
  for (const [f, t] of fontes) for (const m of t.matchAll(/https:\/\/(?:cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)\/[^"' )]*\.(?:js|css)(?=["'])/g)) if (!/worker/.test(m[0])) achadas.add(m[0]);
  achadas.add("https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js");   // o carreira.js monta SQLJS + "sql-wasm.js"
  assert.ok(achadas.size >= 6, "achou as bibliotecas: " + [...achadas].join(", "));
  for (const u of achadas) { assert.ok(SRI[u], "sem SRI: " + u); assert.match(u, /@\d+\.\d+\.\d+\/|\/\d+\.\d+\.\d+\//, "versão exata na URL: " + u); }
  for (const [u, h] of Object.entries(SRI)) { assert.match(h, /^sha384-[A-Za-z0-9+/]{64}$/, u); assert.ok(achadas.has(u), "hash de URL que o código não usa: " + u); }
});

test("C6 · os carregadores de script usam a hash com crossOrigin anônimo; o cache de bibliotecas do service worker mudou de nome", () => {
  assert.match(ler("js/dados.js"), /SRI_LIBS\[src\];if\(h\)\{s\.integrity=h;s\.crossOrigin="anonymous"\}/);
  assert.match(ler("js/app.js"), /SRI_LIBS\[src\];if\(h\)\{sc\.integrity=h;sc\.crossOrigin="anonymous"\}/);
  assert.match(ler("js/saude.js"), /s\.integrity=NUCLEO\.SRI_LIBS\[LEAFLET_JS\];s\.crossOrigin="anonymous"/); assert.match(ler("js/saude.js"), /integrity:NUCLEO\.SRI_LIBS\[LEAFLET_CSS\],crossorigin:"anonymous"/);
  assert.match(ler("mercado.js"), /SRI_LIBS\[src\]; if \(h\) \{ s\.integrity = h; s\.crossOrigin = "anonymous"; \}/);
  assert.match(ler("js/carreira.js"), /SRI_LIBS\[SQLJS\+"sql-wasm\.js"\];if\(h\)\{s\.integrity=h;s\.crossOrigin="anonymous"\}/);
  const sw = ler("sw.js"); assert.match(sw, /LIBS = "rac-libs-2"/); assert.match(sw, /!\[APP, DADOS, LIBS\]\.includes\(k\)\)\.map\(k => caches\.delete\(k\)\)/, "o activate apaga o cache antigo");
});

/* ---- com rede ---- */
async function baixa(u) { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + " HTTP " + r.status); return Buffer.from(await r.arrayBuffer()); }
let rede = false; try { await baixa(Object.keys(SRI)[0]); rede = true; } catch (_) { /* sem rede para a CDN (ex.: a nuvem de desenvolvimento): os testes abaixo são pulados */ }
const semRede = rede ? false : "as CDNs não respondem aqui (roda no GitHub)";

test("C6 · a hash de cada biblioteca confere com o arquivo servido pela CDN", { skip: semRede, timeout: 120000 }, async () => {
  for (const [u, h] of Object.entries(SRI)) assert.equal("sha384-" + crypto.createHash("sha384").update(await baixa(u)).digest("base64"), h, "a CDN mudou o arquivo: " + u);
});

test("C6 · no navegador: cada biblioteca carrega com o SRI e é RECUSADA com hash errada", { skip: semRede || pular, timeout: 180000 }, async () => {
  const { pag, fechar } = await abrirApp({ rede: true, papel: "dono", tema: "light", largura: 440, altura: 956, hash: "#rachoje" });
  try {
    const r = await pag.evaluate(async (tab) => {
      const tenta = (src, integ) => new Promise((ok) => { const s = document.createElement("script"); s.integrity = integ; s.crossOrigin = "anonymous"; s.src = src + (integ.endsWith("X") ? "?x=1" : ""); s.onload = () => ok("carregou"); s.onerror = () => ok("recusou"); document.head.appendChild(s); });
      const certo = {}, errado = {};
      for (const [u, h] of Object.entries(tab).filter(([k]) => /\.js$/.test(k))) { certo[u] = await tenta(u, h); errado[u] = await tenta(u, "sha384-" + "A".repeat(63) + "X"); }
      return { certo, errado };
    }, SRI);
    for (const u of Object.keys(SRI).filter((k) => /\.js$/.test(k))) { assert.equal(r.certo[u], "carregou", "com a hash certa: " + u); assert.equal(r.errado[u], "recusou", "com a hash errada: " + u); }
  } finally { await fechar(); }
});
