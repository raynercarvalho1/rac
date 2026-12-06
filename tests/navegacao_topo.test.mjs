// Título da página: clicar nele volta à tela principal do módulo E ao topo, mesmo depois de rolar até o fim (06/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { abrir, pular } from "./_timeline_comum.mjs";
const aguardar = (pag) => pag.waitForFunction(() => document.querySelector("#timeline-view .tl-corpo-pagina") && !/Montando a sua linha do tempo/.test(document.querySelector("#timeline-view").textContent), null, { timeout: 15000 });

test("clicar no título volta ao topo da tela principal (Timeline rolada até o fim)", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrir();
  try {
    await aguardar(pag);
    await pag.evaluate(() => { document.querySelector("#timeline-view").style.minHeight = "4000px"; window.scrollTo(0, document.documentElement.scrollHeight); });
    assert.ok(await pag.evaluate(() => window.scrollY) > 500, "rolou para baixo");
    await pag.evaluate(() => document.querySelector("#ptitle").click());
    await pag.waitForFunction(() => window.scrollY === 0, null, { timeout: 5000 });
    assert.equal(await pag.evaluate(() => window.scrollY), 0);
    await pag.waitForTimeout(1200);
    assert.equal(await pag.evaluate(() => window.scrollY), 0, "continua no topo depois que a tela se redesenha");
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
