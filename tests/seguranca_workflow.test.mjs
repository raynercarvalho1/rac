// Evita regressões no endurecimento do repositório: varredura de segredos e não indexação do painel.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("Gitleaks: varre o histórico completo com action compatível com Node 24", () => {
  const yml = ler(".github/workflows/segredos.yml");
  assert.match(yml, /fetch-depth:\s*0/, "o clone precisa incluir o histórico");
  assert.match(yml, /uses:\s*actions\/checkout@v6/);
  assert.match(yml, /uses:\s*gitleaks\/gitleaks-action@v3/);
  assert.match(yml, /pull_request:/);
  assert.match(yml, /push:[\s\S]*branches:\s*\[main\]/);
  assert.match(yml, /schedule:/);
  assert.match(yml, /workflow_dispatch:/);
  assert.match(yml, /GITLEAKS_ENABLE_COMMENTS:\s*["']false["']/);
  assert.match(yml, /GITLEAKS_ENABLE_UPLOAD_ARTIFACT:\s*["']false["']/);
});

test("painel pessoal: o shell não deve ser indexado por buscadores", () => {
  const html = ler("index.html");
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
});
