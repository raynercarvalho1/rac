// Testes da estrutura do site: como os módulos dividem o mesmo escopo global, dois com a mesma função
// de topo fariam um sobrescrever o outro sem erro (foi o que aconteceu com "hm": a da Saúde trocou o horário dos jogos).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const raiz = new URL("../", import.meta.url);
const arquivos = fs.readdirSync(new URL("js/", raiz)).filter((f) => f.endsWith(".js")).map((f) => "js/" + f);

function topo(txt) {
  const nomes = [...txt.matchAll(/^  function ([A-Za-z_$][\w$]*)\(/gm)].map((m) => m[1]);
  for (const m of txt.matchAll(/^  var ([A-Za-z_$][\w$]*)\s*=/gm)) nomes.push(m[1]);
  return nomes;
}

test("nenhuma função ou variável de topo repetida entre os arquivos do site", () => {
  const visto = {};
  const repetidos = [];
  for (const a of arquivos) {
    for (const n of topo(fs.readFileSync(new URL(a, raiz), "utf8"))) {
      if (visto[n] && visto[n] !== a) repetidos.push(`${n} (${visto[n]} e ${a})`);
      else if (visto[n] === a) repetidos.push(`${n} (duas vezes em ${a})`);
      visto[n] = a;
    }
  }
  assert.deepEqual(repetidos, []);
});

test("toda seção carregada sob demanda tem o seu arquivo", () => {
  const app = fs.readFileSync(new URL("js/app.js", raiz), "utf8");
  /* os módulos de cada rota moram no registro de rotas (js/rotas.js, Fase 2 · A3) */
  const rotas = fs.readFileSync(new URL("js/rotas.js", raiz), "utf8");
  const mods = new Set([...rotas.matchAll(/mods:\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([\w-]+)"/g)].map((x) => x[1])));
  assert.ok(mods.size >= 15, "achou os módulos das rotas");
  for (const m of app.matchAll(/MOD_DEPS=\{([\s\S]*?)\};/g)) for (const x of m[1].matchAll(/"([\w-]+)"/g)) mods.add(x[1]);
  for (const m of app.matchAll(/wLazy\(\[([^\]]*)\]/g)) for (const x of m[1].matchAll(/"([\w-]+)"/g)) mods.add(x[1]);
  assert.ok(mods.size >= 5, "achou os módulos");
  for (const m of mods) assert.ok(fs.existsSync(new URL(`js/${m}.js`, raiz)), `falta js/${m}.js`);
});

test("o service worker guarda todos os arquivos do site para uso sem internet", () => {
  const sw = fs.readFileSync(new URL("sw.js", raiz), "utf8");
  for (const a of arquivos) assert.ok(sw.includes(`"./${a}"`), `${a} fora do SHELL do sw.js`);
  const vSw = /VERSAO = "([^"]+)"/.exec(sw)[1], vApp = /MOD_VERSAO="([^"]+)"/.exec(fs.readFileSync(new URL("js/app.js", raiz), "utf8"))[1];
  assert.equal(vApp, vSw, "MOD_VERSAO (js/app.js) igual à VERSAO do sw.js");
});

test("nenhum dado pessoal no código público", () => {
  const proibidos = [/@gmail\.com/i, /@icloud\.com/i, /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/, /class\.mbx\.academy\/\?t=/, /AIza[\w-]{30,}/];
  const todos = ["index.html", "nucleo.js", "mercado.js", "sw.js", ...arquivos, ...fs.readdirSync(new URL("supabase/", raiz)).filter((f) => f.endsWith(".sql")).map((f) => "supabase/" + f),
    "README.md", "CLAUDE.md", "supabase/functions/garmin/index.ts", "docs/rac-intelligence.md", "docs/newsletter.md", "docs/seguranca.md", "docs/painel.md", "docs/esportes.md", "docs/veiculos.md",
    ...fs.readdirSync(new URL("supabase/functions/rac-ia/", raiz)).map((f) => "supabase/functions/rac-ia/" + f),
    ...fs.readdirSync(new URL("supabase/functions/rac-newsletter/", raiz)).map((f) => "supabase/functions/rac-newsletter/" + f),
    ...fs.readdirSync(new URL("tests/fixtures/newsletter/", raiz)).map((f) => "tests/fixtures/newsletter/" + f),
    ...fs.readdirSync(new URL("tests/fixtures/veiculos/", raiz)).map((f) => "tests/fixtures/veiculos/" + f),
    ...fs.readdirSync(new URL("scripts/", raiz)).map((f) => "scripts/" + f), ...fs.readdirSync(new URL(".github/workflows/", raiz)).map((f) => ".github/workflows/" + f)];
  for (const a of todos) {
    const t = fs.readFileSync(new URL(a, raiz), "utf8");
    for (const p of proibidos) assert.ok(!p.test(t), `${a} tem algo que parece dado pessoal (${p})`);
  }
});

test("nenhum caractere de controle escondido no código (ex.: \b virando backspace)", () => {
  for (const a of ["index.html", "nucleo.js", "mercado.js", "sw.js", ...arquivos]) {
    const t = fs.readFileSync(new URL(a, raiz), "utf8");
    assert.ok(!/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(t), `${a} tem caractere de controle`);
  }
});

// Padrão do site: todo gráfico é clicável e mostra o cartão destacado (racDica). Quem desenhar gráfico sem ele quebra este teste.
test("todo gráfico usa a dica padrão (racDica): clicável, com o valor em destaque", () => {
  const marcas = /class:\s*"(?:vbars|prontserie|sonol|hbars|tzonas)|class=\?"tgraf|class:\s*"lchart"/;
  for (const a of ["mercado.js", ...arquivos]) {
    const t = fs.readFileSync(new URL(a, raiz), "utf8");
    if (marcas.test(t)) assert.ok(/racDica\.(ligar|em)\(/.test(t), `${a} desenha gráfico sem a dica padrão (racDica.ligar/racDica.em)`);
  }
  const app = fs.readFileSync(new URL("js/app.js", raiz), "utf8");
  assert.ok(/var racDica=/.test(app) && /\.racdica\{/.test(fs.readFileSync(new URL("index.html", raiz), "utf8")), "o componente racDica e o seu visual existem");
});

// Um erro de sintaxe num módulo só aparece quando a seção abre; aqui todos são lidos de uma vez (sem executar nada).
test("todo arquivo de código do site e a Edge Function têm sintaxe válida", async () => {
  const vm = await import("node:vm");
  for (const a of ["nucleo.js", "mercado.js", "sw.js", ...arquivos]) {
    const t = fs.readFileSync(new URL(a, raiz), "utf8");
    assert.doesNotThrow(() => new vm.Script(t, { filename: a }), `${a} tem erro de sintaxe`);
  }
  const mod = await import("node:module");
  if (typeof mod.stripTypeScriptTypes === "function") {
    const funcoes = ["supabase/functions/garmin/index.ts", ...["rac-ia", "rac-newsletter"].flatMap((d) => fs.readdirSync(new URL(`supabase/functions/${d}/`, raiz)).map((f) => `supabase/functions/${d}/` + f))];
    for (const f of funcoes) {
      const ts = fs.readFileSync(new URL(f, raiz), "utf8");
      const js = mod.stripTypeScriptTypes(ts).replace(/^import\b[\s\S]*?from\s*["'][^"']+["'];?/gm, "").replace(/^export /gm, "");
      assert.doesNotThrow(() => new vm.Script("(async()=>{" + js + "\n})", { filename: f }), f + " tem erro de sintaxe");
    }
  }
});

// Importar um nome que o arquivo já declara não dá erro ao publicar: o empacotador fica com a declaração local em silêncio, e quem esperava a importada chama a errada
// (01/01/2027: `cifrar` da cópia no Drive × `cifrar` do push; a primeira cópia falhou). Vale para todas as funções do servidor.
test("Edge Functions: nenhum nome importado repete uma declaração do próprio arquivo", () => {
  const base = new URL("supabase/functions/", raiz), arqs = fs.readdirSync(base, { recursive: true }).map(String).filter((f) => f.endsWith(".ts")); assert.ok(arqs.length > 20);
  const repetidos = (t) => { const nomes = [...t.matchAll(/^import\s+(?:type\s+)?(?:\w+\s*,\s*)?\{([^}]*)\}\s*from/gm)].flatMap((m) => m[1].split(",")).map((x) => x.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()).filter(Boolean);
    return nomes.filter((n) => new RegExp("^(?:export\\s+)?(?:async\\s+)?(?:function\\*?|const|let|var|class)\\s+" + n.replace(/\$/g, "\\$") + "\\b", "m").test(t)); };
  assert.deepEqual(repetidos('import { type A, cifrar, b as c } from "./x.ts";\nasync function cifrar() {}\nconst b = 1;'), ["cifrar"], "o teste pega a repetição");
  for (const f of arqs) assert.deepEqual(repetidos(fs.readFileSync(new URL(f, base), "utf8")), [], f);
});
