// Lote 7 da excelência (22/12/2026): preparar consulta, livro do primeiro ano e Pergunte ao RAC que faz contas. Dados fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pular, abrirApp } from "./_app_simulado.mjs";
await import("../nucleo.js");
const N = globalThis.RACnucleo, H = "2026-12-22", J = (x) => JSON.parse(JSON.stringify(x));
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const R = (id, tipo, data, titulo, m = {}) => ({ id, quem: "olivia", tipo, data, titulo, valor: null, detalhes: null, proxima: null, dados: {}, arquivos: [], criado_em: data + "T12:00:00Z", ...m });
const REGS = () => [
  R("n", "nascimento", "2026-05-31", "Nascimento", { arquivos: [{ path: "doc.png", tipo: "image/png", nome: "doc" }] }),
  R("c1", "consulta", "2026-12-01", "Rotina dos 6 meses", { valor: "Dra. Exemplo", detalhes: "Tudo bem." }), R("c2", "consulta", "2027-01-10", "Consulta futura"),
  R("p1", "peso", "2026-11-28", "Peso", { valor: "7,10", dados: { altura: 65 } }), R("p2", "peso", "2026-12-15", "Peso", { valor: "7.45", dados: { altura: 67 } }),
  R("s1", "sintoma", "2026-12-10", "Tosse", { detalhes: "Só à noite", dados: { cicloVida: { estado: "resolvido" } } }), R("s0", "sintoma", "2026-10-10", "Antigo"), R("sx", "sintoma", "2026-12-11", "Arquivado", { dados: { cicloVida: { estado: "arquivado" } } }),
  R("m1", "medicacao", "2026-12-10", "Remédio A", { dados: { hora: "08:00" } }), R("m2", "medicacao", "2026-12-11", "Remedio a"),
  R("t1", "tratamento", "2026-12-12", "Receita", { dados: { meds: [{ nome: "Vitamina D", dose: "2 gotas", continuo: true }, { nome: "Curto", dose: "1 ml", dias: 3 }] } }),
  R("e1", "exame", "2026-12-14", "Hemograma", { dados: { laudo: [{ n: "Ferro", v: 20, min: 30, max: 90 }, { n: "Cálcio", v: 9, min: 8, max: 11 }] }, arquivos: [{ path: "exame.png", tipo: "image/png", nome: "e" }] }),
  R("v1", "vacina", "2026-07-31", "Pentavalente", { proxima: "2026-09-30" }), R("v2", "vacina", "2026-12-05", "Gripe", { proxima: "2027-01-05" }),
  R("mo", "momento", "2026-12-03", "Sentou sozinha", { detalhes: "Na sala.", arquivos: [{ path: "foto.png", tipo: "image/png", nome: "f" }, { path: "v.mp4", tipo: "video/mp4", nome: "v" }] }),
  R("ca", "carta", "2026-07-02", "Carta do primeiro mês", { detalhes: "Querida filha", dados: { mes: 0 } })];

test("consPreparo: parte da última consulta já acontecida e mostra só o que mudou", () => {
  const r = J(N.consPreparo(REGS(), H)), s = Object.fromEntries(r.secoes.map((x) => [x.t, x.linhas]));
  assert.equal(r.ultima, "2026-12-01"); assert.match(s["Última consulta"][0], /01\/12\/2026 · Rotina dos 6 meses · Dra\. Exemplo/);
  assert.equal(s.Medidas[0], "Peso: 7,45 kg em 15/12/2026 (+0,35 kg desde 28/11/2026)"); assert.equal(s.Medidas[1], "Comprimento: 67 cm em 15/12/2026 (+2 cm desde 28/11/2026)");
  assert.deepEqual(s["Remédios em uso"], ["Vitamina D · 2 gotas (contínuo)"]); assert.equal(s["Doses dadas no período"].length, 1); assert.match(s["Doses dadas no período"][0], /2 vezes, a última em 11\/12\/2026/);
  assert.deepEqual(s.Sintomas, ["10/12/2026 · Tosse (resolvido): Só à noite"]); assert.deepEqual(s["Exames e pedidos"], ["14/12/2026 · Hemograma · fora da referência: Ferro 20"]);
  assert.deepEqual(s["Próximas datas"], ["05/01/2027 · Gripe"], "a dose vencida coberta por vacina mais nova não volta");
  const vazio = J(N.consPreparo([], H)); assert.deepEqual([vazio.ultima, vazio.desde, vazio.secoes], [null, "2026-09-23", []]);
});

test("sauPreparo: medianas dos dois períodos e atividades; sem dado não inventa", () => {
  const dias = []; for (let i = 0; i < 60; i++) dias.push({ data: N.somaDiasISO(H, -i), dados: { fcRepouso: i < 30 ? 55 : 60, sono: { total: 7 * 3600 } } });
  const s = J(N.sauPreparo(dias, [{ tipo: "strength_training", inicio: "2026-12-20T10:00:00", dados: { duracao: 3600 } }, { tipo: "walking", inicio: "2026-10-01T10:00:00", dados: {} }], H));
  assert.ok(s[0].linhas.includes("Batimentos em repouso: 55 por minuto (antes 60) · 30 dias medidos"), s[0].linhas.join()); assert.equal(s[1].linhas.length, 1); assert.match(s[1].linhas[0], /1 vez · 1 h$/);
  assert.deepEqual(J(N.sauPreparo([], [], H)), []);
});

test("livroAno: um capítulo por mês com algo registrado; nunca foto de exame, documento ou caderneta; nascimento no dia 31 não pula mês", () => {
  const L = J(N.livroAno(REGS(), [], H)); assert.deepEqual(L.meses.map((m) => m.n), [1, 3, 6, 7]);
  const m7 = L.meses.at(-1); assert.deepEqual([m7.de, m7.ate], ["2026-11-30", H]); assert.deepEqual([m7.peso, m7.altura, m7.sono], [7.45, 67, null]); assert.deepEqual(m7.fotos, ["foto.png"]); assert.equal(m7.momentos[0].titulo, "Sentou sozinha");
  const m1 = L.meses[0]; assert.deepEqual([m1.de, m1.ate, m1.cartas[0].texto], ["2026-05-31", "2026-06-29", "Querida filha"]); assert.ok(!JSON.stringify(L).includes("doc.png") && !JSON.stringify(L).includes("exame.png"));
  const longe = N.livroAno([R("n", "nascimento", "2024-01-31", "Nascimento"), R("x", "momento", "2025-02-15", "Depois do primeiro ano")], [], H); assert.equal(longe.meses.length, 0); assert.deepEqual(J(N.livroAno([], [], H)), { nasc: null, meses: [] });
});

test("perPeriodo: entende o jeito de falar; sem período, os últimos 12 meses", () => {
  const p = (q, h = H) => { const x = N.perPeriodo(q, h); return x.de + " " + x.ate; };
  assert.equal(p("quanto gastei este mês"), "2026-12-01 2026-12-22"); assert.equal(p("no mês passado"), "2026-11-01 2026-11-30"); assert.equal(p("mês passado", "2027-01-15"), "2026-12-01 2026-12-31");
  assert.equal(p("em março"), "2026-03-01 2026-03-31"); assert.equal(p("em novembro", "2027-01-15"), "2026-11-01 2026-11-30"); assert.equal(p("em fevereiro de 2024"), "2024-02-01 2024-02-29");
  assert.equal(p("nos últimos 7 dias"), "2026-12-16 2026-12-22"); assert.equal(p("últimas 2 semanas"), "2026-12-09 2026-12-22"); assert.equal(p("semana passada"), "2026-12-14 2026-12-20"); assert.equal(p("nesta semana"), "2026-12-21 2026-12-22");
  assert.equal(p("em 2025"), "2025-01-01 2025-12-31"); assert.equal(p("este ano"), "2026-01-01 2026-12-22"); assert.equal(p("de café"), "2025-12-23 2026-12-22");
});

const COMPRAS = [{ data: "2026-03-01", produto: "Café torrado", mercado: "Loja A", quantidade: 2, unidade: "un", valor_total: 40 }, { data: "2026-05-01", descricao: "CAFE PILAO", mercado: "Loja B", quantidade: 1, unidade: "UN", valor_total: "25" },
  { data: "2026-05-01", descricao: "DESCAFEINADO", mercado: "Loja B", quantidade: 1, unidade: "UN", valor_total: 99 }, { data: "2025-05-01", produto: "Café", mercado: "Loja A", quantidade: 1, unidade: "un", valor_total: 500 }];
test("perContar: soma só o período e o produto; diz de quando a quando; nada achado é dito, não vira zero; cartão fica fora", () => {
  const c = N.perConta("Quanto gastei de cafés este ano?", H), F = N.perContar(c, { compras: COMPRAS, online: [] });
  assert.match(F[0].titulo, /de 01\/01\/2026 a 22\/12\/2026/); assert.match(F[0].resumo, /total R\$ 65,00, 2 compras, 3 un, média R\$ 21,67 por un, última 01\/05\/2026/);
  assert.ok(F.some((f) => /preço mais alto/.test(f.titulo) && /R\$ 25,00 por un em 01\/05\/2026 no Loja B/.test(f.resumo))); assert.ok(F.some((f) => /em 03\/2026/.test(f.titulo) && /40,00/.test(f.resumo)));
  assert.match(N.perContar(N.perConta("quanto gastei de vinho em março", H), { compras: COMPRAS, online: [] })[0].resumo, /nenhuma compra encontrada/);
  const lt = N.perContar(N.perConta("quanto gastei de leite este ano", H), { online: [], compras: [{ data: "2026-02-01", produto: "Leite Integral", mercado: "A", quantidade: 1, unidade: "un", valor_total: 6 }, { data: "2026-02-01", produto: "Bolo de Leite", mercado: "A", quantidade: 1, unidade: "kg", valor_total: 20 }] });
  assert.match(lt[0].resumo, /total R\$ 6,00/, "bolo de leite não é leite"); assert.ok(lt.some((f) => /não somados/.test(f.titulo) && /Bolo de Leite/.test(f.resumo)));
  for (const q of ["quanto paguei na fatura", "total do cartão este mês", "Quando comprei café pela última vez?", "Quais e-mails chegaram?"]) assert.equal(N.perConta(q, H), null, q);
  const pac = N.perFatos([F], 60); assert.match(pac.texto, /<fato id="f01" origem="Conta do RAC"/); assert.match(pac.texto, /R\$ 65,00/);
  const t = N.perContar(N.perConta("quantos treinos de musculação fiz em novembro?", H), { ativs: [{ tipo: "strength_training", inicio: "2026-11-03T10:00:00", dados: { duracao: 3600 } }, { tipo: "strength_training", inicio: "2026-11-05T10:00:00", dados: { duracao: 5400 } }, { tipo: "walking", inicio: "2026-11-05T10:00:00", dados: { distancia: 4000 } }, { tipo: "strength_training", inicio: "2026-12-05T10:00:00", dados: {} }] });
  assert.equal(t.length, 1); assert.match(t[0].resumo, /^2 atividades, 2,5 h, média de 0,5 por semana$/);
  const s = N.perContar(N.perConta("quanto dormi em média nos últimos 7 dias", H), { dias: [{ data: "2026-12-21", dados: { sono: { total: 7.5 * 3600 } } }, { data: "2026-12-20", dados: { sono: { total: 6.5 * 3600 } } }, { data: "2026-11-01", dados: { sono: { total: 3600 } } }] });
  assert.match(s[0].resumo, /média 7 h 0 min por noite, menor 6,5 h, maior 7,5 h, 2 dias medidos/);
  const on = N.perContar(N.perConta("quanto gastei de fralda este mês", H), { compras: [], online: [{ data: "2026-12-05", loja: "loja", total_pago: 150, status: "entregue", canal: "x", compras_online_itens: [{ descricao: "Fralda tamanho M", total: 120, desconto: 20 }, { descricao: "Livro", total: 50, desconto: 0 }] }, { data: "2026-12-06", loja: "loja", total_pago: 90, fora_das_contas: true, compras_online_itens: [{ descricao: "Fralda", total: 90 }] }] });
  assert.match(on[0].resumo, /total R\$ 100,00, 1 compras/, "com o desconto do item e sem a compra fora das contas");
});

test("travas: o preparo e o livro não gravam nem chamam IA; a 109 tira o calendário do backup e continua fechada", () => {
  for (const a of ["js/consulta.js", "js/livro.js", "js/imprimir.js"]) assert.doesNotMatch(ler(a), /racIA|\.insert\(|\.update\(|\.upsert\(|pessoalGravar|SB\./, a);
  const q = ler("supabase/109_backup_sem_calendario.sql"); assert.match(q, /not in \(''atalho'', ''googleMaps'', ''calendario''\)/); assert.match(q, /rac_rotina_ok\(p_segredo\) is not true/); assert.match(q, /revoke all on function public\.rac_backup_ler\(text, uuid, text\) from public, anon, authenticated;/);
  assert.equal(q.match(/create or replace function/g).length, 1); assert.ok(N.SEG_CHAVES_FORA.calendario);
});

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
for (const papel of ["dono", "casa"]) test(`telas no iPhone (${papel}): preparar consulta e livro da Olivia abrem a folha, sem rolagem lateral`, { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel, tema: papel === "dono" ? "light" : "dark", largura: 440, altura: 956, hash: "#olivia", tabelas: { registros: REGS(), bebe: [] }, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.route("**/foto-falsa/**", (r) => r.request().url().includes("foto.png") ? r.fulfill({ contentType: "image/png", body: PNG }) : r.abort());
    await pag.evaluate(() => { SB.storage.from = () => ({ createSignedUrls: async (l) => ({ data: l.map((p) => ({ path: p, signedUrl: "https://raynercarvalho.com.br/foto-falsa/" + p })) }) }); renderFamilia("olivia"); });
    const lado = () => pag.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await pag.getByRole("button", { name: "Preparar consulta" }).tap(); const c = pag.locator(".cons"); await c.waitFor({ timeout: 20000 }); assert.match(await c.innerText(), /Vitamina D · 2 gotas/);
    await c.locator("textarea").fill("Pode comer ovo?\nE o sono?"); assert.equal(await lado(), 0); if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/cons-${papel}.png` });
    await c.getByRole("button", { name: "Abrir a folha" }).tap(); await pag.locator("#impressao .cons-doc").waitFor(); assert.match(await pag.locator("#impressao").innerText(), /Pode comer ovo\?/); assert.equal(await lado(), 0);
    if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/cons-folha-${papel}.png`, fullPage: true });
    await pag.locator("#impressao").getByRole("button", { name: "Fechar" }).tap(); assert.equal(await pag.locator("#impressao").count(), 0); assert.equal(await pag.evaluate(() => document.documentElement.classList.contains("imprimindo")), false);
    await pag.getByRole("button", { name: "Mês a mês" }).tap(); const b = pag.getByRole("button", { name: "Abrir o livro" }); await b.waitFor({ timeout: 20000 }); await pag.getByLabel(/Incluir as cartas/).check(); await b.tap();
    const l = pag.locator("#impressao .livro"); await l.waitFor(); await pag.waitForFunction(() => !document.querySelector("#impressao .rac-btn--pri").disabled, null, { timeout: 20000 });
    const t = await l.innerText(); assert.match(t, /O primeiro ano/); assert.match(t, /Sentou sozinha/); assert.match(t, /Querida filha/); assert.equal(await l.locator("img").count(), 1); assert.equal(await lado(), 0);
    assert.deepEqual(await pag.evaluate(() => [...document.body.children].filter((e) => e.id !== "impressao" && e.getClientRects().length).map((e) => e.className || e.tagName)), [], "nada do aplicativo entra na folha impressa");
    if (process.env.RAC_FOTO) { await pag.screenshot({ path: `${process.env.RAC_FOTO}/livro-${papel}.png`, fullPage: true }); if (papel === "dono") await pag.pdf({ path: `${process.env.RAC_FOTO}/livro.pdf`, format: "A4" }); }
    await pag.keyboard.press("Escape"); assert.equal(await pag.locator("#impressao").count(), 0); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
