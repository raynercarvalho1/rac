// Capturas inteligente (24/12/2026, migration 112): núcleo (EXIF com GPS, sugestão de memória, grupos, "parece documento?", formulário do documento), servidor (atalho, aviso, GPS das fotos antigas,
// ação caixa.identificar) e o banco (PGlite). Tudo fictício: as fotos são montadas aqui e as coordenadas são inventadas. A tela está em tests/caixa_tela.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { exifJpeg } from "./_exif.mjs";
import { memExif as memExifServidor } from "../supabase/functions/garmin/nucleo_exif.js";
import { arquivoAtalho, avisoGuardado, CAP_ARQ_MSG, descartar, fraseGuardado, fraseVarios, leituraFoto, lerPedido, nomesDe, tipoPeloConteudo } from "../supabase/functions/garmin/captura.ts";
import { gpsDasFotos } from "../supabase/functions/rac-arquivos/servico.ts";
import { ACOES } from "../supabase/functions/rac-ia/acoes.ts";
import { temDemo } from "../supabase/functions/rac-ia/demo.ts";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const g = {}; new Function("window", ler("nucleo.js"))(g); const N = g.RACnucleo;
const P = { lat: -10.123456, lon: -20.654321 };
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

test("EXIF: data e ponto exato (sul e oeste negativos), JPEG e HEIC, nas duas ordens de bytes; sem GPS, zerado ou estragado não inventa ponto", () => {
  for (const le of [false, true]) {
    const r = N.memExif(ab(exifJpeg({ data: "2026:12:24 10:09:33", ...P, le })));
    assert.equal(r.data, "2026-12-24T10:09:33"); assert.ok(Math.abs(r.lat - P.lat) < 2e-6 && Math.abs(r.lon - P.lon) < 2e-6, JSON.stringify(r));
    assert.deepEqual(memExifServidor(ab(exifJpeg({ data: "2026:12:24 10:09:33", ...P, le }))), r, "servidor igual ao site");
  }
  const h = N.memExif(ab(exifJpeg({ data: "2026:12:24 10:09:33", ...P, heic: true }))); assert.equal(h.data, "2026-12-24T10:09:33"); assert.ok(h.lat < 0);
  const s = N.memExif(ab(exifJpeg({ data: "2026:12:24 10:09:33" }))); assert.deepEqual(s, { data: "2026-12-24T10:09:33", lat: null, lon: null });
  assert.equal(N.memExif(ab(exifJpeg({ data: "2026:12:24 10:09:33", lat: 0, lon: 0 }))).lat, null, "0,0 = GPS sem sinal");
  assert.equal(N.memExif(new ArrayBuffer(0)), null); assert.equal(N.memExif(ab(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 40, 69, 120, 105, 102, 0, 0, 1, 2]))), null);
  for (const d of ["2026:13:45 10:00:00", "2026:02:30 10:00:00", "2026:01:10 25:00:00", "0000:00:00 00:00:00"]) assert.equal(N.memExif(ab(exifJpeg({ data: d }))), null, "data impossível: " + d);
  assert.equal(N.memExifData(ab(exifJpeg({ data: "2025:07:14 09:30:05" }))), "2025-07-14T09:30:05");
});

test("nome do lugar: só o ponto arredondado sai; o texto vai e volta do cache", () => {
  assert.deepEqual(N.memPontoRedondo(P), { lat: "-10.12", lon: "-20.65", chave: "rev:-10.12,-20.65" });
  const t = N.memLocalDe({ suburb: "Centro", city: "Cidade Exemplo", state: "Estado", country: "Brasil" });
  assert.equal(N.memLocalLer(t).texto, "região de Centro, Cidade Exemplo"); assert.ok(t.length <= 240); assert.equal(N.memLocalDe({}), null); assert.equal(N.memLocalLer("x"), null);
  const m = ler("js/prov-lugares.js"), f = m.slice(m.indexOf("function mpdRegiao"), m.indexOf("/* marcações novas da Saúde"));
  assert.doesNotMatch(f, /p\.lat|p\.lon/); assert.match(f, /r\.lat\+"&lon="\+r\.lon/);
});

test("sugestão de memória: mesma data ou período é forte; mesmo lugar em outra época é só opção; longe e sem data não sugere", () => {
  const ms = [{ id: "a", titulo: "Viagem", data: "2026-12-20", data_fim: "2026-12-26" }, { id: "b", titulo: "Praia antiga", data: "2024-01-02" }, { id: "c", titulo: "Outra", data: "2023-05-05" }], pts = { b: [{ lat: P.lat + 0.001, lon: P.lon }] };
  const r = N.memSugerir({ dia: "2026-12-24", ...P }, ms, pts); assert.deepEqual(r.map((x) => [x.momento.id, x.forte]), [["a", true], ["b", false]]);
  assert.deepEqual(N.memSugerir({ dia: "", lat: null, lon: null }, ms, pts), []);
  assert.equal(N.memSugerir({ dia: "2024-01-04", ...P }, ms, pts)[0].motivo, "mesmo lugar, datas próximas");
});

test("fotos do mesmo dia e lugar viram um grupo; outro dia, outro lugar e foto sem data ficam separadas", () => {
  const f = (id, dia, dlat) => ({ id, dia, lat: dlat == null ? null : P.lat + dlat, lon: dlat == null ? null : P.lon });
  assert.deepEqual(N.memAgruparFotos([f(1, "2026-12-24", 0), f(2, "2026-12-24", 0.002), f(3, "2026-12-24", 0.5), f(4, "2026-12-23", 0), f(5, ""), f(6, ""), f(7, "2026-12-24")]), [[1, 2, 7], [3], [4], [5], [6]]);
  assert.equal(N.memTituloSugerido("2026-12-24", { cidade: "Cidade" }), "Cidade, 24 de dezembro");
});

test("parece documento? papel com texto = sim; foto colorida, parede lisa e céu = não", () => {
  const W = 320, H = 480, img = (f) => { const p = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = f(x, y), i = (y * W + x) * 4; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = 255; } return N.cpPareceDocumento(p, W, H); };
  assert.equal(img((x, y) => (x > 30 && x < 290 && y % 12 > 5 && y % 12 < 11 && (x * 7 + y * 3) % 5 < 2 ? [50, 50, 55] : [235, 233, 228])), "sim");
  assert.equal(img((x, y) => [120 + 100 * Math.sin(x / 20), 90 + 60 * Math.cos(y / 30), 40]), "nao");
  assert.equal(img(() => [230, 230, 228]), "nao"); assert.equal(img((x, y) => [120 + y / 6, 170 + y / 8, 240]), "nao");
});

test("documento: cada tipo tem o destino combinado, e o formulário nasce do que foi lido sem inventar dias de remédio", () => {
  assert.deepEqual(N.cpDocDestino({ tipo: "nota_fiscal" }).rota, "fiscal"); assert.equal(N.cpDocDestino({ tipo: "abastecimento" }).rota, "abastecimento");
  assert.deepEqual(N.cpDocDestino({ tipo: "garantia" }), { rota: "registro", quem: "docs", tipo: "garantia", rotulo: "Garantia" });
  assert.deepEqual(N.cpDocDestino({ tipo: "receita", quem: "eddie" }), { rota: "registro", quem: "eddie", tipo: "tratamento", rotulo: "Receita" });
  assert.equal(N.cpDocDestino({ tipo: "vacina", quem: "" }).quem, "", "sem dono claro, a pessoa escolhe"); assert.equal(N.cpDocDestino({ tipo: "outro" }).rota, "biblioteca"); assert.equal(N.cpDocDestino({ tipo: "xx" }), null);
  for (const t of ACOES["caixa.identificar"].esquema.properties.tipo.enum) assert.ok(N.cpDocDestino({ tipo: t }), t);
  const f = N.cpDocForm({ tipo: "receita", titulo: "Receita", data: "", medicamentos: [{ nome: "Remédio X", dose: "5 ml", como: "8/8h", dias: 0, continuo: false }] }, "2026-12-24");
  assert.equal(f.data, "2026-12-24"); assert.equal(f.meds[0].dias, null);
  assert.equal(N.cpMedsOk(f.meds, f.data).ok, false, "sem dias nem uso contínuo não salva");
  f.meds[0].dias = "7"; assert.deepEqual(N.cpMedsOk(f.meds, f.data).meds, [{ nome: "Remédio X", dose: "5 ml", como: "8/8h", inicio: "2026-12-24", dias: 7 }]);
  assert.equal(N.cpNumero("1.234,50"), 1234.5); assert.ok(Number.isNaN(N.cpNumero("abc")));
});

test("atalho: a leitura vai junto do anexo, a resposta diz se o local chegou e o aviso não mostra conteúdo", () => {
  const b = new Uint8Array(exifJpeg({ data: "2026:12:24 10:09:33", ...P })), l = leituraFoto("image/jpeg", b, memExifServidor);
  assert.equal(l.data, "2026-12-24T10:09:33"); assert.ok(l.lat < 0); assert.equal(leituraFoto("application/pdf", b, memExifServidor), null);
  assert.match(fraseGuardado("a.jpg", l), /com data e local/); assert.match(fraseGuardado("a.jpg", { v: 1, data: "x", lat: null }), /sem local\. Para levar o local/); assert.match(fraseGuardado("a.pdf", null), /a\.pdf$/);
  const id = "aaaaaaaa-0000-4000-8000-000000000001"; assert.equal(avisoGuardado(id, true, 1).url, "./#caixa/" + id); assert.deepEqual([avisoGuardado(id, true, 3).url, avisoGuardado(id, true, 3).titulo], ["./#caixa", "3 fotos recebidas"]);
  assert.match(avisoGuardado(id, false, 0).url, /^\.\/#caixa\//);
  const ix = ler("supabase/functions/garmin/index.ts"); assert.match(ix, /avisoGuardado\([^;]+"casa", "guarda"\)/); assert.match(ix, /cap_memorias_vencidas[\s\S]{0,700}cap_memorias_apagar/);
});

/* o pedido como o iPhone manda (barra com fuga: \/), entregue em partes de "corte" bytes */
const pedido = (o, corte = 7) => { const b = Buffer.from(JSON.stringify(o).replace(/\//g, "\\/")); let i = 0; return new ReadableStream({ pull(c) { if (i >= b.length) return c.close(); c.enqueue(new Uint8Array(b.subarray(i, i += corte))); } }); };
const ler2 = async (o, corte, lim) => { const l = [], r = await lerPedido(pedido(o, corte), async (a) => { l.push(a); }, lim); return { ...r, l: l.map((a) => ({ erro: a.erro, bytes: Buffer.concat(a.pedacos) })) }; };
test("atalho sem Repetir com Cada: duas fotos num campo só (um Base64 e um nome por linha) viram dois arquivos; o tipo vem do conteúdo", async () => {
  const j = exifJpeg({ data: "2026:12:24 10:09:33", ...P }), h = exifJpeg({ data: "2026:12:24 10:10:00", heic: true }), b = (x) => x.toString("base64"), q = (x) => b(x).replace(/(.{76})/g, "$1\r\n");
  for (const corte of [1, 7, 4096]) for (const f of [b, q]) {   /* em linha única e quebrado a cada 76, com o corte da rede em qualquer lugar */
    const r = await ler2({ arquivo: { base64: f(j) + "\n" + f(h), nome: "IMG_1\nIMG_2.jpeg\nheic" }, texto: "obs / \"x\"", tipo: "captura" }, corte);
    assert.deepEqual([r.varios, r.incompleto, r.unico, r.corpo.texto, r.corpo.tipo], [2, false, null, "obs / \"x\"", "captura"]); assert.deepEqual(nomesDe(r.corpo.arquivo.nome), ["IMG_1", "IMG_2.jpeg", "heic"]);
    assert.ok(r.l[0].bytes.equals(j) && r.l[1].bytes.equals(h));
    const um = await ler2({ tipo: "captura", arquivo: { nome: "IMG_1", base64: f(j) } }, corte); assert.equal(um.varios, 1); assert.ok(Buffer.concat(um.unico.pedacos).equals(j)); assert.equal(arquivoAtalho(um.unico, "IMG_1").nome, "IMG_1.jpg");
  }
  const so = async (nome, s) => arquivoAtalho((await ler2({ arquivo: { nome, base64: s } })).unico, nome);
  assert.equal((await so("a.pdf", "%%%")).erro, "base64"); assert.equal((await so("sem extensao", b(Buffer.from("%PDF-1.4 x")))).tipo, "application/pdf"); assert.equal(tipoPeloConteudo(new Uint8Array()), null);
  assert.equal((await so("x", b(Buffer.from("MZ")))).erro, "tipo", "o que não é aceito continua de fora");
  assert.match(fraseVarios([{ lat: 1 }, { lat: null }], []), /^2 fotos em Capturas, 1 com local\.$/); assert.match(fraseVarios([{ lat: 1 }], [CAP_ARQ_MSG.grande]), /1 não entrou: O arquivo passa/); assert.match(fraseVarios([null, { lat: null }], []), /^2 arquivos/);
});
test("envio grande (25/12/2026): sem limite de quantidade; o que passa do total ou se perde no caminho não derruba o que já chegou", async () => {
  const f = (i, n = 300) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n, i)]), l = Array.from({ length: 60 }, (_, i) => f(i)), junto = l.map((x) => x.toString("base64")).join("\n");
  const r = await ler2({ tipo: "captura", arquivo: { nome: "x", base64: junto } }, 1000); assert.equal(r.varios, 60); assert.ok(r.l.every((x, i) => x.bytes.equals(l[i])));
  const c = await ler2({ tipo: "captura", arquivo: { base64: junto, nome: "x" } }, 1000, { total: 3100, prazo: 1e6 }); assert.equal(c.incompleto, true); assert.ok(c.varios >= 8 && c.varios <= 10); assert.equal(c.l.length, c.varios); assert.equal(c.corpo.tipo, "captura", "o resto é pulado, mas o pedido é lido até o fim");
  assert.match(fraseVarios([{ lat: 1 }], [], 0, "", 9), /só os 9 primeiros foram lidos\. Mande os que vieram depois\.$/);
  let k = 0; const s = Buffer.from('{"arquivo":{"base64":"' + junto.slice(0, 1500)), caiu = [];
  const q = await lerPedido(new ReadableStream({ pull(x) { if (k++) return x.error(new Error("caiu")); x.enqueue(new Uint8Array(s)); } }), async (a) => { caiu.push(a); }); assert.equal(q.incompleto, true); assert.equal(caiu.length, 3, "só os que terminaram"); assert.ok(caiu.every((a, i) => Buffer.concat(a.pedacos).equals(l[i])));
  /* mais de 10 MiB vira pedaços (as partes do hash) e mais de 25 MB é recusado sem derrubar o vizinho */
  const v = f(7, 21 * 1048576), g = f(8, 26 * 1048576), t = await ler2({ arquivo: { base64: [v, g, l[1]].map((x) => x.toString("base64")).join("\n") } }, 1048576);
  assert.deepEqual(t.l.map((x) => x.erro), [null, "grande", null]); assert.ok(t.l[0].bytes.equals(v) && t.l[2].bytes.equals(l[1]));
  const lim = async (n) => { const u = (await ler2({ arquivo: { base64: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n - 3)]).toString("base64") } }, 1048576)).unico; return [u.erro, u.tamanho]; };
  assert.deepEqual(await lim(25 * 1048576), [null, 25 * 1048576], "o limite é exato"); assert.equal((await lim(25 * 1048576 + 1))[0], "grande");
  assert.deepEqual((await lerPedido(pedido({ tipo: "lista_add", texto: "leite, \"pão\"" }), async () => {})).corpo, { tipo: "lista_add", texto: "leite, \"pão\"" }); assert.deepEqual((await lerPedido(new Blob(["x"]).stream(), async () => {})).corpo, {});
});
test("Base64 quebrado a cada 76: foto cuja última linha fecha certinho também separa, e a miniatura de dentro não vira arquivo", async () => {
  const q = (x) => x.toString("base64").replace(/(.{76})(?=.)/g, "$1\r\n"), foto = (n, i) => { const b = Buffer.alloc(n, i); Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 9, 0x45, 0x78, 0x69, 0x66]).copy(b); b[n - 2] = 0xff; b[n - 1] = 0xd9; return b; };
  for (const n of [570, 569, 568, 567, 590]) { const l = [foto(n, 1), foto(n, 2), foto(n + 57, 3)], r = await ler2({ tipo: "captura", arquivo: { base64: l.map(q).join("\n") } }, 13); assert.equal(r.varios, 3, String(n)); assert.ok(r.l.every((x, i) => x.bytes.equals(l[i])), String(n)); }
  const m = foto(1140, 4); foto(114, 5).copy(m, 570); const r = await ler2({ arquivo: { base64: q(m) } }, 13); assert.equal(r.varios, 1); assert.ok(Buffer.concat(r.unico.pedacos).equals(m));
});
test("rede parada: o prazo encerra a leitura, entrega o que terminou e aproveita os nomes que já tinham vindo", async () => {
  const f = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 1)]).toString("base64"), l = []; let k = 0;
  const r = await lerPedido(new ReadableStream({ pull(c) { if (k++) return new Promise(() => {}); c.enqueue(new TextEncoder().encode('{"tipo":"captura","texto":"obs","arquivo":{"nome":"A\\nB","base64":"' + f + "\\n" + f + "\\n" + f.slice(0, 200))); } }), async (a) => { l.push(a); }, { total: 1e6, prazo: 200 });
  assert.deepEqual([r.incompleto, l.length, r.corpo.texto, r.corpo.arquivo.nome], [true, 2, "obs", "A\nB"]);
});
test("chave inválida: o corpo é lido e descartado antes de recusar (sem isso a plataforma responde 502)", async () => {
  let lidos = 0; await descartar(new ReadableStream({ pull(c) { if (lidos === 5) return c.close(); lidos++; c.enqueue(new Uint8Array(1000)); } })); assert.equal(lidos, 5); await descartar(null);
  assert.match(ler("supabase/functions/garmin/index.ts"), /if \(!dono\) \{ await descartar\(req\.body\); return resp\(/);
});
test("GPS das fotos antigas: lê só o começo do original, grava o que tem ponto e responde só contagens", async () => {
  const gravados = [], pedidos = [];
  const r = await gpsDasFotos({ cfg: { endpoint: "https://r2.exemplo", bucket: "b", cred: { id: "i", segredo: "s" } }, agora: () => new Date("2026-12-24T12:00:00Z"), exif: memExifServidor, gravar: async (id, lat, lon) => { gravados.push([id, lat, lon]); },
    fotos: [{ id: "1", espaco_id: "e", ext: "jpg" }, { id: "2", espaco_id: "e", ext: "png" }, { id: "3", espaco_id: "e", ext: "jpg" }],
    http: async (u, i) => { pedidos.push(i.headers.range); if (u.includes("/e/3/")) return new Response("", { status: 404 }); return new Response(u.includes("/e/1/") ? exifJpeg({ data: "2026:12:24 10:09:33", ...P }) : Buffer.from("PNG")); } });
  assert.deepEqual(r, { lidas: 2, com_ponto: 1, falhas: 1, ultimo: "3" }); assert.equal(gravados.length, 1); assert.equal(gravados[0][0], "1"); assert.ok(pedidos.every((x) => x === "bytes=0-262143"));
});

test("caixa.identificar: só dono, só REAL, sem demonstração; valida, corta CPF e nunca inventa dias", () => {
  const a = ACOES["caixa.identificar"]; assert.deepEqual(a.papeis, ["dono"]); assert.equal(a.real, true); assert.equal(temDemo("caixa.identificar"), false);
  const base = { tipo: "receita", quem: "olivia", titulo: "Receita 123.456.789-09", data: "2026-12-20", validade: "", profissional: "Dra. Exemplo", estabelecimento: "", valor_total: 0, resumo: "", medicamentos: [{ nome: "Remédio X", dose: "5 ml", como: "8/8h", dias: 0, continuo: false }, { nome: "", dose: "1", como: "", dias: 3, continuo: false }] };
  const e = { texto: "", imagens: [{ tipo: "image/jpeg", base64: "x" }] }, v = a.validar(base, {}, e); assert.ok(v.ok); assert.equal(v.resultado.titulo, "Receita"); assert.equal(v.resultado.medicamentos.length, 1); assert.equal(v.resultado.medicamentos[0].dias, 0);
  assert.equal(a.validar({ ...base, tipo: "contrato" }, {}, e).resultado.medicamentos.length, 0); assert.equal(a.validar({ ...base, tipo: "x" }, {}, e).ok, false); assert.equal(a.validar(base, {}, { texto: "", imagens: [] }).ok, false);
});

/* ---------- banco ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
const S112 = ler("supabase/112_caixa_inteligente_e_gps.sql");
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333", u = (n) => "aaaaaaaa-0000-4000-8000-" + String(n).padStart(12, "0");
async function banco() {
  const db = await PGlite.create();
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role; create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    create schema storage; grant usage on schema storage to anon, authenticated, service_role;
    create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb); alter table storage.objects enable row level security;
    insert into auth.users values ('${R}'), ('${F}'), ('${X}');`);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(ler("supabase/050_seguranca_catalogo.sql")); await db.exec(`insert into public.membros (membro, dono) values ('${F}', '${R}');`); await db.exec(ler("supabase/070_espacos_e_workspace.sql"));
  await db.exec(`create table public.garmin_rotas (id bigint); create table public.pessoal (user_id uuid not null references auth.users(id), chave text not null, valor jsonb not null default '{}'::jsonb, atualizado timestamptz not null default now(), primary key (user_id, chave));
    create table public.mercados (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id), nome text not null, cidade text, cnpj text, created_at timestamptz not null default now(), unique (user_id, nome));
    create table public.ia_config (modo text, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}', atualizado_em timestamptz); insert into public.ia_config values ('REAL', '{fiscal.nota}', '{fiscal.nota}', now());`);
  for (const a of fs.readdirSync(new URL("../supabase/", import.meta.url)).filter((f) => /^(071|073|074|075)[a-z]?_/.test(f)).sort()) await db.exec(ler("supabase/" + a));
  await db.exec(S112); await db.exec(S112);   // reexecutável
  return db;
}
const com = async (db, uid, sql, params = [], papel = "authenticated") => { await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: papel, aal: "aal1" })]); await db.exec(`set role ${papel}`); try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); } };
const msg = async (p) => { try { await p; } catch (e) { return String(e.message) + " " + (e.code || ""); } return null; };

test("no CI o PGlite está instalado", () => { if (process.env.CI) assert.ok(PGlite); });
test("112: ponto gravável pela casa e fechado para fora; mapa sem casa cadastrada não mostra nada, e perto da casa nunca", { skip: !PGlite, timeout: 120000 }, async () => {
  const db = await banco(), casa = (await db.query("select id from public.espacos where casa_de = $1", [R])).rows[0].id, pess = (await db.query("select id from public.espacos where dono = $1 and tipo = 'pessoal'", [R])).rows[0].id;
  for (const n of [1, 2, 3]) { await db.query("insert into public.arquivos (id, espaco_id, criado_por, modulo, ext, tipo, tamanho, hash, estado, concluido_em) values ($1,$2,$3,'memorias','jpg','image/jpeg',10,$4,'pronto',now())", [u(n), casa, R, String(n).repeat(64)]); await db.query("insert into public.mem_midias (arquivo_id, espaco_id) values ($1,$2)", [u(n), casa]); }
  await com(db, F, "update public.mem_midias set lat = -10.123456, lon = -20.654321, local_texto = 'a|b|c|d' where arquivo_id = $1", [u(1)]);   // a Fernanda também grava (espaço Casa)
  await com(db, R, "update public.mem_midias set lat = -10.2, lon = -20.654321 where arquivo_id = $1", [u(2)]);
  assert.equal(Number((await db.query("select lat from public.mem_midias where arquivo_id = $1", [u(1)])).rows[0].lat), -10.123456, "seis casas: o ponto exato");
  assert.match(await msg(com(db, R, "update public.mem_midias set lat = 5, lon = null where arquivo_id = $1", [u(3)])), /23514/); assert.match(await msg(com(db, R, "update public.mem_midias set lat = 91, lon = 0 where arquivo_id = $1", [u(3)])), /23514/);
  assert.deepEqual(await com(db, X, "select * from public.mem_midias"), []); assert.match(await msg(com(db, X, "select public.mem_pontos($1)", [casa])), /sem_permissao/); assert.match(await msg(com(db, X, "select public.mem_pontos($1)", [casa], "anon")), /42501/);
  let r = (await com(db, R, "select public.mem_pontos($1) as r", [casa]))[0].r; assert.deepEqual(r, { casa: false, ocultas: 2, pontos: [] });
  await com(db, R, "insert into public.lugares (espaco_id, nome, tipo, lat, lon, precisao, origem) values ($1, 'Casa', 'casa', -10.12346, -20.65432, 'exata', 'manual')", [pess]);
  for (const quem of [R, F]) { r = (await com(db, quem, "select public.mem_pontos($1) as r", [casa]))[0].r; assert.equal(r.casa, true); assert.equal(r.ocultas, 1); assert.deepEqual(r.pontos.map((p) => p.id), [u(2)], "a foto de casa não sai, nem para a Fernanda"); }
  await db.query("update public.arquivos set excluido_em = now(), excluido_por = $2 where id = $1", [u(2), R]).catch(() => db.query("update public.arquivos set excluido_em = now() where id = $1", [u(2)]));
  assert.deepEqual((await com(db, R, "select public.mem_pontos($1) as r", [casa]))[0].r.pontos, [], "lixeira não aparece");
  await db.close();
});
test("112: leitura do atalho, contagem recente, limpeza de 30 dias só com a memória intacta, aviso e IA só do dono", { skip: !PGlite, timeout: 120000 }, async () => {
  const db = await banco(), casa = (await db.query("select id from public.espacos where casa_de = $1", [R])).rows[0].id, pess = (await db.query("select id from public.espacos where dono = $1 and tipo = 'pessoal'", [R])).rows[0].id;
  const guarda = async (n, leitura) => (await com(db, R, "select public.cap_atalho_arquivo($1,$2,'',$3) as r", [R, u(n), { path: `${pess}/${R}/${u(n)}/f.jpg`, nome: "f.jpg", tipo: "image/jpeg", tamanho: 9, leitura }], "service_role"))[0].r;
  assert.equal((await guarda(1, { v: 1, lat: P.lat, lon: P.lon })).recentes, 1); assert.equal((await guarda(2, null)).recentes, 2); assert.equal((await guarda(2, null)).repetido, true);
  assert.equal((await com(db, R, "select leitura from public.captura_itens where id = $1", [u(1)]))[0].leitura.lat, P.lat); assert.deepEqual(await com(db, F, "select id from public.captura_itens"), [], "a Caixa é só do autor");
  assert.match(await msg(com(db, R, "select public.cap_atalho_arquivo($1,$2,'','{}')", [R, u(9)])), /42501/); assert.match(await msg(com(db, R, "update public.captura_itens set leitura = '[]' where id = $1", [u(1)])), /23514/);
  for (const [n, arq] of [[1, 11], [2, 12]]) { await db.query("insert into public.arquivos (id, espaco_id, criado_por, modulo, ext, tipo, tamanho, hash, estado, concluido_em) values ($1,$2,$3,'memorias','jpg','image/jpeg',10,$4,'pronto',now())", [u(arq), casa, R, String(n).repeat(64)]);
    await db.query("update public.captura_itens set estado = 'classificado', destino = $2, classificado_em = now() - interval '31 days' where id = $1", [u(n), { modulo: "memorias", arquivo_id: u(arq) }]); }
  await db.query("update public.arquivos set excluido_em = now() where id = $1", [u(12)]).catch(() => db.query("update public.arquivos set excluido_em = now(), excluido_por = $2 where id = $1", [u(12), R]));
  const v = await com(db, R, "select * from public.cap_memorias_vencidas($1)", [R], "service_role"); assert.deepEqual(v.map((x) => x.id), [u(1)]); assert.equal(v[0].caminhos.length, 1);
  assert.match(await msg(com(db, R, "select * from public.cap_memorias_vencidas($1)", [R])), /42501/);
  assert.equal((await com(db, R, "select public.cap_memorias_apagar($1,$2::uuid[]) as n", [R, "{" + u(1) + "," + u(2) + "}"], "service_role"))[0].n, 1); assert.equal((await db.query("select count(*)::int n from public.captura_itens")).rows[0].n, 1);
  assert.equal((await db.query("select public.notif_tipo_valido('casa','guarda') a, public.notif_tipo_valido('sistema','monitor') b, public.notif_tipo_valido('casa','x') c")).rows[0].a, true);
  assert.deepEqual((await db.query("select acoes_reais from public.ia_config")).rows[0].acoes_reais, ["fiscal.nota", "caixa.identificar"]); assert.match(await msg(db.query("update public.ia_config set acoes_reais_casa = '{caixa.identificar}'")), /ia_config_caixa_so_dono/);
  await db.close();
});

test("caixa.identificar: a explicação geral sai em campo próprio e nunca entra no registro", () => {
  const a = ACOES["caixa.identificar"], base = { tipo: "receita", quem: "olivia", titulo: "Receita", data: "2026-12-01", validade: "", profissional: "", estabelecimento: "", valor_total: 0, resumo: "Uso por 5 dias.", geral: "Antialérgicos costumam aliviar coceira e espirros. Ligue 0800 123 4567.", medicamentos: [] };
  const r = a.validar(base, {}, { texto: "x", imagens: [] }).resultado; assert.equal(r.resumo, "Uso por 5 dias."); assert.equal(r.geral, "Antialérgicos costumam aliviar coceira e espirros.");
  assert.ok(!JSON.stringify(N.cpDocDestino(r)).includes("Antialérgicos")); assert.equal(a.validar({ ...base, tipo: "contrato" }, {}, { texto: "x", imagens: [] }).resultado.geral, "");
  assert.doesNotMatch(fs.readFileSync(new URL("../nucleo.js", import.meta.url), "utf8"), /detalhes:[^,}]*\.geral/);
});
test("cpBlocosHora: pausa de mais de 30 min abre outro bloco, do mais cedo ao mais tarde; sem horário fica num bloco à parte", () => {
  const i = (id, h) => ({ id, data: h ? "2026-12-31T" + h : null });
  assert.deepEqual(N.cpBlocosHora([i("d", "20:14:00"), i("a", "08:20:09"), i("c", "19:38:38"), i("b", "19:29:58"), i("e", "20:44:00"), i("f", "21:14:01")]), [{ ids: ["a"], rotulo: "08:20" }, { ids: ["b", "c"], rotulo: "19:29 a 19:38" }, { ids: ["d", "e"], rotulo: "20:14 a 20:44" }, { ids: ["f"], rotulo: "21:14" }]);
  assert.deepEqual(N.cpBlocosHora([i("x"), i("y"), i("a", "08:00:00")]), [{ ids: ["x", "y"], rotulo: "Sem horário" }, { ids: ["a"], rotulo: "08:00" }]); assert.deepEqual(N.cpBlocosHora(null), []);
});
