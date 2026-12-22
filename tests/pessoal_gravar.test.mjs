// pessoalGravar (js/app.js) com rede ruim: a última gravação de uma chave é a que vale na conta (Feito e Desfazer em seguida, js/agenda.js), sem conflito consigo mesma;
// mudança de outro aparelho continua virando conflito. Roda o código de verdade com um banco falso que falha, demora ou perde a resposta.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const js = fs.readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), i = js.indexOf("  var gravando={}"), j = js.indexOf("  /* O que estava guardado só no navegador");
assert.ok(i > 0 && j > i, "pessoalGravar continua em js/app.js");
const T0 = "2026-01-01T00:00:00.000Z", espera = (ms) => new Promise((r) => setTimeout(r, ms));
function montar(planos, { dono = true } = {}) {   /* planos: um por upsert ("falha", "lenta", "perdida"); sem plano, dá certo */
  const conta = { valor: "inicial", atualizado: T0 }, copia = {}, upserts = [];
  const c = { console, Promise, Date, JSON, Error, clearTimeout, setTimeout: (f, ms) => setTimeout(f, ms / 20), PESSOAL: {}, SEM_TABELA: false, podePessoal: () => true, pessoalDono: () => "u", isOwner: () => dono, window: { AbortController }, AbortController, syncSelo() {}, logErro() {},
    SIS: { versao: { k: T0 }, conflitos: {} }, copiaGravar: (k, v, ok, base) => { copia.v = v; copia.ok = ok; if (base) copia.base = base; },
    SB: { from: () => ({ select: () => ({ eq: () => ({ eq: () => (c.pendurar && c.pendurar-- > 0 ? new Promise(() => {}) : espera(c.lerMs || 0).then(() => ({ data: [{ ...conta }], error: null }))) }) }),
      upsert: (l) => { const p = planos.shift(); upserts.push(l.valor); const grava = () => { conta.valor = l.valor; conta.atualizado = l.atualizado; };
        if (p === "falha") return Promise.resolve({ error: { message: "sem rede" } }); grava();
        if (p === "perdida") return espera(40).then(() => ({ error: { message: "resposta perdida" } })); return espera(p === "lenta" ? 120 : 1).then(() => ({ error: null })); } }) } };
  vm.createContext(c); vm.runInContext(js.slice(i, j), c); return { c, conta, copia, upserts };
}
for (const plano of ["falha", "lenta", "perdida", "perdida e falha"]) test("gravação seguida de outra na mesma chave, com a primeira " + plano + ": vale a última, sem conflito", async () => {
  const { c, conta, copia } = montar(plano.split(" e "));
  c.pessoalGravar("k", "feito"); await espera(35); c.pessoalGravar("k", "desfeito"); await espera(500);
  assert.equal(conta.valor, "desfeito", "na conta"); assert.deepEqual([copia.v, copia.ok, copia.base], ["desfeito", true, conta.atualizado], "na cópia deste aparelho"); assert.deepEqual({ ...c.SIS.conflitos }, {}); assert.equal(c.PESSOAL.k, "desfeito");
});
test("falha sozinha ainda tenta de novo; mudança de outro aparelho ainda vira conflito", async () => {
  const a = montar(["falha", "falha"]); a.c.pessoalGravar("k", "x"); await espera(500); assert.equal(a.conta.valor, "x"); assert.equal(a.upserts.length, 3);
  const b = montar([]); b.conta.valor = "outro aparelho"; b.conta.atualizado = "2026-02-01T00:00:00.000Z"; b.c.pessoalGravar("k", "meu"); await espera(200);
  assert.equal(b.conta.valor, "outro aparelho"); assert.equal(b.c.SIS.conflitos.k.local, "meu");
});
test("quem espera o resultado sempre recebe o da última gravação; um aviso que quebra não prende a chave", async () => {
  const a = montar(["falha"]), ditos = []; a.c.pessoalGravar("k", "1", (m) => { ditos.push(["a", m]); throw new Error("tela sumiu"); }); await espera(35); a.c.pessoalGravar("k", "2"); await espera(400);
  assert.deepEqual(ditos, [["a", ""]], "a gravação substituída (ex.: pela volta da internet) ainda avisa"); a.c.pessoalGravar("k", "3", (m) => ditos.push(["b", m])); await espera(200);
  assert.equal(a.conta.valor, "3"); assert.deepEqual(ditos[1], ["b", ""]);
});
test("rede pendurada: o prazo cancela e a gravação seguinte sobe", async () => {
  const a = montar([]); a.c.pendurar = 1; a.c.pessoalGravar("k", "1"); await espera(35); a.c.pessoalGravar("k", "2"); await espera(1500); assert.equal(a.conta.valor, "2");
});
test("a primeira sobe e a segunda falha: a cópia fica pendente, mas já com a versão da conta (sem conflito falso ao reabrir)", async () => {
  const a = montar(["lenta", "falha", "falha", "falha"]); a.c.pessoalGravar("k", "feito"); await espera(35); a.c.pessoalGravar("k", "desfeito"); await espera(900);
  assert.deepEqual([a.conta.valor, a.copia.v, a.copia.ok, a.copia.base], ["feito", "desfeito", false, a.conta.atualizado]);
});
test("casa: mudança de outra pessoa não é sobrescrita por duas gravações seguidas", async () => {
  const a = montar([], { dono: false }), ditos = []; a.conta.valor = "do dono"; a.conta.atualizado = "2026-02-01T00:00:00.000Z";
  a.c.lerMs = 60; a.c.pessoalGravar("k", "1"); await espera(40); a.c.pessoalGravar("k", "2", (m) => ditos.push(m)); await espera(300);
  assert.equal(ditos.length, 1, "avisa uma vez"); assert.equal(a.conta.valor, "do dono"); assert.match(ditos[0], /outra pessoa da casa/);
});
