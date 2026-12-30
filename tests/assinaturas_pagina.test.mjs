// Página Assinaturas (30/12/2026; docs/assinaturas.md): regras puras (NUCLEO.ass*) e a tela no Chromium, no iPhone 16 Pro Max, claro e escuro. Tudo com nomes e valores fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { abrirApp, pular } from "./_app_simulado.mjs";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, J = (x) => JSON.parse(JSON.stringify(x)), HOJE = "2026-12-20";
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const M = (id, d, assunto, end, nome) => ({ id, conta_id: "c1", pasta_id: "p1", uid: +id.replace(/\D/g, ""), recebida_em: d + "T12:00:00Z", assunto, remetente_endereco: end || "a@video.com", remetente_nome: nome || "Vídeo Bom" });
const V = (valor, s, r) => ({ valor, moeda: "BRL", s: s || "", ...(r ? { r } : {}) });

test("assDetectar: mês sem recibo não quebra o ritmo; aviso de falha não é recibo; cancelamento e conta pessoal nem entram", () => {
  const l = ["2026-06-21", "2026-07-21", "2026-11-21", "2026-12-19"].map((d, i) => M("m" + i, d, "Seu recibo"));
  const a = N.assDetectar(l, [], HOJE)[0]; assert.deepEqual([a.estado, a.ritmo, a.recibos], ["assinatura", "mensal", 4]);
  const f = N.assDetectar([M("m1", "2026-12-01", "O pagamento da assinatura falhou")], [], HOJE)[0]; assert.deepEqual([f.estado, f.recibos, f.avisos], ["assinatura", 0, 1]);
  assert.deepEqual(J(N.assDetectar([M("m1", "2026-12-01", "Sua assinatura foi cancelada"), M("m2", "2026-12-01", "Cancelar assinatura", "alguem@gmail.com")], [], HOJE)), []);
  assert.equal(N.assDetectar([M("m1", "2026-02-01", "Fatura do canal", "a@tv.com")], [], HOJE).length, 1, "fatura de canal é assinatura");
  assert.equal(N.assDetectar([M("m1", "2026-02-01", "Sua fatura chegou", "a@energia.com")], [], HOJE).length, 0);
});

test("loja que cobra vários serviços: cada serviço lido no recibo vira uma assinatura; o ritmo escrito vale com um recibo só", () => {
  const l = [M("m1", "2026-12-05", "Seu recibo do Google Play", "x@google.com", "Google Play"), M("m2", "2026-12-08", "Seu recibo do Google Play", "x@google.com", "Google Play")], val = { m1: V(10, "Nuvem 1 (App A)", "mensal"), m2: V(90, "App B", "anual") };
  const a = N.assDetectar(l, [], HOJE, val); assert.deepEqual(J(a.map((x) => [x.nome, x.chave, x.ritmo, x.proxima, x.estado])), [["Nuvem 1 (App A)", "google.com|nuvem 1 (app a)", "mensal", "2027-01-05", "assinatura"], ["App B", "google.com|app b", "anual", "2027-12-08", "assinatura"]]);
  assert.deepEqual(N.assDetectar(l, ["google.com|app b"], HOJE, val).map((x) => x.nome), ["Nuvem 1 (App A)"], "a confirmada sai das sugestões, a outra fica");
  assert.deepEqual(J(N.assDetectar([l[0]], ["google.com|app b"], HOJE, {})), [], "recibo ainda não lido de loja com serviço confirmado espera a leitura");
});

test("assServico: nome e ritmo nos três formatos de recibo", () => {
  assert.deepEqual(J(N.assServico("Item Preço\n30 GB (Nuvem) (de Empresa LLC) R$ 4,50/mês\nTotal: R$ 4,50/mês")), { nome: "30 GB (Nuvem)", ritmo: "mensal" });
  assert.deepEqual(J(N.assServico("*Descrição* | Canal de Esportes\n*Período* | 21 de fevereiro de 2026 - 21 de fevereiro de 2027\n*Total pago* | R$ 94,90")), { nome: "Canal de Esportes", ritmo: "anual" });
  assert.deepEqual(J(N.assServico("App Store\nMúsica Plus\nMensal\nRenova em 3 de janeiro de 2027\nR$ 21,90")), { nome: "Música Plus", ritmo: "mensal" });
  assert.equal(N.assServico("Obrigado pela compra. Total R$ 30,00"), null);
});

test("É assinatura: entram os recibos já lidos; o que falta ler soma quando for lido; recibo novo soma sozinho; o antigo espera conferência; nada soma duas vezes", () => {
  const l = [M("m1", "2026-10-15", "Seu recibo"), M("m2", "2026-11-15", "Seu recibo"), M("m3", "2026-12-15", "Seu recibo")], val = { m1: V(29.9), m3: V(34.9) };
  const a = N.assDetectar(l, [], HOJE, val)[0]; let d = N.assConfirmar(null, a, val, HOJE), i = d.itens[0];
  assert.deepEqual([i.nome, i.valor, i.ritmo, i.supos, i.avisar, i.estado, i.pagos.map((p) => p.id).join()], ["Vídeo Bom", 34.9, "mensal", false, true, "ativa", "m3,m1"]); assert.deepEqual(J(d.aceitos), ["m2"]);
  assert.deepEqual(J(N.assConfirmar(d, a, val, HOJE)), J(d), "confirmar de novo não duplica");
  val.m2 = V(29.9); let r = N.assReceber(d, l, val, HOJE); assert.equal(r.mudou, true); assert.equal(r.dados.itens[0].pagos.length, 3); assert.equal(r.dados.itens[0].valor, 34.9, "recibo mais velho não muda o valor atual"); assert.deepEqual(J(r.dados.aceitos), []);
  assert.equal(N.assReceber(r.dados, l, val, HOJE).mudou, false); d = r.dados;
  const novo = M("m4", "2027-01-16", "Seu recibo"), velho = M("m5", "2026-05-15", "Seu recibo"), falhou = M("m6", "2027-01-17", "O pagamento da assinatura falhou"); Object.assign(val, { m4: V(39.9), m5: V(19.9), m6: V(39.9) });
  r = N.assReceber(d, l.concat(novo, velho, falhou), val, "2027-01-20"); i = r.dados.itens[0]; assert.deepEqual([i.pagos.length, i.valor, i.proxima], [4, 39.9, "2027-02-16"]); assert.deepEqual(r.conferir.map((c) => c.msgs.map((m) => m.id)), [["m5"]], "o antigo só entra com o toque");
  assert.deepEqual(J(N.assSubiu(i.pagos)), { de: 34.9, para: 39.9, moeda: "BRL" });
  const mao = N.assGuardar(null, { id: "mao-1", nome: "vídeo bom", ritmo: "mensal" }); assert.equal(N.assConfirmar(mao, a, val, HOJE).itens.length, 1, "a cadastrada à mão com o mesmo nome é a mesma");
});

test("encerrada: mantém o gasto, sai da previsão e avisa se chegar recibo novo; totais por moeda, sem somar moedas", () => {
  const raw = { itens: [{ id: "a", nome: "A", valor: 30, ritmo: "mensal", proxima: "2026-01-31", pagos: [{ id: "1", data: "2026-11-30", valor: 30 }, { id: "2", data: "2025-01-10", valor: 25 }] },
    { id: "b", nome: "B", valor: 120, ritmo: "anual", chaves: ["b.com"], estado: "encerrada", encerradaEm: "2026-12-01", pagos: [{ id: "3", data: "2026-03-02", valor: 120 }] }, { id: "c", nome: "C", valor: 20, moeda: "USD", ritmo: "mensal", pagos: [{ id: "4", data: "2026-12-02", valor: 20, moeda: "USD" }] }, { id: "e", nome: "E" }] };
  const r = N.assResumo(raw, HOJE); assert.deepEqual(J(r.moedas), [{ moeda: "BRL", mes: 30, ano: 360, doze: 150, total: 175 }, { moeda: "USD", mes: 20, ano: 240, doze: 20, total: 20 }]); assert.deepEqual([r.ativas, r.encerradas, r.semValor], [3, 1, 1]);
  assert.equal(r.meses.length, 12); assert.deepEqual(J(r.meses[10]), { mes: "2026-11", v: 30, n: 1 });
  const c = N.assReceber(raw, [M("m9", "2026-12-10", "Seu recibo", "x@b.com")], {}, HOJE); assert.equal(c.cobrou[0].item.nome, "B"); assert.equal(c.mudou, false, "não soma sozinho");
  const d = N.assNorm(raw); assert.equal(N.assProxima(d.itens[0], HOJE), "2026-12-31", "dia 31 não escorrega depois de fevereiro"); assert.equal(N.assProxima(d.itens[1], HOJE), null);
});

test("aviso: a renovação entra na Agenda e, 3 dias antes, no resumo da manhã; desligado ou encerrada, não", () => {
  const raw = { itens: [{ id: "a", nome: "Vídeo Bom", valor: 30, ritmo: "mensal", proxima: "2026-12-23" }, { id: "b", nome: "Muda", proxima: "2026-12-22", avisar: false }] };
  assert.deepEqual(J(N.assAgenda(raw, HOJE).map((x) => [x.data, x.t])), [["2026-12-23", "Vídeo Bom"], ["2027-01-23", "Vídeo Bom"]]);
  const av = (hoje) => N.agendaAviso({ hoje, regs: [], meds: [], pessoal: { assinaturas: raw, ultimoBackup: hoje } }).filter((e) => /renova/.test(e.t));
  assert.deepEqual(J(av("2026-12-20")), [{ data: "2026-12-23", t: "Assinatura renova: Vídeo Bom (R$ 30,00)", href: "./#assinaturas", financeiro: true }]); assert.equal(av("2026-12-19").length, 0); assert.equal(av("2027-01-20").length, 1, "o mês seguinte avisa sozinho");
});

test("consultas da busca: até 100 letras, um trimestre por vez no Gmail; iCloud não tem busca", () => {
  const g = N.assBuscas("gmail", "2026-12-30"); assert.equal(g.length, 4); assert.ok(g.every((t) => t.length <= 100)); assert.match(g[0], /after:2026\/09\/30 before:2026\/12\/31$/); assert.match(g[3], /after:2025\/12\/30 before:2026\/03\/30$/);
  assert.equal(N.assBuscas("outlook", HOJE).length, 5); assert.deepEqual(J(N.assBuscas("icloud", HOJE)), []);
});

test("código: página só do dono, sem IA, sem gravar em tabela; o resumo do servidor lê a chave", () => {
  const c = ler("js/minhas-assinaturas.js"); assert.match(c, /if\(!isOwner\(\)\)\{root\.appendChild\(rkEstado/); assert.doesNotMatch(c, /racIA|\.insert\(|\.update\(|\.upsert\(|\.delete\(|panel\(|ghostbtn/);
  assert.doesNotMatch(ler("js/rotas.js").match(/\{id:"assinaturas"[^\n]*/)[0], /casa:/); assert.match(ler("supabase/functions/garmin/index.ts"), /"contas", "assinaturas"/); assert.match(ler("sw.js"), /minhas-assinaturas\.js/);
});

const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const MSGS = () => [M("m1", dia(-65), "Seu recibo"), M("m2", dia(-35), "Seu recibo"), M("m3", dia(-5), "Seu recibo"), M("m4", dia(-10), "Seu recibo do Google Play", "x@google.com", "Google Play")];
const TEXTO = { 1: "Total R$ 29,90", 2: "Total R$ 29,90", 3: "Total R$ 34,90", 4: "100 GB (Nuvem) R$ 9,99/mês\nTotal: R$ 9,99/mês" };
const medir = (pag) => pag.evaluate(() => ({ lado: document.documentElement.scrollWidth - innerWidth, baixos: [...document.querySelectorAll("#assinaturas .rac-btn,#assinaturas .mas-marca")].filter((b) => b.offsetHeight && b.offsetHeight < 44).map((b) => b.textContent) }));

for (const tema of ["light", "dark"]) test(`Assinaturas no iPhone (${tema}): confirma com um toque, soma, avisa, busca as antigas, encerra e desfaz; sem rolagem lateral`, { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: 440, altura: 956, hash: "#componentes", tabelas: { pessoal: [], inbox_mensagens_ref: MSGS(), inbox_contas: [{ id: "c1", apelido: "Pessoal", provedor: "gmail", estado: "ativa" }, { id: "c2", apelido: "Casa", provedor: "icloud", estado: "ativa" }] }, contexto: { isMobile: true, hasTouch: true } });
  const foto = async (n) => { if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/ass-${n}-${tema}.png`, fullPage: true }); };
  try {
    await pag.evaluate((T) => precisa(["inbox-servico"]).then(() => { window.PEDIDOS = []; window.inboxChamar = (op, e) => { window.PEDIDOS.push(op + ":" + (e.termo || e.uid)); return Promise.resolve(op === "buscar_mensagens" ? { ok: true, ids: [] } : { ok: true, texto: T[e.uid] || "" }); }; location.hash = "#assinaturas"; }), TEXTO);
    await pag.waitForSelector('#assinaturas [data-dom="google.com|100 gb (nuvem)"]', { timeout: 20000 });
    assert.equal(await pag.evaluate(() => PESSOAL.assinaturas), undefined, "abrir a página não confirma nada"); await foto("1-confirmar");
    await pag.getByRole("button", { name: "É assinatura: Vídeo Bom" }).tap(); await pag.waitForSelector(".mas-ativas .mas-item");
    assert.deepEqual(await pag.evaluate(() => { const i = PESSOAL.assinaturas.itens[0]; return [i.nome, i.valor, i.pagos.length, i.avisar]; }), ["Vídeo Bom", 34.9, 3, true]);
    await pag.getByRole("button", { name: "É assinatura: 100 GB (Nuvem)" }).tap(); await pag.waitForFunction(() => document.querySelectorAll(".mas-ativas .mas-item").length === 2);
    const k = (await pag.textContent(".mas-kpis")).replace(/\u00a0/g, " "); assert.match(k, /Gasto em 12 mesesR\$ 104,69/); assert.match(k, /Previsão por mêsR\$ 44,89/); assert.match(await pag.textContent("#assinaturas"), /O preço de Vídeo Bom subiu/);
    assert.deepEqual(await medir(pag), { lado: 0, baixos: [] }); await foto("2-ativas");
    await pag.evaluate(() => { SB.from = ((f) => (t) => { const q = f(t); if (t === "inbox_mensagens_ref") { const th = q.then; q.then = (ok, no) => th.call(q, (r) => ok({ ...r, data: r.data.concat([{ id: "m5", conta_id: "c1", pasta_id: "p1", uid: 5, recebida_em: new Date(Date.now() - 95 * 864e5).toISOString(), assunto: "Seu recibo", remetente_endereco: "a@video.com", remetente_nome: "Vídeo Bom" }]) }), no); } return q; })(SB.from); const c = window.inboxChamar; window.inboxChamar = (op, e) => op === "buscar_mensagens" ? (window.PEDIDOS.push(op + ":" + e.termo), Promise.resolve({ ok: true, ids: ["m5"] })) : e.uid === 5 ? Promise.resolve({ ok: true, texto: "Total R$ 27,90" }) : c(op, e); });
    await pag.locator(".mas-buscar").tap(); await pag.waitForSelector(".mas-conferir", { timeout: 20000 });
    assert.equal(await pag.evaluate(() => PEDIDOS.filter((p) => p.startsWith("buscar")).length), 4, "só o Gmail é consultado, um trimestre por vez"); assert.match(await pag.textContent("#assinaturas"), /1 e-mail antigo encontrado.*Em Casa só dá para ver/);
    assert.equal(await pag.evaluate(() => PESSOAL.assinaturas.itens[0].pagos.length), 3, "o antigo espera a conferência"); await foto("3-conferir");
    await pag.getByRole("button", { name: "Somar 1 recibo" }).tap(); assert.equal(await pag.evaluate(() => PESSOAL.assinaturas.itens[0].pagos.length), 4);
    const li = pag.locator('.mas-item[data-ass="as-video.com"]'); await li.getByRole("button", { name: "Detalhes de Vídeo Bom" }).tap(); assert.deepEqual(await medir(pag), { lado: 0, baixos: [] }); await foto("4-detalhes");
    await li.getByText("Informar um pagamento").tap(); await li.locator("#mas-pv").fill("15,00"); await li.locator("#mas-pd").fill(dia(-200)); await li.getByRole("button", { name: "Somar pagamento" }).tap();
    assert.deepEqual(await pag.evaluate(() => { const i = PESSOAL.assinaturas.itens[0]; return [i.pagos.length, i.valor]; }), [5, 34.9]);
    await li.getByRole("button", { name: "Encerrar" }).tap(); assert.equal(await pag.evaluate(() => PESSOAL.assinaturas.itens[0].estado), "encerrada"); assert.match(await pag.textContent("#assinaturas"), /Encerradas \(1\)/);
    await pag.locator(".rac-alerta--ok").getByRole("button", { name: "Desfazer" }).tap(); assert.equal(await pag.evaluate(() => PESSOAL.assinaturas.itens[0].estado), "ativa");
    await pag.getByRole("button", { name: "+ Nova assinatura" }).tap(); await pag.getByRole("button", { name: "Salvar assinatura" }).tap(); assert.match(await pag.textContent(".mas-form"), /Escreva o nome da assinatura/); await foto("5-form");
    await pag.locator("#mas-nome").fill("Clube Fictício"); await pag.locator("#mas-valor").fill("120"); await pag.locator("#mas-ritmo").selectOption("anual"); await pag.locator("#mas-prox").fill(dia(3)); assert.deepEqual(await medir(pag), { lado: 0, baixos: [] });
    await pag.getByRole("button", { name: "Salvar assinatura" }).tap(); assert.deepEqual(await pag.evaluate(() => { const i = PESSOAL.assinaturas.itens[2]; return [i.nome, i.valor, i.ritmo, i.pagos.length]; }), ["Clube Fictício", 120, "anual", 0]);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("a Fernanda não vê Assinaturas no menu nem na página", { skip: pular, timeout: 60000 }, async () => {
  const { pag, fechar } = await abrirApp({ papel: "casa", largura: 440, altura: 956, hash: "#assinaturas" });
  try { assert.equal(await pag.evaluate(() => document.querySelector("#assinaturas-view").textContent.trim()), ""); assert.equal(await pag.evaluate(() => { const a = document.querySelector('.side a[data-k="assinaturas"]'); return !!a && getComputedStyle(a).display !== "none"; }), false); } finally { await fechar(); }
});
