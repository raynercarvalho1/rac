// Fase 1 · O1 (Consolidação Técnica, docs/medicao-desempenho.md): as ferramentas de medição não mudam o site, o resumidor de HAR não vaza dado pessoal, o inventário é consistente com o código
// e o protocolo traz as regras e os cenários combinados com o proprietário. Sem navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const ler = (a) => fs.readFileSync(raiz + a, "utf8");
const { resumirHar } = await import(raiz + "scripts/medicao_har_resumo.mjs");

const entrada = (url, { status = 200, mime = "application/javascript", transf = 1000, bruto = 3000, t = "2026-11-30T12:00:00.000Z", tempo = 50, cab = [], corpo = "" } = {}) =>
  ({ startedDateTime: t, time: tempo, request: { url, method: "GET", headers: cab, cookies: [{ name: "sb-access-token", value: "SEGREDO-COOKIE" }] }, response: { status, headers: cab, content: { mimeType: mime, size: bruto, text: corpo }, bodySize: transf, _transferSize: transf } });

test("resumirHar: conta requisições, bytes, tipos, hosts e módulos do site; ignora o que falhou nos bytes e conta as falhas", () => {
  const har = { log: { entries: [
    entrada("https://raynercarvalho.com.br/nucleo.js?v=2026", { transf: 244000, bruto: 724000 }), entrada("https://raynercarvalho.com.br/js/hoje.js", { transf: 33000, bruto: 100000, t: "2026-11-30T12:00:00.200Z" }),
    entrada("https://raynercarvalho.com.br/css/rac.css", { mime: "text/css", transf: 28000, bruto: 146000 }), entrada("https://api.open-meteo.com/v1/forecast?latitude=-23.5&longitude=-47.4", { mime: "application/json", transf: 900, bruto: 2000, tempo: 900 }),
    entrada("https://a.espncdn.com/x.png", { status: 0, mime: "image/png", transf: 0, bruto: 0 })] } };
  const r = resumirHar(har);
  assert.equal(r.requisicoes, 5); assert.equal(r.falhas, 1); assert.equal(r.bytesTransferidos, 244000 + 33000 + 28000 + 900);
  assert.deepEqual(r.modulosDoSite.map((m) => m.nome), ["nucleo", "hoje"]); assert.equal(r.porTipo.script.n, 2); assert.equal(r.porTipo.estilo.n, 1);
  assert.equal(r.porHost["raynercarvalho.com.br"].n, 3); assert.equal(r.porHost["a.espncdn.com"].falhas, 1); assert.equal(r.maisLentas[0].ms, 900);
});

test("resumirHar: a saída NUNCA contém cabeçalhos, cookies, corpos, parâmetros de URL nem tokens (o HAR de uma sessão logada tem dado pessoal)", () => {
  const cab = [{ name: "Authorization", value: "Bearer SEGREDO-TOKEN" }, { name: "Cookie", value: "sb=SEGREDO-COOKIE" }];
  const har = { log: { entries: [entrada("https://raynercarvalho.com.br/js/app.js?token=SEGREDO-QUERY&email=pessoa@exemplo.com", { cab, corpo: "SEGREDO-CORPO pessoa@exemplo.com" }), entrada("https://hofnhbxnfebfnncwxrds.supabase.co/rest/v1/compras?select=*&user=SEGREDO-USUARIO", { mime: "application/json", cab, corpo: "SEGREDO-CORPO" })] } };
  const s = JSON.stringify(resumirHar(har));
  for (const x of ["SEGREDO", "Authorization", "Bearer", "Cookie", "pessoa@exemplo.com", "select=*", "token="]) assert.ok(!s.includes(x), "vazou: " + x);
});

test("inventário: roda, é consistente com sw.js e rotulado como CALCULADO; nenhum arquivo do SHELL está ausente", () => {
  const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rac-inv-")), "inv.json"), r = spawnSync(process.execPath, [raiz + "scripts/medicao_inventario.mjs", saida], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /CALCULADO/); const json = JSON.parse(fs.readFileSync(saida, "utf8")); fs.rmSync(path.dirname(saida), { recursive: true });
  assert.match(ler("sw.js"), new RegExp('VERSAO = "' + json.versao.replace(/\./g, "\\.") + '"')); assert.ok(json.primeiraVisita.total.gzip > 100000); assert.ok(json.preCarregadoPeloServiceWorker.arquivos >= 60);
  for (const f of [...json.primeiraVisita.arquivos, ...json.preCarregadoPeloServiceWorker.maioresArquivos]) assert.ok(!f.ausente, "arquivo ausente: " + f.arquivo);
  assert.match(json.aviso, /CALCULADO/);
});

test("ferramentas: sintaxe válida, rotuladas como simulação ou cálculo, sem caminho fixo da sessão, e HAR nunca vai para o repositório", () => {
  for (const f of ["medicao_har_resumo.mjs", "medicao_inventario.mjs", "medicao_laboratorio.mjs"]) { const r = spawnSync(process.execPath, ["--check", raiz + "scripts/" + f], { encoding: "utf8" }); assert.equal(r.status, 0, f + ": " + r.stderr); assert.ok(!/\/home\/user|\/opt\/rac-nuvem|\/tmp\//.test(ler("scripts/" + f)), f + " sem caminho fixo"); }
  assert.match(ler("scripts/medicao_laboratorio.mjs"), /SIMULAÇÃO/); assert.match(ler("scripts/medicao_laboratorio.mjs"), /não é o iPhone/i); assert.match(ler("scripts/medicao_laboratorio.mjs"), /440/);
  assert.match(ler(".gitignore"), /\*\.har/); const achados = []; (function varre(d) { for (const e of fs.readdirSync(raiz + d, { withFileTypes: true })) { if (["node_modules", ".git"].includes(e.name)) continue; const rel = d ? d + "/" + e.name : e.name; if (e.isDirectory()) varre(rel); else if (/\.har$/i.test(e.name)) achados.push(rel); } })("");
  assert.deepEqual(achados, [], "HAR bruto no repositório");
  const sw = ler("sw.js"), app = ler("js/app.js"); assert.match(sw, /VERSAO = "/); assert.match(app, /MOD_VERSAO="/);
});

test("protocolo: regras do proprietário, evidências separadas (REAL, CALCULADO, SIMULADO), cenários, Wi-Fi × rede móvel, condições de cada execução e privacidade do HAR", () => {
  const d = ler("docs/medicao-desempenho.md");
  for (const x of [/iPhone 16 Pro Max/, /440 × 956/, /REAL/, /CALCULADO/, /SIMULAD/, /Wi-Fi/, /rede móvel/, /frio/i, /quente/i, /Inspetor Web/, /HAR/, /Não alterar código/i, /otimiza[çc][õo]es preventivas/i, /condições de cada execução/i, /RAC Hoje/, /módulos/i, /estabilidade/i, /rolagem/i])
    assert.match(d, x, "falta no protocolo: " + x);
  for (const c of ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"]) assert.ok(d.includes("**" + c + " "), "cenário " + c);
  assert.match(d, /nunca vai para o reposit[óo]rio|NÃO vai para o repositório/i);
});
