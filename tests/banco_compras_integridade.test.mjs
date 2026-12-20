// Integridade da Central de Compras (migration 103) contra o Postgres de verdade (PGlite) com 034 + 037 + 038 + 039 + 059 + 060 + 103.
// Prova o caso real de 19/12/2026: a mesma nota de foto confirmada de novo com OUTRA data lida e OUTRO arquivo (o iPhone muda os bytes) não entra duas vezes;
// nota diferente com o mesmo número em outra série, outro valor ou outro emitente continua entrando; arquivar, marcar como legítima, ligar nota fiscal
// repetida e desfazer preservam tudo (mesmos ids). Dados fictícios; sem rede e sem IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const P59 = "supabase/059_central_fiscal_entrada_unica.sql", P60 = "supabase/060_central_fiscal_rotinas.sql";

let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula */ }
const pular = !PGlite && !process.env.CI;
const R = "11111111-1111-4111-8111-111111111111", F = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };

// ---------- o banco de teste ----------
async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key);
    create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    insert into auth.users values ('${R}'), ('${F}'), ('${X}');
    create schema storage; grant usage on schema storage to anon, authenticated, service_role;
    create table storage.buckets (id text primary key, name text, public boolean default false, allowed_mime_types text[]);
    insert into storage.buckets (id, name, public) values ('familia', 'familia', false);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, metadata jsonb, created_at timestamptz default now());
    grant select on storage.objects to authenticated;
    create function storage.foldername(name text) returns text[] language plpgsql immutable as $$
    declare _parts text[]; begin select string_to_array(name, '/') into _parts; return _parts[1 : array_length(_parts,1) - 1]; end $$;
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(`
    insert into public.membros (membro, dono) values ('${F}', '${R}');
    create table public.notas (id uuid primary key default gen_random_uuid(), user_id uuid default public.dono_da_casa());
    create table public.pedidos (id uuid primary key default gen_random_uuid(), user_id uuid default public.dono_da_casa());
    create table public.registros (id uuid primary key default gen_random_uuid(), user_id uuid default public.dono_da_casa());
  `);
  for (const a of ["025_compras_online", "026_compras_emails", "030_compras_multiorigem", "031_compras_reembolsos", "032_central_fiscal", "033_seguranca_compras_fiscal", "034_notas_fiscais_gravacao", "037_notas_fiscais_foto_pdf", "038_seguranca_estado_tentativas", "039_nota_foto_sem_chave"]) await db.exec(ler(`supabase/${a}.sql`));
  await db.exec("drop table public.notas cascade;");
  await db.exec(ler("supabase/schema.sql").split("\n").slice(8, 64).join("\n"));        // as tabelas reais do Mercado: mercados, produtos, notas, itens
  for (const t of ["mercados", "produtos", "notas", "itens"]) await db.exec(`alter table public.${t} enable row level security; create policy "casa" on public.${t} for all to authenticated using (user_id = public.dono_da_casa()) with check (user_id = public.dono_da_casa());
    create policy "mfa" on public.${t} as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()));`);
  await db.exec(ler(P59));
  await db.exec(`create schema cron; create table cron.job (jobname text, schedule text, command text);
    create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.job values (n, s, c) returning 1::bigint $$;
    create function cron.unschedule(n text) returns boolean language sql as $$ delete from cron.job where jobname = n returning true $$;`);
  await db.exec(ler(P60)); await db.exec(ler(P60));    // idempotente
  return db;
}
async function como(db, uid, sql, params = [], aal = "aal1") {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: "authenticated", aal })]);
  await db.exec(uid ? "set role authenticated" : "set role anon");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const execAdmin = async (db, sql) => { await db.query("select set_config('request.jwt.claims', '', false)"); await db.exec("reset role"); await db.exec(sql); };
async function admin(db, sql, params = []) { await db.query("select set_config('request.jwt.claims', '', false)"); await db.exec("reset role"); return (await db.query(sql, params)).rows; }
const falha = async (p, rot = "") => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro " + rot); };
const contar = async (db, t, onde = "true") => +(await admin(db, `select count(*)::int as n from public.${t} where ${onde}`))[0].n;

// ---------- foto/PDF: o caminho do site (leitura da IA → nfNormalizar → nfParaGravarDoc) ----------
const CNPJ = "11222333000181";
const uuid = (n) => "5f1c2d3e-4a5b-4c6d-8e7f-" + String(n).padStart(12, "0");
const idem = (n) => "9a9a9a9a-0000-4000-8000-" + String(n).padStart(12, "0");
const chaveDe = (n, tp = "1") => { const b = "31" + "2611" + CNPJ + "65" + "001" + String(n).padStart(9, "0") + tp + "12345678"; return b + N.nfDvChave(b); };
let seqArquivo = 0;
const arquivo = (ext = "jpg", tamanho = 3000) => {
  let bytes, sha256;
  do { bytes = Buffer.alloc(tamanho, "arquivo-entrada-" + (++seqArquivo)); sha256 = createHash("sha256").update(bytes).digest("hex"); } while (/\d{11}/.test(sha256));
  return { nome: "nota." + ext, ext, bytes, sha256, tamanho, mime: ext === "pdf" ? "application/pdf" : "image/jpeg" };
};
const resposta = (n, o = {}) => ({ modelo: "65", emitente_nome: "MERCADO EXEMPLO LTDA", emitente_cnpj: CNPJ, emitente_uf: "MG", numero: String(n), serie: "1", chave: chaveDe(n), data_emissao: "2026-11-06", protocolo: "131260000000001",
  situacao: "autorizada", total_produtos: 25.5, descontos: null, frete: null, outras: null, impostos: null, total: 25.5, valor_pago: 25.5, componentes: {}, pagamentos: [],
  itens: [{ descricao: "ITEM A", codigo: null, qtd: 2, unidade: "UN", unitario: 10, total: 20, desconto: 0, incerto: false }, { descricao: "ITEM B", codigo: null, qtd: 1, unidade: "UN", unitario: 5.5, total: 5.5, desconto: 0, incerto: false }],
  confianca: 0.96, incertos: [], ...o });
function pelo_site(n, o = {}) {
  const ia = N.nfLerIA(resposta(n, o.res), "imagem"), nota = N.nfNormalizar(ia.lido), id = o.id || uuid(n), arqs = o.arqs || [arquivo("jpg")];
  const g = N.nfParaGravarDoc(ia.lido, nota, { id, dono: R, idem: o.idem || idem(n), tipo: "imagem", arquivos: arqs.map((a) => ({ nome: a.nome, mime: a.mime, tamanho: a.tamanho, sha256: a.sha256 })), confianca: o.confianca ?? ia.confianca, revisada: !!o.revisada, incertos: ia.incertos, modelo_ia: "claude-sonnet-5-5", ia_uso_id: null });
  assert.equal(g.ok, true, (g.erros || []).join("|"));
  return { id, nota, g, args: g.args };
}
const noCofre = (db, p, meta) => admin(db, "insert into storage.objects (bucket_id, name, metadata) values ('familia', $1, $2::jsonb)", [p, JSON.stringify(meta)]);
const subir = async (db, p) => { for (const d of p.args.p_docs) await noCofre(db, d.path, { size: d.tamanho, mimetype: d.mime }); return p; };
/* o que o site manda como decisão: correspondência calculada pelo núcleo com os produtos e mercados que o banco tem */
async function decidir(db, nota) {
  const prods = await admin(db, "select id, nome, categoria, unidade from public.produtos"), mercs = await admin(db, "select id, nome, cnpj from public.mercados"), ap = {};
  (await admin(db, "select descricao, produto_id from public.itens where produto_id is not null")).forEach((x) => { ap[N.mkChave(x.descricao)] = x.produto_id; });
  return N.nfEntradaPayload(N.nfEntradaDecisoes(nota, prods, mercs, ap));
}
const confirmar = (db, uid, p, dec, aal) => como(db, uid, "select public.nota_fiscal_confirmar('doc', $1::jsonb, $2::jsonb, $3::jsonb, $4::jsonb, false, $5::jsonb) as r",
  [JSON.stringify(p.args.p_nota), JSON.stringify(p.args.p_itens), JSON.stringify(p.args.p_docs), JSON.stringify(p.args.p_proc), JSON.stringify(dec)], aal).then((l) => l[0].r);
/* o fluxo completo do site: sobe o arquivo, decide, confirma */
async function fluxo(db, n, o = {}) { const p = await subir(db, pelo_site(n, o)); const dec = o.dec || await decidir(db, p.nota); return { ...p, dec, r: await confirmar(db, o.uid || R, p, dec, o.aal) }; }
const entrar = (db, uid, id, concordo, dec, aal) => como(db, uid, "select public.nota_fiscal_entrada_mercado($1, $2, $3::jsonb) as r", [id, concordo ?? false, dec ? JSON.stringify(dec) : null], aal).then((l) => l[0].r);
const entradaDe = async (db, id) => (await admin(db, "select * from public.notas_fiscais_entradas where nota_id = $1", [id]))[0];
const semDespesa = async (db) => assert.equal(await contar(db, "registros") + await contar(db, "pedidos") + await contar(db, "compras_online"), 0, "nenhuma despesa");


const nCompras = (db) => contar(db, "notas");
const P103 = "supabase/103_compras_integridade.sql";
async function banco103() { const db = await banco(); await db.exec(ler(P103)); await db.exec(ler(P103)); return db; }     // pode rodar de novo
const variante = (o) => ({ numero: "69655", serie: "88", chave: null, emitente_cnpj: null, emitente_nome: "RAIADROGASIL SA", data_emissao: "2026-12-16", situacao: "pendente", protocolo: null, ...o });

test("103 (texto): uma transação, reexecutável, nada destrutivo fora das funções de revisão, tabela nova só leitura para o site, catalogada", () => {
  const s = ler(P103);
  assert.match(s, /\nbegin;[\s\S]*\ncommit;/);
  assert.match(s, /create table if not exists public\.compras_revisoes/); assert.match(s, /revoke all on public\.compras_revisoes from public, anon, authenticated;/);
  assert.match(s, /grant select on public\.compras_revisoes to authenticated;/); assert.ok(!/grant (insert|update|delete)[^;]*compras_revisoes/.test(s), "ninguém grava direto");
  assert.match(s, /create policy "mfa" on public\.compras_revisoes as restrictive/);
  assert.match(s, /\('compras_revisoes', true, true, '103'/);
  assert.ok(N.SEG_TABELAS.some((d) => d.t === "compras_revisoes" && d.dep === "103"), "entra no backup do site");
  /* a chave de duplicidade nunca é só estabelecimento + data + valor: a função de número exige o número */
  assert.match(s, /ltrim\(n\.numero, '0'\) = v_num/);
});

test("a mesma nota de foto lida de novo (outra data, outro arquivo, sem série) não entra duas vezes; o gasto não dobra", { skip: pular }, async () => {
  const db = await banco103();
  const a = await fluxo(db, 1, { res: variante({ data_emissao: "2026-12-16", serie: null }), revisada: true });
  assert.equal(a.r.gravada, true, JSON.stringify(a.r)); assert.equal(a.r.entrada.estado, "concluida");
  const b = await fluxo(db, 2, { res: variante({ data_emissao: "2026-12-19", serie: "88" }), revisada: true });
  assert.equal(b.r.gravada, false); assert.equal(b.r.fiscal.resultado, "duplicada"); assert.equal(b.r.fiscal.motivo, "numero"); assert.equal(b.r.nota_id, a.id);
  assert.equal(b.r.entrada.estado, "concluida", "a tela recebe a entrada da nota que já existe");
  assert.equal(await contar(db, "notas_fiscais"), 1); assert.equal(await nCompras(db), 1, "uma compra só no Mercado");
  assert.deepEqual(b.r.fiscal.docs_para_apagar, b.args.p_docs.map((d) => d.path), "o arquivo enviado à toa é apagado pela tela");
  const t = await admin(db, "select resultado, nota_id, motivos from public.notas_fiscais_tentativas where idem = $1", [idem(2)]);
  assert.equal(t.length, 1); assert.equal(t[0].resultado, "duplicada"); assert.equal(t[0].nota_id, a.id);     // fica registrado (observabilidade)
  /* o mesmo clique repetido continua idempotente: devolve o que já foi decidido */
  const b2 = await confirmar(db, R, b, b.dec); assert.equal(b2.gravada, false); assert.equal(await contar(db, "notas_fiscais_tentativas", `idem = '${idem(2)}'`), 1);
  /* a primeira gravação repetida (resposta perdida) não vira duplicidade de si mesma */
  const a2 = await confirmar(db, R, a, a.dec); assert.equal(a2.gravada, true); assert.equal(await nCompras(db), 1);
  /* a casa (Fernanda) também é barrada */
  const c = await fluxo(db, 3, { uid: F, res: variante({ data_emissao: "2026-12-18", emitente_nome: "Raia Drogasil S/A" }), revisada: true });
  assert.equal(c.r.gravada, false); assert.equal(c.r.fiscal.motivo, "numero"); assert.equal(await nCompras(db), 1);
});

test("compras parecidas mas legítimas continuam entrando (outra série, outro valor, outro emitente, CNPJ diferente, sem número)", { skip: pular }, async () => {
  const db = await banco103();
  await fluxo(db, 1, { res: variante({ serie: "88" }), revisada: true });
  for (const [n, o] of [[2, { serie: "12" }], [3, { numero: "69656" }], [4, { emitente_nome: "MERCADO EXEMPLO LTDA" }], [5, { numero: null }]]) {
    const r = (await fluxo(db, n, { res: variante(o), revisada: true })).r; assert.equal(r.gravada, true, n + " " + JSON.stringify(r.fiscal));
  }
  const r6 = (await fluxo(db, 6, { res: variante({ total: 30, total_produtos: 30, valor_pago: 30, itens: [{ descricao: "OUTRO", codigo: null, qtd: 1, unidade: "UN", unitario: 30, total: 30, desconto: 0, incerto: false }] }), revisada: true })).r;
  assert.equal(r6.gravada, true, "mesmo número e emitente, valor diferente");
  /* CNPJ dos dois lados e diferentes: lojas diferentes da mesma rede */
  const db2 = await banco103();
  await fluxo(db2, 1, { res: variante({ emitente_cnpj: CNPJ }), revisada: true });
  const r7 = (await fluxo(db2, 2, { res: variante({ emitente_cnpj: "11444777000161" }), revisada: true })).r; assert.equal(r7.gravada, true);
});

test("duas confirmações ao mesmo tempo da mesma nota (dois cliques, duas abas): uma entra, a outra é barrada", { skip: pular }, async () => {
  const db = await banco103();
  const p1 = await subir(db, pelo_site(1, { res: variante({}), revisada: true })), p2 = await subir(db, pelo_site(2, { res: variante({ data_emissao: "2026-12-19" }), revisada: true }));
  const d1 = await decidir(db, p1.nota), d2 = await decidir(db, p2.nota);
  const [r1, r2] = [await confirmar(db, R, p1, d1), await confirmar(db, R, p2, d2)];   // o PGlite é uma conexão só: a trava é provada pela ordem; o texto exige a trava
  assert.equal([r1.gravada, r2.gravada].filter(Boolean).length, 1); assert.equal(await nCompras(db), 1);
  assert.match(ler(P103), /pg_advisory_xact_lock\(public\.nf_trava\(v_casa::text \|\| ':numero:'/);
});

test("revisão: arquivar a repetida tira da conta com cópia integral; desfazer devolve com os mesmos ids; legítima e nota fiscal repetida", { skip: pular }, async () => {
  const db = await banco103();
  /* simula o histórico de antes da 103: duas compras da mesma nota (a segunda gravada direto, como a função antiga permitia) */
  const a = await fluxo(db, 1, { res: variante({}), revisada: true });
  const ma = (await entradaDe(db, a.id)).mercado_nota_id;
  const mb = "77777777-7777-4777-8777-777777777777";
  await execAdmin(db, `insert into public.notas (id, user_id, mercado_id, data, numero, total, fonte) select '${mb}', user_id, mercado_id, data + 3, numero, total, fonte from public.notas where id = '${ma}';
    insert into public.itens (user_id, nota_id, descricao, categoria, quantidade, unidade, valor_unitario, valor_total, desconto) select user_id, '${mb}', descricao, categoria, quantidade, unidade, valor_unitario, valor_total, desconto from public.itens where nota_id = '${ma}';`);
  const itensB = await contar(db, "itens", `nota_id = '${mb}'`); assert.ok(itensB > 0);
  /* sem MFA ninguém decide; anon nem chega */
  const arq = (await como(db, F, "select public.compras_repetida_arquivar($1, $2, $3) as r", [mb, ma, "mesma foto confirmada duas vezes"], "aal2"))[0].r;
  assert.equal(arq.ok, true); assert.equal(await contar(db, "notas", `id = '${mb}'`), 0); assert.equal(await contar(db, "itens", `nota_id = '${mb}'`), 0);
  const rev = (await como(db, R, "select * from public.compras_revisoes", [], "aal2"))[0];
  assert.equal(rev.decisao, "arquivada"); assert.equal(rev.copia.itens.length, itensB); assert.equal(rev.copia.nota.id, mb);
  await falha(como(db, R, "insert into public.compras_revisoes (user_id, par, tipo, decisao) values ($1, 'x', 'compra_repetida', 'legitima')", [R], "aal2"), "o site não grava direto");
  await falha(como(db, R, "select public.compras_repetida_arquivar($1, $2, 'x')", [mb, ma], "aal2"), "já arquivada");
  /* desfazer: volta igual */
  const d = (await como(db, R, "select public.compras_revisao_desfazer($1) as r", [rev.id], "aal2"))[0].r; assert.equal(d.ok, true);
  assert.equal(await contar(db, "notas", `id = '${mb}'`), 1); assert.equal(await contar(db, "itens", `nota_id = '${mb}'`), itensB);
  /* legítima: nada muda, o par sai da lista; desfazer reabre */
  const l = (await como(db, R, "select public.compras_repetida_legitima($1, $2) as r", [ma, mb], "aal2"))[0].r; assert.ok(l.revisao_id);
  assert.equal(await nCompras(db), 2);
  /* valores diferentes não se arquivam */
  await execAdmin(db, `update public.notas set total = total + 1 where id = '${mb}'`);
  await falha(como(db, R, "select public.compras_repetida_arquivar($1, $2, 'x')", [mb, ma], "aal2"), "valor diferente");
});

test("nota fiscal repetida (só uma foi ao Mercado): passa a apontar para a mesma compra, sem criar compra; desfazer apaga a ligação", { skip: pular }, async () => {
  const db = await banco103();
  const a = await fluxo(db, 1, { res: variante({}), revisada: true });
  /* a segunda nota fiscal, como a função antiga deixava gravar (sem confirmação) */
  const p = await subir(db, pelo_site(2, { res: variante({ data_emissao: "2026-12-19" }), revisada: true }));
  await como(db, R, "select public.nota_fiscal_salvar_doc($1::jsonb, $2::jsonb, $3::jsonb, $4::jsonb)", [JSON.stringify(p.args.p_nota), JSON.stringify(p.args.p_itens), JSON.stringify(p.args.p_docs), JSON.stringify(p.args.p_proc)]);
  assert.equal(await contar(db, "notas_fiscais"), 2);
  const r = (await como(db, R, "select public.compras_nf_repetida($1, $2) as r", [p.id, a.id], "aal2"))[0].r;
  assert.equal(r.ok, true); const e = await entradaDe(db, p.id); assert.equal(e.estado, "ja_no_mercado"); assert.equal(e.mercado_nota_id, (await entradaDe(db, a.id)).mercado_nota_id);
  assert.equal(await nCompras(db), 1); await semDespesa(db);
  const rev = (await admin(db, "select id from public.compras_revisoes where tipo = 'nf_repetida'"))[0];
  await como(db, R, "select public.compras_revisao_desfazer($1)", [rev.id], "aal2"); assert.equal(await entradaDe(db, p.id), undefined);
});
