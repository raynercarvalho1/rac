// Auxiliar dos testes de navegador (Chromium) que precisam do app COMPLETO: sobe o site de verdade, troca o Supabase por um simulado (window.supabase) e entra pelo fluxo de login real do app,
// como dono ou como casa (Fernanda). Não é um teste. Usado por mercado_visual, registros_visual e menu_lateral.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { semRede } from "./_timeline_comum.mjs";

export const raiz = fileURLToPath(new URL("../", import.meta.url));
let pw = null;
try { pw = await import("playwright"); } catch (_) { /* sem Playwright: os testes pulam */ }
export const pular = !pw ? "Playwright não instalado (roda no GitHub)" : false;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml" };
/* as fontes, os escudos e o script do Google vêm de fora e seguravam o carregamento da página: um site lento lá reprovava um teste qualquer aqui (30 s no goto, PR #342). Aqui eles nem são procurados, e o texto usa a fonte reserva */
const FORA = ["fonts.googleapis.com", "fonts.gstatic.com", "www.mlbstatic.com", "a.espncdn.com", "accounts.google.com"].map((h) => `MAP ${h} ~NOTFOUND`).join(", ");
const abrirNavegador = () => pw.chromium.launch({ args: ["--host-resolver-rules=" + FORA], ...(process.env.RAC_CHROMIUM ? { executablePath: process.env.RAC_CHROMIUM } : {}) });

export function falso(papel) {
  const CATS = ["Mercearia", "Padaria", "Açougue/Frios", "Hortifruti", "Chocolates/Doces", "Bebidas", "Limpeza", "Higiene Pessoal", "Casa/Utilidades", "Farmácia"];
  const PRODS = [["Arroz 5 kg", "Mercearia", 28.9], ["Feijão carioca 1 kg", "Mercearia", 8.5], ["Pão francês", "Padaria", 14.2], ["Filé de frango", "Açougue/Frios", 19.9], ["Banana prata", "Hortifruti", 6.4], ["Chocolate ao leite", "Chocolates/Doces", 7.9], ["Refrigerante 2 L", "Bebidas", 9.5], ["Água sanitária", "Limpeza", 5.2], ["Sabonete", "Higiene Pessoal", 3.1], ["Esponja", "Casa/Utilidades", 4.8], ["Dipirona", "Farmácia", 12.7], ["Leite integral 1 L", "Mercearia", 5.6], ["Queijo mussarela", "Açougue/Frios", 42], ["Tomate", "Hortifruti", 8.9], ["Cerveja lata", "Bebidas", 4.5]];
  const MERC = ["Mercado Alfa", "Atacadão Beta", "Padaria Central", "Farmácia Vida"]; const rows = []; let id = 1;
  for (let m = 0; m < 6; m++) for (let n = 0; n < 7; n++) { const mes = new Date(Date.UTC(2026, 10 - m, 1)), dia = 2 + n * 4, d = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth(), dia)); if (d > new Date("2026-11-28")) continue;
    const merc = MERC[(m + n) % 4], num = "N" + m + n; for (let k = 0; k < 6; k++) { const p = PRODS[(m * 3 + n * 2 + k) % PRODS.length], q = 1 + (k % 3), vu = Math.round(p[2] * (0.92 + ((m + k) % 5) * 0.04) * 100) / 100;
      rows.push({ id: id++, data: d.toISOString().slice(0, 10), mes: d.toISOString().slice(0, 7), mercado: merc, numero: num, forma_pagamento: "Cartão", categoria: p[1], descricao: p[0].toUpperCase(), produto: p[0], produto_id: null, quantidade: q, unidade: "UN", valor_unitario: vu, valor_total: Math.round(vu * q * 100) / 100, desconto: 0, observacao: null, subcategoria: null }); } }
  return { rows, papel };
}

/* dados extras (registros da família, itens da caixa, lembretes…) para as telas que não leem só as compras */
const iso = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const reg = (quem, tipo, d, titulo, valor) => ({ id: "r" + quem + tipo + d, quem, tipo, data: iso(d), titulo, valor: valor || null, dados: {}, arquivos: [], criado_em: new Date().toISOString() });
export const REGISTROS = () => [reg("eddie", "vacina", -30, "V10 reforço"), reg("eddie", "peso", -7, "Pesagem", "9,8 kg"), reg("olivia", "exame", -20, "Hemograma"), reg("olivia", "vacina", -60, "Tríplice viral"), reg("civic", "revisao", -40, "Revisão de 70.000 km"), reg("docs", "garantia", -200, "Geladeira")];

export async function abrirApp({ papel = "dono", tema = "light", largura = 1280, altura = 800, hash = "#rachoje", tabelas = {}, contexto = {}, antesDeAbrir = null, rede = false, servidorComo = null, hostDoSite = "127.0.0.1" } = {}) {   // contexto: opções extras do contexto do Chromium (ex.: deviceScaleFactor, isMobile, recordHar); antesDeAbrir(pag, ctx): roda antes da primeira navegação (ex.: limitar rede e CPU); hostDoSite: "localhost" liga o service worker do site (ele só se registra em https ou localhost); servidorComo: "github-pages" = gzip, ETag/304 e cache-control como o GitHub Pages (medição de desempenho)
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const tipo = TIPOS[path.extname(f)] || "application/octet-stream";
    if (servidorComo === "github-pages") {   // gzip, ETag (304) e max-age de 10 minutos, como o GitHub Pages responde; o service worker do site pergunta de novo ("no-cache") e recebe 304 quando nada mudou
      const st = fs.statSync(f), etag = `"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`, cab = { "Content-Type": tipo, ETag: etag, "Cache-Control": "max-age=600", Vary: "Accept-Encoding" };
      if (req.headers["if-none-match"] === etag) { res.writeHead(304, cab); res.end(); return; }
      const texto = /text|javascript|json|css|svg|manifest/.test(tipo) || /\.(html|js|css|json|webmanifest|svg)$/.test(f);
      if (texto && /gzip/.test(req.headers["accept-encoding"] || "")) { res.writeHead(200, { ...cab, "Content-Encoding": "gzip" }); res.end(zlib.gzipSync(fs.readFileSync(f), { level: 6 })); return; }
      res.writeHead(200, cab); fs.createReadStream(f).pipe(res); return;
    }
    res.writeHead(200, { "Content-Type": tipo }); fs.createReadStream(f).pipe(res);
  });
  let nav = null, ctx = null, fechado = false;
  const erros = [];
  const fecharServidor = () => new Promise((ok, erro) => {
    if (!servidor.listening) { ok(); return; }
    servidor.close((e) => e ? erro(e) : ok());
  });
  const fechar = async () => {
    if (fechado) return;
    fechado = true;
    /* o navegador já travou ao fechar no CI: passados 15 s, encerra os processos que este arquivo abriu (só os filhos dele), senão o arquivo nunca termina */
    const ate15s = (p) => { let t; return Promise.race([p, new Promise((ok) => { t = setTimeout(() => { try { execFileSync("pkill", ["-KILL", "-P", String(process.pid)]); } catch (e) {} ok(); }, 15000); })]).finally(() => clearTimeout(t)); };
    try { if (ctx) await ate15s(ctx.close()); } finally { try { if (nav) await ate15s(nav.close()); } finally { await fecharServidor(); } }
  };
  try {
    await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
    nav = await abrirNavegador();
    ctx = await nav.newContext({ viewport: { width: largura, height: altura }, colorScheme: tema, reducedMotion: "reduce", ...contexto });
    if (!rede) await semRede(ctx);
    const pag = await ctx.newPage();
    pag.on("pageerror", (e) => erros.push(e.stack || e.message));
    const F = falso(papel); F.extras = tabelas;
    await pag.addInitScript(({ F, tema }) => {
      try { localStorage.setItem("rac-tema", tema); } catch (e) {}
      const tab = Object.assign({ compras: F.rows, membros: F.papel === "casa" ? [{ dono: "u-dono" }] : [], compras_online: [], pedidos: [], notas: [], itens: [], produtos: [], mercados: [] }, F.extras || {});
      function q(t) { let dados = (tab[t] || []).slice(), modo = "lista"; const b = { select() { return b; }, order() { return b; }, eq(c, v) { dados = dados.filter((x) => x[c] === v || x[c] === undefined); return b; }, neq() { return b; }, in() { return b; }, is() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, like() { return b; }, ilike() { return b; }, or() { return b; }, not() { return b; }, filter() { return b; }, limit() { return b; }, match() { return b; }, contains() { return b; },
        range(a, z) { dados = dados.slice(a, z + 1); return b; }, single() { modo = "um"; return b; }, maybeSingle() { modo = "um"; return b; }, insert() { return b; }, update() { return b; }, upsert() { return b; }, delete() { return b; },
        then(ok, er) { return Promise.resolve({ data: modo === "um" ? (dados[0] || null) : dados, error: null, count: dados.length }).then(ok, er); } }; return b; }
      const cli = { from: (t) => q(t), rpc: () => Promise.resolve({ data: null, error: null }), functions: { invoke: () => Promise.resolve({ data: null, error: null }) }, storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: null, error: null }) }) },
        auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: F.papel === "casa" ? "u-casa" : "u-dono", email: "x@example.com" }, access_token: "t" } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), mfa: { getAuthenticatorAssuranceLevel: () => Promise.resolve({ data: { nextLevel: "aal1", currentLevel: "aal1" } }) }, getUser: () => Promise.resolve({ data: { user: { id: "u-dono" } } }), signOut: () => Promise.resolve({}) } };
      window.supabase = { createClient: () => cli };
    }, { F, tema });
    if (antesDeAbrir) await antesDeAbrir(pag, ctx);
    await pag.goto(`http://${hostDoSite}:${servidor.address().port}/${hash}`);
    await pag.waitForFunction(() => document.documentElement.classList.contains("logado"), null, { timeout: 20000 });
    await pag.waitForTimeout(1200);
    return { pag, ctx, erros, url: `http://${hostDoSite}:${servidor.address().port}/`, fechar };
  } catch (e) {
    await fechar().catch(() => {});
    if (erros.length) e.message += "\nErros da página:\n" + erros.join("\n");
    throw e;
  }
}
