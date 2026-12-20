// Content-Security-Policy do index.html (auditoria de segurança de 20/12/2026): segunda barreira contra XSS.
// Confere (1) que a política existe e é a esperada, (2) que todo <script> embutido do index.html está liberado pela hash (e nada mais é embutido),
// (3) que o código não cria script embutido nem atributo on* em HTML (seria bloqueado), e (4) no Chromium, com o app completo (Supabase simulado),
// que abrir as telas do dono e da casa não gera nenhuma violação da política.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { pular, abrirApp, raiz } from "./_app_simulado.mjs";

const html = fs.readFileSync(raiz + "index.html", "utf8");
const meta = (html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || [])[1] || "";
const diretiva = (n) => ((meta.split(";").map((s) => s.trim()).find((s) => s.split(/\s+/)[0] === n)) || "").split(/\s+/).slice(1);

test("CSP: a política está no <head>, antes de qualquer script, com as barreiras principais", () => {
  assert.ok(meta, "falta a meta Content-Security-Policy no index.html");
  assert.ok(html.indexOf("Content-Security-Policy") < html.indexOf("<script"), "a CSP precisa vir antes do primeiro <script>");
  const sc = diretiva("script-src");
  assert.ok(sc.includes("'self'"), "script-src com 'self'");
  assert.ok(!sc.includes("'unsafe-inline'"), "script-src NUNCA com 'unsafe-inline' (é o que barra o XSS)");
  assert.ok(!sc.includes("https:") && !sc.includes("*"), "script-src sem curinga de host");
  assert.deepEqual(diretiva("object-src"), ["'none'"]);
  assert.deepEqual(diretiva("base-uri"), ["'none'"]);
});

test("CSP: cada <script> embutido do index.html tem a hash na política", () => {
  const embutidos = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(embutidos.length >= 1);
  for (const s of embutidos) {
    const h = "'sha256-" + crypto.createHash("sha256").update(s, "utf8").digest("base64") + "'";
    assert.ok(diretiva("script-src").includes(h), "script embutido sem hash na CSP (mudou o script do tema? recalcule): " + h);
  }
});

test("CSP: nenhum atributo on* nem javascript: no HTML e no código das telas (seriam bloqueados)", () => {
  const arquivos = ["index.html", "nucleo.js", "mercado.js", ...fs.readdirSync(raiz + "js").filter((f) => f.endsWith(".js")).map((f) => "js/" + f)];
  for (const f of arquivos) {
    const t = fs.readFileSync(raiz + f, "utf8");
    assert.ok(!/<[a-z][^>]*\son[a-z]+\s*=\s*\\?["']/i.test(t), f + ": atributo de evento embutido em HTML (use .onclick no elemento)");
    assert.ok(!/href=\\?["']javascript:/i.test(t), f + ": link javascript:");
  }
});

const TELAS_DONO = ["#rachoje", "#inicio", "#inbox", "#agenda", "#saude", "#mercado", "#lista", "#olivia", "#memorias", "#workspace", "#busca", "#ajustes", "#sistema", "#seguranca", "#esportes", "#newsletter", "#fiscal", "#radar", "#veiculos", "#conhecimento", "#mba"];
const TELAS_CASA = ["#mercado", "#lista", "#olivia", "#veiculos"];
for (const [papel, telas] of [["dono", TELAS_DONO], ["casa", TELAS_CASA]]) {
  test(`CSP no Chromium · ${papel}: abrir as telas não gera violação da política`, { skip: pular, timeout: 180000 }, async () => {
    const { pag, fechar } = await abrirApp({ papel, hash: telas[0], antesDeAbrir: (p) => p.addInitScript(() => {
      window.__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " ← " + (e.blockedURI || "embutido") + (e.sourceFile ? " em " + e.sourceFile + ":" + e.lineNumber : "")));
    }) });
    try {
      for (const t of telas.slice(1)) { await pag.evaluate((h) => { location.hash = h; }, t); await pag.waitForTimeout(900); }
      const v = await pag.evaluate(() => window.__csp);
      assert.deepEqual(v, [], "violações da CSP:\n" + v.join("\n"));
    } finally { await fechar(); }
  });
}

test("workflows: toda action de terceiros fixada por SHA de 40 caracteres (ou imagem por digest)", () => {
  const dir = raiz + ".github/workflows/";
  for (const f of fs.readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    for (const m of fs.readFileSync(dir + f, "utf8").matchAll(/uses:\s*(\S+)/g)) {
      const u = m[1];
      if (u.startsWith("./")) continue;
      assert.ok(/@[0-9a-f]{40}$/.test(u) || /@sha256:[0-9a-f]{64}$/.test(u), `${f}: ${u} sem SHA fixo (uma tag pode ser trocada por quem controla a action)`);
    }
  }
});
