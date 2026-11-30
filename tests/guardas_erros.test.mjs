// Guardas automáticas de erros que já aconteceram (RAC Knowledge, campo "guarda:" dos registros de erro). Cada teste aponta o registro que o originou.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const raiz = new URL("../", import.meta.url), ler = (p) => fs.readFileSync(new URL(p, raiz), "utf8");

/* erro/bloco-media-duplicado-sem-a-chave-final-...: um @media sem a chave final aninhou regras da Fernanda. As chaves do CSS precisam fechar. */
function chavesDesbalanceadas(css) {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  let prof = 0; for (const c of s) { if (c === "{") prof++; else if (c === "}") { prof--; if (prof < 0) return "chave } sobrando"; } }
  return prof === 0 ? "" : `${prof} chave(s) { sem fechar`;
}
test("o detector de chaves de CSS acha a chave que falta e ignora comentário e texto", () => {
  assert.equal(chavesDesbalanceadas("a{b:c}@media(x){d{e:f}"), "1 chave(s) { sem fechar");
  assert.equal(chavesDesbalanceadas('a{content:"}"}/* { */'), "");
});
test("CSS do site (css/*.css e cada <style> do index.html) com todas as chaves fechadas", () => {
  const blocos = fs.readdirSync(new URL("css/", raiz)).filter((f) => f.endsWith(".css")).map((f) => ["css/" + f, ler("css/" + f)]);
  [...ler("index.html").matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].forEach((m, i) => blocos.push([`index.html <style> #${i + 1}`, m[1]]));
  assert.ok(blocos.length >= 2);
  for (const [nome, css] of blocos) assert.equal(chavesDesbalanceadas(css), "", nome);
});

/* erro/campo-de-busca-lateral-e-secao-...: dois elementos com o mesmo id no index.html fizeram o roteador esconder a página. */
test("index.html: nenhum id repetido (o id da seção é o da rota)", () => {
  const html = ler("index.html").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  const vistos = {}, repetidos = [];
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) { if (vistos[m[1]]) repetidos.push(m[1]); vistos[m[1]] = 1; }
  assert.deepEqual(repetidos, []);
});

/* erro/radar-falhava-com-42501-no-service-role e erro/vigia-em-producao-deu-500-...: o service_role não herda privilégio de tabela.
   Toda tabela lida por uma Edge Function (.from("tabela")) precisa de GRANT ao service_role em alguma migration. */
test("toda tabela usada pelas Edge Functions tem GRANT ao service_role nas migrations", () => {
  const sql = fs.readdirSync(new URL("supabase/", raiz)).filter((f) => f.endsWith(".sql")).map((f) => ler("supabase/" + f)).join("\n");
  const tabelas = new Map();
  const varre = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) varre(p); else if (f.name.endsWith(".ts")) { const t = fs.readFileSync(p, "utf8"); for (const m of t.matchAll(/(storage\s*\.\s*)?\bfrom\(\s*["']([a-z_]+)["']\s*\)/g)) if (!m[1] && /\.\s*$/.test(t.slice(Math.max(0, m.index - 3), m.index))) tabelas.set(m[2], p); } } };
  varre(path.join(path.dirname(new URL("x", raiz).pathname), "supabase/functions"));
  assert.ok(tabelas.size >= 10, "a varredura achou as tabelas das funções");
  const sem = [];
  for (const [t, arq] of tabelas) { const a = new RegExp("grant[^;]*\\b" + t + "\\b[^;]*service_role", "i"), b = new RegExp("grant[^;]*service_role[^;]*\\b" + t + "\\b", "i"); if (!a.test(sql) && !b.test(sql)) sem.push(`${t} (${path.basename(path.dirname(arq))})`); }
  assert.deepEqual(sem, [], "tabela lida por Edge Function sem GRANT ao service_role: acrescente na migration (privilégio mínimo)");
});

/* erro/vigia-em-producao-deu-500-...: a view monitor_processos_em lê estas tabelas como service_role (e o harness local escondia a falta de privilégio) */
test("as tabelas que a view do Monitor lê têm SELECT concedido ao service_role", () => {
  const sql = fs.readdirSync(new URL("supabase/", raiz)).filter((f) => f.endsWith(".sql")).map((f) => ler("supabase/" + f)).join("\n");
  for (const t of ["rotina_log", "inbox_contas", "inbox_sincronizacao", "notas_fiscais_entradas"]) assert.match(sql, new RegExp("grant\\s+select[^;]*\\bpublic\\." + t + "\\b[^;]*service_role", "i"), t);
});
