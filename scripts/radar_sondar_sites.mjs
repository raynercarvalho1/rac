// Radar de Preços · Entrega 1: TESTE TÉCNICO das lojas (decisão do dono no Grill Me de 14/12/2026; docs/radar-fontes.md, "Teste técnico das lojas").
// Pergunta só uma coisa por loja: dá para ler preço de produto de forma pública e permitida, sem login, sem CAPTCHA e sem contornar nada?
// Regras (não negociáveis): lê o robots.txt primeiro e obedece; identifica-se no User-Agent; um pedido por vez, 5 s entre pedidos; uma tentativa
// por endereço (sem repetir, sem trocar de identidade, sem proxy); 401/403/429, desafio anti-robô ou login = "sem fonte" e PARA naquela loja.
// Não grava nada, não guarda cookie, não envia dado pessoal. Roda no GitHub Actions (workflow radar-sondar-sites.yml), porque a nuvem do agente não
// alcança essas lojas. Saída: tabela em Markdown (stdout e, no Actions, o resumo do job) + JSON numa linha "RESULTADO_JSON".
import fs from "node:fs";

const UA = "RAC-Radar/1.0 (uso pessoal; teste tecnico de leitura publica de precos; +https://github.com/raynercarvalho1/rac)";
const PAUSA_MS = 5000, LIMITE_MS = 15000, TERMO = "cafe";
/* candidatos de endereço por loja (o primeiro que responder é o usado); domínios das lojas online oficiais conhecidas */
export const LOJAS = [
  { chave: "confianca", nome: "Confiança Supermercados", hosts: ["www.confianca.com.br"], investigar: true },   // o dono confirmou em 15/12/2026: a loja online é o próprio confianca.com.br
  { chave: "chicarolli", nome: "Chicarolli", hosts: ["www.chicarolli.com.br", "chicarolli.com.br"] },
  { chave: "paodeacucar", nome: "Pão de Açúcar", hosts: ["www.paodeacucar.com"] },
  { chave: "samsclub", nome: "Sam's Club", hosts: ["www.samsclub.com.br"] },
  { chave: "carrefour", nome: "Carrefour (Mercado)", hosts: ["mercado.carrefour.com.br"] },
  { chave: "atacadao", nome: "Atacadão", hosts: ["www.atacadao.com.br"] },
  { chave: "assai", nome: "Assaí Atacadista", hosts: ["www.assai.com.br"] }];

/* robots.txt: grupos do nosso agente ("RAC-Radar") ou, se não houver, do "*"; a regra mais longa que casa decide (Allow vence empate) */
export function robotsRegras(txt) {
  const grupos = []; let atual = null, ultimoFoiUA = false;
  for (const bruta of String(txt || "").split(/\r?\n/)) {
    const linha = bruta.replace(/#.*$/, "").trim(); if (!linha) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(linha); if (!m) continue;
    const campo = m[1].toLowerCase(), valor = m[2].trim();
    if (campo === "user-agent") { if (!ultimoFoiUA || !atual) { atual = { agentes: [], regras: [] }; grupos.push(atual); } atual.agentes.push(valor.toLowerCase()); ultimoFoiUA = true; continue; }
    ultimoFoiUA = false; if (!atual) continue;
    if (campo === "allow" || campo === "disallow") atual.regras.push({ permite: campo === "allow", caminho: valor });
  }
  const nosso = grupos.filter((g) => g.agentes.some((a) => a !== "*" && "rac-radar".startsWith(a.split("/")[0])));
  const usados = nosso.length ? nosso : grupos.filter((g) => g.agentes.includes("*"));
  return usados.flatMap((g) => g.regras);
}
export function robotsPermite(regras, caminho) {
  let melhor = null;
  for (const r of regras || []) {
    if (r.caminho === "") continue;   // "Disallow:" vazio não proíbe nada
    const re = new RegExp("^" + r.caminho.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    if (re.test(caminho) && (!melhor || r.caminho.length > melhor.caminho.length || (r.caminho.length === melhor.caminho.length && r.permite))) melhor = r;
  }
  return !melhor || melhor.permite;
}
/* sinais de bloqueio ou desafio na resposta: não tenta passar, só registra */
export function bloqueio(status, corpo, cab) {
  if (status === 401 || status === 403 || status === 429) return "HTTP " + status;
  const t = String(corpo || "").slice(0, 20000).toLowerCase(), srv = String((cab && cab.server) || "").toLowerCase();
  if (/captcha|cf-chl|challenge-platform|just a moment|attention required|px-captcha|perimeterx|distil|incapsula|datadome/.test(t)) return "desafio anti-robô";
  if (status === 503 && /cloudflare|akamai/.test(srv)) return "desafio anti-robô (503)";
  return null;
}
/* plataforma e preço públicos: VTEX (API pública de catálogo), JSON-LD de produto ou nada */
export function plataforma(corpo, cab) {
  const t = String(corpo || ""), c = JSON.stringify(cab || {}).toLowerCase();
  if (/vtex/i.test(t) || /vtex/.test(c)) return "vtex";
  if (/__NEXT_DATA__/.test(t)) return "next";
  if (/Shopify/.test(t)) return "shopify";
  return "desconhecida";
}
export function precosVtex(json) {
  const l = Array.isArray(json) ? json : [];
  return l.map((p) => { const it = (p.items || [])[0] || {}, of = ((it.sellers || [])[0] || {}).commertialOffer || {};
    return { nome: String(p.productName || "").slice(0, 80), preco: typeof of.Price === "number" ? of.Price : null, ean: it.ean || null, disponivel: of.AvailableQuantity > 0 }; })
    .filter((x) => x.nome);
}
export function jsonLdProdutos(corpo) {
  const out = [];
  for (const m of String(corpo || "").matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1]); for (const x of [].concat(j["@graph"] || j)) if (x && /Product/.test(x["@type"])) out.push({ nome: String(x.name || "").slice(0, 80), preco: x.offers && (x.offers.price || x.offers.lowPrice) || null }); } catch (_) { /* JSON-LD inválido: ignora */ }
  }
  return out;
}

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
let ultimo = 0;
async function pedir(url, aceitar = "text/html") {
  const espera = ultimo + PAUSA_MS - Date.now(); if (espera > 0) await dormir(espera);
  ultimo = Date.now();
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), LIMITE_MS);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: aceitar, "Accept-Language": "pt-BR" }, redirect: "follow", signal: ctl.signal });
    const corpo = await r.text(); const cab = Object.fromEntries(r.headers.entries());
    return { status: r.status, corpo, cab, final: r.url };
  } catch (e) { return { status: 0, erro: String(e && (e.cause && e.cause.code || e.name) || e).slice(0, 60) }; } finally { clearTimeout(t); }
}

export async function sondar(loja) {
  const r = { loja: loja.nome, chave: loja.chave, host: null, robots: "—", plataforma: "—", leitura: "—", amostra: null, ean: false, situacao: "sem fonte", motivo: "" };
  for (const host of loja.hosts) {
    const rb = await pedir("https://" + host + "/robots.txt", "text/plain");
    if (!rb.status) { r.motivo = "não respondeu (" + rb.erro + ")"; continue; }
    r.host = host;
    const b0 = bloqueio(rb.status, rb.corpo, rb.cab); if (b0) { r.robots = "bloqueado"; r.motivo = "robots.txt: " + b0; return r; }
    const regras = rb.status === 200 ? robotsRegras(rb.corpo) : [];
    r.robots = rb.status === 200 ? (robotsPermite(regras, "/") ? "permite a página inicial" : "proíbe a página inicial") : "sem robots.txt (HTTP " + rb.status + ")";
    if (!robotsPermite(regras, "/")) { r.motivo = "o robots.txt proíbe a leitura"; return r; }
    const home = await pedir("https://" + host + "/");
    const b1 = bloqueio(home.status, home.corpo, home.cab); if (b1) { r.motivo = "página inicial: " + b1; return r; }
    if (home.status !== 200) { r.motivo = "página inicial: HTTP " + (home.status || home.erro); return r; }
    if (/\/(login|entrar|signin)/i.test(new URL(home.final).pathname)) { r.motivo = "pede login"; return r; }
    r.plataforma = plataforma(home.corpo, home.cab);
    if (r.plataforma === "vtex") {
      const caminho = "/api/catalog_system/pub/products/search/?ft=" + TERMO + "&_from=0&_to=4";
      if (!robotsPermite(regras, caminho)) { r.leitura = "API pública proibida no robots.txt"; r.motivo = "o robots.txt proíbe a API de catálogo"; return r; }
      const api = await pedir("https://" + host + caminho, "application/json");
      const b2 = bloqueio(api.status, api.corpo, api.cab); if (b2) { r.leitura = "API: " + b2; r.motivo = "API de catálogo: " + b2; return r; }
      let j = null; try { j = JSON.parse(api.corpo); } catch (_) { /* não é JSON */ }
      const ps = precosVtex(j);
      r.leitura = "API de catálogo: HTTP " + api.status + ", " + ps.length + " produto(s)";
      r.ean = ps.some((p) => p.ean);
      if (ps.some((p) => p.preco != null)) { r.amostra = ps.find((p) => p.preco != null); r.situacao = "lê preço"; r.motivo = "API pública de catálogo, sem login" + (r.ean ? ", com EAN" : ""); }
      else r.motivo = ps.length ? "a API não traz preço sem escolher loja/CEP" : "a API não devolveu produtos";
      return r;
    }
    const ld = jsonLdProdutos(home.corpo);
    r.leitura = ld.length ? "JSON-LD com " + ld.length + " produto(s) na página inicial" : "sem dado estruturado de produto na página inicial";
    r.motivo = "plataforma " + r.plataforma + ": precisa de estudo da busca (Entrega 2), sem contornar nada";
    if (ld.some((p) => p.preco)) { r.amostra = ld.find((p) => p.preco); r.situacao = "a estudar"; }
    return r;
  }
  return r;
}

/* ---------- investigação de uma loja (só leitura pública; o mesmo ritmo e as mesmas paradas): de que é feito o site, o sitemap,
   uma página de produto e se o preço depende de escolher a loja. Nunca envia CEP nem dado do dono (o log do Actions é público). ---------- */
const MARCAS = [["vtex", /vtex/i], ["vipcommerce", /vipcommerce/i], ["instabuy", /instabuy/i], ["magento", /magento|mage\/cookies/i], ["woocommerce", /woocommerce/i],
  ["shopify", /cdn\.shopify|Shopify\./], ["nuxt", /__NUXT__|_nuxt\//], ["next", /__NEXT_DATA__|\/_next\//], ["angular", /ng-version|ng-app/], ["react", /data-reactroot|react-dom/],
  ["wordpress", /wp-content|wp-json/], ["mercadapp", /mercadapp/i], ["scanntech", /scanntech/i], ["linx", /linx/i], ["oracle-commerce", /atg|occ-/i]];
export function sinais(html) {
  const t = String(html || ""), marcas = MARCAS.filter((m) => m[1].test(t)).map((m) => m[0]);
  const gerador = (/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i.exec(t) || [])[1] || null;
  const hosts = [...new Set([...t.matchAll(/<script[^>]+src=["'](?:https?:)?\/\/([^/"']+)/gi)].map((m) => m[1].toLowerCase()))].slice(0, 15);
  const apis = [...new Set([...t.matchAll(/["'](https?:\/\/[^"'\s]*\/api[^"'\s]*)["']/gi)].map((m) => m[1].replace(/[?#].*$/, "")))].slice(0, 10);
  const escolheLoja = /escolha (a|sua) loja|selecione (a|sua) loja|informe (o|seu) cep|digite (o|seu) cep|consultar cep/i.test(t);
  return { marcas, gerador, hosts, apis, escolheLoja, tamanho: t.length, scripts: (t.match(/<script/gi) || []).length };
}
export function sitemapsDe(robotsTxt) { return [...String(robotsTxt || "").matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]).slice(0, 5); }
export function urlsDoSitemap(xml) { return [...String(xml || "").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]); }
export function pareceProduto(u) { return /\/(produto|produtos|product|p)\/|\/p$|\/p\?|-p-\d|\/item\//i.test(u); }
/* links de produto citados no HTML (relativos ou do mesmo host) */
export function linksDeProduto(html, host) {
  const out = [];
  for (const m of String(html || "").matchAll(/href=["']([^"'#\s]+)["']/gi)) {
    let u = m[1]; if (u.startsWith("//")) u = "https:" + u; else if (u.startsWith("/")) u = "https://" + host + u;
    try { const x = new URL(u); if (x.host === host && pareceProduto(x.pathname)) out.push(x.origin + x.pathname); } catch (_) { /* link inválido */ }
  }
  /* páginas montadas no navegador (Oracle Commerce): o caminho aparece dentro de JSON, às vezes com a barra escapada (\/product\/…) */
  for (const m of String(html || "").matchAll(/["']((?:\\?\/)[^"'\s<>]{0,160}?\\?\/product\\?\/[A-Za-z0-9_-]{1,40})["']/g)) {
    try { const x = new URL(m[1].replace(/\\\//g, "/"), "https://" + host); if (x.host === host) out.push(x.origin + x.pathname); } catch (_) { /* inválido */ }
  }
  return [...new Set(out)];
}
/* Oracle Commerce Cloud: o código do produto é o último pedaço do caminho /…/product/<id> */
export function idProdutoOcc(u) { const m = /\/product\/([A-Za-z0-9_-]{1,40})\/?$/.exec(String(u || "")); return m ? m[1] : null; }
export function precoNaPagina(html) {
  const ld = jsonLdProdutos(html).find((p) => p.preco);
  if (ld) return { origem: "JSON-LD", nome: ld.nome, preco: ld.preco };
  const og = /<meta[^>]+property=["'](?:product:price:amount|og:price:amount)["'][^>]+content=["']([\d.,]+)/i.exec(String(html || ""));
  return og ? { origem: "meta de preço", nome: null, preco: og[1] } : null;
}

export async function investigar(loja) {
  const host = loja.hosts[0], linhas = [`#### Investigação · ${loja.nome} (${host})`];
  const rb = await pedir("https://" + host + "/robots.txt", "text/plain");
  if (!rb.status) { linhas.push("- não respondeu: " + rb.erro); return linhas.join("\n"); }
  const b0 = bloqueio(rb.status, rb.corpo, rb.cab); if (b0) { linhas.push("- robots.txt: " + b0 + " (parei)"); return linhas.join("\n"); }
  const regras = rb.status === 200 ? robotsRegras(rb.corpo) : [];
  linhas.push(`- robots.txt: HTTP ${rb.status}; regras para nós: ${regras.length ? regras.map((r) => (r.permite ? "Allow " : "Disallow ") + r.caminho).slice(0, 25).join(" · ") : "nenhuma"}`);
  const maps = rb.status === 200 ? sitemapsDe(rb.corpo) : [];
  linhas.push("- sitemaps declarados: " + (maps.length ? maps.join(" · ") : "nenhum"));
  const home = await pedir("https://" + host + "/");
  const b1 = bloqueio(home.status, home.corpo, home.cab); if (b1) { linhas.push("- página inicial: " + b1 + " (parei)"); return linhas.join("\n"); }
  const si = sinais(home.corpo);
  linhas.push(`- página inicial: HTTP ${home.status}, ${si.tamanho} caracteres, ${si.scripts} scripts; servidor: ${home.cab && home.cab.server || "—"}; x-powered-by: ${home.cab && home.cab["x-powered-by"] || "—"}`);
  linhas.push(`- sinais de plataforma: ${si.marcas.join(", ") || "nenhum conhecido"}; generator: ${si.gerador || "—"}; pede loja/CEP na página: ${si.escolheLoja ? "sim" : "não"}`);
  linhas.push("- hosts dos scripts: " + (si.hosts.join(" · ") || "—"));
  linhas.push("- endereços de API citados no HTML: " + (si.apis.join(" · ") || "nenhum"));
  /* sitemap: o primeiro permitido; se for índice, abre o primeiro sitemap de produtos */
  let urls = [];
  for (const m of maps) {
    let caminho; try { caminho = new URL(m).pathname; } catch (_) { continue; }
    if (!robotsPermite(regras, caminho)) { linhas.push("- sitemap proibido no robots.txt: " + m); continue; }
    const sm = await pedir(m, "application/xml"); if (bloqueio(sm.status, sm.corpo, sm.cab) || sm.status !== 200) { linhas.push(`- sitemap ${m}: HTTP ${sm.status || sm.erro}`); continue; }
    urls = urlsDoSitemap(sm.corpo);
    linhas.push(`- sitemap ${m}: ${urls.length} endereço(s); exemplos: ${urls.slice(0, 4).join(" · ")}`);
    const filho = urls.find((u) => /\.xml/i.test(u) && /produt|product/i.test(u)) || (urls.every((u) => /\.xml/i.test(u)) ? urls[0] : null);
    if (filho) { const f = await pedir(filho, "application/xml"); if (f.status === 200 && !bloqueio(f.status, f.corpo, f.cab)) { urls = urlsDoSitemap(f.corpo); linhas.push(`- sitemap filho ${filho}: ${urls.length} endereço(s); exemplos: ${urls.slice(0, 4).join(" · ")}`); } }
    break;
  }
  const daHome = linksDeProduto(home.corpo, host);
  linhas.push(`- links de produto na página inicial: ${daHome.length}; exemplos: ${daHome.slice(0, 3).join(" · ") || "—"}`);
  let prod = urls.find(pareceProduto) || daHome[0];
  if (!prod && si.marcas.includes("oracle-commerce")) {
    /* lista pública do catálogo (não é a busca proibida no robots.txt): só 3 produtos, campos de nome, preço e código */
    const caminho = "/ccstore/v1/products?limit=3&offset=0";
    if (!robotsPermite(regras, "/ccstore/v1/products")) linhas.push("- lista do catálogo (Oracle Commerce) proibida no robots.txt");
    else {
      const ls = await pedir("https://" + host + caminho, "application/json");
      const b = bloqueio(ls.status, ls.corpo, ls.cab);
      let j = null; try { j = JSON.parse(ls.corpo); } catch (_) { /* não é JSON */ }
      const itens = j && Array.isArray(j.items) ? j.items : [];
      linhas.push(`- lista do catálogo ${caminho}: ${b || "HTTP " + ls.status}; produtos: ${itens.length}${j && j.totalResults != null ? " de " + j.totalResults : ""}; exemplos: ${itens.map((x) => String(x.displayName || x.id).slice(0, 40) + " = " + (x.salePrice ?? x.listPrice ?? "—")).join(" · ") || "—"}`);
      if (itens[0]) { const k = Object.keys(itens[0]).filter((c) => /price|ean|gtin|barcode|route|repositoryId|^id$/i.test(c)).slice(0, 15); linhas.push("- campos do produto na lista: " + (k.join(", ") || "—")); if (itens[0].route) prod = "https://" + host + itens[0].route; else if (itens[0].id) prod = "https://" + host + "/product/" + itens[0].id; }
    }
  }
  if (!prod) { linhas.push("- nenhuma página de produto achada no sitemap"); return linhas.join("\n"); }
  let cp; try { cp = new URL(prod).pathname; } catch (_) { cp = "/"; }
  if (!robotsPermite(regras, cp)) { linhas.push("- página de produto proibida no robots.txt: " + prod); return linhas.join("\n"); }
  const pg = await pedir(prod);
  const b2 = bloqueio(pg.status, pg.corpo, pg.cab); if (b2) { linhas.push("- página de produto: " + b2 + " (parei)"); return linhas.join("\n"); }
  const pr = precoNaPagina(pg.corpo), sp = sinais(pg.corpo);
  linhas.push(`- página de produto ${prod}: HTTP ${pg.status}; preço público: ${pr ? pr.origem + " = " + pr.preco + (pr.nome ? " (" + pr.nome + ")" : "") : "não achado no HTML"}; pede loja/CEP: ${sp.escolheLoja ? "sim" : "não"}; APIs citadas: ${sp.apis.join(" · ") || "nenhuma"}`);
  const id = idProdutoOcc(prod);
  if (id && si.marcas.includes("oracle-commerce")) {
    const caminho = "/ccstore/v1/products/" + encodeURIComponent(id);
    if (!robotsPermite(regras, caminho)) { linhas.push("- API de produto (Oracle Commerce) proibida no robots.txt"); return linhas.join("\n"); }
    const api = await pedir("https://" + host + caminho, "application/json");
    const b3 = bloqueio(api.status, api.corpo, api.cab); if (b3) { linhas.push("- API de produto: " + b3 + " (parei)"); return linhas.join("\n"); }
    let j = null; try { j = JSON.parse(api.corpo); } catch (_) { /* não é JSON */ }
    const sku = j && Array.isArray(j.childSKUs) ? j.childSKUs[0] || {} : {};
    const precoApi = j ? (j.salePrice ?? j.listPrice ?? sku.salePrice ?? sku.listPrice ?? null) : null;
    const ean = j ? (sku.ean || sku.EAN || sku.upc || j.ean || null) : null;
    const chavesPreco = j ? Object.keys(j).filter((k) => /price|preco/i.test(k)).slice(0, 12) : [];
    linhas.push(`- API de produto ${caminho}: HTTP ${api.status}; nome: ${j && j.displayName ? String(j.displayName).slice(0, 60) : "—"}; preço: ${precoApi ?? "—"}; EAN: ${ean ? "sim" : "não"}; campos de preço: ${chavesPreco.join(", ") || "—"}; listas de preço por loja: ${j && (j.listPrices || j.salePrices) ? Object.keys(j.listPrices || j.salePrices).slice(0, 6).join(", ") : "—"}`);
  }
  return linhas.join("\n");
}

export function tabela(res) {
  const l = ["| Loja | Endereço | robots.txt | Plataforma | Leitura | EAN | Situação | Motivo |", "|---|---|---|---|---|---|---|---|"];
  for (const r of res) l.push(`| ${r.loja} | ${r.host || "—"} | ${r.robots} | ${r.plataforma} | ${r.leitura} | ${r.ean ? "sim" : "não"} | **${r.situacao}** | ${r.motivo}${r.amostra ? ` (ex.: ${r.amostra.nome} = R$ ${Number(r.amostra.preco).toFixed(2).replace(".", ",")})` : ""} |`);
  return l.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = []; for (const loja of LOJAS) { res.push(await sondar(loja)); }
  let md = `### Radar de Preços · teste técnico das lojas (${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC)\n\n` + tabela(res) + "\n";
  for (const loja of LOJAS.filter((l) => l.investigar)) md += "\n" + (await investigar(loja)) + "\n";
  console.log(md); console.log("RESULTADO_JSON " + JSON.stringify(res));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}
