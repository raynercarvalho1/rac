// Lote 4 do plano de excelência (22/12/2026): um cabeçalho por tela, despesa em três campos, câmera direta e textos de bastidor fora.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import { execFileSync } from "node:child_process";
const RAIZ = new URL("../", import.meta.url).pathname, ler = (p) => fs.readFileSync(RAIZ + p, "utf8");
globalThis.window = globalThis.window || {}; await import("../nucleo.js"); const N = (globalThis.window.RACnucleo || globalThis.RACnucleo);
const { pular, abrirApp } = await import("./_app_simulado.mjs");

test("conta do lançamento novo: a pedida, senão a última usada, senão a única; nunca uma que saiu da lista", () => {
  const l = [["c:1", "A"], ["k:2", "B"]];
  assert.equal(N.mfOndePadrao(l, "k:2", "c:1"), "k:2"); assert.equal(N.mfOndePadrao(l, "", "c:1"), "c:1"); assert.equal(N.mfOndePadrao(l, "", "c:9"), ""); assert.equal(N.mfOndePadrao([["c:1", "A"]], "", null), "c:1"); assert.equal(N.mfOndePadrao([], "", "c:1"), "");
});
test("ação de câmera: bem formada, e a nota fiscal abre a câmera direto; PDF e XML têm a própria ação", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(N.acIr("camera:#fiscal"))), { tipo: "camera", hash: "#fiscal", rota: "fiscal" }); assert.match(ler("js/acoes.js"), /id:"nota-fiscal"[^\n]*ir:"camera:#fiscal"/); assert.match(ler("js/acoes.js"), /id:"nota-arquivo"[^\n]*ir:"#fiscal"/);
});
test("notícias: marcação dentro de atributo não vaza no resumo", () => {
  const py = "import sys;sys.path.insert(0,'scripts')\nimport atualizar_newsletter as a\nprint(a.limpar('<p>Oi <img src=\"x\" data-image-caption=\"&lt;p&gt;Leg&lt;/p&gt;\" alt=\"a\">texto &amp; mais</p>'))\nprint(a.limpar('&lt;img data-image-caption=\"<p>x</p>\" /&gt; fim'))\nprint(a.limpar('5 < 6 e 7 > 2'))\nimport time;t=time.time();[a.limpar(x) for x in ('<a'*20000,'<a'+'x'*40000,'<a \"'*5000)];print('ok' if time.time()-t<5 else 'lento')";
  assert.deepEqual(execFileSync("python3", ["-B", "-c", py], { cwd: RAIZ, encoding: "utf8" }).trim().split("\n"), ["Oi texto & mais", "fim", "5 < 6 e 7 > 2", "ok"]);
});
test("textos de bastidor não aparecem nas telas", () => {
  assert.doesNotMatch(ler("js/ajustes.js"), /decisão sua/); assert.doesNotMatch(ler("js/newsletter.js") + ler("js/app.js") + ler("js/hoje.js"), /text:"Detalhe técnico/); assert.doesNotMatch(ler("js/newsletter.js"), /modo é decidido pelo servidor/);
});
test("celular do dono: um cabeçalho por tela, uma busca só e a foto da nota chega à Central Fiscal", { skip: pular, timeout: 90000 }, async () => {
  const { pag, erros, fechar } = await abrirApp({ papel: "dono", tema: "light", largura: 440, altura: 956, hash: "#sinais" });
  try {
    await pag.waitForSelector(".wk-hero--pag");
    const m = await pag.evaluate(() => { const b = document.querySelector(".wk-hero--pag .rac-btn"), c = getComputedStyle(b), v = (e) => !!e && getComputedStyle(e).display !== "none"; return { h2: document.querySelector(".wk-hero--pag h2").getBoundingClientRect().height, cor: c.color, fundo: c.backgroundColor, lupas: [v(document.querySelector("#hdbusca > #buscabtn")), v(document.querySelector("#hdbusca .search"))], over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    assert.ok(m.h2 <= 1, "o título repetido fica só para o leitor de tela"); assert.notEqual(m.cor, m.fundo); assert.notEqual(m.cor, "rgb(255, 255, 255)", "o botão se lê no fundo claro"); assert.deepEqual(m.lupas, [true, false], "uma lupa só, no topo"); assert.ok(m.over <= 0);
    await pag.evaluate(() => { location.hash = "#compras"; }); await pag.waitForFunction(() => document.getElementById("ptitle").textContent === "Pedidos online");
    await pag.click("#barracap"); const escolha = pag.waitForEvent("filechooser"); await pag.click('#capfundo [data-acao="nota-fiscal"] >> nth=0');
    await (await escolha).setFiles({ name: "nota.jpg", mimeType: "image/jpeg", buffer: Buffer.from([255, 216, 255, 217]) });
    await pag.waitForFunction(() => location.hash === "#fiscal" && /1 foto pronta/.test(document.getElementById("fiscal-view").textContent));
    /* a segunda foto soma, e um redesenho da página não perde nenhuma */
    await pag.evaluate(() => { location.hash = "#compras"; }); await pag.waitForFunction(() => document.getElementById("ptitle").textContent === "Pedidos online");
    await pag.click("#barracap"); const outra = pag.waitForEvent("filechooser"); await pag.click('#capfundo [data-acao="nota-fiscal"] >> nth=0'); const fc = await outra;
    await fc.setFiles({ name: "nota2.jpg", mimeType: "image/jpeg", buffer: Buffer.from([255, 216, 255, 217]) });
    await pag.waitForFunction(() => /2 fotos prontas/.test(document.getElementById("fiscal-view").textContent));
    await pag.evaluate(() => renderFiscal()); await pag.waitForFunction(() => /2 arquivos recuperados/.test(document.getElementById("fiscal-view").textContent)); assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
