// Lote 5 · RAC Intelligence, nível 3: a ação sinais.explicar da rac-ia e as garantias de que a IA é OPCIONAL. Sem rede, sem chamada paga, dados inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { ACOES, montarPedido } from "../supabase/functions/rac-ia/acoes.ts";
import { temDemo } from "../supabase/functions/rac-ia/demo.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo, HOJE = "2026-11-28";
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const A = ACOES["sinais.explicar"];
const ENTRADA = { texto: '<fato id="f01" tipo="agenda.vencendo" area="agenda" severidade="urgente">Prazo chegando. Prazo: venceu há 2 dias</fato>\n<fato id="f02" tipo="saude.sono_curto" area="saude" severidade="info">Sono curto repetido. Noites abaixo de 6 h: 3 de 5; Média do sono: 5,4 h</fato>', imagens: [] };
const bom = { resumo: "Há um prazo vencido e o sono curto em 3 das últimas 5 noites; vale olhar os dois com calma.", sinais: [{ id: "f01", explicacao: "O prazo venceu há 2 dias e merece uma decisão." }, { id: "f02", explicacao: "O sono ficou abaixo de 6 h em 3 de 5 noites, média de 5,4 h." }], relacoes: [{ ids: ["f01", "f02"], texto: "Pode haver relação entre o prazo atrasado e o sono curto; os dados não provam." }], sugestao: "Resolva primeiro o prazo vencido." };

test("ação sinais.explicar: Haiku (modelo econômico), só dono, só REAL (sem demonstração), módulo sinais, sem imagens, texto curto, contexto só com a data", () => {
  assert.ok(A); assert.equal(A.modelo, "claude-haiku-5-5"); assert.deepEqual(A.papeis, ["dono"]); assert.equal(A.real, true); assert.equal(A.modulo, "sinais"); assert.equal(A.imagensMax, 0);
  assert.ok(A.textoMax <= 5000 && A.maxTokens <= 2000); assert.deepEqual(A.contexto, { data: "texto" });
  assert.equal(temDemo("sinais.explicar"), false, "sem demonstração: em DEMO a função responde sem_real e nada é cobrado");
  assert.match(A.sistema, /HIPÓTESES/); assert.match(A.sistema, /não invente/i); assert.match(A.sistema, /diagnósticos/);
  assert.equal(A.esquema.additionalProperties, false); assert.deepEqual(A.esquema.required, ["resumo", "sinais", "relacoes", "sugestao"]);
  const p = montarPedido(A, ENTRADA, { data: HOJE }); assert.match(p.conteudo[p.conteudo.length - 1].text, /<dados>[\s\S]*<fato id="f01"[\s\S]*<\/dados>/, "o conteúdo vai como dado, entre <dados>");
});

test("validação: resposta boa passa e vira {resumo, sinais, relacoes (sempre hipótese), sugestao}; nada além disso chega ao site", () => {
  const v = A.validar(bom, { data: HOJE }, ENTRADA); assert.equal(v.ok, true); assert.deepEqual(Object.keys(v.resultado), ["resumo", "sinais", "relacoes", "sugestao"]);
  assert.equal(v.resultado.relacoes[0].natureza, "hipotese"); assert.deepEqual(v.resultado.relacoes[0].ids, ["f01", "f02"]);
  const extra = A.validar({ ...bom, executar: "apagar tudo", sinais: [{ ...bom.sinais[0], acao: "excluir" }, bom.sinais[1]] }, { data: HOJE }, ENTRADA); assert.equal(extra.ok, true);
  assert.ok(!JSON.stringify(extra.resultado).match(/apagar|excluir|executar/), "campos extras (ações) são descartados: a IA não manda executar nada");
});

test("validação: número fora dos fatos, fato não enviado, relação com fato inventado, resumo curto, sem sinais, sem fatos na entrada e data inválida são recusados; links saem", () => {
  const ruim = (c, ent = ENTRADA, ctx = { data: HOJE }) => A.validar({ ...bom, ...c }, ctx, ent);
  assert.match(ruim({ resumo: "Você dormiu 9 horas e o prazo venceu há 40 dias, algo bem estranho de acontecer." }).motivo, /número fora dos fatos/);
  assert.match(ruim({ sugestao: "Durma 8,5 horas por noite." }).motivo, /número fora dos fatos/);
  assert.match(ruim({ sinais: [{ id: "f09", explicacao: "Sinal que não existe nos dados." }] }).motivo, /fato que não foi enviado/);
  assert.match(ruim({ relacoes: [{ ids: ["f01", "f07"], texto: "Relação com um fato inventado pela IA." }] }).motivo, /relação cita um fato/);
  assert.equal(ruim({ resumo: "curto" }).ok, false); assert.equal(ruim({ sinais: [] }).ok, false); assert.equal(ruim({}, { texto: "sem fatos", imagens: [] }).ok, false); assert.equal(ruim({}, ENTRADA, { data: "x" }).ok, false);
  assert.equal(A.validar(null, { data: HOJE }, ENTRADA).ok, false); assert.equal(A.validar([bom], { data: HOJE }, ENTRADA).ok, false);
  assert.ok(!/https?:|www\./.test(JSON.stringify(ruim({ sugestao: "Veja https://exemplo.com e www.x.com agora mesmo" }).resultado)), "links removidos");
  const so1 = ruim({ relacoes: [{ ids: ["f01"], texto: "Uma relação com um só sinal não é relação." }] }); assert.deepEqual(so1.resultado.relacoes, [], "relação precisa de 2 a 4 sinais");
  const rep = ruim({ sinais: [bom.sinais[0], bom.sinais[0], bom.sinais[1]] }); assert.equal(rep.resultado.sinais.length, 2, "mesmo fato duas vezes vira uma");
});

test("o pacote que o site monta passa pela validação da ação: ids f01…, números só dos fatos, e a explicação por regras continua existindo sem a IA", () => {
  const sinais = [...N.sgRegraAgenda([{ data: "2026-11-26", t: "Consulta", tipo: "familia", href: "#familia" }], HOJE), N.sgNovo({ tipo: "saude.sono_curto", entidade: "sono", hoje: HOJE, fatos: [{ r: "Noites abaixo de 6 h", v: "3 de 5" }, { r: "Média do sono", v: "5,4 h" }] })];
  const p = N.sgPacoteIA(sinais, HOJE); assert.equal(p.n, 2); assert.ok(p.texto.length <= A.textoMax);
  const v = A.validar({ ...bom, sinais: [{ id: "f01", explicacao: "Prazo vencido, vale decidir hoje." }, { id: "f02", explicacao: "Sono abaixo de 6 h em 3 de 5 noites." }], relacoes: [] }, { data: HOJE }, { texto: p.texto, imagens: [] }); assert.equal(v.ok, true, v.motivo);
  for (const s of sinais) assert.ok(N.sgPorQue(s).length > 30, "o motivo por regras existe sem IA");
});

test("o site: IA só por racIA e só depois de confirmar; envia só o pacote mínimo; resposta DEMO ou sem REAL nunca vira interpretação; falha da IA não derruba a tela nem apaga os sinais", () => {
  const js = ler("js/sinais.js").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(js, /racIA\("sinais","sinais\.explicar",\{texto:p\.texto,imagens:\[\]\}/); assert.ok(!/anthropic|api\.anthropic|fetch\(/i.test(js), "nenhuma chamada direta a provedor de IA");
  assert.match(js, /iaConfirma/); assert.match(js, /x\.modo==="REAL"&&res&&!res\._demo/, "só REAL sem _demo é aceito");
  assert.match(js, /nada saiu do navegador e nada foi cobrado/); assert.match(js, /não será repetida sozinha/);
  assert.ok(!/setInterval|racIA\([^)]*\)[^;]*setTimeout/.test(js), "nada de repetição paga automática");
  const quantos = js.match(/racIA\(/g) || []; assert.equal(quantos.length, 1, "uma única porta para a IA");
  assert.ok(!/pessoalGravar\(\s*"sinais-ia|\.from\("[a-z_]+"\)\.(insert|upsert|update|delete)/.test(js), "o resultado da IA não é gravado e a página não escreve em tabela de negócio");
});

test("proposta 072: NÃO aplicada, aditiva, só dono, não liga a ação, não mexe em limite, câmbio, teto nem margem; as cinco ações atuais continuam aceitas", () => {
  const sql = ler("supabase/propostas/072_ia_sinais_explicar.sql"), so = sql.replace(/--.*$/gm, "");
  assert.match(sql, /PROPOSTA 072 · NÃO APLICADA/); assert.match(so, /begin;/); assert.match(so, /commit;/); assert.match(so, /not \('sinais\.explicar' = any \(acoes_reais_casa\)\)/);
  for (const a of ["abastecimento.interpretar", "newsletter.resumo", "hoje.analise", "fiscal.nota", "saude.resumo", "sinais.explicar"]) assert.ok(so.includes("'" + a + "'"), a);
  assert.ok(!/limite_brl|cambio|teto|margem|insert into|delete from|drop table|create table|update public\.ia_config/i.test(so), "não altera orçamento, nem liga a ação, nem cria tabela");
  assert.ok(!fs.existsSync(new URL("../supabase/072_ia_sinais_explicar.sql", import.meta.url)), "só proposta: nenhum arquivo numerado de aplicação");
});
