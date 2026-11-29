// Medição de desempenho (docs/medicao-desempenho.md) · resumo de um arquivo HAR SEM dados pessoais.
// Uso: node scripts/medicao_har_resumo.mjs <arquivo.har> [saida.json]
// Lê um HAR (do Safari Web Inspector no iPhone, ou do laboratório) e imprime só números agregados: requisições, bytes transferidos, tipos, hosts, módulos do site e a linha do tempo.
// NÃO guarda cabeçalhos, cookies, corpos de resposta, parâmetros de URL nem o valor de nenhum token: o HAR de uma sessão logada tem dados pessoais e NUNCA vai para o repositório; só este resumo.
import fs from "node:fs";

const NOME_MODULO = /^\/(?:js\/)?([a-z0-9_.-]+)\.js$/i;
const tipoDe = (e) => {
  const m = (e.response.content && e.response.content.mimeType || "").toLowerCase(), u = e.request.url.split("?")[0];
  if (/javascript|ecmascript/.test(m) || /\.m?js$/.test(u)) return "script"; if (/css/.test(m) || /\.css$/.test(u)) return "estilo"; if (/font|woff|ttf|otf/.test(m) || /\.(woff2?|ttf|otf)$/.test(u)) return "fonte";
  if (/image|svg/.test(m) || /\.(png|jpe?g|webp|svg|gif|ico)$/.test(u)) return "imagem"; if (/json/.test(m)) return "dados"; if (/html/.test(m)) return "documento"; return "outro";
};

export function resumirHar(har, opc = {}) {
  const entradas = (har && har.log && har.log.entries) || [], t0 = entradas.length ? Math.min(...entradas.map((e) => Date.parse(e.startedDateTime))) : 0;
  const porTipo = {}, porHost = {}, modulos = [], lentas = [];
  let bytes = 0, bytesBrutos = 0, falhas = 0, doCache = 0, fim = 0;
  for (const e of entradas) {
    let u; try { u = new URL(e.request.url); } catch (_) { continue; }
    const transf = e.response._transferSize != null && e.response._transferSize >= 0 ? e.response._transferSize : Math.max(0, e.response.bodySize || 0);
    const bruto = Math.max(0, (e.response.content && e.response.content.size) || 0), tipo = tipoDe(e), inicio = Date.parse(e.startedDateTime) - t0, dur = Math.max(0, e.time || 0);
    const falhou = e.response.status === 0 || e.response.status >= 400, cache = e.response.status === 304 || (e.response.bodySize === 0 && e.response.status === 200 && transf === 0) || e._fromCache;
    bytes += transf; bytesBrutos += bruto; if (falhou) falhas++; if (cache) doCache++; fim = Math.max(fim, inicio + dur);
    const t = (porTipo[tipo] = porTipo[tipo] || { n: 0, bytes: 0, brutos: 0 }); t.n++; t.bytes += transf; t.brutos += bruto;
    const h = (porHost[u.host.replace(/^127\.0\.0\.1:\d+$/, "(o próprio site)")] = porHost[u.host.replace(/^127\.0\.0\.1:\d+$/, "(o próprio site)")] || { n: 0, bytes: 0, falhas: 0 }); h.n++; h.bytes += transf; if (falhou) h.falhas++;
    if (tipo === "script" && /raynercarvalho|127\.0\.0\.1|localhost/.test(u.host)) { const m = NOME_MODULO.exec(u.pathname); if (m) modulos.push({ nome: m[1], bytes: transf, brutos: bruto, inicio, dur: Math.round(dur) }); }
    if (dur > 800) lentas.push({ caminho: u.host.match(/^127|raynercarvalho/) ? u.pathname : u.host, tipo, ms: Math.round(dur), inicio });
  }
  modulos.sort((a, b) => a.inicio - b.inicio); lentas.sort((a, b) => b.ms - a.ms);
  return { requisicoes: entradas.length, bytesTransferidos: bytes, bytesDescomprimidos: bytesBrutos, falhas, doCache, duracaoTotalMs: Math.round(fim), porTipo, porHost, modulosDoSite: modulos, maisLentas: lentas.slice(0, 8), aviso: "Só agregados: sem cabeçalhos, cookies, corpos nem parâmetros de URL." };
}

if (process.argv[1] && process.argv[1].endsWith("medicao_har_resumo.mjs") && process.argv[2]) {
  const r = resumirHar(JSON.parse(fs.readFileSync(process.argv[2], "utf8")));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(r, null, 1));
  const kb = (n) => (n / 1024).toFixed(1) + " KB";
  console.log(`requisições: ${r.requisicoes} · transferido: ${kb(r.bytesTransferidos)} · descomprimido: ${kb(r.bytesDescomprimidos)} · falhas: ${r.falhas} · duração: ${r.duracaoTotalMs} ms`);
  for (const [t, v] of Object.entries(r.porTipo)) console.log(`  ${t}: ${v.n} · ${kb(v.bytes)} (${kb(v.brutos)} descomprimido)`);
  for (const [h, v] of Object.entries(r.porHost)) console.log(`  host ${h}: ${v.n} · ${kb(v.bytes)}${v.falhas ? " · " + v.falhas + " falha(s)" : ""}`);
  console.log(`  módulos do site: ${r.modulosDoSite.length} → ${r.modulosDoSite.map((m) => m.nome).join(", ")}`);
}
