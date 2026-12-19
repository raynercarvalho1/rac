// Saúde, Lote 2 (18/12/2026): km das caminhadas por semana, mapa de calor e progressão por exercício de força. Dados inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { N, HOJE, dia, ativ } from "./_saude_ambiente.mjs";

test("sauKmSemanas: km de caminhada por semana (seg a dom), sem os treinos; semana sem caminhada = 0", () => {
  const a = [ativ(1, dia(0), "walking", { distancia: 3200 }), ativ(2, dia(0), "walking", { distancia: 1850 }), ativ(3, dia(-7), "casual_walking", { distancia: 2000 }), ativ(4, dia(0), "strength_training", { distancia: 900 }), ativ(5, dia(1), "walking", { distancia: 5000 })];
  const s = N.sauKmSemanas(a, HOJE, 4);
  assert.equal(s.length, 4); assert.equal(s[3].sem, N.pnSemana(HOJE));
  assert.deepEqual([s[3].km, s[3].n], [5.1, 2], "a musculação e o dia futuro não entram");
  assert.deepEqual([s[2].km, s[2].n], [2, 1]); assert.deepEqual([s[0].km, s[0].n], [0, 0]);
  assert.equal(N.sauKmSemanas(null, HOJE, 2).length, 2);
});
test("sauCalorPontos: os pontos das rotas dos treinos dados; inválidos e 0,0 ficam de fora", () => {
  const a = [ativ(1, dia(0), "walking"), ativ(2, dia(0), "walking"), ativ(3, dia(0), "walking")];
  const p = N.sauCalorPontos(a, { 1: [[-23.5, -47.4], [0, 0], ["x", 1]], 2: [[-23.6, -47.5]], 9: [[1, 1]] });
  assert.deepEqual(p, [[-23.5, -47.4], [-23.6, -47.5]]); assert.deepEqual(N.sauCalorPontos(a, null), []);
});
test("sauSeriesTreino: peso e nome digitados vencem os do relógio; peso 0 vira sem peso", () => {
  const l = N.sauSeriesTreino({ series: [{ ex: "Supino", reps: 10, kg: 30 }, { ex: "Musculação", reps: 8 }, { ex: "Remada", reps: 12, kg: 0 }], ajustes: { 1: { kg: 20, ex: "Rosca" }, 2: { kg: 0 } } });
  assert.deepEqual(l.map((q) => [q.ex, q.reps, q.kg, q.digitado]), [["Supino", 10, 30, false], ["Rosca", 8, 20, true], ["Remada", 12, null, false]]);
  assert.deepEqual(N.sauSeriesTreino(null), []);
});
test("sauForca: sessões por exercício, maior peso, volume e tendência das 3 últimas contra as 3 anteriores", () => {
  const ativs = [], S = {};
  for (let i = 0; i < 6; i++) { const id = 100 + i; ativs.push(ativ(id, dia(-30 + i * 5), "strength_training"));
    S[id] = { series: [{ ex: "Supino", reps: 10, kg: 40 + (i >= 3 ? 5 : 0) }, { ex: "Supino", reps: 8, kg: 40 }, { ex: "Musculação", reps: 15 }], ajustes: {} }; }
  ativs.push(ativ(999, dia(-1), "strength_training"));   // sem linha de séries: não entra
  const f = N.sauForca(ativs, S), sup = f[0];
  assert.equal(sup.ex, "Supino"); assert.equal(sup.n, 6); assert.equal(sup.series, 12); assert.equal(sup.melhorKg, 45); assert.equal(sup.ultima, dia(-5));
  assert.equal(sup.sessoes[5].volume, 10 * 45 + 8 * 40); assert.equal(sup.sessoes[0].repsSerie, 9);
  assert.deepEqual(sup.tendencia, { estado: "subindo", medida: "peso", ant: 40, rec: 45 });
  assert.equal(f[f.length - 1].ex, "Musculação", "o não identificado fica por último"); assert.equal(f[f.length - 1].tendencia.medida, "repeticoes");
  assert.equal(f[f.length - 1].tendencia.estado, "estavel");
  const pouco = N.sauForca(ativs.slice(0, 3), S); assert.equal(pouco[0].tendencia.estado, "insuficiente");
  assert.deepEqual(N.sauForca(null, null), []); assert.doesNotThrow(() => N.sauForca([null, { id: 1 }], { 1: { series: "x" } }));
});
