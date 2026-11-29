// Validação visual · Minha Casa (docs/validacao-visual.md): monta a página com os widgets de registros e compras sobre o banco simulado dos testes da Minha Casa e captura em 3 telas × 2 temas, medindo rolagem lateral e texto cortado.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_minha_casa.mjs <saida> [pessoal|casa]
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = (process.env.RAC_RAIZ || new URL("../", import.meta.url).pathname).replace(/\/?$/, "/");   // RAC_RAIZ = outra cópia do site (a main limpa, para o "antes")
let pw = null;
try { pw = await import("playwright"); } catch (_) { /* sem Playwright: pula */ }
const pular = !pw ? "Playwright não instalado (roda no GitHub)" : false;

const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const abrirNavegador = () => pw.chromium.launch(process.env.RAC_CHROMIUM ? { executablePath: process.env.RAC_CHROMIUM } : {});
const fonteTeste = fs.readFileSync(path.join(raiz, "tests/workspace_tela.test.mjs"), "utf8");
const instalar = fonteTeste.slice(fonteTeste.indexOf("function instalar(cfg) {"), fonteTeste.indexOf("const PESSOAL")).trim();   // o mesmo banco simulado dos testes de tela

/* ---------- os dados simulados (datas relativas a hoje no relógio da máquina, que é o do navegador) ---------- */
const pad = (n) => String(n).padStart(2, "0");
const iso = (dd = 0) => { const d = new Date(); d.setDate(d.getDate() + dd); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const COMPRAS = [];
[[0, "Mercado Alfa", "101", [["Mercearia", "Arroz", 32.9], ["Bebidas", "Suco", 11.5], ["Hortifruti", "Banana", 8.2]]], [-2, "Padaria Beta", "55", [["Padaria", "Pão", 14.0]]], [-5, "Mercado Alfa", "99", [["Mercearia", "Feijão", 9.9], ["Limpeza", "Detergente", 4.5]]],
  [-9, "Farmácia Gama", "7", [["Farmácia", "Vitamina", 48.0]]], [-40, "Mercado Alfa", "60", [["Mercearia", "Café", 27.0]]]].forEach(([dd, loja, num, itens], i) => itens.forEach(([cat, prod, v], k) => COMPRAS.push({ id: 100 * (i + 1) + k, data: iso(dd), mercado: loja, numero: num, categoria: cat, produto: prod, valor_total: v })));
const DIAS = Array.from({ length: 40 }, (_, i) => ({ user_id: "u-dono", data: iso(i - 39), dados: { passos: 6000 + (i % 7) * 700, sono: { total: 6.5 * 3600 + (i % 5) * 1200 }, vfc: { noite: 48 + (i % 4) } }, atualizado: iso(i - 39) + "T21:00:00Z" }));
const ATIVS = [{ id: 11, user_id: "u-dono", inicio: iso(-1) + "T07:10:00", tipo: "running", dados: { distancia: 5200, duracao: 1750 } }, { id: 12, user_id: "u-dono", inicio: iso(-3) + "T18:30:00", tipo: "strength_training", dados: { duracao: 2900 } }, { id: 13, user_id: "u-dono", inicio: iso(-6) + "T07:00:00", tipo: "running", dados: { distancia: 8000, duracao: 2700 } }];
const LISTA = [{ id: 1, tipo: "tarefa", item: "Trocar o filtro da água", feito: false, criado: iso(-10) + "T10:00:00Z" }, { id: 2, tipo: "tarefa", item: "Marcar o veterinário", feito: false, criado: iso(-4) + "T10:00:00Z" }, { id: 3, tipo: "compra", item: "Leite", qtd: "2", feito: false, criado: iso(-1) + "T10:00:00Z" }, { id: 4, tipo: "compra", item: "Ovos", feito: false, criado: iso(0) + "T10:00:00Z" }];
const TABELAS = () => JSON.parse(JSON.stringify({ compras: COMPRAS, garmin_dia: DIAS, garmin_ativ: ATIVS, lista: LISTA, registros: [] }));
const LEMBRETES = [{ id: "l1", t: "Consulta da Olivia", data: iso(0), feito: false }, { id: "l2", t: "Pagar o IPVA", data: iso(0), feito: false }, { id: "l3", t: "Reunião da escola", data: iso(1), feito: false }, { id: "l4", t: "Revisão do carro", data: iso(5), feito: false }];
const PESSOAL = { id: "e-pessoal", tipo: "pessoal", nome: "Pessoal", papel: "proprietario", casa: false, arquivado: false };
const CASA = { id: "e-casa", tipo: "compartilhado", nome: "Casa", papel: "editor", casa: true, arquivado: false };
const L = (n, tipo, extra = {}) => ({ id: "w_00000" + n, tipo, v: 1, col: 6, lin: 0, estado: "ativo", config: {}, ...extra });

async function abrir(cfg = {}, { largura = 1280, altura = 900, tema = "light" } = {}) {
  const servidor = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${servidor.address().port}`, nav = await abrirNavegador(), ctx = await nav.newContext({ viewport: { width: largura, height: altura }, colorScheme: tema }), pag = await ctx.newPage(), erros = [];
  { const esperar = pag.waitForFunction.bind(pag); pag.waitForFunction = (fn, arg, opt) => esperar(fn, arg, { polling: 100, ...opt }); }   // sondagem por intervalo, não por requestAnimationFrame: sob carga (vários navegadores em paralelo) o rAF de uma página pode não disparar e a espera ficava pendurada até o limite (instabilidade do waitForFunction no CI do Lote 1)
  pag.on("pageerror", (e) => erros.push("erro: " + e.message));
  pag.on("console", (m) => { if (m.type() === "error" && (m.location().url || base).startsWith(base)) erros.push("console: " + m.text()); });
  pag.on("dialog", (d) => d.accept(d.type() === "prompt" ? "Novo nome" : undefined));
  await pag.goto(base + "/"); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
  await pag.evaluate(new Function("return " + instalar)(), { espacos: [PESSOAL, CASA], tabelas: TABELAS(), ...cfg });
  await pag.evaluate((a) => { document.documentElement.setAttribute("data-theme", a.tema); window.PESSOAL.lembretes = a.lembretes; }, { tema, lembretes: cfg.semLembretes ? [] : LEMBRETES });
  await pag.evaluate(async () => { document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true; await precisa(["workspace"]); tabs.forEach((t) => { document.getElementById(t).hidden = t !== "workspace"; }); document.documentElement.setAttribute("data-sec", "workspace"); renderWorkspace(); });
  await pag.waitForSelector(".wk, #workspace-view .empty", { timeout: 10000 });
  return { pag, erros, base, fechar: async () => { await nav.close(); servidor.close(); } };
}
const assentou = (pag) => pag.waitForFunction(() => !document.querySelector(".wk-item .rac-estado[aria-busy='true']") && !/Carregando…/.test(document.querySelector(".wk-pagina")?.textContent || ""), null, { timeout: 12000 });
const SAIDA = process.argv[2], PAPEL = process.argv[3] || "pessoal";
fs.mkdirSync(SAIDA, { recursive: true });
const LAYOUT = { schema: 1, secoes: [{ id: "s1", titulo: "Meu dia", itens: [L(1, "hoje.resumo", { col: 12 }), L(2, "agenda.proximos")] }, { id: "s2", titulo: "Compras", itens: [L(3, "compras.gastos", { config: { periodo: "mes" } }), L(4, "compras.categorias", { col: 6 }), L(5, "compras.lojas", { col: 6 }), L(6, "compras.recentes", { config: { limite: 4 } })] }, { id: "s3", titulo: "Registros", itens: [L(7, "timeline.recente", { col: 12 }), L(8, "saude.atividades", { col: 6 }), L(9, "sinais.abertos", { col: 6 })] }] };
const PAG = { id: "p1", espaco_id: PAPEL === "casa" ? "e-casa" : "e-pessoal", titulo: "Minha Casa", ordem: 0, layout: LAYOUT };
for (const tema of ["light", "dark"]) for (const [nome, w, h] of [["pc", 1440, 900], ["tab", 820, 1100], ["iphone16pm", 440, 956]]) {
  const { pag, erros, fechar } = await abrir({ paginas: [PAG] }, { largura: w, altura: h, tema });
  try { await assentou(pag); await pag.waitForTimeout(800);
    const cort = await pag.evaluate(() => [...document.querySelectorAll(".tl-quando,.rac-linha-meta,.tl-titulo,.rac-linha-corpo>b")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "-webkit-box").map((e) => e.className + ":" + e.textContent.trim().slice(0, 20)));
    if (nome === "iphone16pm") console.log("ip16", tema, "cortados:", JSON.stringify(cort));
    const m = await pag.evaluate(() => { const hero = document.querySelector(".wk-hero"); const cs = hero && getComputedStyle(hero); return { hero: !!hero, bg: cs && cs.backgroundImage.slice(0, 120), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, itens: document.querySelectorAll(".wk-item").length }; });
    console.log(tema, nome, JSON.stringify(m), "erros", erros.length);
    if (process.env.DOM && tema==="light" && nome==="cel") console.log(await pag.evaluate(() => [...document.querySelectorAll(".wk-item[data-id=w_000002] .rac-linha-item")].map((e) => getComputedStyle(e).display + "/" + getComputedStyle(e).gridTemplateAreas.slice(0,30) + " li=" + e.parentElement.className + " ul=" + e.parentElement.parentElement.className + " :: " + [...e.children].map((k) => k.tagName + "." + k.className).join(" | ")).join("\n")));
    if (process.env.DIAG2 && tema === "light" && nome === "cel") console.log(JSON.stringify(await pag.evaluate(() => { const li = document.querySelector(".wk-item[data-id=w_000006] ul > li"), a = li.firstElementChild, c = (e) => { const s = getComputedStyle(e); return { d: s.display, w: s.width, mw: s.maxWidth, ml: s.marginLeft, mr: s.marginRight, as: s.alignSelf, jc: s.justifyContent, fl: s.flex, sz: s.boxSizing, p: s.position, ow: e.offsetWidth }; }; return { li: c(li), a: c(a), tag: a.tagName, ul: c(li.parentElement), kids: [...a.children].map((k) => k.className + ":" + k.offsetWidth) }; })));
    if (process.env.DIAG && tema === "light") console.log(JSON.stringify(await pag.evaluate(() => [...document.querySelectorAll(".wk-item")].map((it) => { const ul = it.querySelector("ul.rac-lista,ul.wl"); if (!ul) return null; const r = (e) => Math.round(e.getBoundingClientRect().width); return { it: it.getAttribute("data-id"), ul: r(ul), cls: ul.className, li: [...ul.children].map((l) => [r(l), l.firstElementChild ? r(l.firstElementChild) : 0, l.firstElementChild && l.firstElementChild.className]) }; }).filter(Boolean))));
    await pag.screenshot({ path: `${SAIDA}/${PAPEL}-ws-${tema}-${nome}.png`, fullPage: true });
  } finally { await fechar(); } }
