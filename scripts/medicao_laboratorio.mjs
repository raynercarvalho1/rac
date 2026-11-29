// Medição de desempenho (docs/medicao-desempenho.md) · LABORATÓRIO: SIMULAÇÃO, não é o iPhone.
// Uso: bash scripts/nuvem_testes.sh --node scripts/medicao_laboratorio.mjs <saida> [perfil=wifi|lte|3g|sem-limite] [cpu=1|4] [repeticoes=3]
// O que é simulado (e por isso NÃO vale como medição real): motor Chromium (não o WebKit do iPhone); tela 440 × 956, 3x, com toque; rede limitada por perfil (latência e vazão); CPU limitada por fator;
// o banco (Supabase) é simulado com resposta instantânea, o site vem de um servidor local que imita o GitHub Pages (gzip nível 6, ETag/304, max-age de 10 min), mas sem a latência real do CDN de lá, e as CDNs/APIs externas não respondem
// neste ambiente (contam como falha rápida). Serve para achar ONDE está o peso e para comparar antes/depois de uma mudança, nunca para dizer "o iPhone abre em X segundos".
// Cenários: carga fria (primeira visita, sem cache), carga quente (recarregar com service worker e cache), navegação entre telas, rolagem do RAC Hoje e estabilidade (navegações e recarregamentos).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";   // sem isto o Playwright não relata as requisições do service worker (o pré-carregamento do SHELL)
const { abrirApp, REGISTROS } = await import("../tests/_app_simulado.mjs");
const { resumirHar } = await import("./medicao_har_resumo.mjs");

const [SAIDA, PERFIL = "wifi", CPU = "1", REPS = "3"] = process.argv.slice(2);
if (!SAIDA) { console.error("uso: medicao_laboratorio.mjs <saida> [wifi|lte|3g|sem-limite] [cpu] [repeticoes]"); process.exit(2); }
// vazão em Mbit/s e latência (RTT) em ms; valores usuais de teste de desempenho móvel (Wi-Fi bom, LTE e 3G lento)
const PERFIS = { "sem-limite": null, wifi: { mbps: 30, rtt: 20 }, lte: { mbps: 10, rtt: 70 }, "3g": { mbps: 1.6, rtt: 150 } };
if (!(PERFIL in PERFIS)) { console.error("perfil desconhecido: " + PERFIL); process.exit(2); }
fs.mkdirSync(SAIDA, { recursive: true });
const mediana = (l) => { const s = l.filter((x) => x != null && !Number.isNaN(x)).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const IOS_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

/* instrumentação injetada na página (não altera o site: só observa) */
const OBSERVAR = `(() => { const T = window.__med = { marcos: {}, longas: [], cls: 0, quadros: [] };
  const marca = (k) => { if (T.marcos[k] == null) T.marcos[k] = Math.round(performance.now()); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") marca("fcp"); }).observe({ type: "paint", buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) T.marcos.lcp = Math.round(e.startTime); }).observe({ type: "largest-contentful-paint", buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) T.longas.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) T.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); } catch (_) {}
  const olha = () => { const h = document.documentElement; if (h.classList.contains("logado")) marca("logado"); if (document.querySelector(".rh-hero")) marca("hojePronto"); if (document.querySelector("#" + (location.hash.slice(1).split("/")[0]) + "-view .panel, #" + (location.hash.slice(1).split("/")[0]) + " .panel")) marca("telaPronta"); };
  new MutationObserver(olha).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); document.addEventListener("DOMContentLoaded", () => { marca("dcl"); olha(); }); window.addEventListener("load", () => marca("load"));
  T.limpar = () => { T.longas.length = 0; T.quadros.length = 0; T.cls = 0; };
  T.rolar = (ms) => new Promise((ok) => { const q = []; let ult = performance.now(), fim = ult + ms, y = 0; const passo = () => { const n = performance.now(); q.push(n - ult); ult = n; y += 14; window.scrollTo(0, y); if (y > document.documentElement.scrollHeight - innerHeight) y = 0; if (n < fim) requestAnimationFrame(passo); else ok(q); }; requestAnimationFrame(passo); });
})();`;

async function uma(rep) {
  const rede = []; let t0 = null, navegacoes = 0, cargas = 0, quedas = 0, fase = "frio";
  const antes = async (pag, ctx) => {
    pag.on("framenavigated", (f) => { if (f === pag.mainFrame()) navegacoes++; }); pag.on("load", () => { cargas++; }); pag.on("crash", () => { quedas++; });
    await pag.addInitScript(OBSERVAR);
    const c = await ctx.newCDPSession(pag); await c.send("Network.enable"); await c.send("Network.setCacheDisabled", { cacheDisabled: false });
    if (PERFIS[PERFIL]) { const p = PERFIS[PERFIL]; await c.send("Network.emulateNetworkConditions", { offline: false, latency: p.rtt, downloadThroughput: p.mbps * 125000, uploadThroughput: p.mbps * 125000 / 3 }); }
    if (Number(CPU) > 1) await c.send("Emulation.setCPUThrottlingRate", { rate: Number(CPU) });
    // contagem por contexto: pega as requisições da página E as do service worker (o pré-carregamento do SHELL corre fora da página); bytes = corpo codificado (gzip) + cabeçalhos
    const reg = async (r, falhou) => { let bytes = 0, t = null; try { const z = await r.sizes(); bytes = (z.responseBodySize || 0) + (z.responseHeadersSize || 0); } catch (_) {} try { t = r.timing().startTime; } catch (_) {}
      if (t0 == null && t) t0 = t; const ref = r.serviceWorker() ? "sw" : "pagina"; const resp = !falhou ? await r.response().catch(() => null) : null;
      rede.push({ url: r.url().split("?")[0], t: t && t0 ? t - t0 : null, fase, ref, bytes: falhou ? 0 : bytes, falhou: !!falhou, cache: !!(resp && (resp.status() === 304)), status: resp ? resp.status() : 0 }); };
    ctx.on("requestfinished", (r) => reg(r, false)); ctx.on("requestfailed", (r) => reg(r, true));
  };
  const harPath = `${SAIDA}/rep${rep}.har`;
  const { pag, ctx, erros, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 440, altura: 956, hash: "#rachoje", tabelas: { registros: REGISTROS() },
    servidorComo: "github-pages", hostDoSite: "localhost", contexto: { deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA, recordHar: { path: harPath, content: "omit" } }, antesDeAbrir: antes });
  const out = { rep, perfil: PERFIL, cpu: Number(CPU) };
  try {
    const pronto = async (sel) => pag.waitForFunction((s) => { const T = window.__med; return !!(T && T.marcos[s]); }, "hojePronto", { timeout: 60000 }).catch(() => {});
    await pronto(); await pag.waitForTimeout(2500);   // deixa o service worker terminar o pré-carregamento e a tela assentar
    const cap = async () => pag.evaluate(() => { const T = window.__med, nav = performance.getEntriesByType("navigation")[0]; return { marcos: T.marcos, longas: T.longas.slice(), cls: Math.round(T.cls * 1000) / 1000, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, controlado: !!navigator.serviceWorker.controller, resposta: nav ? Math.round(nav.responseEnd) : null }; });
    const fria = await cap(), cortaFrio = (fria.marcos.hojePronto || 1e9);
    await pag.waitForTimeout(500); const reqFrio = rede.filter((r) => r.fase === "frio"), reqPag = reqFrio.filter((r) => r.ref === "pagina"), reqSw = reqFrio.filter((r) => r.ref === "sw");
    const modsFrio = reqPag.filter((r) => /\.js$/.test(r.url) && /(?:127\.0\.0\.1|localhost)/.test(r.url)).map((r) => r.url
.replace(/^.*(?:127\.0\.0\.1|localhost):\d+\//, ""));
    const ate = reqPag.filter((r) => r.t != null && r.t <= cortaFrio);
    out.frio = { marcos: fria.marcos, tbtMs: Math.round(fria.longas.filter((l) => l[0] < cortaFrio).reduce((a, l) => a + Math.max(0, l[1] - 50), 0)), cls: fria.cls, heapMB: fria.heapMB,
      requisicoes: reqPag.length, bytes: reqPag.reduce((a, r) => a + (r.bytes || 0), 0), requisicoesSW: reqSw.length, bytesSW: reqSw.reduce((a, r) => a + (r.bytes || 0), 0), sobreposicao: (() => { const up = new Map(reqPag.map((r) => [r.url, r.bytes || 0])), com = reqSw.filter((r) => up.has(r.url)); return { arquivosEmAmbos: com.length, bytesSwEmArquivosDaPagina: com.reduce((x, r) => x + (r.bytes || 0), 0), bytesSwSoDoSw: reqSw.filter((r) => !up.has(r.url)).reduce((x, r) => x + (r.bytes || 0), 0), arquivosSoDoSw: reqSw.filter((r) => !up.has(r.url)).map((r) => r.url.replace(/^.*(?:127\.0\.0\.1|localhost):\d+\//, "")).slice(0, 80) }; })(), requisicoesAteHoje: ate.length, bytesAteHoje: ate.reduce((a, r) => a + (r.bytes || 0), 0),
      falhasExternas: reqPag.filter((r) => r.falhou && !/(?:127\.0\.0\.1|localhost)/.test(r.url)).length, scriptsDoSite: modsFrio.length, scripts: modsFrio, outrosHosts: [...new Set(reqPag.filter((r) => !/(?:127\.0\.0\.1|localhost)/.test(r.url)).map((r) => new URL(r.url).host))] };
    // rolagem (computador de bolso: 3 s de rolagem contínua no RAC Hoje)
    await pag.evaluate(() => window.__med.limpar()); const q = await pag.evaluate(() => window.__med.rolar(3000)); const lentos = q.filter((x) => x > 16.7 * 1.5).length;
    out.rolagem = { quadros: q.length, p95ms: Math.round(q.slice().sort((a, b) => a - b)[Math.floor(q.length * 0.95)] || 0), quadrosLentos: lentos, pctLentos: Math.round(100 * lentos / Math.max(1, q.length)) };
    // navegação entre telas (já com o módulo carregado na hora de abrir a tela)
    out.navegacao = {};
    for (const rota of ["mercado", "saude", "agenda", "timeline", "rachoje"]) {
      fase = "nav-" + rota; const antesN = rede.length, t1 = Date.now();
      await pag.evaluate((r) => { window.__med.marcos.telaPronta = null; location.hash = "#" + r; }, rota);
      await pag.waitForFunction(() => window.__med.marcos.telaPronta || document.querySelector(".panel, .rac-card, .rh-hero, .wk"), null, { timeout: 30000 }).catch(() => {});
      const ms = Date.now() - t1; await pag.waitForTimeout(600);
      const rs = rede.slice(antesN), net = rs.filter((r) => r.ref === "sw");   // com o service worker no controle, a rede de verdade é a do service worker (a requisição da página só pergunta a ele)
      out.navegacao[rota] = { ms, requisicoes: net.length, bytes: net.reduce((a, r) => a + (r.bytes || 0), 0), scripts: [...new Set(rs.filter((r) => r.ref === "pagina" && /\.js$/.test(r.url) && /(?:127\.0\.0\.1|localhost)/.test(r.url)).map((r) => r.url.replace(/^.*(?:127\.0\.0\.1|localhost):\d+\//, "")))] };
    }
    // carga quente: recarrega com service worker e cache
    fase = "quente"; await pag.evaluate(() => { history.replaceState(null, "", "#rachoje"); }); const nQuente = rede.length;
    const q2ctl = await pag.evaluate(() => !!navigator.serviceWorker.controller);
    await pag.reload(); await pag.waitForFunction(() => window.__med && window.__med.marcos.hojePronto, null, { timeout: 60000 }).catch(() => {}); await pag.waitForTimeout(1500);
    const q2 = await cap(), rq = rede.slice(nQuente).filter((r) => (q2ctl ? r.ref === "sw" : true));
    out.quente = { marcos: q2.marcos, requisicoes: rq.length, bytes: rq.reduce((a, r) => a + (r.bytes || 0), 0), doCache: rq.filter((r) => r.cache).length, controladoPeloSW: q2.controlado };
    out.estabilidade = { navegacoesDoDocumento: navegacoes, eventosLoad: cargas, quedas, errosDePagina: erros.length };
  } finally { await fechar(); }
  try { out.har = resumirHar(JSON.parse(fs.readFileSync(harPath, "utf8"))); out.har = { requisicoes: out.har.requisicoes, falhas: out.har.falhas, hosts: Object.keys(out.har.porHost) }; fs.rmSync(harPath); } catch (_) {}
  return out;
}

const runs = []; for (let i = 1; i <= Number(REPS); i++) { process.stdout.write(`execução ${i}/${REPS}… `); const r = await uma(i); runs.push(r); console.log(`Hoje pronto em ${r.frio.marcos.hojePronto} ms`); }
const g = (f) => mediana(runs.map(f)); const kb = (n) => n == null ? "—" : (n / 1024).toFixed(0) + " KB";
const resumo = { tipo: "SIMULAÇÃO DE LABORATÓRIO (Chromium, não é o iPhone)", perfil: PERFIL, cpu: Number(CPU), repeticoes: runs.length, versao: JSON.parse(JSON.stringify({ v: (fs.readFileSync(fileURLToPath(new URL("../sw.js", import.meta.url)), "utf8").match(/VERSAO = "([^"]+)"/) || [])[1] })).v,
  medianas: { fcpMs: g((r) => r.frio.marcos.fcp), lcpMs: g((r) => r.frio.marcos.lcp), logadoMs: g((r) => r.frio.marcos.logado), hojeProntoMs: g((r) => r.frio.marcos.hojePronto), loadMs: g((r) => r.frio.marcos.load), tbtMs: g((r) => r.frio.tbtMs), cls: g((r) => r.frio.cls),
    reqFrio: g((r) => r.frio.requisicoes), bytesFrio: g((r) => r.frio.bytes), reqSwFrio: g((r) => r.frio.requisicoesSW), bytesSwFrio: g((r) => r.frio.bytesSW), reqAteHoje: g((r) => r.frio.requisicoesAteHoje), bytesAteHoje: g((r) => r.frio.bytesAteHoje), scriptsDoSiteFrio: g((r) => r.frio.scriptsDoSite), heapMB: g((r) => r.frio.heapMB),
    hojeProntoQuenteMs: g((r) => r.quente.marcos.hojePronto), bytesQuente: g((r) => r.quente.bytes), reqQuente: g((r) => r.quente.requisicoes), rolagemP95ms: g((r) => r.rolagem.p95ms), rolagemPctLentos: g((r) => r.rolagem.pctLentos), navegacaoMs: Object.fromEntries(["mercado", "saude", "agenda", "timeline", "rachoje"].map((k) => [k, g((r) => r.navegacao[k] && r.navegacao[k].ms)])) },
  sobreposicaoPaginaServiceWorker: runs[0].frio.sobreposicao, scriptsCargaFria: runs[0].frio.scripts, scriptsPorTela: Object.fromEntries(Object.entries(runs[0].navegacao).map(([k, v]) => [k, v.scripts])), outrosHosts: runs[0].frio.outrosHosts, estabilidade: runs.map((r) => r.estabilidade) };
fs.writeFileSync(`${SAIDA}/laboratorio-${PERFIL}-cpu${CPU}.json`, JSON.stringify({ resumo, execucoes: runs }, null, 1));
const m = resumo.medianas;
console.log(`\n${resumo.tipo} · versão ${resumo.versao} · perfil ${PERFIL} · CPU ${CPU}x · ${runs.length} execuções (medianas)`);
console.log(`  carga fria: FCP ${m.fcpMs} ms · LCP ${m.lcpMs} ms · app logado ${m.logadoMs} ms · RAC Hoje pronto ${m.hojeProntoMs} ms · load ${m.loadMs} ms · bloqueio (TBT) ${m.tbtMs} ms · CLS ${m.cls}`);
console.log(`  carga fria, PÁGINA: ${m.reqFrio} requisições, ${kb(m.bytesFrio)} (gzip simulado) · até o Hoje ficar pronto: ${m.reqAteHoje} req, ${kb(m.bytesAteHoje)} · ${m.scriptsDoSiteFrio} scripts do site`);
console.log(`  carga fria, SERVICE WORKER (pré-carregamento em segundo plano): ${m.reqSwFrio} requisições, ${kb(m.bytesSwFrio)}`);
console.log(`  carga quente: Hoje pronto ${m.hojeProntoQuenteMs} ms · ${m.reqQuente} requisições, ${kb(m.bytesQuente)}`);
console.log(`  rolagem 3 s: p95 de quadro ${m.rolagemP95ms} ms · ${m.rolagemPctLentos}% de quadros lentos · navegação (ms): ${Object.entries(m.navegacaoMs).map(([k, v]) => k + " " + v).join(" · ")}`);
