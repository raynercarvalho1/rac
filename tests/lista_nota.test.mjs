// A Lista de compras como espelho da nota do iPhone (23/12/2026): leitura da nota, gravação (111, PGlite) e a tela no iPhone. Itens fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { notaFalta, notaLista } from "../supabase/functions/garmin/nucleo_lista.js";
import { pular, abrirApp } from "./_app_simulado.mjs";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
let PGlite = null; try { ({ PGlite } = await import("@electric-sql/pglite")); } catch (e) {}
const NOTA = ["Lista de compras", "", "- [ ] Leite", "- [x] Tem: batatas, 3 tomates", "- [x] Pão de forma", "- [x] Sabonete", "- [ ]  sabonete ", "- [x] Café", "", "Demais itens", "- [ ] ", "", "Farmácia:", "- [ ] Dor de cabeça: genérico", "", "Aleatórios/amenidades:", "- [ ]", "", "Casa:", "- [ ] Toalhas", "", "", "13 camisetas", "9 calças"].join("\n");

test("nota: caixinhas com seção, ordem e marca; linha solta e caixinha vazia ficam de fora; repetido vale o que falta", () => {
  const r = N.notaLista(NOTA); assert.equal(r.valida, true); assert.deepEqual(notaLista(NOTA), r, "o servidor lê igual");
  assert.deepEqual(r.itens.map((x) => [x.item, x.secao, x.feito, x.ordem]), [["Leite", "", false, 0], ["Tem: batatas, 3 tomates", "", true, 1], ["Pão de forma", "", true, 2], ["Sabonete", "", false, 3], ["Café", "", true, 4], ["Dor de cabeça: genérico", "Farmácia", false, 5], ["Toalhas", "Casa", false, 6]]);
  for (const x of ["", null, "Lista de compras", "Lista de compras\n\n", "Reunião de terça\nfalar com o contador", "Mala da viagem\n- [ ] Passaporte", "Lista de presentes\nBola"]) assert.equal(N.notaLista(x).valida, false, "leitura ruim não apaga a Lista: " + x);
  assert.deepEqual([N.notaLista("Lista de compras\n- [ ]").valida, N.notaLista("Lista de compras\n- [ ]").itens.length], [true, 0], "nota esvaziada de propósito");
  assert.equal(N.notaLista("Lista de compras\n- [ ] 🍫").itens.length, 1);
  const g = N.lstGrupos([{ id: 1, nota_chave: "b", ordem: 2, secao: "Casa" }, { id: 2, nota_chave: "a", ordem: 1 }, { id: 3 }, { id: 4, feito: true, nota_chave: "c" }]);
  assert.deepEqual([g.nota.map((x) => [x.secao, x.itens.map((i) => i.id)]), g.rac.map((i) => i.id), g.feitos.map((i) => i.id), g.temNota], [[["", [2]], ["Casa", [1]]], [3], [4], true]);
});

test("item acrescentado pelo atalho no fim da nota: a relação de texto solto não vira seção; os títulos de verdade continuam", () => {
  const sec = (t) => N.notaLista(t).itens.map((x) => [x.item, x.secao]), L = "Lista de compras\n";
  assert.deepEqual(sec(NOTA + "\n- [ ] Pilha AA 4").slice(-2), [["Toalhas", "Casa"], ["Pilha AA 4", ""]], "depois de 13 camisetas e 9 calças"); assert.deepEqual(notaLista(NOTA + "\n- [ ] Pilha"), N.notaLista(NOTA + "\n- [ ] Pilha"));
  assert.deepEqual(sec(L + "- [ ] Leite\n\n9 calças\n- [ ] Pilha"), [["Leite", ""], ["Pilha", ""]]); assert.deepEqual(sec(L + "- [ ] Leite\n\nroupas da mala\nblusas\n- [ ] Pilha")[1], ["Pilha", ""]);
  assert.deepEqual(sec(L + "- [ ] Leite\n- [ ] Pilha"), [["Leite", ""], ["Pilha", ""]], "logo abaixo da última caixinha");
  for (const c of ["- [ ] ", "- [] "]) assert.deepEqual(sec("Lista de compras\n" + c + "Pilha\n\n- [ ] Leite\n\nCasa:\n- [ ] Pano"), [["Pilha", ""], ["Leite", ""], ["Pano", "Casa"]], "no topo, logo abaixo do título: " + c);
  assert.deepEqual(sec(L + "Mercado\n- [ ] Leite\nCasa\n- [ ] Pano\n\nobservação\nFarmácia:\n- [ ] Gaze"), [["Leite", "Mercado"], ["Pano", "Casa"], ["Gaze", "Farmácia"]]);
});

test("111: a nota manda sem mexer no que é só do RAC; marca feita no site fica até a nota mudar", { skip: !PGlite, timeout: 60000 }, async () => {
  const db = await PGlite.create(), R = "00000000-0000-4000-8000-000000000001", X = "00000000-0000-4000-8000-000000000002";
  await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
    create schema auth; create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql as $$ select null::uuid $$; insert into auth.users values ('${R}'), ('${X}');
    create function public.dono_da_casa() returns uuid language sql as $$ select '${R}'::uuid $$; create publication supabase_realtime;`);
  await db.exec(ler("supabase/009_lista.sql")); const S = ler("supabase/111_lista_espelho_da_nota.sql"); await db.exec(S); await db.exec(S);
  const q = async (s, p) => (await db.query(s, p)).rows, linhas = () => q("select id, item, qtd, feito, nota_chave, nota_feito, secao, ordem, feito_em from public.lista where user_id = $1 and tipo = 'compra' order by nota_chave nulls last, criado", [R]);
  const sinc = async (texto, adota = {}) => (await q("select public.lista_nota_sincronizar($1, $2) as r", [R, JSON.stringify(N.notaLista(texto).itens.map((i) => ({ ...i, ...(typeof adota[i.chave] === "object" ? adota[i.chave] : { adota: adota[i.chave] ?? null }) })))]))[0].r;
  const novo = async (item, u = R, tipo = "compra") => (await q("insert into public.lista (user_id, item, tipo) values ($1, $2, $3) returning id", [u, item, tipo]))[0].id;
  const leite = await novo("leite"), pilha = await novo("Pilha"), alheio = await novo("Toalhas", X); await novo("Toalhas", R, "tarefa");
  assert.deepEqual(await sinc(NOTA, { leite, toalhas: alheio }), { novos: 3, mudaram: 0, sairam: 0, abertos: 4 });
  let l = await linhas(); assert.equal(l.length, 8); assert.equal(l.find((x) => x.nota_chave === "leite").id, leite, "o que já estava no RAC é adotado, sem duplicar"); assert.deepEqual(l.at(-1).id, pilha);
  assert.deepEqual(await sinc(NOTA), { novos: 0, mudaram: 0, sairam: 0, abertos: 4 }); assert.deepEqual(await linhas(), l, "ler de novo não muda nada");
  await q("update public.lista set feito = true, feito_em = now() where id = $1", [leite]); await sinc(NOTA);
  assert.equal((await linhas()).find((x) => x.id === leite).feito, true, "marcado no site: a nota sem mudança não desfaz");
  await sinc(NOTA.replace("- [ ] Leite", "- [x] Leite")); assert.equal((await sinc(NOTA)).mudaram, 1); l = await linhas(); assert.deepEqual([l.find((x) => x.id === leite).feito, l.find((x) => x.id === leite).feito_em], [false, null], "desmarcou na nota: volta");
  assert.equal((await sinc(NOTA.replace("- [x] Café", "- [ ] Café"))).mudaram, 1);
  assert.deepEqual(await sinc("Lista de compras\nCasa:\n- [ ] Toalhas"), { novos: 0, mudaram: 0, sairam: 6, abertos: 1 }); l = await linhas(); assert.deepEqual(l.map((x) => x.item), ["Toalhas", "Pilha"], "o que é só do RAC fica");
  const cafe = await novo("Café"); await sinc("Lista de compras\n- [ ] Toalhas\n- [x] Café"); assert.equal((await linhas()).length, 4, "marcado na nota e pedido no RAC: os dois ficam");
  await sinc("Lista de compras\n- [ ] Toalhas\n- [ ] Café", { cafe }); assert.equal((await linhas()).filter((x) => x.item === "Café").length, 1, "a nota voltou a pedir: um só");
  await q("update public.lista set feito = true where nota_chave = 'cafe'"); const denovo = await novo("Café"); await sinc("Lista de compras\n- [ ] Toalhas\n- [ ] Café", { cafe: denovo }); assert.deepEqual((await linhas()).filter((x) => x.item === "Café").map((x) => x.feito), [false], "pedido de novo não se perde");
  await q("update public.lista set qtd = '4' where id = $1", [pilha]); await sinc("Lista de compras\n- [ ] Toalhas\n- [ ] Pilha 4", { "pilha 4": { adota: pilha, sem_qtd: true } }); assert.deepEqual((await linhas()).map((x) => [x.item, x.qtd]).sort(), [["Pilha 4", null], ["Toalhas", null]]);
  await sinc("Lista de compras\n- [ ] Toalhas"); await novo("Pilha");
  await q("insert into public.lista (user_id, item, nota_chave) values ($1, 'Toalhas', 'toalhas')", [R]); await sinc("Lista de compras\n- [ ] Toalhas"); assert.equal((await linhas()).length, 2, "repetido de um backup é unido");
  assert.equal((await q("select count(*)::int n from public.lista where user_id = $1 or tipo = 'tarefa'", [X]))[0].n, 2, "outra pessoa e tarefas intactas");
  await assert.rejects(q("select public.lista_nota_sincronizar($1, '{}')", [R])); const p = await q("select has_function_privilege(r, 'public.lista_nota_sincronizar(uuid,jsonb)', 'execute') ok from unnest(array['anon','authenticated','service_role']) r"); assert.deepEqual(p.map((x) => x.ok), [false, false, true]);
});

test("do RAC para a nota: vai o que falta nela; o que já está em aberto não repete; sugestão do estoque espera o toque; nota ilegível não recebe nada", () => {
  const soltos = [{ id: "a", item: "Pilha AA", qtd: "4" }, { id: "b", item: "LEITE" }, { id: "c", item: "Café" }, { id: "d", item: "Presunto" }, { id: "e", item: "pilha aa", qtd: "4" }, { id: "f", item: " Pano\nde prato " }], est = { presunto: { id: "d", em: "2026-12-20" } };
  const r = N.notaFalta(NOTA, soltos, est, []); assert.deepEqual(r, { valida: true, itens: ["Pilha AA 4", "Café", "Pano de prato"] }, "Leite já está em aberto; Café está marcado na nota e foi pedido de novo"); assert.deepEqual(notaFalta(NOTA, soltos, est, []), r, "o servidor decide igual");
  assert.deepEqual(N.notaFalta(NOTA, soltos, est, ["d"]).itens, ["Pilha AA 4", "Café", "Presunto", "Pano de prato"], "liberado pela pessoa");
  const depois = NOTA + "\n" + r.itens.map((x) => "- [ ] " + x).join("\n"); assert.deepEqual(N.notaFalta(depois, soltos, est, []).itens, [], "rodar de novo não repete, mesmo antes da leitura da nota");
  for (const x of ["", "Lista de compras", "Mala da viagem\n- [ ] Passaporte"]) assert.deepEqual(N.notaFalta(x, soltos, est, []), { valida: false, itens: [] });
  assert.deepEqual(N.notaFalta(NOTA, null, null, null).itens, []); assert.equal(N.notaEspera("d", est, []), true); assert.equal(N.notaEspera("a", est, []), false);
});

test("função: o envio para a nota só lê a Lista, e sempre devolve uma lista de itens", () => {
  const t = ler("supabase/functions/garmin/index.ts"), b = t.slice(t.indexOf('corpo.tipo === "lista_para_nota"'), t.indexOf('corpo.tipo === "acabando"')); assert.ok(b.length > 500);
  assert.doesNotMatch(b, /rpc\(|from\("lista"\)\.(insert|update|delete|upsert)|console\.|"erros"|resp\(/); assert.ok(b.indexOf("!r.valida") < b.indexOf("upsert")); assert.match(b, /itens: \[\], mensagem/);
});

test("função: a leitura ruim responde erro e não grava; nada do texto da nota vai para os registros", () => {
  const t = ler("supabase/functions/garmin/index.ts"), b = t.slice(t.indexOf('corpo.tipo === "lista_notas"'), t.indexOf('corpo.tipo === "lista_para_nota"'));
  assert.ok(b.indexOf("!nota.valida") > 0 && b.indexOf("!nota.valida") < b.indexOf("lista_nota_sincronizar")); assert.doesNotMatch(b, /console\.|"erros"/); assert.doesNotMatch(t, /notaVista/);
});

for (const [tema, papel] of [["light", "dono"], ["dark", "casa"]]) test(`Lista no iPhone (${tema}, ${papel}): seções da nota, só no RAC, já marcados`, { skip: pular, timeout: 90000 }, async () => {
  const uid = "u-dono", lista = N.notaLista(NOTA).itens.map((i, n) => ({ id: "n" + n, user_id: uid, tipo: "compra", item: i.item, feito: i.feito, nota_chave: i.chave, nota_feito: i.chave === "cafe" ? false : i.feito, secao: i.secao || null, ordem: i.ordem }));
  lista.push({ id: "r1", tipo: "compra", item: "Pilha AA", qtd: "4", feito: false, nota_chave: null });
  const { pag, erros, fechar } = await abrirApp({ tema, papel, largura: 440, altura: 956, hash: "#lista", tabelas: { lista, pessoal: papel === "dono" ? [{ chave: "notaLista", valor: { quando: "2026-12-23T00:09:00Z" } }] : [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    const b = pag.locator("#listabox"); await b.getByText("Só no RAC (1)").waitFor({ timeout: 20000 }); const t = await b.innerText();
    assert.match(t, /Igual à nota "Lista de compras" do iPhone/); if (papel === "dono") assert.match(t, /lida em 2[23]\/12 às/); assert.match(t, /Só no RAC \(1\)[\s\S]*Igual à nota[\s\S]*Farmácia \(1\)[\s\S]*Casa \(1\)[\s\S]*Já marcados \(3\)/);
    assert.equal(await pag.locator("#listacolar").isVisible(), false, "colar perde o sentido com a nota ligada"); assert.equal(await b.locator(".listarm").count(), 1, "só tira o que é do RAC"); assert.equal(await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await b.locator("summary").tap(); assert.equal(await b.getByText("marcado só aqui").isVisible(), true);
    if (process.env.RAC_FOTO) { await pag.locator("#lista-view").scrollIntoViewIfNeeded(); await pag.screenshot({ path: `${process.env.RAC_FOTO}/lista-${tema}.png`, fullPage: true }); }
    await b.locator(".listaul").first().locator("input").first().tap(); await b.getByText("Já marcados (4)").waitFor(); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
for (const [nome, papel, ligado, iphone, tema] of [["ligado, iPhone", "dono", true, true, "light"], ["ligado, iPhone", "dono", true, true, "dark"], ["ligado, computador", "dono", true, false, "light"], ["ainda não montado", "dono", false, true, "light"], ["Fernanda", "casa", true, true, "light"]]) test(`Lista para a nota (${nome}, ${tema}): botão, sugestão do estoque e copiar`, { skip: pular, timeout: 90000 }, async () => {
  const lista = [{ id: "n1", tipo: "compra", item: "Leite", feito: false, nota_chave: "leite", nota_feito: false, ordem: 0 }, { id: "r1", tipo: "compra", item: "Pilha AA", qtd: "4", feito: false }, { id: "r2", tipo: "compra", item: "Presunto Fictício Fatiado Extra Kg", feito: false }];
  const hoje = new Date().toISOString().slice(0, 10), pessoal = [{ chave: "notaLista", valor: { quando: "2026-12-23T00:09:00Z" } }, { chave: "estoqueAuto", valor: { presunto: { id: "r2", em: hoje, ultima: hoje } } }, ...(ligado ? [{ chave: "notaEnvio", valor: { quando: "2026-12-30T10:00:00Z", itens: 1 } }] : [])];
  const { pag, erros, fechar } = await abrirApp({ tema, papel, largura: 440, altura: 956, hash: "#lista", tabelas: { lista, pessoal: papel === "dono" ? pessoal : [] }, contexto: { isMobile: true, hasTouch: true, ...(iphone ? { userAgent: IPHONE } : {}) } });
  try {
    const b = pag.locator("#listabox"), envia = ligado && papel === "dono"; await b.getByText("Só no RAC (2)").waitFor({ timeout: 20000 });
    const manda = b.getByText("Mandar para a nota agora"), por = b.getByRole("button", { name: "Pôr Presunto Fictício Fatiado Extra Kg na nota" });
    assert.equal(await manda.count(), envia && iphone ? 1 : 0); assert.equal(await por.count(), envia ? 1 : 0); assert.equal(await b.getByRole("button", { name: "Copiar para colar na nota" }).count(), 1);
    assert.equal(/fica só no RAC/.test(await b.innerText()), papel === "dono" && !ligado);
    if (envia && iphone) assert.equal(await manda.getAttribute("href"), "shortcuts://run-shortcut?name=RAC%20para%20a%20nota");
    /* o que acabou de ser posto fica logo abaixo do campo, com o botão, mesmo com a nota comprida */
    await pag.locator(".listainp").fill("Vela"); await pag.getByRole("button", { name: "Adicionar", exact: true }).tap(); await b.getByText("Só no RAC (3)").waitFor(); assert.equal(await b.locator(".listat").first().innerText(), "Vela");
    const campo = await pag.locator(".listainp").boundingBox(), fila = await b.locator(".lista-topo .vfil").boundingBox(), novo = await b.locator(".listaul li").first().boundingBox();
    assert.ok(fila.y > campo.y && fila.y - campo.y < 140, "botão junto do campo"); assert.ok(novo.y + novo.height < 600, "o item novo aparece sem rolar"); assert.ok(fila.height < 60, "os botões cabem numa linha");
    if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/nota-${papel}-${ligado}-${iphone}-${tema}.png`, fullPage: true });
    if (envia) { assert.ok((await por.boundingBox()).height >= 44); await por.tap(); assert.equal(await por.count(), 0); assert.deepEqual(await pag.evaluate(() => PESSOAL.notaEstoque), { ids: ["r2"] }); }
    assert.equal(await pag.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
