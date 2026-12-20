// Evita regressões no endurecimento do repositório: varredura integral de segredos e não indexação do painel.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("Gitleaks: percorre todas as refs e os arquivos atuais com versão fixada", () => {
  const yml = ler(".github/workflows/segredos.yml");
  assert.match(yml, /fetch-depth:\s*0/, "o clone precisa incluir o histórico");
  assert.match(yml, /GIT_CONFIG_KEY_0: safe\.directory/);
  assert.match(yml, /GIT_CONFIG_VALUE_0: \/github\/workspace/);
  assert.match(yml, /uses:\s*actions\/checkout@[0-9a-f]{40} # v6[.\d]*/);
  assert.match(yml, /ghcr\.io\/gitleaks\/gitleaks:v8\.30\.1@sha256:/);
  assert.match(yml, /git --verbose --log-opts=--all --redact --exit-code 1/);
  assert.match(yml, /dir --verbose --redact --exit-code 1/);
  assert.match(yml, /pull_request:/);
  assert.match(yml, /push:[\s\S]*branches:\s*\[main\]/);
  assert.match(yml, /schedule:/);
  assert.match(yml, /workflow_dispatch:/);

  const config = ler(".gitleaks.toml");
  assert.match(config, /useDefault = true/);
  assert.match(config, /id = "sumologic-access-token"/);
  assert.ok(config.includes(String.raw`aprovados\.json`), "o caminho do manifesto está escapado no TOML");
  assert.match(config, /\[a-f0-9\]\{40\}\|\[a-f0-9\]\{64\}/);
  assert.match(ler(".github/workflows/vagas.yml"), /gitleaks:allow.*chave publishable do Supabase/);
  const ignore = ler(".gitleaksignore").split("\n").filter((line) => line && !line.startsWith("#"));
  assert.equal(ignore.length, 17, "somente fingerprints históricos revisados, sem ignorar diretórios inteiros");
  assert.ok(ignore.every((line) => /^[a-f0-9]{40}:/.test(line)));
});

test("painel pessoal: o shell não deve ser indexado por buscadores", () => {
  const html = ler("index.html");
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
});
