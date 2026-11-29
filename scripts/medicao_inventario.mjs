// Medição de desempenho (docs/medicao-desempenho.md) · inventário ESTÁTICO do site: CALCULADO a partir dos arquivos do repositório, sem navegador, sem rede e sem alterar nada.
// Uso: node scripts/medicao_inventario.mjs [saida.json]
// Mostra o que o navegador é obrigado a baixar na primeira visita (HTML, CSS e scripts de index.html), o que o service worker pré-carrega (SHELL), o peso de cada arquivo (bruto e gzip estimado)
// e os hosts externos citados no código. O gzip aqui é ESTIMADO (zlib nível 9); o que o GitHub Pages realmente envia só se mede na rede.
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const ler = (a) => fs.readFileSync(path.join(raiz, a));
const tam = (a) => { try { const b = ler(a); return { arquivo: a, bruto: b.length, gzip: zlib.gzipSync(b, { level: 9 }).length }; } catch (_) { return { arquivo: a, bruto: 0, gzip: 0, ausente: true }; } };
const html = ler("index.html").toString("utf8"), sw = ler("sw.js").toString("utf8");

const iniciais = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="((?!https?:|data:|#)[^"?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((a) => /\.(js|css)$/.test(a));
const shell = (/const SHELL = \[([^\]]*)\]/.exec(sw) || [, ""])[1].match(/"\.\/([^"]*)"/g) || [];
const pre = shell.map((x) => x.replace(/"\.\/|"/g, "")).filter((x) => x && !/\/$/.test(x));
const todosJs = ["nucleo.js", "mercado.js", "sw.js", ...fs.readdirSync(path.join(raiz, "js")).filter((f) => f.endsWith(".js")).map((f) => "js/" + f)];
const hosts = new Set(); for (const a of ["index.html", ...todosJs]) for (const m of ler(a).toString("utf8").matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) if (!/^(www\.w3\.org|example\.com|raynercarvalho)/.test(m[1])) hosts.add(m[1].toLowerCase());
const fontes = [...html.matchAll(/family=([A-Za-z+]+)/g)].map((m) => m[1].replace(/\+/g, " "));
const soma = (l) => l.reduce((a, x) => ({ bruto: a.bruto + x.bruto, gzip: a.gzip + x.gzip }), { bruto: 0, gzip: 0 });

// o que a DECLARAÇÃO de dependências diz que cada tela carrega (js/app.js: MOD_DEPS; js/rotas.js: mods de cada rota), com o fecho transitivo: CALCULADO; o que de fato chega pela rede é medido no laboratório e no aparelho
const appJs = ler("js/app.js").toString("utf8"), deps = new Function("return " + (/var MOD_DEPS=(\{[\s\S]*?\});\n/.exec(appJs) || [, "{}"])[1])();
const rotasJs = ler("js/rotas.js").toString("utf8"), rotaMods = Object.fromEntries([...rotasJs.matchAll(/\{id:"([a-z0-9-]+)"[^\n]*?[,{]mods:\[([^\]]*)\]/g)].map((m) => [m[1], (m[2].match(/"([^"]+)"/g) || []).map((x) => x.replace(/"/g, ""))]));
const fecho = (mods) => { const vistos = new Set(); const vai = (m) => { if (vistos.has(m)) return; vistos.add(m); (deps[m] || []).forEach(vai); }; mods.forEach(vai); return [...vistos]; };
const porTela = Object.fromEntries(["rachoje", "workspace", "mercado", "saude", "agenda", "timeline", "caixa", "sinais"].filter((r) => rotaMods[r]).map((r) => { const m = fecho(rotaMods[r]), t = m.map((x) => tam("js/" + x + ".js")); return [r, { modulosDeclarados: rotaMods[r], fecho: m, total: soma(t) }]; }));
const iniciaisT = [...new Set(["index.html", ...iniciais])].map(tam), preT = [...new Set(pre)].map(tam), jsT = todosJs.map(tam).sort((a, b) => b.gzip - a.gzip);
const r = { aviso: "CALCULADO a partir dos arquivos (gzip estimado com zlib nível 9); não é medição de rede.", versao: (/VERSAO = "([^"]+)"/.exec(sw) || [])[1],
  primeiraVisita: { arquivos: iniciaisT, total: soma(iniciaisT) }, preCarregadoPeloServiceWorker: { arquivos: preT.length, total: soma(preT), maioresArquivos: preT.sort((a, b) => b.gzip - a.gzip).slice(0, 8) },
  telasPelaDeclaracao: porTela, todosOsScripts: { arquivos: jsT.length, total: soma(jsT), maiores: jsT.slice(0, 12) }, hostsExternosCitadosNoCodigo: [...hosts].sort(), familiasDeFonteNoIndex: fontes };
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(r, null, 1));
const kb = (n) => (n / 1024).toFixed(0) + " KB";
console.log(`versão ${r.versao} · CALCULADO (gzip estimado)`);
console.log(`primeira visita (index.html + CSS + scripts do index): ${iniciaisT.length} arquivos · ${kb(r.primeiraVisita.total.bruto)} bruto · ${kb(r.primeiraVisita.total.gzip)} gzip`);
for (const x of iniciaisT) console.log(`  ${x.arquivo}: ${kb(x.bruto)} · ${kb(x.gzip)} gzip`);
console.log(`pré-carregado pelo service worker (SHELL): ${preT.length} arquivos · ${kb(r.preCarregadoPeloServiceWorker.total.bruto)} bruto · ${kb(r.preCarregadoPeloServiceWorker.total.gzip)} gzip`);
for (const [t, v] of Object.entries(porTela)) console.log(`  tela ${t}: declara ${v.modulosDeclarados.join(", ")}; fecho de dependências: ${v.fecho.length} módulos · ${kb(v.total.gzip)} gzip (${v.fecho.join(", ")})`);
console.log(`todos os scripts: ${jsT.length} · ${kb(r.todosOsScripts.total.gzip)} gzip; maiores: ${jsT.slice(0, 6).map((x) => x.arquivo + " " + kb(x.gzip)).join(", ")}`);
console.log(`hosts externos citados no código (${hosts.size}): ${[...hosts].sort().join(", ")}`);
console.log(`famílias de fonte no index.html: ${[...new Set(fontes)].join(", ") || "(nenhuma)"}`);
