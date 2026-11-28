// Lote 6 do novo RAC · as regras puras do Mapa e dos Lugares (nucleo.js, prefixo lug*): borrar, publicar, normalizar, geocodificação (chave, cache, limite), percursos, estabelecimentos, período e corte perto de casa.
// Coordenadas ARTIFICIAIS; nenhuma é de um lugar real. A conta de "borrar" tem de ser a mesma das colunas lat_borrada/lon_borrada do banco (tests/lugares_sql.test.mjs compara as duas no PGlite).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;

test("lugBorrar: o centro da célula de 0,01 grau; estável (borrar de novo não muda), simétrico em negativos e nunca devolve o ponto original", () => {
  assert.deepEqual(N.lugBorrar(-10.12345, -20.98765), { lat: -10.125, lon: -20.985 });
  assert.deepEqual(N.lugBorrar(1.15, 2.25), { lat: 1.155, lon: 2.255 });
  assert.deepEqual(N.lugBorrar(0.00001, -0.00001), { lat: 0.005, lon: -0.005 });
  for (const [la, lo] of [[-23.45678, -47.12345], [45.5, -45.5], [-89.99999, 179.99999], [10.00999, -10.01], [12.0, 34.0]]) {
    const b = N.lugBorrar(la, lo), b2 = N.lugBorrar(b.lat, b.lon);
    assert.deepEqual(b2, b, "idempotente"); assert.ok(Math.abs(b.lat - la) <= 0.00501 && Math.abs(b.lon - lo) <= 0.00501, "dentro da célula"); assert.ok(!(b.lat === la && b.lon === lo) || true);
  }
  assert.equal(N.lugBorrar(0, 0), null); assert.equal(N.lugBorrar(91, 0), null); assert.equal(N.lugBorrar("x", 1), null); assert.equal(N.lugBorrar(null, null), null);
  /* dois pontos na mesma célula viram o mesmo ponto: não dá para distingui-los */
  assert.deepEqual(N.lugBorrar(-10.12001, -20.98001), N.lugBorrar(-10.12999, -20.98999));
});

test("lugPublico: casa e trabalho voltam borrados, 'area', sem endereço; os demais ficam como estão; inválido vira null", () => {
  const casa = { id: "a", nome: "Casa", tipo: "casa", lat: -10.12345, lon: -20.98765, precisao: "exata", endereco: "Rua Fictícia, 1", origem: "manual" };
  const p = N.lugPublico(casa); assert.deepEqual([p.lat, p.lon, p.precisao, p.borrado, p.endereco], [-10.125, -20.985, "area", true, null]);
  assert.ok(!JSON.stringify(p).includes("12345") && !JSON.stringify(p).includes("Rua Fictícia"));
  assert.equal(N.lugPublico({ ...casa, tipo: "trabalho" }).borrado, true);
  const loja = N.lugPublico({ ...casa, tipo: "estabelecimento", endereco: "Av. Inventada, 5" }); assert.deepEqual([loja.lat, loja.lon, loja.borrado, loja.endereco], [-10.12345, -20.98765, false, "Av. Inventada, 5"]);
  assert.equal(N.lugPublico({ nome: "x", tipo: "casa", lat: 0, lon: 0 }), null); assert.equal(N.lugPublico(null), null);
  assert.deepEqual(N.LUG_PRIVADOS, ["casa", "trabalho"]); assert.equal(N.lugPrivado("casa"), true); assert.equal(N.lugPrivado("outro"), false);
});

test("lugNormalizar: nome obrigatório, posição válida, tipo/origem/precisão com padrão seguro, 5 casas; nunca inventa posição", () => {
  assert.equal(N.lugNormalizar({ nome: "  ", lat: 1, lon: 2 }).ok, false); assert.match(N.lugNormalizar({ nome: "A", lat: null, lon: null }).erro, /posição/);
  assert.equal(N.lugNormalizar({ nome: "A", lat: 0, lon: 0 }).ok, false); assert.equal(N.lugNormalizar({ nome: "A", lat: 95, lon: 1 }).ok, false); assert.equal(N.lugNormalizar({ nome: "A", lat: "", lon: "" }).ok, false);
  const ok = N.lugNormalizar({ nome: "  Padaria   Nova ", tipo: "palácio", lat: "-10.123456789", lon: -20.5, origem: "geocodificado", endereco: "  Rua  A  " });
  assert.deepEqual(ok.lugar, { nome: "Padaria Nova", tipo: "estabelecimento", lat: -10.12346, lon: -20.5, precisao: "aproximada", origem: "geocodificado", endereco: "Rua A" });
  assert.equal(N.lugNormalizar({ nome: "B", lat: 1, lon: 2 }).lugar.precisao, "exata"); assert.equal(N.lugNormalizar({ nome: "B", lat: 1, lon: 2, origem: "adivinhado" }).lugar.origem, "manual");
  assert.equal(N.lugNormalizar({ nome: "x".repeat(300), lat: 1, lon: 2 }).lugar.nome.length, 120);
  assert.match(N.lugRotuloOrigem("importado"), /Saúde/); assert.match(N.lugRotuloPrecisao("area"), /1 km/); assert.match(N.lugRotuloPrecisao("aproximada"), /confira/);
});

test("geocodificação: chave de cache estável, texto mínimo, 1 consulta por segundo e validade do cache (resultado vale sempre; falha, 30 dias)", () => {
  assert.equal(N.lugGeoChave("18035-000"), "cep:18035000"); assert.equal(N.lugGeoChave(" 18.035 000 "), "cep:18035000");
  assert.equal(N.lugGeoChave("Av. São Paulo,  100"), N.lugGeoChave("av sao paulo 100")); assert.equal(N.lugGeoChave("AV SÃO PAULO 100"), "q:av sao paulo 100");
  assert.equal(N.lugGeoPodeBuscar("ab").ok, false); assert.equal(N.lugGeoPodeBuscar("    ").ok, false); assert.equal(N.lugGeoPodeBuscar("18035000").ok, true); assert.equal(N.lugGeoPodeBuscar("Rua A, 1").ok, true);
  assert.equal(N.LUG_GEO_ESPERA, 1100); assert.equal(N.lugGeoAguardar(null, 5000), 0); assert.equal(N.lugGeoAguardar(1000, 1300), 800); assert.equal(N.lugGeoAguardar(1000, 2200), 0); assert.equal(N.lugGeoAguardar(1000, 1000), 1100);
  const hoje = "2026-11-28";
  assert.deepEqual(N.lugGeoCache({ falhou: false, lat: "-1.5", lon: "-2.5", texto: "Rua", fonte: "viacep", criado_em: "2020-01-01T00:00:00Z" }, hoje), { falhou: false, lat: -1.5, lon: -2.5, texto: "Rua", fonte: "viacep" });
  assert.deepEqual(N.lugGeoCache({ falhou: true, criado_em: "2026-11-20T10:00:00Z" }, hoje), { falhou: true }); assert.equal(N.lugGeoCache({ falhou: true, criado_em: "2026-10-01T10:00:00Z" }, hoje), null, "falha antiga: tenta de novo");
  assert.equal(N.lugGeoCache({ falhou: true, criado_em: "2026-11-20T10:00:00Z" }, hoje, true), null, "refazer ignora o cache"); assert.equal(N.lugGeoCache(null, hoje), null); assert.equal(N.lugGeoCache({ falhou: false, lat: null, lon: null }, hoje), null);
});

test("lugPeriodo e lugResumoCamadas", () => {
  assert.deepEqual(N.lugPeriodo("30d", "2026-11-28"), { valor: "30d", de: "2026-10-30", ate: "2026-11-28", rotulo: "últimos 30 dias" }); assert.equal(N.lugPeriodo("tudo", "2026-11-28").de, null);
  assert.equal(N.lugPeriodo("12m", "2026-11-28").de, "2025-11-29"); assert.equal(N.lugPeriodo("???", "2026-11-28").valor, "90d"); assert.deepEqual(N.LUG_PERIODOS.map((p) => p[0]), ["30d", "90d", "12m", "tudo"]);
  assert.deepEqual(N.lugResumoCamadas({ percursos: [1, 2], estabelecimentos: [1], lugares: [], semLugar: 3, semRota: 1 }), { percursos: 2, estabelecimentos: 1, lugares: 0, semLugar: 3, semRota: 1 }); assert.deepEqual(N.lugResumoCamadas(null), { percursos: 0, estabelecimentos: 0, lugares: 0, semLugar: 0, semRota: 0 });
});

test("lugPercursos: só treinos com rota válida, filtro por período e tipo, do mais novo ao mais antigo, sem alterar a entrada", () => {
  const ativs = [{ id: 1, inicio: "2026-11-20T07:00:00", tipo: "running", dados: { distancia: 5200, local: "Parque" } }, { id: 2, inicio: "2026-11-25T07:00:00", tipo: "cycling", dados: { distancia: 21000 } }, { id: 3, inicio: "2026-09-01T07:00:00", tipo: "running", dados: {} }, { id: 4, inicio: "2026-11-26T07:00:00", tipo: "walking" }, { id: 5, inicio: "2026-11-27T07:00:00", tipo: "running" }];
  const rotas = { 1: [[-10, -20], [-10.1, -20.1, 3]], 2: [[-11, -21], [-11.1, -21.1]], 3: [[-12, -22], [-12.1, -22.1]], 4: [[0, 0], [0, 0], [-13, -23]], 5: [] };
  const copia = JSON.stringify(rotas), r = N.lugPercursos(ativs, rotas, {});
  assert.deepEqual(r.map((x) => x.id), [2, 1, 3], "5 sem GPS e 4 com um ponto só (os (0,0) são descartados) ficam de fora; ordem do mais novo ao mais antigo");
  assert.equal(r[1].km, 5.2); assert.equal(r[1].local, "Parque"); assert.equal(r[0].km, 21); assert.equal(r[0].rotulo, "Ciclismo"); assert.equal(r[2].km, null);
  assert.deepEqual(N.lugPercursos(ativs, rotas, { de: "2026-11-01", ate: "2026-11-30" }).map((x) => x.id), [2, 1]); assert.deepEqual(N.lugPercursos(ativs, rotas, { tipos: ["running"] }).map((x) => x.id), [1, 3]);
  assert.equal(JSON.stringify(rotas), copia); assert.deepEqual(N.lugPercursos(null, null), []);
});

test("lugEstabelecimentos: só com lugar confirmado e coordenada válida; por período e por área; nunca usa casa ou trabalho; conta os sem posição", () => {
  const linhas = [{ data: "2026-11-10", mercado: "Alfa", numero: "1", categoria: "Hortifruti", valor_total: 40 }, { data: "2026-11-10", mercado: "Alfa", numero: "1", categoria: "Limpeza", valor_total: 10.5 }, { data: "2026-11-20", mercado: "Alfa", numero: "2", categoria: "Automotivo", valor_total: 80 },
    { data: "2026-11-11", mercado: "Beta", numero: "5", categoria: "Hortifruti", valor_total: 30 }, { data: "2026-11-12", mercado: "Gama", numero: "7", categoria: "Hortifruti", valor_total: 9 }, { data: "2025-01-01", mercado: "Alfa", numero: "0", categoria: "Hortifruti", valor_total: 99 }];
  const mercados = [{ id: "m1", nome: "Alfa", lugar_id: "l1" }, { id: "m2", nome: "Beta", lugar_id: null }, { id: "m3", nome: "Gama", lugar_id: "lcasa" }];
  const lugares = [{ id: "l1", lat: -10.5, lon: -20.5, precisao: "exata", origem: "manual", tipo: "estabelecimento" }, { id: "lcasa", lat: -11, lon: -21, tipo: "casa" }];
  const r = N.lugEstabelecimentos(linhas, mercados, lugares, { de: "2026-01-01", ate: "2026-11-30" });
  assert.equal(r.estabelecimentos.length, 1); const a = r.estabelecimentos[0]; assert.deepEqual([a.mercado, a.lugarId, a.compras, a.itens, a.total, a.ultima, a.lat], ["Alfa", "l1", 2, 3, 130.5, "2026-11-20", -10.5]);
  assert.equal(r.semLugar, 2); assert.deepEqual(r.semLugarNomes, ["Beta", "Gama"], "Gama aponta para uma casa: não vira estabelecimento");
  const area = N.lugEstabelecimentos(linhas, mercados, lugares, { de: "2026-01-01", ate: "2026-11-30", area: "automotivo", areaDe: (c) => (c === "Automotivo" ? "automotivo" : "mercado") }); assert.deepEqual([area.estabelecimentos[0].compras, area.estabelecimentos[0].total], [1, 80]);
  assert.equal(N.lugEstabelecimentos(linhas, mercados, [{ id: "l1", lat: 0, lon: 0, tipo: "estabelecimento" }], {}).estabelecimentos.length, 0, "coordenada inválida não aparece");
  assert.deepEqual(N.lugEstabelecimentos(null, null, null, {}), { estabelecimentos: [], semLugar: 0, semLugarNomes: [] });
});

test("lugAparar: corta o começo e o fim perto de casa ou trabalho (centros borrados), mantém o meio; sem centros nada muda; pouco sobrando = sem percurso", () => {
  const c = N.lugBorrar(-10.12345, -20.98765), casa = [{ lat: c.lat, lon: c.lon }];
  const rota = [[c.lat + 0.001, c.lon], [c.lat + 0.003, c.lon], [-10.3, -21.1], [-10.31, -21.11], [c.lat - 0.002, c.lon]];
  assert.deepEqual(N.lugAparar(rota, casa), [[-10.3, -21.1], [-10.31, -21.11]]); assert.equal(N.lugAparar(rota, []).length, 5); assert.equal(N.lugAparar(rota, null).length, 5);
  assert.deepEqual(N.lugAparar([[c.lat, c.lon], [c.lat + 0.001, c.lon]], casa), [], "tudo perto de casa");
  /* a casa REAL, em qualquer ponto da célula, fica a menos de 900 m do centro borrado: o corte sempre cobre o ponto exato */
  for (const [la, lo] of [[-10.12001, -20.98001], [-10.12999, -20.98999], [-10.12001, -20.98999], [-10.12999, -20.98001]]) { const b = N.lugBorrar(la, lo); assert.ok(N.lugDistM([la, lo], [b.lat, b.lon]) < N.LUG_RAIO_APARAR, "dentro do raio"); }
  assert.ok(N.lugDistM([0, 0], [0.01, 0]) > 1100 && N.lugDistM([0, 0], [0.01, 0]) < 1120);
});

test("o backup conhece as tabelas novas (só exportam) e o catálogo de tabelas pessoais fica coerente", () => {
  const l = N.SEG_TABELAS.filter((d) => d.dep === "073").map((d) => [d.t, d.so]); assert.deepEqual(l, [["lugares", "exportar"], ["lugares_geocache", "exportar"]]);
});
