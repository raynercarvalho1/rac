// Fase 1 · O1 (Consolidação Técnica, docs/medicao-desempenho.md): as ferramentas de medição não mudam o site, o resumidor de HAR não vaza dado pessoal, o inventário é consistente com o código
// e o protocolo traz as regras e os cenários combinados com o proprietário. Sem navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const ler = (a) => fs.readFileSync(raiz + a, "utf8");
const { resumirHar } = await import(pathToFileURL(raiz + "scripts/medicao_har_resumo.mjs").href);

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

test("encerramento da Fase 1: concluída por decisão do responsável, validação real qualitativa SEM métricas inventadas, S8 dispensado, simulado e calculado preservados, sem otimização automática", () => {
  const d = ler("docs/medicao-desempenho.md"), b = ler("docs/medicoes/2026-11-30-laboratorio/linha-de-base.md"), v21 = ler("docs/planejamento/21-auditoria-de-consolidacao.md"), hist = ler("docs/planejamento/historico-diario.md"), d07 = ler("docs/planejamento/07-decisoes-e-pendencias.md");
  assert.ok(d.indexOf("FASE 1 ENCERRADA") > 0 && d.indexOf("FASE 1 ENCERRADA") < d.indexOf("## 0. Regras desta fase"), "banner de encerramento no topo");
  for (const x of [/S1 a S7/, /iPhone 16 Pro Max/, /sem problemas percebidos/, /predominantemente qualitativa/, /S8[^.]*dispensado por decisão do responsável/, /nenhuma foi inventada/, /Nenhuma otimiza[çc][ãa]o é consequência automática/, /problema concreto observado/, /não deve ser repetido por rotina/]) assert.match(d, x, "falta no protocolo: " + x);
  assert.match(d, /## 11\. Encerramento da Fase 1/); assert.match(d, /Pend[êe]ncias de desempenho:\*\* nenhuma/i);
  assert.ok(!/pendente de execução pelo proprietário/.test(d), "o protocolo não pode mais dizer que a medição real está pendente");
  /* simulado e calculado preservados e rotulados; hipóteses, não defeitos */
  assert.match(d, /SIMULADO \(laboratório\)[^\n]*Preservado como simulação/); assert.match(d, /CALCULADO \(inventário\)[^\n]*Preservado como cálculo/); assert.match(d, /G1 a G7[^\n]*hipóteses/);
  assert.match(b, /SIMULADO/); assert.match(b, /CALCULADO/); assert.match(b, /qualitativa/); assert.match(b, /não há métricas quantitativas reais/); assert.match(b, /hipóteses registradas, não defeitos confirmados/);
  assert.ok(!/Nenhuma medição REAL no iPhone 16 Pro Max foi feita ainda/.test(b), "texto antigo removido");
  /* o relato real não ganha número: nenhuma tabela ou linha rotulada REAL com tempo, MB ou requisições */
  assert.ok(!/\|\s*S\d-[a-z]+-\d+\s*\|\s*REAL\s*\|[^\n]*\d/i.test(d.replace(/\| S1-wifi-01 \| REAL \|[^\n]*\n/, "")), "nenhuma linha REAL preenchida com números");
  assert.ok(!/(REAL)[^\n]{0,80}\b\d+([.,]\d+)?\s*(ms|s|MB|KB)\b/.test(d.split("## 9.")[1].split("## 10.")[0]), "a seção 9 não atribui métrica numérica ao REAL");
  assert.match(v21, /## 10\. Fase 1 · Medir: ENCERRADA \(30\/11\/2026\)/); assert.match(v21, /S8 dispensado/); assert.match(v21, /sem otimização consequente/);
  assert.match(hist, /^## \d{2}\/\d{2}\/\d{4}.*Encerramento definitivo da Fase 1\b/m, "registro de encerramento da Fase 1"); assert.match(d07, /Fase 1 \(medição e desempenho\) encerrada: decisão do responsável/);
  /* a Fase 1 não mexeu em produção; versões posteriores (lotes seguintes) seguem o formato AAAA-MM-DD.N */
  assert.match(ler("sw.js"), /VERSAO = "20\d{2}-\d{2}-\d{2}\.\d+"/);
});
