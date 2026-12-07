// Central de Compras · "Explicar o mês com IA" (07/12/2026): a ação compras.explicar da rac-ia, o pacote NUCLEO.ccrPacoteIA e a migration 083 (PGlite).
// Sem rede, sem chamada paga, dados inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { ACOES, montarPedido } from "../supabase/functions/rac-ia/acoes.ts";
import { temDemo } from "../supabase/functions/rac-ia/demo.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const A = ACOES["compras.explicar"];
const P = N.ccrPacoteIA({ mes: "novembro 2026", parcial: true, dia: 7, total: 1015.26, compras: 4, anterior: 980, mesAnterior: "outubro", pct: 0.036, fechado: 2532.92,
  categorias: [{ categoria: "Mercearia", atual: 300.5, anterior: 250, pct: 0.202 }], destaques: ["Leite: pago 12% acima da sua média. R$ 5,79/un em 03/11 (<Tauste>)"] });
const bom = { resumo: "Até o dia 7 você gastou R$ 1.015,26 em 4 compras, um pouco acima de outubro no mesmo período.", pontos: [{ ids: ["f03"], texto: "Mercearia foi a 20,2% mais que antes." }, { ids: ["f04"], texto: "O leite saiu 12% acima da sua média." }], sugestao: "Talvez valha comparar o leite em outra loja." };

test("ação compras.explicar: Haiku, dono e casa, só REAL (sem demonstração), módulo compras, sem imagens, contexto só com a data", () => {
  assert.ok(A); assert.equal(A.modelo, "claude-haiku-5-5"); assert.deepEqual(A.papeis, ["dono", "casa"]); assert.equal(A.real, true); assert.equal(A.modulo, "compras");
  assert.equal(A.imagensMax, 0); assert.deepEqual(A.contexto, { data: "texto" }); assert.equal(temDemo("compras.explicar"), false);
  const p = montarPedido(A, { texto: P.texto, imagens: [] }, { data: "2026-11-07" }); assert.equal(p.modelo, "claude-haiku-5-5"); assert.match(p.conteudo[0].text, /<dados>[\s\S]*f01/);
});

test("pacote: um <fato> por número já calculado, reais em pt-BR, nomes sem < >", () => {
  assert.equal(P.n, 4); assert.match(P.texto, /<fato id="f01" tipo="mes">Mês: novembro 2026 \(até o dia 7\)\. Gasto: R\$ 1\.015,26 em 4 compras\.<\/fato>/);
  assert.match(P.texto, /outubro: R\$ 980,00 \(\+3,6% agora\)\. outubro fechou em R\$ 2\.532,92/); assert.match(P.texto, /Mercearia: R\$ 300,50 agora, R\$ 250,00 antes \(\+20,2%\)/);
  assert.ok(!/<Tauste>/.test(P.texto)); assert.equal(N.ccrBRL(-1234567.5), "-R$ 1.234.567,50");
  assert.equal(N.ccrPacoteIA({ mes: "x", total: 0, compras: 0, anterior: 0 }).n, 1, "sem mês anterior não vai comparação");
});

test("validação: aceita a resposta boa; recusa número fora dos fatos, fato inexistente e resposta sem pontos", () => {
  const ent = { texto: P.texto, imagens: [] }, ctx = { data: "2026-11-07" };
  const ok = A.validar(bom, ctx, ent); assert.equal(ok.ok, true); assert.equal(ok.resultado.pontos.length, 2);
  assert.match(A.validar({ ...bom, resumo: bom.resumo + " Dá uns R$ 4.321 no mês." }, ctx, ent).motivo, /número fora dos fatos/);
  assert.match(A.validar({ ...bom, pontos: [{ ids: ["f09"], texto: "Algo que não foi enviado aqui." }] }, ctx, ent).motivo, /fato que não foi enviado/);
  assert.equal(A.validar({ ...bom, pontos: [] }, ctx, ent).ok, false);
  assert.equal(A.validar(bom, { data: "ontem" }, ent).ok, false);
});

test("o site só chama a IA por racIA, a pedido, com confirmação; a resposta não é gravada", () => {
  const m = ler("mercado.js"), i = m.indexOf("function resIA("), bloco = m.slice(i, m.indexOf("function viewResumo(", i));
  assert.ok(i > 0); assert.match(bloco, /racIA\("compras", "compras\.explicar"/); assert.match(bloco, /S\.confirma/); assert.ok(!/\.(insert|update|upsert|delete)\(|pessoalGravar|anthropic/i.test(bloco));
});

let PGlite = null;
try { PGlite = (await import(process.env.RAC_PGLITE ? pathToFileURL(path.resolve(process.env.RAC_PGLITE)).href : "@electric-sql/pglite")).PGlite; } catch (_) { /* sem PGlite: pula, menos no CI */ }
const BASE = `
create schema if not exists public;
create table public.ia_config (modo text not null, acoes_reais text[] not null default '{}', acoes_reais_casa text[] not null default '{}', acoes_casa text[] not null default '{}',
  limite_brl numeric not null, atualizado_em timestamptz,
  constraint ia_config_acoes_reais_casa_liberadas check (acoes_reais_casa <@ acoes_reais),
  constraint ia_config_acoes_reais_permitidas check (acoes_reais <@ array['abastecimento.interpretar','newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo','sinais.explicar']::text[]));
insert into public.ia_config values ('REAL', array['newsletter.resumo','hoje.analise','fiscal.nota','saude.resumo','sinais.explicar'], array['fiscal.nota'], array['abastecimento.interpretar','fiscal.nota','mercado.nota'], 50, null);`;
const tenta = async (db, sql) => { try { await db.exec(sql); return null; } catch (e) { return String(e.message || e); } };
const LIGAR = "update public.ia_config set acoes_reais = array_append(acoes_reais, 'compras.explicar') where not ('compras.explicar' = any (acoes_reais)); update public.ia_config set acoes_casa = array_append(acoes_casa, 'compras.explicar'), acoes_reais_casa = array_append(acoes_reais_casa, 'compras.explicar') where not ('compras.explicar' = any (acoes_reais_casa));";

test("083 (PGlite): aplica duas vezes, aceita compras.explicar para dono e casa, não liga sozinha; a reversão volta ao estado da 072", { skip: !PGlite }, async () => {
  if (process.env.CI) assert.ok(PGlite);
  const db = new PGlite(); await db.exec(BASE);
  assert.match(await tenta(db, LIGAR), /ia_config_acoes_reais_permitidas/, "antes da 083 o banco recusa");
  const sql = ler("supabase/083_ia_compras_explicar.sql"); await db.exec(sql); await db.exec(sql);
  const antes = (await db.query("select * from public.ia_config")).rows[0]; assert.ok(!antes.acoes_reais.includes("compras.explicar"), "não liga sozinha");
  assert.equal(await tenta(db, LIGAR), null); const r = (await db.query("select * from public.ia_config")).rows[0];
  assert.ok(r.acoes_reais.includes("compras.explicar") && r.acoes_reais_casa.includes("compras.explicar") && r.acoes_casa.includes("compras.explicar"));
  assert.equal(String(r.limite_brl), "50");
  const rev = ler("supabase/propostas/083_reversao_ia_compras_explicar.sql"); await db.exec(rev); await db.exec(rev);
  const d = (await db.query("select * from public.ia_config")).rows[0]; assert.deepEqual(d.acoes_reais, antes.acoes_reais); assert.deepEqual(d.acoes_casa, antes.acoes_casa);
  assert.match(await tenta(db, LIGAR), /ia_config_acoes_reais_permitidas/);
});
