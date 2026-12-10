// Política de testes de 01/12/2026 (docs/nuvem.md): o Grupo 1 do CI roda em partes paralelas, mas TODOS os testes continuam rodando exatamente uma vez.
// Este teste protege isso: a união das partes é o Grupo 1 inteiro, sem repetição nem perda, o Grupo 2 continua com as regras de banco, o job final "testes"
// só passa com tudo verde e nenhum filtro de teste (pular, nome, only) entrou no workflow.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const raiz = new URL("../", import.meta.url), ler = (p) => fs.readFileSync(new URL(p, raiz), "utf8").replace(/\r\n/g, "\n");
const WF = ler(".github/workflows/testes.yml"), WFS = WF.replace(/^\s*#.*$/gm, "");   // WFS = sem os comentários
const temBash = spawnSync("bash", ["-c", "exit 0"]).status === 0;

test("o Grupo 1 é repartido em partes paralelas e a união das partes é exatamente o Grupo 1 inteiro (sem perder nem repetir arquivo)", { skip: temBash ? false : "bash não encontrado" }, () => {
  const n = Number(/awk -v n=(\d+) -v k="\$PARTE"/.exec(WF)[1]), partes = /parte: \[([\d, ]+)\]/.exec(WF)[1].split(",").map(Number);
  assert.deepEqual(partes, Array.from({ length: n }, (_, i) => i + 1), "a matriz tem uma parte para cada fatia");
  const g2 = /grep -v -E 'tests\/\(([a-z0-9_|]+)\)\\\.test\\\.mjs'/.exec(WF)[1];
  const todos = fs.readdirSync(new URL("tests/", raiz)).filter((f) => /\.test\.mjs$/.test(f)).sort();
  const grupo1 = todos.filter((f) => !new RegExp("^(" + g2 + ")\\.test\\.mjs$").test(f)).map((f) => "tests/" + f);
  const vistos = [];
  for (const k of partes) {
    const r = spawnSync("bash", ["-c", `ls tests/*.test.mjs | grep -v -E 'tests/(${g2})\\.test\\.mjs' | awk -v n=${n} -v k=${k} 'NR % n == k % n'`], { cwd: fileURLToPath(raiz), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr); vistos.push(...r.stdout.trim().split("\n").filter(Boolean));
  }
  assert.equal(new Set(vistos).size, vistos.length, "nenhum arquivo roda em duas partes");
  assert.deepEqual([...vistos].sort(), [...grupo1].sort(), "nenhum arquivo do Grupo 1 fica sem rodar");
  assert.ok(partes.length >= 2 && Math.min(...partes.map((k) => vistos.filter((_, i) => i >= 0).length)) > 0);
});

test("o workflow mantém o que protege a main: PR e push, concurrency, Grupo 2 sem ignorados, job final 'testes' e nenhum filtro de teste", () => {
  assert.match(WF, /\n  push:\n    branches: \[main, "security\/\*\*"\]/); assert.match(WF, /\n  pull_request:\n    branches: \[main\]/); assert.match(WF, /cron: "30 10 \* \* 1"/);
  assert.match(WF, /cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
  assert.match(WF, /\n  testes:\n    name: testes\n    needs: \[grupo1, grupo2\]\n    if: \$\{\{ always\(\) \}\}/, "o job final mantém o nome testes e roda mesmo se um grupo falhar");
  assert.match(WF, /\[ "\$G1" != "success" \] \|\| \[ "\$G2" != "success" \]/);
  assert.match(WF, /\[ "\$PULADOS" != "0" \] \|\| \[ -z "\$TESTES" \] \|\| \[ "\$TESTES" -lt 20 \]/, "Grupo 2: nenhum teste de banco ignorado");
  assert.match(WF, /fail-fast: false/, "uma parte que falha não esconde as outras");
  for (const proibido of [/continue-on-error/, /--test-skip/, /--test-name-pattern/, /--test-only/, /\|\| true\s*\n\s*(?:node --test)/]) assert.doesNotMatch(WF, proibido, String(proibido));
  assert.doesNotMatch(WFS, /--with-deps/, "sem apt no caminho normal: o --with-deps baixava só fontes dos espelhos da Ubuntu e falhou/oscilou (01/12/2026)");
  assert.doesNotMatch(WFS, /for T in/, "sem laço de repetição da instalação");
  assert.match(WF, /ldd "\$CHROME"[^\n]*grep "not found"/, "o install-deps só roda se faltar biblioteca de verdade");
  assert.equal((WFS.match(/playwright install-deps/g) || []).length, 1, "uma única chamada, sem repetição");
  assert.equal((WF.match(/node --test /g) || []).length, 2, "só duas chamadas de node --test: Grupo 1 (por parte) e Grupo 2");
});

test("a política de testes está no CLAUDE.md, em docs/nuvem.md e em docs/validacao-visual.md, e o CI completo do PR continua exigido", () => {
  const CL = ler("CLAUDE.md"), NV = ler("docs/nuvem.md"), VV = ler("docs/validacao-visual.md");
  assert.match(CL, /\*\*Política de testes, proporcional ao risco:\*\*/); assert.match(CL, /CI completo do PR verde antes do merge/); assert.match(CL, /iPhone 16 Pro Max real/);
  assert.match(NV, /## Política de testes \(01\/12\/2026/); assert.match(NV, /--sugerir/); assert.match(NV, /Nunca|Proibido: excluir teste útil/);
  assert.match(VV, /Proporcional ao escopo/);
});
