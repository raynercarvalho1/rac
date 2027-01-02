// Radar de Preços, vigia de preços (docs/radar.md, "Vigia de preços"; pedido do dono em 02/01/2027): uma vez por dia lê o catálogo público do Confiança inteiro e as maiores
// promoções do Atacadão e do Sam's Club, guarda a foto no banco (radar_catalogo_gravar, 124, que anota o que mudou) e compara os produtos que a casa compra com a foto,
// sem uma consulta por produto. Só regras: sem IA e sem serviço pago. Trabalha em fatias (o cron chama a cada 6 minutos; cada chamada continua de onde a outra parou).
// Testado sem rede (tests/radar_vigia.test.mjs): banco, leitura, espera e relógio são injetados.
import { FONTES_CATALOGO, candidatosVtex, consultavel, gtinValido, melhor, palavras, prioridade, PRIORIDADES, type Candidato, type FonteCatalogo, type Item } from "./catalogo.ts";
import { observar, type BancoCatalogo, type OfertaCat } from "./consulta.ts";
import { tokensDoNome } from "./ofertas.ts";
import type { LidaJson } from "./ssrf.ts";

/* Confiança (Oracle Commerce; docs/radar-fontes.md): a loja de Sorocaba vem no cabeçalho x-ccsite. O servidor deles recusa o nosso User-Agent comprido; o curto continua dizendo quem somos.
   Categorias de topo do site: a consulta sem categoria é recusada. Nada aqui vem do usuário. */
export const HOST_CONFIANCA = "www.confianca.com.br";
export const CABECALHOS_CONFIANCA: Record<string, string> = { "x-ccsite": "ConfiancaSorocaba", "User-Agent": "RAC-Radar/1.0" };
const LISTA = "DefaultPriceListSorocaba", CLUBE = "ClubPriceListSorocaba";
export const CATEGORIAS_CONFIANCA = ["s_hortifruti", "s_acougue", "s_frios_e_embutidos", "s_matinais", "s_mercearia", "s_padaria", "s_congelados", "s_bebidas", "s_limpeza", "s_higiene_e_beleza", "s_alimentacao_saudavel",
  "s_organico", "s_emporium", "s_marcas_exclusivas", "s_utilidade_domestica", "s_pet_shop", "s_jardinagem"];
const CAMPOS = ["totalResults", ...["id", "displayName", "brand", "route", "active", "x_unitOfMeasurement", "x_ProductWeightLiteracy", "childSKUs.barcode", "childSKUs.active", "childSKUs.x_activeConfiancaSorocaba",
  "childSKUs.listPrices", "childSKUs.salePrices"].map((c) => "items." + c)].join(",");
const POR_PAGINA = 250, POR_PAGINA_VTEX = 50, PAGINAS_VTEX = 5;

/* as lojas do vigia: para os gravadores é a mesma FonteCatalogo da Entrega 2 */
export type LojaVigia = { chave: string; nome: string; host: string; tipo: "atacado" | "varejo"; modo: "completo" | "promocoes" };
export const LOJAS_VIGIA: LojaVigia[] = [{ chave: "confianca", nome: "Confiança", host: HOST_CONFIANCA, tipo: "varejo", modo: "completo" },
  ...FONTES_CATALOGO.map((f) => ({ chave: f.chave, nome: f.nome, host: f.host, tipo: f.tipo, modo: "promocoes" as const }))];
export const HOSTS_VIGIA = LOJAS_VIGIA.map((l) => l.host);

export type Linha = { codigo: string; nome: string; marca: string | null; ean: string | null; url: string; por_kg: boolean; peso_kg: number | null; preco: number; preco_normal: number | null; preco_clube: number | null; disponivel: boolean };
export type Cursor = { c?: number; o?: number };
const r2 = (x: number) => Math.round(x * 100) / 100;
const num = (v: unknown): number | null => { const n = Number(v); return v != null && v !== "" && isFinite(n) && n > 0 && n < 100000 ? n : null; };

/* ---------- leitura das páginas ---------- */
/* o que o banco recusa não chega a ele: um produto estranho perderia a página inteira. Texto sem controle, quebra de linha nem meio emoji; preço e peso ainda maiores que zero depois de arredondar */
const texto = (v: unknown, max: number) => String(v ?? "").replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max).replace(/[\uD800-\uDBFF]$/, "").trim();
export function sanear(l: Linha): Linha | null {
  const nome = texto(l.nome, 200), pos = (x: number | null, casas = 100) => { const n = x == null ? 0 : Math.round(Number(x) * casas) / casas; return n > 0 && n < 100000 ? n : null; }, preco = pos(l.preco), peso = pos(l.peso_kg, 1000);
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(l.codigo) || !nome || preco == null || !/^https:\/\/[^\s]{1,490}$/.test(l.url)) return null;
  return { ...l, nome, marca: texto(l.marca, 80) || null, ean: gtinValido(l.ean), peso_kg: peso, por_kg: l.por_kg && peso != null, preco, preco_normal: pos(l.preco_normal), preco_clube: pos(l.preco_clube) };
}
const saneadas = (ls: Linha[]) => ls.map(sanear).filter((l): l is Linha => !!l);
/* o que se paga é o preço de promoção, se houver; o do Clube vai à parte, só quando é menor. Produto de balança: o código de barras é o da própria loja ("30000" + código) e o peso vem no cadastro */
export function linhasConfianca(json: unknown): { linhas: Linha[]; total: number } {
  const d = json as { items?: unknown; totalResults?: unknown }, out: Linha[] = [];
  for (const p of (Array.isArray(d?.items) ? d.items : []) as Record<string, any>[]) {
    const s = Array.isArray(p?.childSKUs) ? p.childSKUs[0] : null, codigo = String(p?.id ?? "").trim(), nome = String(p?.displayName ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    if (!s || !/^[A-Za-z0-9_-]{1,40}$/.test(codigo) || !nome) continue;
    const normal = num(s.listPrices?.[LISTA]), promo = num(s.salePrices?.[LISTA]), preco = promo != null && (normal == null || promo < normal) ? promo : normal; if (preco == null) continue;
    const clube = num(s.salePrices?.[CLUBE]) ?? num(s.listPrices?.[CLUBE]), rota = String(p.route ?? ""); if (!/^\/[A-Za-z0-9/_%.-]{1,300}$/.test(rota) || rota.startsWith("//")) continue;
    const barras = String(s.barcode ?? "").trim(), interno = barras.startsWith("30000") && barras.slice(5).startsWith(codigo), peso = num(p.x_ProductWeightLiteracy);
    out.push({ codigo, nome, marca: p.brand ? String(p.brand).slice(0, 80) : null, ean: interno ? null : gtinValido(barras), url: "https://" + HOST_CONFIANCA + rota,
      por_kg: interno && String(p.x_unitOfMeasurement ?? "").toUpperCase() === "KG" && peso != null, peso_kg: peso, preco: r2(preco), preco_normal: normal != null && normal > preco ? r2(normal) : null,
      preco_clube: clube != null && clube < preco ? r2(clube) : null, disponivel: p.active !== false && s.active !== false && s.x_activeConfiancaSorocaba !== false });
  }
  return { linhas: out, total: Number(d?.totalResults) || 0 };
}
export function linhasVtex(json: unknown, f: FonteCatalogo): Linha[] {
  return candidatosVtex(json, f).filter((c) => c.produto_id).map((c) => ({ codigo: c.produto_id, nome: c.nome, marca: c.marca, ean: c.ean, url: c.url, por_kg: c.unidade === "kg", peso_kg: c.unidade === "kg" ? 1 : null,
    preco: c.preco, preco_normal: c.normal != null && c.normal > c.preco ? c.normal : null, preco_clube: null, disponivel: c.disponivel }));
}
/* o endereço da página do cursor; null = acabou */
export function urlPagina(l: LojaVigia, cur: Cursor): string | null {
  const o = Math.max(0, Math.trunc(Number(cur.o) || 0));
  if (l.chave === "confianca") { const cat = CATEGORIAS_CONFIANCA[Math.trunc(Number(cur.c) || 0)]; return cat ? "https://" + HOST_CONFIANCA + "/ccstore/v1/products?categoryId=" + cat + "&limit=" + POR_PAGINA + "&offset=" + o + "&fields=" + CAMPOS : null; }
  return o < PAGINAS_VTEX * POR_PAGINA_VTEX ? "https://" + l.host + "/api/catalog_system/pub/products/search?O=OrderByBestDiscountDESC&_from=" + o + "&_to=" + (o + POR_PAGINA_VTEX - 1) : null;
}
/* o que a página trouxe e o cursor da próxima. Confiança: página vazia ou fim do total → próxima categoria. VTEX: página vazia → fim */
export function lerPaginaDaLoja(l: LojaVigia, cur: Cursor, json: unknown): { linhas: Linha[]; proximo: Cursor } {
  const c = Math.trunc(Number(cur.c) || 0), o = Math.trunc(Number(cur.o) || 0);
  if (l.chave === "confianca") { const r = linhasConfianca(json), n = Array.isArray((json as any)?.items) ? (json as any).items.length : 0; return { linhas: saneadas(r.linhas), proximo: n === 0 || o + POR_PAGINA >= r.total ? { c: c + 1, o: 0 } : { c, o: o + POR_PAGINA } }; }
  const f = FONTES_CATALOGO.find((x) => x.chave === l.chave)!, n = Array.isArray(json) ? json.length : 0;
  return { linhas: saneadas(linhasVtex(json, f)), proximo: { o: n === 0 ? PAGINAS_VTEX * POR_PAGINA_VTEX : o + POR_PAGINA_VTEX } };
}

/* ---------- comparação dos produtos comprados com a foto ---------- */
/* a linha da foto como candidato da Entrega 2. Item comprado por kg compara o preço do quilo (preço ÷ peso); os demais, o preço da embalagem */
export function candidatoDaFoto(l: Linha, porKg: boolean): Candidato {
  const kg = porKg && l.por_kg && Number(l.peso_kg) > 0;
  return { produto_id: l.codigo, nome: l.nome, marca: l.marca, ean: l.ean, url: l.url, vendedor_id: null, vendedor: null, preco: kg ? r2(Number(l.preco) / Number(l.peso_kg)) : Number(l.preco), disponivel: l.disponivel, unidade: kg ? "kg" : "un", multiplicador: 1 };
}
/* índice por código, por EAN e pela 1ª palavra do nome: cada produto comprado só é conferido contra poucas linhas (o servidor tem 2 s de processamento por chamada) */
export type Indice = { porCodigo: Map<string, Linha>; porUrl: Map<string, Linha>; porEan: Map<string, Linha[]>; porPalavra: Map<string, { l: Linha; t: Set<string> }[]> };
export function indexar(linhas: Linha[]): Indice {
  const i: Indice = { porCodigo: new Map(), porUrl: new Map(), porEan: new Map(), porPalavra: new Map() };
  const por = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const x = m.get(k); if (x) x.push(v); else m.set(k, [v]); };
  for (const l of linhas) {
    i.porCodigo.set(l.codigo, l); i.porUrl.set(l.url, l); const g = gtinValido(l.ean); if (g) por(i.porEan, g, l);
    const t = tokensDoNome(l.nome + " " + (l.marca ?? ""), null); if (t.length) por(i.porPalavra, t[0], { l, t: new Set(t) });
  }
  return i;
}
export function candidatosDoItem(it: Item, ix: Indice): Candidato[] {
  const g = gtinValido(it.gtin), porEan = g ? ix.porEan.get(g) ?? [] : [];
  if (porEan.length) return porEan.map((l) => candidatoDaFoto(l, !!it.venda_por_kg));
  const tk = palavras(it.nome), out: Linha[] = [];
  for (const w of new Set(tk)) for (const x of ix.porPalavra.get(w) ?? []) if (x.t.has(tk[0]) && tk.filter((y) => x.t.has(y)).length / tk.length >= 0.6) out.push(x.l);
  return out.map((l) => candidatoDaFoto(l, !!it.venda_por_kg));
}

/* ---------- a fatia ---------- */
export type Varredura = { loja: string; dia: string; cursor: Cursor; paginas: number; linhas: number; mudancas: number; falhas: number; parada: string | null; iniciada_em: string; terminada_em: string | null; comparada_em: string | null };
export type BancoVigia = BancoCatalogo & {
  varredura(uid: string, loja: string, dia: string): Promise<Varredura | null>;
  salvarVarredura(uid: string, v: Varredura): Promise<void>;
  gravarPagina(uid: string, loja: string, linhas: Linha[]): Promise<{ linhas: number; mudancas: number }>;
  foto(uid: string, loja: string, desde: string): Promise<Linha[]>;
  eanDasNotas(uid: string): Promise<number>;
  limpar(uid: string): Promise<void>;
};
export type CtxVigia = {
  banco: BancoVigia; agora: () => number; dia: string;
  lerJson: (url: string, dominios: string[], robots: Map<string, string | null>, cabecalhos?: Record<string, string>) => Promise<LidaJson>;
  esperar?: (ms: number) => Promise<void>; orcamentoMs?: number; pausaMs?: number;
};
const PARAR = new Set(["recusada", "robots_nao", "robots_indisponivel", "url_barrada", "ip_privado"]);
const MAX_FALHAS = 4;
const anotar = (onde: string, loja: string, e: unknown) => { const erro = String((e as Error)?.message ?? e).slice(0, 160); console.error(JSON.stringify({ radar: onde, loja, erro })); return erro; };

/* uma chamada faz UMA coisa: lê páginas de uma loja até o tempo acabar, ou compara uma loja já lida. Loja que recusou para por hoje (nada é contornado);
   falha passageira tenta de novo na próxima chamada, até 4 no dia. O que já foi lido vale */
export async function varredura(uid: string, c: CtxVigia) {
  const b = c.banco, t0 = c.agora(), limite = c.orcamentoMs ?? 90_000, esperar = c.esperar ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms))), iso = () => new Date(c.agora()).toISOString();
  for (const loja of LOJAS_VIGIA) {
    const v: Varredura = (await b.varredura(uid, loja.chave, c.dia)) ?? { loja: loja.chave, dia: c.dia, cursor: {}, paginas: 0, linhas: 0, mudancas: 0, falhas: 0, parada: null, iniciada_em: iso(), terminada_em: null, comparada_em: null };
    if (v.comparada_em) continue;
    if (v.terminada_em) {
      let r: { completo: boolean; erro?: string } = { completo: true };
      if (v.linhas) try { r = await compararComprados(uid, loja, v.iniciada_em, c, t0 + limite); }
        catch (e) { r = { completo: ++v.falhas >= 2 * MAX_FALHAS, erro: anotar("vigia_comparar", loja.chave, e) }; await b.salvarVarredura(uid, v); }   // tenta de novo na próxima chamada; insistiu, segue para a outra loja
      if (r.completo) { v.comparada_em = iso(); await b.salvarVarredura(uid, v); }
      return { etapa: "comparar", loja: loja.chave, ...r };
    }
    if (loja.chave === "confianca" && !v.paginas && !v.falhas) for (const arrumar of [b.limpar, b.eanDasNotas]) try { await arrumar(uid); } catch (e) { anotar("vigia_arrumar", loja.chave, e); }   // uma vez por dia, antes da 1ª página; falhar aqui não impede a leitura
    const robots = new Map<string, string | null>(), antes = v.paginas;
    for (;;) {
      const url = urlPagina(loja, v.cursor); if (!url) { v.terminada_em = iso(); break; }
      if (c.agora() - t0 > limite) break;
      const r = await c.lerJson(url, [loja.host], robots, loja.chave === "confianca" ? CABECALHOS_CONFIANCA : undefined);
      if (!r.ok) { v.falhas++; if (PARAR.has(r.codigo) || v.falhas >= MAX_FALHAS) { v.parada = r.codigo.slice(0, 40); v.terminada_em = iso(); } break; }
      const p = lerPaginaDaLoja(loja, v.cursor, r.json);
      if (p.linhas.length) try { const g = await b.gravarPagina(uid, loja.chave, p.linhas); v.linhas += g.linhas; v.mudancas += g.mudancas; }
      catch (e) {   // o banco recusou: conta como falha e fica anotado, para nunca repetir a mesma página sem fim e deixar as outras lojas sem leitura
        anotar("vigia_gravar", loja.chave, e);
        v.falhas++; if (v.falhas >= MAX_FALHAS) { v.parada = "gravar"; v.terminada_em = iso(); } break;
      }
      v.cursor = p.proximo; v.paginas++;
      await b.salvarVarredura(uid, v);
      await esperar(c.pausaMs ?? 1000);
    }
    /* página que responde 200 sem nenhum produto reconhecido: a fonte mudou de formato; avisar em vez de dizer que leu */
    if (v.terminada_em && !v.parada && !v.linhas) v.parada = "formato_mudou";
    await b.salvarVarredura(uid, v);
    return { etapa: "ler", loja: loja.chave, paginas: v.paginas - antes, linhas: v.linhas, mudancas: v.mudancas, falhas: v.falhas, parada: v.parada, terminou: !!v.terminada_em };
  }
  return { etapa: "nada", motivo: "tudo lido e comparado hoje" };
}

/* compara os produtos da casa com a foto de hoje: a oferta já ligada ao produto é seguida pelo código da loja; sem oferta viva na loja, procura a melhor pelas regras da Entrega 2 */
export async function compararComprados(uid: string, loja: LojaVigia, desde: string, c: CtxVigia, ate: number) {
  const b = c.banco, itens = (await b.itens(uid)).filter(consultavel).sort((x, y) => PRIORIDADES.indexOf(prioridade(x)) - PRIORIDADES.indexOf(prioridade(y)) || x.id.localeCompare(y.id));
  if (!itens.length) return { completo: true, comparados: 0 };
  const [foto, pagos, lojasDb] = [await b.foto(uid, loja.chave, desde), await b.pagos(uid), await b.lojas(uid)];
  const ix = indexar(foto), lojaId = (lojasDb.find((l) => l.dominio === loja.host) ?? lojasDb.find((l) => String(l.nome ?? "").trim().toLowerCase() === loja.nome.toLowerCase()))?.id ?? await b.criarLoja(uid, { chave: loja.chave, nome: loja.nome, host: loja.host, tipo: loja.tipo });
  const ofertas = (await b.ofertas(uid, itens.map((i) => i.id))).filter((o) => o.loja_id === lojaId);
  const ids = ofertas.map((o) => o.id), ultimos = new Map((await b.ultimosPrecos(uid, ids)).map((p) => [p.oferta_id, p])), avisados = new Map<string, { preco: number; criado_em: string }>();
  for (const a of await b.ultimosAlertas(uid, ids)) { const x = avisados.get(a.oferta_id); if (!x || a.criado_em > x.criado_em) avisados.set(a.oferta_id, a); }
  const coleta = await b.iniciarColeta(uid, lojaId, new Date(c.agora()).toISOString());
  let comparados = 0, achados = 0, gravados = 0, alertas = 0, falhas = 0, completo = true;
  for (const it of itens) {
    if (c.agora() > ate) { completo = false; break; }   // continua na próxima chamada: o que já foi gravado hoje não repete
    comparados++;
    const suas = ofertas.filter((o) => o.item_id === it.id), linhaDe = (o: OfertaCat) => (o.codigo_loja ? ix.porCodigo.get(o.codigo_loja) : undefined) ?? (o.url ? ix.porUrl.get(o.url) : undefined), vivas = suas.filter((o) => o.equivalencia !== "rejeitada" && linhaDe(o));
    const alvos: { of: OfertaCat | null; cd: Candidato; motivo: string; confirmada: boolean }[] = vivas.map((o) => ({ of: o, cd: candidatoDaFoto(linhaDe(o)!, !!it.venda_por_kg), motivo: "", confirmada: o.equivalencia === "confirmada" }));
    if (!alvos.some((a) => a.confirmada)) {
      const m = melhor(it, candidatosDoItem(it, ix), new Set(suas.filter((o) => o.equivalencia === "rejeitada" && o.url).map((o) => o.url as string)));
      /* produto já confirmado que hoje não está na foto (fora das maiores promoções) não ganha um "provável" no lugar */
      if (m && (m.equivalencia === "confirmada" || !alvos.length && !suas.some((o) => o.equivalencia === "confirmada")) && !alvos.some((a) => a.cd.produto_id === m.candidato.produto_id)) alvos.push({ of: null, cd: m.candidato, motivo: m.motivo, confirmada: m.equivalencia === "confirmada" });
    }
    if (alvos.length) achados++;
    for (const a of alvos) try {
      const r = await observar(uid, b, { it, of: a.of, cd: a.cd, motivo: a.motivo, confirmada: a.confirmada, lojaId, loja: loja.nome, coleta, pago: pagos.get(it.id)?.ultimo_preco ?? null, ultimos, avisados, agora: c.agora(), repetirHoras: 6 * 24, semImediato: true });
      if (r.gravado) gravados++; if (r.alerta) alertas++;
    } catch (e) { falhas++; console.error(JSON.stringify({ radar: "vigia_comparar", erro: String((e as Error)?.message ?? e).slice(0, 160) })); }
  }
  await b.terminarColeta(uid, coleta, { status: falhas ? "parcial" : "ok", terminada_em: new Date(c.agora()).toISOString(), ofertas_lidas: foto.length, precos_gravados: gravados, falhas, erro_codigo: null, erro_mensagem: null });
  return { completo, comparados, achados, gravados, alertas, falhas };
}
