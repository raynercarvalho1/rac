// Lote 6 da excelência (22/12/2026): "Preparado para você" no alto da Caixa de entrada (js/preparado.js) e as regras do NUCLEO (prepItens, dev*). Lojas e valores fictícios.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { pular, abrirApp } from "./_app_simulado.mjs";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, J = (x) => JSON.parse(JSON.stringify(x));
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const HOJE = "2026-12-20";
const M = (id, quando, assunto, end, nome) => ({ id, conta_id: "c", pasta_id: "p", uid: 1, recebida_em: quando.length > 10 ? quando : quando + "T15:00:00Z", assunto, remetente_endereco: end || "a@loja.com.br", remetente_nome: nome || "Loja" });

test("entrega: só o pedido que CHEGOU; transportadora, saiu para entrega, recorrente, comida, encaminhado e falha de envio ficam de fora", () => {
  for (const a of ["O seu pedido foi entregue", "Pedido 123 entregue.", "Seu pedido foi entregue!", "Sua compra chegou, aproveite!", "Your order has been delivered"]) assert.ok(N.devEhEntrega(M("x", HOJE, a)), a);
  for (const a of ["Pedido 123 entregue a transportadora.", "Seu pedido saiu para entrega!", "A sua encomenda está a caminho", "Entrega recorrente cancelada. Confira outras opções", "Sua nova entrega recorrente", "Não é possível entregar: Undeliverable: pedido",
    "SUA CONTA DE GÁS CHEGOU", "Seu pedido não foi entregue", "Seu pedido será entregue amanhã", "Fwd: Seu pedido foi entregue", "PR run failed: Entrega 1"]) assert.ok(!N.devEhEntrega(M("x", HOJE, a)), a);
  assert.ok(!N.devEhEntrega(M("x", HOJE, "Seu pedido foi entregue", "a@ifood.com.br")), "comida não tem devolução");
});

test("prazo: 7 dias do recebimento no dia de Brasília, aviso 2 dias antes; valor só do total e só acima de R$ 100", () => {
  assert.equal(N.prepDia("2026-12-18T01:30:00Z"), "2026-12-17", "22h30 de cá ainda é dia 17");
  assert.deepEqual(J(N.devPrazo("2026-12-17")), { ate: "2026-12-24", avisar: "2026-12-22" });
  const i = { ate: "2026-12-24", avisar: "2026-12-22" };
  assert.deepEqual(J([N.devAviso(i, "2026-12-20"), N.devAviso(i, "2026-12-22"), N.devAviso(i, "2026-12-24")]), [{ data: "2026-12-22", hora: "09:00" }, { data: "2026-12-23", hora: "09:00" }, { data: "2026-12-24", hora: "" }]);
  assert.equal(N.devValor("Subtotal R$ 300,00 Frete R$ 20,00 Total do pedido: R$ 1.320,00 em 3x de R$ 440,00"), 1320);
  assert.equal(N.devValor("Total\n\nR$ 259,90"), 259.9, "o valor na linha de baixo");
  assert.equal(N.devValor("Camisa R$ 80,00 frete R$ 150,00"), null, "sem total claro, não inventa");
  assert.equal(N.devVale(100), false); assert.equal(N.devVale(100.01), true); assert.equal(N.devVale(null), true, "sem valor, a pessoa confere"); assert.equal(N.devVale(0), true);
});

test("devDoPedido: até dois e-mails anteriores da mesma loja, sem promoção nem outra loja", () => {
  const e = M("e", "2026-12-18", "Seu pedido foi entregue", "a@envio.loja.com.br");
  const ms = [e, M("1", "2026-12-16", "Seu pedido está a caminho"), M("2", "2026-12-12", "Pedido confirmado"), M("3", "2026-12-11", "Recebemos seu pedido"), M("4", "2026-12-15", "Oferta para sua próxima compra"), M("5", "2026-12-15", "Pedido confirmado", "a@outra.com.br"), M("6", "2026-12-19", "Avalie seu pedido"), M("7", "2026-09-01", "Pedido confirmado")];
  assert.deepEqual(N.devDoPedido(e, ms).map((m) => m.id), ["1", "2"]);
});

test("prepItens: por urgência; some o que já virou aviso, foi dispensado, passou do prazo ou custou até R$ 100", () => {
  const ms = [M("d1", "2026-12-17", "Seu pedido foi entregue"), M("d2", "2026-12-10", "Seu pedido foi entregue"), M("d3", "2026-12-18", "Seu pedido foi entregue"), M("d4", "2026-12-18", "Seu pedido foi entregue"),
    M("a1", "2026-10-25", "Seu recibo da assinatura", "a@video.com", "Vídeo"), M("a2", "2026-11-24", "Seu recibo da assinatura", "a@video.com", "Vídeo"), M("v", "2026-12-01", "Reserva confirmada: Pousada", "a@booking.com"), M("n", "2026-12-02", "Nota fiscal eletrônica da sua compra")];
  const o = { msgs: ms, hoje: HOJE, valores: { d3: { valor: 80, moeda: "BRL" } }, feitos: ["d4"] };
  assert.deepEqual(J(N.prepItens(o).map((i) => [i.tipo, i.id])), [["devolucao", "dv-d1"], ["assinatura", "as-video.com-2026-12-24"], ["viagem", "vg-v"], ["notas", "notas"]]);
  assert.deepEqual(J(N.prepItens({ ...o, viagens: ["v"], notas: ["n"], ignorar: ["video.com"], lembretes: [{ id: "dv-d1" }] })), []);
  assert.equal(N.prepItens({ msgs: [M("d", "2026-12-14", "Seu pedido foi entregue")], hoje: HOJE })[0].avisar, HOJE, "aviso que já passou vira hoje");
  assert.deepEqual(J(N.prepItens({})), []);
});

test("travas: só o dono, sem IA, sem gravar no banco; e o módulo está no aplicativo", () => {
  const c = ler("js/preparado.js");
  assert.doesNotMatch(c, /racIA|\.insert\(|\.update\(|\.upsert\(|bancoOuFila/);
  assert.equal((c.match(/!isOwner\(\)/g) || []).length, 1); assert.match(ler("sw.js"), /"\.\/js\/preparado\.js","\.\/js\/fonte-preparado\.js"/);
  const f = ler("js/fonte-preparado.js"); assert.match(f, /if\(!isOwner\(\)\)return \{v:\[\]/); assert.doesNotMatch(f.replace(/\/\*[\s\S]*?\*\//g, ""), /inboxChamar|racIA|\.insert\(|\.update\(|document\.|\bh\(/, "a fonte é leve: não abre e-mail, não desenha, não grava");
  assert.match(ler("js/fiscal-email.js"), /garDaNota\(gar,id\)/, "a nota confirmada já oferece a garantia");
});

const dias = (n) => new Date(Date.now() + n * 864e5).toISOString();
const MSGS = () => [M("d1", dias(-2), "Seu pedido foi entregue", "a@lojaum.com.br", "Loja Um"), M("d2", dias(-1), "Sua compra chegou", "a@lojadois.com.br", "Loja Dois"), M("d3", dias(-1), "Seu pedido foi entregue", "a@lojatres.com.br", "Loja Três"), M("v", dias(-5), "Reserva confirmada: Pousada Azul", "a@booking.com", "Pousada Azul"), M("n", dias(-3), "Nota fiscal eletrônica da sua compra")];
/* abre numa tela neutra, troca a leitura do e-mail por textos fictícios e só então vai para a tela testada */
const abrirCaixa = async ({ tema, hash }) => {
  const a = await abrirApp({ tema, largura: 440, altura: 956, hash: "#componentes", tabelas: { pessoal: [], captura_itens: [], inbox_mensagens_ref: MSGS().map((m, i) => ({ ...m, uid: i + 1 })) }, contexto: { isMobile: true, hasTouch: true } });
  await a.pag.evaluate(() => precisa(["inbox-servico"]).then(() => { const T = { 1: "Total do pedido R$ 259,90", 2: "Obrigado", 3: "Total: R$ 49,90" }; window.inboxChamar = (op, e) => Promise.resolve({ ok: true, texto: T[e.uid] || "" }); }));
  await a.pag.evaluate((h) => { location.hash = h; }, hash); return a;
};

for (const tema of ["light", "dark"]) test(`Caixa no iPhone (${tema}): devolução, viagem e nota preparadas; salvar cria o aviso com hora e Desfazer tira; nada sozinho; sem rolagem lateral`, { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirCaixa({ tema, hash: "#caixa" });
  try {
    await pag.waitForSelector(".cx-prep .asg-item", { timeout: 20000 }); const t = await pag.textContent(".cx-prep");
    assert.match(t, /Loja Um/); assert.match(t, /259,90/); assert.match(t, /Loja Dois/); assert.match(t, /valor não encontrado no e-mail/); assert.doesNotMatch(t, /Loja Três/, "até R$ 100 não entra"); assert.match(t, /Pousada Azul/); assert.match(t, /1 nota fiscal/);
    assert.equal(await pag.evaluate(() => (PESSOAL.lembretes || []).length + (PESSOAL.preparados ? 1 : 0) + (PESSOAL.assinaturasEmail ? 1 : 0)), 0, "abrir a tela não grava nada: o valor lido fica só no aparelho");
    const li = pag.locator('[data-prep="dv-d1"]'); await li.getByRole("button", { name: "Salvar aviso" }).tap();
    const l = await pag.evaluate(() => PESSOAL.lembretes[0]); assert.equal(l.id, "dv-d1"); assert.equal(l.hora, "09:00"); assert.match(l.t, /^Devolver até .*Loja Um$/);
    if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/caixa-${tema}.png` });
    await li.getByRole("button", { name: "Desfazer" }).tap(); assert.equal(await pag.evaluate(() => PESSOAL.lembretes.length), 0);
    const d2 = pag.locator('[data-prep="dv-d2"]'); await d2.getByRole("button", { name: "Vou ficar" }).tap(); assert.deepEqual(await pag.evaluate(() => PESSOAL.preparados.feitos), ["d2"]);
    const m = await pag.evaluate(() => ({ lado: document.documentElement.scrollWidth - innerWidth, baixos: [...document.querySelectorAll(".cx-prep .rac-btn")].filter((b) => b.offsetHeight && b.offsetHeight < 44).map((b) => b.textContent), cortados: [...document.querySelectorAll(".cx-prep *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").length }));
    assert.deepEqual(m, { lado: 0, baixos: [], cortados: 0 }); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});

test("RAC Hoje: a devolução com prazo correndo vira uma linha que leva à Caixa, sem abrir nenhum e-mail (o valor ainda não foi lido)", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirCaixa({ tema: "dark", hash: "#rachoje" });
  try { const a = pag.locator(".prep-hoje").first(); await a.waitFor({ timeout: 20000 }); assert.match(await a.textContent(), /3 compras ainda podem ser devolvidas/); assert.equal(await a.getAttribute("href"), "#caixa"); await a.scrollIntoViewIfNeeded();
    if (process.env.RAC_FOTO) await pag.screenshot({ path: `${process.env.RAC_FOTO}/hoje.png` }); assert.deepEqual(erros, []); } finally { await fechar(); }
});
