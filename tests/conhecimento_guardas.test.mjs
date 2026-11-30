// RAC Knowledge preventivo (30/11/2026): campo "guarda:" dos erros, aviso do verificar, checklist e sinônimos do antes, ganchos do .claude/settings.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { N, lerTudo, criar, comSinonimos, CHECKLIST, palavrasDe } from "../scripts/conhecimento.mjs";
import { ehCommit, commit } from "../scripts/hook_conhecimento.mjs";

const raiz = new URL("../", import.meta.url), node = process.execPath, script = path.join(raiz.pathname, "scripts/conhecimento.mjs");

test("guarda: aceita caminhos de teste ou 'nenhuma: motivo' e recusa o resto; vai e volta pelo arquivo .md", () => {
  assert.equal(N.knGuardaOk("tests/a.test.mjs, tests/b.test.mjs"), true);
  assert.equal(N.knGuardaOk("nenhuma: depende do aparelho real"), true);
  for (const ruim of ["nenhuma", "../x.test.mjs", "tests/x.js", "scripts/x.mjs"]) assert.equal(N.knGuardaOk(ruim), false, ruim);
  const md = N.knParaArquivo({ tipo: "erro", titulo: "Erro de teste", estado: "resolvido", guarda: "tests/estrutura.test.mjs", data_ref: "2026-11-30" });
  assert.match(md, /^guarda: tests\/estrutura\.test\.mjs$/m);
  assert.equal(N.knLerArquivo(md, "erro-de-teste").reg.guarda, "tests/estrutura.test.mjs");
  assert.match(N.knLerArquivo(md.replace("tests/estrutura.test.mjs", "qualquer coisa"), "erro-de-teste").erro, /guarda inválida/);
});

test("guarda: o arquivo citado precisa existir, e todos os erros com guarda real apontam para teste que existe", () => {
  const { itens, problemas } = lerTudo();
  assert.deepEqual(problemas, []);
  const comG = itens.filter((i) => i.tipo === "erro" && i.guarda && !N.knGuardaNenhuma(i.guarda));
  assert.ok(comG.length >= 20, "pelo menos 20 erros têm guarda automática (eram 0 antes do lote)");
  for (const i of comG) for (const g of N.knGuardaLista(i.guarda)) assert.ok(fs.existsSync(new URL(g, raiz)), `${i.ref}: ${g}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kn-")), arq = path.join(tmp, "indice.json");
  const r = criar({ tipo: "erro", titulo: "Erro com guarda falsa", guarda: "tests/nao_existe.test.mjs", causa: "x", solucao: "y", prevencao: "z" }, tmp, arq);
  assert.equal(r.ok, false, "guarda apontando para teste inexistente não cria o registro"); assert.match(r.msg, /a guarda tests\/nao_existe\.test\.mjs não existe/);
});

test("verificar: avisa erro resolvido sem guarda e informa quantos erros têm guarda automática", () => {
  const r = spawnSync(node, [script, "verificar"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /erros com guarda automática: \d+ de \d+/);
  assert.doesNotMatch(r.stdout, /erro resolvido sem guarda/, "todos os erros resolvidos têm guarda ou justificativa");
});

test("antes: sempre mostra o checklist transversal e a guarda de cada erro; sinônimos acham o registro de outro vocabulário", () => {
  const a = spawnSync(node, [script, "antes", "traduzir os rótulos do idioma"], { encoding: "utf8" }).stdout;
  assert.match(a, /Checklist das regras transversais/);
  for (const c of CHECKLIST) assert.ok(a.includes(c.slice(0, 40)), c.slice(0, 40));
  assert.match(a, /regra\/todo-texto-visivel-em-portugues/);
  assert.match(spawnSync(node, [script, "antes", ""], { encoding: "utf8" }).stdout, /Checklist das regras transversais/, "mesmo sem tarefa");
  const s = comSinonimos(palavrasDe("idioma dos rótulos"));
  assert.ok(s.extras.includes("portugues") && s.extras.includes("ingles"), "idioma → português/inglês");
  assert.ok(comSinonimos(palavrasDe("migration nova")).extras.includes("rls"));
  const b = spawnSync(node, [script, "antes", "migration nova de tabela"], { encoding: "utf8" }).stdout;
  assert.match(b, /\(guarda: tests\/|\(sem guarda automática\)/, "cada erro mostra a guarda");
});

test("ganchos: SessionStart roda o antes; PreToolUse bloqueia 'git commit' quando o verificar falha e ignora o resto", () => {
  const cfg = JSON.parse(fs.readFileSync(new URL(".claude/settings.json", raiz), "utf8"));
  assert.match(JSON.stringify(cfg.hooks.SessionStart), /hook_conhecimento\.mjs\\?" sessao/);
  assert.equal(cfg.hooks.PreToolUse[0].matcher, "Bash"); assert.match(JSON.stringify(cfg.hooks.PreToolUse), /hook_conhecimento\.mjs\\?" commit/);
  for (const c of ["git commit -m x", "git add a && git commit -m \"y\"", "git -C . commit -m x", "cd x; git commit --amend"]) assert.equal(ehCommit(c), true, c);
  for (const c of ["git status", "git commit-tree abc", "echo \"git commit\"", "git log --grep=\"git commit\"", "node scripts/conhecimento.mjs verificar"]) assert.equal(ehCommit(c), false, c);
  assert.equal(commit(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git status" } })).codigo, 0);
  assert.equal(commit(JSON.stringify({ tool_name: "Edit", tool_input: {} })).codigo, 0);
  assert.equal(commit("lixo").codigo, 0, "entrada ilegível nunca trava o trabalho");
  const s = spawnSync(node, [path.join(raiz.pathname, "scripts/hook_conhecimento.mjs"), "sessao"], { encoding: "utf8" });
  assert.equal(s.status, 0); assert.match(s.stdout, /Checklist das regras transversais/);
});
