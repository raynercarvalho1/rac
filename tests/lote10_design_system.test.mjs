// Lote 10 da auditoria (21/12/2026): telas da casa no Design System. Família (Olivia, Eddie, Veículos, Documentos), Olivia (bebe), Lista, Alimentação,
// Pedidos online, Central Fiscal (com as notas do e-mail), Segurança não usam mais panel() nem ghostbtn; os estados antigos (loading/failed)
// usam as classes do rkEstado. A Central de Compras (#mercado) da casa continua como está (decisão do dono de 29/11/2026), e o Radar fica junto porque aparece dentro dela.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const CASA = ["js/familia.js", "js/bebe.js", "js/lista.js", "js/alimentacao.js", "js/compras.js", "js/fiscal.js", "js/fiscal-email.js", "js/seguranca.js"];

test("telas da casa: sem panel(), sem ghostbtn e sem o cartão .panel literal", () => {
  for (const f of CASA) { const s = ler(f);
    assert.doesNotMatch(s, /(?<![\w.$])panel\(/, f + " usa panel()"); assert.doesNotMatch(s, /ghostbtn/, f + " usa ghostbtn"); assert.doesNotMatch(s, /class:"panel[ "]/, f + " cria .panel"); }
});

test("rkPainel: o cartão do Design System com o mesmo uso do panel() (título, subtítulo, appendChild), em bloco", () => {
  const k = ler("js/kit.js");
  assert.match(k, /function rkPainel\(titulo,sub,opc\)\{[^\n]*class:"rac-card rac-card--legado"/);
  assert.match(k, /h\("h3",\{class:"rac-t-cartao",text:titulo\}\)/);
  assert.match(ler("css/rac.css"), /\.rac-card--legado\{display:block\}/);
});

test("os módulos que agora usam o kit o carregam (MOD_DEPS)", () => {
  const a = ler("js/app.js");
  for (const m of ['alimentacao:\\["kit"', 'compras:\\["kit"', 'fiscal:\\["kit"', 'seguranca:\\["kit"', 'familia:\\["fonte-familia","rascunho","kit"', 'lista:\\["kit"\\]']) assert.match(a, new RegExp(m), m);
});

test("estados antigos (loading e failed) no desenho do rkEstado, mantendo .empty para quem já procura por ela", () => {
  const a = ler("js/app.js");
  assert.match(a, /function loading\(\)\{return h\("div",\{class:"rac-estado empty",role:"status","aria-busy":"true"\}/);
  assert.match(a, /class:"rac-estado rac-estado--erro empty",role:"alert"/); assert.match(a, /class:"rac-btn rac-btn--sec",text:"Tentar de novo"/);
});

test("a Central de Compras da casa não foi tocada", () => {
  assert.match(ler("mercado.js"), /function panel\(title, sub\) \{/);
  assert.match(ler("css/rac.css"), /section:not\(#mercado\) \.panel/);
});
