// Consolidação Técnica · Fase 0 (docs/planejamento/21-auditoria-de-consolidacao.md, seção 6): higiene sem mudança visual nem de banco.
// C1 documentos do Metis, C2 relógio simulado dos testes, C3 scripts de validação visual versionados. Sem navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const ler = (a) => fs.readFileSync(raiz + a, "utf8");

test("C2 · relógio simulado: Date.now() e new Date() partem do instante pedido e andam; datas explícitas não mudam; sem a variável, nada muda", () => {
  const roda = (env) => spawnSync(process.execPath, ["--import", pathToFileURL(raiz + "scripts/relogio_falso.mjs").href, "-e", "console.log(JSON.stringify({a:new Date().toISOString(),b:Date.now(),c:new Date('2020-01-02T03:04:05Z').toISOString()}))"], { env: { ...process.env, ...env }, encoding: "utf8" });
  const r = roda({ RAC_RELOGIO: "2030-01-01T00:00:00Z" }); assert.equal(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout); assert.match(o.a, /^2030-01-01T00:00:0\d/); assert.ok(o.b >= Date.parse("2030-01-01T00:00:00Z") && o.b < Date.parse("2030-01-01T00:00:30Z")); assert.equal(o.c, "2020-01-02T03:04:05.000Z");
  const s = JSON.parse(roda({ RAC_RELOGIO: "" }).stdout); assert.ok(Math.abs(Date.parse(s.a) - Date.now()) < 60000, "sem RAC_RELOGIO o relógio é o real");
  const sh = ler("scripts/testes_relogio.sh"); assert.match(sh, /relogio_falso\.mjs/); assert.match(sh, /pglite/i, "exclui testes de banco, que usam o now() do Postgres"); assert.match(sh, /playwright\|chromium/i, "exclui testes de navegador, que têm o relógio deles");
});

test("C3 · scripts de validação visual: existem, são sintaticamente válidos, usam o iPhone 16 Pro Max e estão descritos em docs/validacao-visual.md", () => {
  const doc = ler("docs/validacao-visual.md");
  for (const f of ["validacao_visual_rotas.mjs", "validacao_visual_minha_casa.mjs", "validacao_visual_tipografia.mjs"]) {
    const r = spawnSync(process.execPath, ["--check", raiz + "scripts/" + f], { encoding: "utf8" }); assert.equal(r.status, 0, f + ": " + r.stderr);
    assert.ok(doc.includes(f), f + " descrito no procedimento"); assert.ok(!/\/home\/user|\/opt\/rac-nuvem|\/tmp\//.test(ler("scripts/" + f)), f + " sem caminho fixo da sessão");
  }
  for (const f of ["validacao_visual_base.sh", "validacao_visual_comparar.py"]) assert.ok(doc.includes(f), f);
  assert.match(ler("scripts/validacao_visual_rotas.mjs"), /440, 956/); assert.match(ler("scripts/validacao_visual_minha_casa.mjs"), /440, 956/);
  assert.match(ler("scripts/nuvem_testes.sh"), /--node/, "nuvem_testes.sh --node roda os scripts com o ambiente dos testes");
  assert.match(doc, /iPhone 16 Pro Max/); assert.match(doc, /[Cc]ópia \*\*limpa\*\* da `main`/);
  assert.match(ler("docs/mapa.md"), /validacao_visual_\*\.mjs/);
});

test("C1 · documentos: o Metis é a referência vigente do dono e os documentos antigos dizem que descrevem a identidade da Fernanda ou são históricos", () => {
  const ds = ler("docs/design-system.md"), d3 = ler("docs/planejamento/03-design-system.md"), claude = ler("CLAUDE.md");
  assert.match(ds, /Vigente desde 29\/11\/2026[^\n]*Metis 3\.6\.0[^\n]*html\.logado:not\(\.casa\)/); assert.ok(ds.indexOf("Vigente desde 29/11/2026") < ds.indexOf("## Direção aprovada"));
  assert.match(d3, /Documento histórico \(proposta de 13\/11\/2026\)/); assert.match(d3, /Metis 3\.6\.0/);
  assert.match(claude, /visual = RAC Tech \(`docs\/rac-tech-identidade-visual\.md`\), em `html\.logado\.rt`, dono e Fernanda/);   /* RAC Tech substituiu o Metis (04/12/2026) e vale para os dois papéis (05/12/2026, decisão do dono) */ assert.match(claude, /iPhone 16 Pro Max/);
  assert.ok(Buffer.byteLength(claude) <= 20000, "CLAUDE.md dentro do teto de 20 KB (02/12/2026)");
});
