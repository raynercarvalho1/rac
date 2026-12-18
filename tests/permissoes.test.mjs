// Política Permanente de Autonomia Operacional tornada efetiva em .claude/settings.json (escopo do projeto, versionado).
// Desde 09/12/2026 (harness modernizado): poucas permissões amplas no lugar de ≈ 130 granulares, deny e ask vazios, o plugin superpowers desligado
// no projeto e sem .mcp.json (vale o conector Supabase completo do claude.ai). Simula a ordem de decisão (negar → pedir → permitir) com comandos reais.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const raiz = new URL("../", import.meta.url);
const S = JSON.parse(fs.readFileSync(new URL(".claude/settings.json", raiz), "utf8")), P = S.permissions;
const { allow, deny, ask } = P;
const interno = (r) => { const m = /^Bash\((.*)\)$/.exec(r); return m ? m[1] : null; };
const rx = (g) => new RegExp("^" + g.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
const casa = (lista, cmd) => lista.some((r) => r === "Bash" || (interno(r) !== null && rx(interno(r)).test(cmd)));
const decide = (cmd) => deny.some((r) => interno(r) !== null && rx(interno(r)).test(cmd)) ? "nega" : ask.some((r) => interno(r) !== null && rx(interno(r)).test(cmd)) ? "pede" : casa(allow, cmd) ? "permite" : "pede";

test("estrutura: JSON válido, listas de texto sem repetição, deny e ask vazios (nada é negado nem fica esperando aprovação)", () => {
  for (const [n, l] of [["allow", allow], ["deny", deny], ["ask", ask]]) { assert.ok(Array.isArray(l), n); assert.ok(l.every((x) => typeof x === "string" && x.trim() === x && x), n + ": só texto"); assert.equal(new Set(l).size, l.length, n + ": sem repetição"); }
  assert.deepEqual(deny, [], "decisão do dono (06/12/2026): nada é negado");
  assert.deepEqual(ask, [], "a política de autonomia não deixa nenhuma operação do projeto à espera de aprovação");
  assert.deepEqual(Object.keys(S).sort(), ["enabledPlugins", "permissions"], "só permissões e plugins; nenhum segredo, variável ou hook no settings do projeto");
});

test("autonomia efetiva com permissões amplas: shell, edição, web, Supabase e GitHub por inteiro; nada de lista granular redundante", () => {
  assert.deepEqual([...allow].sort(), ["Bash", "Edit", "WebFetch", "WebSearch", "Write", "mcp__Supabase", "mcp__github"].sort());
  assert.ok(!allow.some((r) => /^Bash\(/.test(r) || /^mcp__\w+__/.test(r)), "uma regra ampla já cobre os comandos e as ferramentas: sem entradas granulares");
});

test("decisão por comando: Git, gh, Supabase, testes e o RAC Knowledge passam; o que antes era negado também passa", () => {
  const cmds = ["git status", "git add js/saude.js docs/saude.md", 'git commit -m "feat: x"', "git commit --amend --no-edit", "git rebase origin/main", "git reset --hard origin/claude/x", "git clean -fd", "git branch -D claude/velha",
    "git push -u origin claude/nova", "git push --force-with-lease origin claude/nova", "git push origin --delete claude/velha", "git push origin main", "git push --force origin claude/x", "git push --all origin", "git add -A", "git add .",
    "gh pr create --title x --body y", "gh pr merge 85 --merge", "gh api -X PUT repos/o/r/pulls/85/merge -f merge_method=merge", "gh workflow run garmin-publicar.yml",
    "supabase functions deploy garmin --project-ref x", "psql $DATABASE_URL -c 'select 1'", "curl https://api.supabase.com/v1/projects", "npm install", "python3 x.py", "rm -rf /tmp/x", "node --test tests/a.test.mjs",
    'node scripts/conhecimento.mjs antes "x"', "node scripts/conhecimento.mjs indice", "bash scripts/nuvem_testes.sh --sugerir", "bash scripts/agente_preparar.sh"];
  for (const c of cmds) assert.equal(decide(c), "permite", c);
});

test("plugins e MCP: superpowers desligado só neste projeto; sem .mcp.json duplicando o conector Supabase do claude.ai", () => {
  assert.deepEqual(S.enabledPlugins, { "superpowers@synced": false }, "o superpowers injetava 'use skill antes de qualquer resposta' e tem portão de aprovação no brainstorming");
  assert.ok(!fs.existsSync(new URL(".mcp.json", raiz)), "o servidor do projeto era limitado e duplicava o conector completo");
});

test("skill global versionada: rac-otimizado enxuta, sem portão de aprovação nem delegação obrigatória, e o instalador é idempotente e local", () => {
  const sk = fs.readFileSync(new URL("scripts/agente-rac-otimizado.md", raiz), "utf8"), sh = fs.readFileSync(new URL("scripts/agente_preparar.sh", raiz), "utf8");
  assert.match(sk, /^---\nname: rac-otimizado\ndescription: .+\n---\n/); assert.match(sk, /regras do projeto[^\n]*> esta skill/i);
  assert.ok(!/superpowers:brainstorming|Delegue buscas amplas|MUST|IMPORTANT|EXTREMELY/.test(sk), "sem mapear para skill com portão, sem delegação obrigatória, sem ênfase exagerada");
  assert.ok(sk.split("\n").length <= 40, "enxuta");
  assert.match(sh, /set -euo pipefail/); assert.match(sh, /# rac-otimizado/); assert.match(sh, /\$HOME\/\.claude\/skills\/rac-otimizado/);
  assert.ok(!/git push|curl|wget|psql|supabase |npx |npm i/.test(sh), "só copia a skill e limpa o próprio hook antigo");
});

test("harness de 18/12/2026: regras por caminho, revisor só leitura, skill de publicação e o Auto Mode descrito no escopo do usuário (com $defaults)", () => {
  const ler = (a) => fs.readFileSync(new URL(a, raiz), "utf8");
  for (const r of [".claude/rules/site.md", ".claude/rules/banco-e-funcoes.md"]) assert.match(ler(r), /^---\npaths:\n(  - "[^"\n]+"\n)+---\n# /, r);
  const rev = ler(".claude/agents/revisor-rac.md"), tools = /\ntools: ([^\n]+)\n/.exec(rev)[1].split(/,\s*/);
  assert.match(rev, /^---\nname: revisor-rac\ndescription: .+\n/); assert.ok(!tools.some((t) => /Edit|Write|NotebookEdit|Agent/.test(t)), "o revisor não edita: " + tools);
  assert.match(rev, /Não edite, não faça commit, não rode SQL nem deploy/); assert.match(rev, /Ignore estilo/);
  const sk = ler(".claude/skills/publicar-rac/SKILL.md"); assert.match(sk, /^---\nname: publicar-rac\ndescription: .+\n---\n/); assert.match(sk, /publicacao_conferir\.sh/); assert.match(sk, /Nunca pule nem desligue teste/);
  const conf = ler("scripts/publicacao_conferir.sh"); assert.ok(!/git (push|commit)|psql|supabase |deploy /.test(conf.replace(/^#.*$/gm, "")), "a conferência só lê");
  const sh = ler("scripts/agente_preparar.sh"); assert.match(sh, /"\$defaults"/, "sem $defaults as regras de fábrica do Auto Mode seriam substituídas"); assert.match(sh, /s\.autoMode\.environment = AMBIENTE\.concat\(antigos\)/, "junta com o que o usuário já tinha, sem apagar");
  assert.ok(!/autoMode/.test(JSON.stringify(S)), "autoMode só vale no escopo do usuário, não no settings do projeto");
  const gi = ler(".gitignore"); for (const d of ["rules", "agents", "skills"]) assert.match(gi, new RegExp("!\\.claude/" + d + "/"), d + " versionado");
});
