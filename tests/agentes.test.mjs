// Equipe de agentes do Claude Code (.claude/agents/, 21/12/2026). O Claude Code ignora em silêncio um campo com nome errado no cabeçalho, então a grafia é conferida
// aqui. Só texto: quem prova que os agentes carregam e com qual modelo rodam é scripts/agentes_conferir.mjs, que precisa do Claude Code instalado.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const raiz = new URL("../", import.meta.url), ler = (a) => fs.readFileSync(new URL(a, raiz), "utf8");
const DIR = ".claude/agents/";
const AG = Object.fromEntries(fs.readdirSync(new URL(DIR, raiz)).map((f) => {
  const m = /^---\n([\s\S]+?)\n---\n([\s\S]+)$/.exec(ler(DIR + f)); assert.ok(m, f + ": cabeçalho entre ---");
  return [f.replace(/\.md$/, ""), { cab: Object.fromEntries(m[1].split("\n").map((l) => { const i = l.indexOf(": "); assert.ok(i > 0, f + ": " + l); return [l.slice(0, i), l.slice(i + 2)]; })), corpo: m[2] }];
}));
const lista = (s) => (s || "").split(",").map((x) => x.trim()).filter(Boolean);
const claude = ler("CLAUDE.md"), nuvem = ler("docs/nuvem.md");

test("agentes: cabeçalho só com campos que o Claude Code conhece, nome igual ao do arquivo, modelo por apelido e descrição curta que diz quando usar", () => {
  const CAMPOS = ["name", "description", "tools", "model", "effort", "omitClaudeMd"];
  for (const [n, { cab }] of Object.entries(AG)) {
    for (const k of Object.keys(cab)) assert.ok(CAMPOS.includes(k), n + ": campo desconhecido " + k);
    assert.equal(cab.name, n); assert.ok(["opus", "sonnet", "haiku"].includes(cab.model), n + ": modelo por apelido, que acompanha a versão nova");
    if (cab.effort) assert.ok(["low", "medium", "high", "xhigh", "max"].includes(cab.effort), n);
    assert.match(cab.description, /\bUse\b/, n + ": diz quando usar"); assert.ok(cab.description.length <= 450, n + ": a descrição pesa em toda sessão (" + cab.description.length + ")");
  }
});

test("agentes: lista FECHADA de ferramentas em todos (com lista de exclusão herdariam os conectores liberados, inclusive o merge do GitHub); só o rac-dev edita e do Supabase só há leitura", () => {
  const LEITURA = ["Read", "Grep", "Glob", "Bash"], WEB = ["WebFetch", "WebSearch"], BANCO = ["get_advisors", "list_tables", "list_migrations", "list_edge_functions", "get_edge_function"].map((x) => "mcp__Supabase__" + x);
  const PODE = { Explore: LEITURA, "rac-investigador": [...LEITURA, ...WEB], "rac-revisor": LEITURA, "rac-seguranca": [...LEITURA, ...WEB, ...BANCO], "rac-ux": [...LEITURA, "Write"], "rac-dev": [...LEITURA, "Edit", "Write"] };
  assert.deepEqual(Object.keys(AG).sort(), Object.keys(PODE).sort(), "agente novo entra aqui com as suas ferramentas");
  for (const [n, { cab }] of Object.entries(AG)) { assert.ok(!cab.disallowedTools, n); assert.deepEqual(lista(cab.tools).sort(), [...PODE[n]].sort(), n); }
  assert.match(AG["rac-dev"].corpo, /Edite só os arquivos da sua lista/); assert.match(AG["rac-dev"].corpo, /Ficam sempre com o coordenador/);
  assert.equal(AG.Explore.cab.omitClaudeMd, "true");
});

test("orquestração: Opus coordena, segurança é Opus, e o CLAUDE.md e docs/nuvem.md citam exatamente os agentes que existem", () => {
  assert.equal(JSON.parse(ler(".claude/settings.json")).model, "opus"); assert.equal(AG["rac-seguranca"].cab.model, "opus");
  const i = claude.indexOf("## Orquestração"), sec = claude.slice(i, claude.indexOf("\n## ", i + 5)); assert.ok(i > 0);
  const j = nuvem.indexOf("## Equipe de agentes e modelos"), tab = nuvem.slice(j, nuvem.indexOf("\n## ", j + 5)); assert.ok(j > 0);
  for (const n of Object.keys(AG)) { assert.ok(sec.includes("`" + n + "`"), "CLAUDE.md cita " + n); assert.ok(tab.includes("| `" + n + "` | " + AG[n].cab.model + " · " + (AG[n].cab.effort || "padrão") + " |"), "docs/nuvem.md: linha de " + n + " com o modelo e o esforço do arquivo"); }
  for (const m of (sec + tab).matchAll(/`(rac-(?:investigador|dev|ux|revisor|seguranca)\w*)`/g)) assert.ok(AG[m[1]], "citado e inexistente: " + m[1]);
  assert.match(claude, /\*\*Grill interno:\*\*/);
});

test("os agentes vão para o Git (o resto de .claude/ continua ignorado)", () => {
  const g = ler(".gitignore").split("\n"); assert.ok(g.indexOf("!.claude/agents/") > g.indexOf(".claude/*") && g.includes("!.claude/settings.json"));
});
