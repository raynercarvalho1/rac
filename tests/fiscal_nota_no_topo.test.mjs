// Central Fiscal (pedido do dono, 21/12/2026): a nota lida aparece logo abaixo da escolha do arquivo, com os itens à vista (quantidade × unitário, desconto e total).
// Chromium com o app simulado em 440 × 956, dono e casa, claro e escuro. RAC_CAPTURAS=<pasta> guarda as telas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pular, abrirApp } from "./_app_simulado.mjs";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;

const b43 = "35" + "2612" + "11222333000181" + "65" + "001" + "000000123" + "1" + "12345678", CHAVE = b43 + N.nfDvChave(b43);
const NOMES = ["ARROZ TIPO 1 5KG", "FEIJAO CARIOCA 1KG", "BANANA PRATA KG", "LEITE INTEGRAL 1L", "REFRIGERANTE COLA ZERO ACUCAR GARRAFA PET 2 LITROS", "PAPEL HIGIENICO 12 ROLOS", "CAFE TORRADO 500G", "SABONETE 90G", "QUEIJO MUSSARELA KG"];
function xml(n) {
  let soma = 0, det = "";
  for (let i = 0; i < n; i++) {
    const q = i === 2 ? 0.755 : 1 + (i % 3), v = 10 + i, t = Math.round(q * v * 100) / 100, d = i === 1 ? 1.5 : 0; soma += t;
    det += `<det nItem="${i + 1}"><prod><cProd>${i + 1}</cProd><xProd>${NOMES[i % NOMES.length]}</xProd><qCom>${q}</qCom><uCom>${i === 2 ? "KG" : "UN"}</uCom><vUnCom>${v}.00</vUnCom><vProd>${t.toFixed(2)}</vProd>${d ? `<vDesc>${d.toFixed(2)}</vDesc>` : ""}</prod></det>`;
  }
  const desc = n > 1 ? 1.5 : 0, tot = (soma - desc).toFixed(2);
  return `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${CHAVE}" versao="4.00"><ide><cUF>35</cUF><mod>65</mod><serie>1</serie><nNF>123</nNF><dhEmi>2026-12-21T10:00:00-03:00</dhEmi><tpEmis>1</tpEmis></ide><emit><CNPJ>11222333000181</CNPJ><xNome>MERCADO EXEMPLO LTDA</xNome><enderEmit><UF>SP</UF></enderEmit></emit>${det}<total><ICMSTot><vProd>${soma.toFixed(2)}</vProd><vDesc>${desc.toFixed(2)}</vDesc><vFrete>0.00</vFrete><vOutro>0.00</vOutro><vNF>${tot}</vNF></ICMSTot></total><pag><detPag><tPag>03</tPag><vPag>${tot}</vPag></detPag></pag></infNFe><protNFe><infProt><cStat>100</cStat><nProt>135260000000001</nProt><chNFe>${CHAVE}</chNFe></infProt></protNFe></NFe></nfeProc>`;
}
const ler = async (pag, n) => {
  await pag.locator('#fiscal-view input[type=file][multiple]').setInputFiles({ name: "nota" + n + ".xml", mimeType: "text/xml", buffer: Buffer.from(xml(n)) });
  await pag.waitForFunction(() => { const b = [...document.querySelectorAll("#fiscal .fxlidas button")].find((x) => x.textContent === "Estou de acordo"); return b && !b.disabled; }, null, { timeout: 15000 });
};

for (const [papel, tema] of [["dono", "dark"], ["casa", "light"]]) {
  test(`a nota lida fica logo abaixo do envio, com os itens e valores à vista (${papel}, ${tema})`, { skip: pular, timeout: 90000 }, async () => {
    const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#fiscal" });
    try {
      await pag.waitForSelector("#fiscal-view input[type=file][multiple]"); await ler(pag, 9);
      const r = await pag.evaluate(() => {
        const raiz = document.querySelector("#fiscal-view"), corpo = raiz.querySelector(".fxlidas"), topo = corpo.previousElementSibling, ul = corpo.querySelector("ul.fxitens"), lis = [...ul.children];
        const st = [...topo.querySelectorAll("[role=status]")].pop().getBoundingClientRect(), c = corpo.getBoundingClientRect();
        return { indice: [...raiz.children].indexOf(corpo), envio: !!topo.querySelector("input[type=file]"), vao: Math.round(c.top - st.bottom), visivel: ul.getClientRects().length > 0 && !ul.closest("details"), n: lis.length, t1: lis[1].innerText, t2: lis[2].innerText,
          cortado: lis.filter((l) => l.scrollWidth > l.clientWidth + 1).length, lateral: document.documentElement.scrollWidth > innerWidth + 1,
          antes: !!(ul.compareDocumentPosition([...corpo.querySelectorAll("button")].find((b) => b.textContent === "Estou de acordo")) & Node.DOCUMENT_POSITION_FOLLOWING) };
      });
      assert.equal(r.indice, 1); assert.ok(r.envio, "o quadro de cima é o da escolha do arquivo"); assert.ok(r.vao >= 0 && r.vao < 80, "colada ao envio: " + r.vao + " px");
      assert.ok(r.visivel, "os itens não dependem de abrir nada"); assert.equal(r.n, 9); assert.ok(r.antes, "itens antes do Estou de acordo");
      assert.match(r.t1, /FEIJAO CARIOCA 1KG[\s\S]*2 UN × R\$\s11,00[\s\S]*Desconto: − R\$\s1,50[\s\S]*R\$\s2\d,\d\d/); assert.match(r.t2, /0,755 KG × R\$\s12,00[\s\S]*R\$\s9,06/);
      assert.equal(r.cortado, 0); assert.equal(r.lateral, false);
      if (process.env.RAC_CAPTURAS) { await pag.evaluate(() => { const b = [...document.querySelectorAll("#fiscal button")].find((x) => x.textContent === "Ler as notas escolhidas"); scrollTo(0, b.getBoundingClientRect().top + scrollY - 150); }); await pag.waitForTimeout(400); await pag.screenshot({ path: `${process.env.RAC_CAPTURAS}/a-${papel}-${tema}.png` });
        await pag.evaluate(() => scrollBy(0, 720)); await pag.waitForTimeout(400); await pag.screenshot({ path: `${process.env.RAC_CAPTURAS}/b-${papel}-${tema}.png` }); }
      /* nota comprida: os primeiros 12 à vista e o resto recolhido */
      if (papel === "dono") { await ler(pag, 30); const g = await pag.evaluate(() => { const b = document.querySelector("#fiscal .fxitensbox"); return { v: b.querySelector("ul.fxitens").children.length, s: b.querySelector("details.fxmais summary").textContent, r: b.querySelectorAll("details.fxmais li").length }; }); assert.deepEqual(g, { v: 12, s: "Ver os outros 18 itens", r: 18 }); }
      assert.deepEqual(erros, []);
    } finally { await fechar(); }
  });
}
