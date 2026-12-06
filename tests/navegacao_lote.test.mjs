// Navegação (06/12/2026): título volta à raiz, Memórias abre na Linha do tempo, Biblioteca com Documento, grupos recolhíveis na Timeline, divisor do Inbox e voltar flutuante no computador (verificação do código-fonte).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const ler = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("tocar no nome da tela (menu, barra, título) volta à raiz, mesmo estando nela", () => {
  const app = ler("js/app.js");
  assert.match(app, /function irRaizDaTela\(alvo\)/); assert.match(app, /#side a\.it, #barra a\[data-k\]/); assert.match(app, /\$\("#ptitle"\)/);
});
test("Memórias: a Linha do tempo é a tela inicial; o Início saiu; Mapa, Álbuns e Olivia no topo; Favoritos e Lixeira no rodapé", () => {
  const m = ler("js/memorias.js");
  assert.ok(!/mmInicio/.test(m)); assert.match(m, /var f=\{"":mmLinha,linha:mmLinha/); assert.match(m, /function mmTopo\(\)/); assert.match(m, /function mmRodape\(\)/);
  for (const t of ['"Mapa"', '"Álbuns"', '"Olivia"', "#memorias/favoritos", "#memorias/lixeira"]) assert.ok(m.includes(t), t);
});
test("Biblioteca: Documento é categoria (envio de arquivo) e Editar troca Arquivo ↔ Documento; Documento existente continua", () => {
  const b = ler("js/biblioteca.js");
  assert.match(b, /\["documento","Documento"\],\["existente","Documento existente"\]/); assert.match(b, /tipo==="arquivo"\|\|tipo==="documento"\)&&!edit/);
  assert.match(b, /"aria-label":"Categoria"/); assert.match(b, /if\(d\.tipo\)mud\.tipo=d\.tipo/); assert.match(b, /tipo==="existente"\?"documento":tipo/);
});
test("Timeline: cada grupo recolhe; Recolher/Expandir tudo", () => {
  const t = ler("js/timeline.js");
  assert.match(t, /recolhidos:\{\}/); assert.match(t, /Expandir tudo/); assert.match(t, /"aria-expanded":rec\?"false":"true"/);
});
test("Inbox: divisor da coluna de contas só no computador, largura guardada pelo helper do app, sem armazenamento direto no inbox.js", () => {
  const i = ler("js/inbox.js"), css = ler("css/rac.css");
  assert.match(i, /function inboxDivisor\(janela\)/); assert.match(i, /racPrefLocal\(INB_LAT\.chave/); assert.ok(!/localStorage/.test(i));
  assert.match(css, /grid-template-columns:var\(--inb-lat,220px\)/); assert.match(css, /@media\(min-width:1181px\)\{\.inb-divisor\{display:block/);
});
test("voltar flutuante no canto inferior direito do computador", () => {
  assert.match(ler("index.html"), /@media\(min-width:861px\)\{\.voltarbtn,\.menuflut\[hidden\]~\.voltarbtn\{left:auto;right:/);
});
