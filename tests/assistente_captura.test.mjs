// Assistente, Entrega 5 (12/12/2026): resumos da Fernanda (papel casa), arquivos pelo Atalhos e e-mail para a Caixa de entrada.
// Regras puras (resumos.ts, captura.ts, nucleo.js), os pontos de ligação na função garmin e no site, e a migration 088 no Postgres de verdade (PGlite, dados fictícios).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { CASA_ROTAS, dadosDaCasa, montarCasa, rotaDoRegistro } from "../supabase/functions/garmin/resumos.ts";
import { CAP_ARQ_MAX, CAP_ARQ_MSG, arquivoAtalho, nomeSeguro } from "../supabase/functions/garmin/captura.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const trecho = (arq, ini, fim) => { const t = ler(arq), i = t.indexOf(ini); assert.ok(i >= 0, ini); return t.slice(i, t.indexOf(fim, i) + fim.length); };
const F = ler("supabase/functions/garmin/index.ts"), S88 = ler("supabase/088_assistente_casa_e_arquivos.sql");

/* ---------- resumos da casa: só família, Eddie, veículos, documentos, chuva e lista de compras ---------- */
const dia = "2026-12-12";
const dados = {
  dia, chuva: "☔ Chuva em Sorocaba hoje, das 15h às 18h (até 80%).",
  agenda: [
    { data: dia, t: "Olivia: vacina", casa: true, href: "./#olivia" },
    { data: dia, t: "MBA: boleto 3 (R$ 100,00)" },
    { data: "2026-12-10", t: "Civic: licenciamento", casa: true, href: "./#veiculos" },
    { data: "2026-12-13", t: "Eddie: vermífugo", casa: true, href: "./#eddie" },
    { data: "2026-12-13", t: "Aniversário de Ana" },
  ],
  acabando: ["Leite"], capturas: 3, sinais: ["Monitor: inbox"], diasSemTreino: 5, garminDesde: "2026-12-01T09:00:00Z",
};

test("dados da casa: tiram compromisso pessoal, Caixa, Sinais, treino e Garmin do dono", () => {
  const c = dadosDaCasa(dados);
  assert.deepEqual(Object.keys(c).sort(), ["acabando", "agenda", "chuva", "dia"]);
  assert.deepEqual(c.agenda.map((e) => e.t), ["Olivia: vacina", "Civic: licenciamento", "Eddie: vermífugo"]);
  assert.equal(dadosDaCasa({ dia, agenda: [] }).chuva, null);
  assert.deepEqual(dadosDaCasa({ dia, agenda: [] }).acabando, []);
});

test("resumo da manhã da casa: título próprio, nada financeiro nem pessoal, toque abre uma rota que a Fernanda tem", () => {
  const a = montarCasa("manha", dados);
  assert.equal(a.titulo, "Bom dia · a casa hoje"); assert.equal(a.tag, "resumo-casa-manha");
  assert.match(a.corpo, /Olivia: vacina/); assert.match(a.corpo, /Civic: licenciamento/); assert.match(a.corpo, /Chuva/); assert.match(a.corpo, /Leite/);
  for (const proibido of [/MBA/, /R\$/, /Aniversário/, /Caixa de entrada/, /alerta/, /treino/i, /Garmin/]) assert.doesNotMatch(a.corpo, proibido);
  assert.equal(a.url, "./#olivia");
  assert.ok(CASA_ROTAS.includes(a.url));
});

test("resumo da noite da casa: amanhã da família; sem nada da casa, nada é enviado", () => {
  const n = montarCasa("noite", dados);
  assert.equal(n.tag, "resumo-casa-noite"); assert.match(n.corpo, /Eddie: vermífugo/); assert.doesNotMatch(n.corpo, /Aniversário|MBA/);
  assert.ok(CASA_ROTAS.includes(n.url));
  const vazio = { dia, chuva: null, agenda: [{ data: dia, t: "MBA: aula" }], acabando: [], capturas: 9, sinais: ["x"], diasSemTreino: 9 };
  assert.equal(montarCasa("manha", vazio), null, "só coisas do dono: a Fernanda não recebe nada");
  assert.equal(montarCasa("manha", { dia, agenda: [], acabando: ["Pão"] }).url, "./#lista");
  assert.equal(montarCasa("manha", { dia, chuva: "☔ Chuva hoje.", agenda: [], acabando: [] }).url, "./#mercado");
});

test("rota de cada registro: só rotas da casa", () => {
  assert.equal(rotaDoRegistro("olivia"), "./#olivia"); assert.equal(rotaDoRegistro("eddie"), "./#eddie"); assert.equal(rotaDoRegistro("docs"), "./#documentos");
  for (const v of ["civic", "moto", "c3"]) assert.equal(rotaDoRegistro(v), "./#veiculos");
  assert.equal(rotaDoRegistro("outro"), undefined);
});

/* ---------- arquivo pelo Atalhos ---------- */
const b64 = (s) => Buffer.from(s).toString("base64");
test("arquivo do atalho: tipo aceito, nome seguro, data: e base64url; recusa vazio, tipo estranho, corrompido e grande", () => {
  const ok = arquivoAtalho({ nome: "Nota fiscal.pdf", tipo: "application/pdf", base64: b64("%PDF-1.4 teste") });
  assert.equal(ok.ok, true); assert.equal(ok.nome, "Nota-fiscal.pdf"); assert.equal(ok.tipo, "application/pdf"); assert.equal(Buffer.from(ok.bytes).toString(), "%PDF-1.4 teste");
  const foto = arquivoAtalho({ nome: "IMG_0001.HEIC", base64: "data:image/heic;base64," + b64("abc") });
  assert.equal(foto.ok, true); assert.equal(foto.tipo, "image/heic"); assert.equal(foto.nome, "IMG_0001.heic");
  assert.equal(arquivoAtalho({ nome: "planilha.xlsx", base64: b64("x") }).tipo, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "tipo pela extensão");
  assert.equal(arquivoAtalho({ nome: "a.txt", tipo: "text/plain", base64: Buffer.from([250, 251]).toString("base64url") }).ok, true);
  assert.deepEqual(arquivoAtalho(null), { ok: false, erro: "sem_arquivo" });
  assert.deepEqual(arquivoAtalho({ nome: "x.exe", tipo: "application/x-msdownload", base64: b64("MZ") }), { ok: false, erro: "tipo" });
  assert.deepEqual(arquivoAtalho({ nome: "a.pdf", base64: "%%%não é base64" }), { ok: false, erro: "base64" });
  assert.deepEqual(arquivoAtalho({ nome: "a.pdf", base64: "A".repeat(Math.ceil(CAP_ARQ_MAX / 3) * 4 + 12) }), { ok: false, erro: "grande" });
  for (const e of ["sem_arquivo", "tipo", "grande", "base64"]) assert.ok(CAP_ARQ_MSG[e].length > 10);
});

test("nome seguro: sem caminho, sem acento, sem caractere estranho, com a extensão do tipo", () => {
  assert.equal(nomeSeguro("../../etc/passwd", "text/plain"), "passwd.txt");
  assert.equal(nomeSeguro("Exame da Olívia (1).JPG", "image/jpeg"), "Exame-da-Olivia-1.jpg");
  assert.equal(nomeSeguro("", "application/pdf"), "arquivo.pdf");
  assert.equal(nomeSeguro(".oculto", "application/pdf"), "oculto.pdf");
  assert.ok(nomeSeguro("x".repeat(300) + ".pdf", "application/pdf").length <= 74);
});

/* ---------- ligações na função, no site e na documentação ---------- */
test("função garmin: resumos da casa num laço próprio, marcas separadas, e o arquivo do atalho pela função estreita", () => {
  assert.match(F, /resumos-casa/); assert.match(F, /resumosEnviados-casa/); assert.match(F, /montarCasa\(/);
  assert.match(F, /const href = rotaDoRegistro\(String\(r\.quem\)\)/); assert.match(F, /casa: true, href \}/, "só os registros da casa marcam casa");
  assert.match(F, /storage\.from\("captura"\)\.upload\(/); assert.match(F, /cap_atalho_arquivo/); assert.match(F, /cap_atalho_espaco/);
  assert.match(F, /storage\.from\("captura"\)\.remove\(\[path\]\)/, "falhou ao criar o item: o arquivo enviado sai do bucket");
  assert.match(F, /\.\/#seguranca/, "teste de aviso da Fernanda abre uma tela que ela tem");
});

test("site: a Fernanda liga os resumos dela em Segurança; o dono guarda e-mail na Caixa sem copiar o corpo", () => {
  const app = ler("js/app.js"), sis = ler("js/sistema.js"), seg = ler("js/seguranca.js"), inb = ler("js/inbox.js");
  assert.match(app, /PESSOAL_CASA=\[[^\]]*"resumos-casa"/);
  assert.match(seg, /PAPEL==="casa"\)root\.appendChild\(pushPainel\(\{casa:true\}\)\)/);
  assert.match(sis, /resumosPrefs\(opc\.casa\?"resumos-casa":"resumos"\)/);
  assert.match(inb, /isOwner\(\)\)corpo\.appendChild\(inboxGuardarCaixa\(m\)\)/);
  assert.match(inb, /capCriar\(\{texto:NUCLEO\.inbTextoCaptura\(m\),tipo:"referencia",origem:"app"\}\)/);
  const g = ler("docs/atalhos-iphone.md"); assert.match(g, /RAC guarda/); assert.match(g, /Codificar em Base64/); assert.doesNotMatch(g, /Tipo MIME/, "o Atalhos não oferece o tipo MIME");
  const lis = ler("js/lista.js"); assert.match(lis, /Atalho 4 · \\"RAC guarda\\"/, "o passo a passo está no site (Lista → Siri e a nota do iPhone)"); assert.match(lis, /Mostrar na Folha de Compartilhamento/); assert.match(lis, /Extensão do Arquivo/);
});

test("texto da referência do e-mail: assunto, remetente, data e caminho de volta; nunca o corpo", () => {
  const t = N.inbTextoCaptura({ id: "m1", conta_id: "c1", pasta_id: "p1", assunto: "Boleto da escola", remetente: "Escola", endereco: "contato@escola.exemplo", recebida: "2026-12-12T13:05:00Z", corpo: ["segredo"] });
  assert.match(t, /^E-mail: Boleto da escola\nDe: Escola <contato@escola\.exemplo>\nRecebido: 12 de /);
  assert.match(t, /Abrir no RAC: #inbox\/c1\/p1\/m1$/);
  assert.doesNotMatch(t, /segredo/);
  assert.equal(N.inbTextoCaptura({ assunto: "", remetente: "a@b.c", endereco: "a@b.c" }), "E-mail: (sem assunto)\nDe: a@b.c");
  assert.equal(N.inbTextoCaptura(null), "");
});

/* ---------- migration 088 no Postgres de verdade ---------- */
let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const R = "11111111-1111-4111-8111-111111111111", FE = "22222222-2222-4222-8222-222222222222", X = "33333333-3333-4333-8333-333333333333";

test("no CI o PGlite está instalado: os testes da 088 não podem ser pulados", () => {
  if (process.env.CI) assert.ok(PGlite, "sem PGlite no CI");
});

async function banco() {
  const db = await PGlite.create();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); create table auth.mfa_factors (user_id uuid, status text);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub', '')::uuid $$;
    create schema storage; grant usage on schema storage to anon, authenticated, service_role;
    create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb);
    alter table storage.objects enable row level security; grant select, insert, update, delete on storage.objects to authenticated;
    insert into auth.users values ('${R}'), ('${FE}'), ('${X}');
  `);
  await db.exec(trecho("supabase/002_casa_compartilhada.sql", "create table if not exists public.membros", "grant execute on function public.dono_da_casa() to authenticated;"));
  await db.exec(trecho("supabase/022_seguranca.sql", "create or replace function public.rac_aal_ok()", "grant execute on function public.rac_aal_ok() to authenticated;"));
  await db.exec(ler("supabase/050_seguranca_catalogo.sql"));
  await db.exec(`insert into public.membros (membro, dono) values ('${FE}', '${R}');`);
  await db.exec(ler("supabase/003_pessoal.sql"));
  await db.exec(`create policy "mfa" on public.pessoal as restrictive for all to authenticated using ((select public.rac_aal_ok())) with check ((select public.rac_aal_ok()))`);
  await db.exec(trecho("supabase/057_casa_radar_fiscal.sql", 'drop policy if exists "casa compartilha" on public.pessoal;', "'mercado-canais'));"));
  await db.exec(ler("supabase/064_casa_areas_consumo.sql"));
  await db.exec(ler("supabase/070_espacos_e_workspace.sql"));
  await db.exec(ler("supabase/071_captura_biblioteca.sql"));
  await db.exec(ler("supabase/071b_bib_ref_valida_fechar_anon.sql")); await db.exec(ler("supabase/071c_gatilhos_fechar_anon.sql"));
  await db.exec(S88); await db.exec(S88);   // reexecutável
  return db;
}
async function como(db, uid, sql, params = []) {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify(uid ? { sub: uid, role: "authenticated", aal: "aal1" } : { role: "anon" })]);
  await db.exec(uid ? "set role authenticated" : "set role anon");
  try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role"); }
}
const falha = async (p) => { try { await p; } catch (e) { return e; } assert.fail("era para dar erro"); };

test("088: a Fernanda grava e lê 'resumos-casa' na linha do dono, e nada além das chaves da casa", { skip: !PGlite }, async () => {
  const db = await banco();
  await db.query("insert into public.pessoal (user_id, chave, valor) values ($1, 'caixa', '{\"saldo\":1}'), ($1, 'resumosEnviados-casa', '{}')", [R]);
  await como(db, FE, "insert into public.pessoal (user_id, chave, valor) values ($1, 'resumos-casa', '{\"manha\":{\"ativo\":true,\"hora\":7}}')", [R]);
  const vis = await como(db, FE, "select chave from public.pessoal order by chave");
  assert.deepEqual(vis.map((x) => x.chave), ["resumos-casa"], "não vê caixa nem as marcas de envio");
  await falha(como(db, FE, "insert into public.pessoal (user_id, chave, valor) values ($1, 'resumos', '{}')", [R]));
  await falha(como(db, X, "insert into public.pessoal (user_id, chave, valor) values ($1, 'resumos-casa', '{}')", [R]));
  assert.equal((await como(db, X, "select chave from public.pessoal")).length, 0);
  const pol = (await db.query("select pg_get_expr(polqual, polrelid) q from pg_policy where polname = 'casa compartilha'")).rows[0].q;
  for (const k of ["radar-config", "mercado-areas", "resumos-casa"]) assert.ok(pol.includes(k), k);
});

test("088: o arquivo do atalho vira item pendente na pasta certa; caminho fora da pasta, repetição e acesso direto são barrados", { skip: !PGlite }, async () => {
  const db = await banco();
  await como(db, R, "select public.rac_iniciar_espacos()");
  const esp = (await db.query("select public.cap_atalho_espaco($1) e", [R])).rows[0].e;
  assert.ok(esp);
  const Z = "55555555-5555-4555-8555-555555555555";   // sem espaço nenhum
  assert.equal((await db.query("select public.cap_atalho_espaco($1) e", [Z])).rows[0].e, null);
  const id = "aaaaaaaa-0000-4000-8000-000000000001", p = `${esp}/${R}/${id}/nota.pdf`;
  const r = (await db.query("select public.cap_atalho_arquivo($1, $2, $3, $4::jsonb) r", [R, id, " Nota do mercado ", JSON.stringify({ path: p, nome: "nota.pdf", tipo: "application/pdf", tamanho: 1234 })])).rows[0].r;
  assert.deepEqual(r, { ok: true, id, repetido: false });
  const it = (await db.query("select tipo, conteudo, origem, estado, anexos from public.captura_itens where id = $1", [id])).rows[0];
  assert.equal(it.tipo, "arquivo"); assert.equal(it.conteudo, "Nota do mercado"); assert.equal(it.origem, "atalho"); assert.equal(it.estado, "pendente");
  assert.deepEqual(it.anexos, [{ path: p, nome: "nota.pdf", tipo: "application/pdf", tamanho: 1234 }]);
  assert.equal((await db.query("select public.cap_atalho_arquivo($1, $2, '', $3::jsonb) r", [R, id, JSON.stringify({ path: p, nome: "nota.pdf", tipo: "application/pdf" })])).rows[0].r.repetido, true);
  const id2 = "aaaaaaaa-0000-4000-8000-000000000002";
  const foto = (await db.query("select public.cap_atalho_arquivo($1, $2, '', $3::jsonb) r", [R, id2, JSON.stringify({ path: `${esp}/${R}/${id2}/f.jpg`, nome: "f.jpg", tipo: "image/jpeg", tamanho: 9 })])).rows[0].r;
  assert.equal(foto.ok, true); assert.equal((await db.query("select tipo from public.captura_itens where id = $1", [id2])).rows[0].tipo, "foto");
  const id3 = "aaaaaaaa-0000-4000-8000-000000000003";
  for (const ruim of [`${esp}/${X}/${id3}/a.pdf`, `${esp}/${R}/${id3}/../x/a.pdf`, `outro/${R}/${id3}/a.pdf`])
    assert.equal((await db.query("select public.cap_atalho_arquivo($1, $2, '', $3::jsonb) r", [R, id3, JSON.stringify({ path: ruim, tipo: "application/pdf" })])).rows[0].r.erro, "caminho_invalido", ruim);
  assert.equal((await db.query("select public.cap_atalho_arquivo($1, $2, '', $3::jsonb) r", [Z, id3, JSON.stringify({ path: "x", tipo: "application/pdf" })])).rows[0].r.erro, "sem_espaco");
  for (const quem of [R, FE, null]) {
    const e = await falha(como(db, quem, "select public.cap_atalho_arquivo($1, $2, '', '{}'::jsonb)", [R, id3]));
    assert.match(String(e.message), /permission denied/);
    await falha(como(db, quem, "select public.cap_atalho_espaco($1)", [R]));
  }
});

test("088: sem chave no arquivo, reexecutável e sem tocar em tabela de negócio além da política da casa", () => {
  assert.doesNotMatch(S88, /eyJ[A-Za-z0-9_-]{10,}|sb_secret_|service_role_key/i);
  assert.match(S88, /drop policy if exists "casa compartilha" on public\.pessoal;/);
  assert.match(S88, /revoke all on function public\.cap_atalho_arquivo\(uuid, uuid, text, jsonb\) from public, anon, authenticated;/);
  assert.match(S88, /revoke all on function public\.cap_atalho_espaco\(uuid\) from public, anon, authenticated;/);
  assert.doesNotMatch(S88, /\b(drop table|alter table|delete from|truncate)\b/i);
});

/* ---------- Segurança da Fernanda num navegador de verdade (Chromium; o banco simulado de tests/workspace_tela.test.mjs) ---------- */
let pw = null;
try { pw = await import("playwright"); } catch (_) { /* sem Playwright: pula (no GitHub está instalado) */ }
test("Segurança: a Fernanda vê 'Notificações neste aparelho' com o texto da casa e grava 'resumos-casa'; o dono não vê o painel ali", { skip: !pw, timeout: 120000 }, async () => {
  const http = await import("node:http");
  const raiz = new URL("../", import.meta.url).pathname, fonte = ler("tests/workspace_tela.test.mjs");
  const instalar = fonte.slice(fonte.indexOf("function instalar(cfg) {"), fonte.indexOf("const PESSOAL")).trim();
  const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(raiz, p);
    if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res); });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const nav = await pw.chromium.launch(process.env.RAC_CHROMIUM ? { executablePath: process.env.RAC_CHROMIUM } : {});
  try {
    for (const papel of ["casa", "dono"]) {
      const pag = await (await nav.newContext({ viewport: { width: 440, height: 956 } })).newPage(), erros = [];
      pag.on("pageerror", (e) => erros.push(e.message));
      await pag.goto(`http://127.0.0.1:${srv.address().port}/`); await pag.waitForSelector("#gate", { state: "visible", timeout: 20000 });
      await pag.evaluate(new Function("return " + instalar)(), { papel, espacos: [], tabelas: { registros: [], lista: [] } });
      await pag.evaluate(async (a) => { if (a === "casa") { window.EU = { id: "u-fer" }; window.PESSOAL["resumos-casa"] = { manha: { ativo: true, hora: 7 }, noite: { ativo: false, hora: 21 } }; }
        document.documentElement.classList.add("logado"); document.getElementById("gate").hidden = true;
        await precisa(["seguranca"]); tabs.forEach((t) => { document.getElementById(t).hidden = t !== "seguranca"; }); renderSeguranca(); }, papel);
      await pag.waitForSelector("#seguranca-view h2", { timeout: 15000 }); await pag.waitForTimeout(800);
      const txt = await pag.textContent("#seguranca-view");
      if (papel === "dono") { assert.doesNotMatch(txt, /Notificações neste aparelho/, "o dono liga os avisos em Sistema"); }
      else {
        assert.match(txt, /Notificações neste aparelho/); assert.match(txt, /Nada financeiro e nada pessoal do Rayner/); assert.match(txt, /Resumo da manhã \(a casa hoje\)/);
        assert.doesNotMatch(txt, /Último:/, "a Fernanda não lê as marcas de envio");
        await pag.selectOption('select[aria-label^="Hora do resumo"]', "8");
        assert.deepEqual(await pag.evaluate(() => window.PESSOAL["resumos-casa"].manha), { ativo: true, hora: 8 });
        assert.equal(await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, "sem rolagem lateral no iPhone");
      }
      assert.deepEqual(erros, []);
      await pag.context().close();
    }
  } finally { await nav.close(); srv.close(); }
});
