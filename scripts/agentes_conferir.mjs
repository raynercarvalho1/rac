// Confere, no Claude Code instalado nesta máquina, se os agentes de .claude/agents/ carregam e com qual modelo, esforço e ferramentas cada um roda.
// Sobe uma API falsa em 127.0.0.1, abre o "claude -p" contra ela com pasta pessoal temporária e chave sem valor, e lê os pedidos que chegam: não fala com a
// Anthropic, não usa a conta e não custa nada. Prova a MECÂNICA (carregar e executar), não a escolha do coordenador. Uso, depois de mexer nos agentes ou de
// atualizar o Claude Code:  node scripts/agentes_conferir.mjs     (docs/nuvem.md, "Equipe de agentes e modelos")
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const campo = (t, k) => (new RegExp("^" + k + ": (.+)$", "m").exec(t) || [])[1] || null;
const agentes = fs.readdirSync(path.join(RAIZ, ".claude/agents")).filter((f) => f.endsWith(".md")).map((f) => {
  const t = fs.readFileSync(path.join(RAIZ, ".claude/agents", f), "utf8");
  return { nome: campo(t, "name"), modelo: campo(t, "model"), esforco: campo(t, "effort"), pede: (campo(t, "tools") || "").split(",").map((x) => x.trim()).filter(Boolean) };
});
// cada agente com o seu modelo, mais um Sonnet promovido a Opus pela chamada
const chamadas = agentes.map((a) => ({ ...a, marca: "MARCA_" + a.nome + "_FIM" })).concat({ ...agentes.find((a) => a.nome === "rac-revisor"), promovido: "opus", marca: "MARCA_promovido_FIM" });
const vistos = {};

const servidor = http.createServer((q, r) => {
  let corpo = ""; q.on("data", (c) => { corpo += c; }); q.on("end", () => {
    if (!q.url.includes("/v1/messages") || q.url.includes("count_tokens")) { r.writeHead(200, { "content-type": "application/json" }); r.end(q.url.includes("count_tokens") ? '{"input_tokens":1}' : "{}"); return; }
    const j = JSON.parse(corpo), msgs = JSON.stringify(j.messages), principal = msgs.includes("PEDIDO_PRINCIPAL"), nomes = (j.tools || []).map((t) => t.name);
    const chave = principal ? "principal" : (chamadas.find((c) => msgs.includes(c.marca)) || {}).marca;
    if (chave && !vistos[chave]) vistos[chave] = { modelo: j.model, esforco: (j.output_config && j.output_config.effort) || null, ferramentas: nomes };
    const blocos = principal && !msgs.includes("tool_result") && nomes.includes("Agent")
      ? chamadas.map((c, i) => ({ type: "tool_use", id: "toolu_" + i, name: "Agent", input: { description: "conferir", prompt: c.marca, subagent_type: c.nome, run_in_background: false, ...(c.promovido ? { model: c.promovido } : {}) } }))
      : [{ type: "text", text: "ok" }];
    const ev = (type, d) => r.write("event: " + type + "\ndata: " + JSON.stringify({ type, ...d }) + "\n\n");
    r.writeHead(200, { "content-type": "text/event-stream" });
    ev("message_start", { message: { id: "msg", type: "message", role: "assistant", model: j.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
    blocos.forEach((b, index) => {
      const uso = b.type === "tool_use";
      ev("content_block_start", { index, content_block: uso ? { ...b, input: {} } : { type: "text", text: "" } });
      ev("content_block_delta", { index, delta: uso ? { type: "input_json_delta", partial_json: JSON.stringify(b.input) } : { type: "text_delta", text: b.text } });
      ev("content_block_stop", { index });
    });
    ev("message_delta", { delta: { stop_reason: blocos[0].type === "tool_use" ? "tool_use" : "end_turn", stop_sequence: null }, usage: { output_tokens: 1 } });
    ev("message_stop", {}); r.end();
  });
});

servidor.listen(0, "127.0.0.1", () => {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), "rac-agentes-"));
  fs.writeFileSync(path.join(casa, ".claude.json"), JSON.stringify({ hasCompletedOnboarding: true, projects: { [RAIZ]: { hasTrustDialogAccepted: true } } }));
  const env = { PATH: process.env.PATH, HOME: casa, USERPROFILE: casa, NO_PROXY: "127.0.0.1", ANTHROPIC_BASE_URL: "http://127.0.0.1:" + servidor.address().port, ANTHROPIC_API_KEY: "sem-valor", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
  const p = spawn("claude", ["-p", "PEDIDO_PRINCIPAL"], { cwd: RAIZ, env, stdio: ["ignore", "ignore", "inherit"], timeout: 120000 });
  const fim = (erro) => {
    servidor.close(); servidor.closeAllConnections(); fs.rmSync(casa, { recursive: true, force: true });
    if (erro) { console.error("Não consegui abrir o claude: " + erro.message); process.exit(1); }
    let falhas = 0;
    // Grep e Glob não existem em toda versão (a busca vai pelo Bash); os conectores não existem neste ambiente isolado
    const OPCIONAL = (f) => f === "Grep" || f === "Glob" || f.startsWith("mcp__"), INTERNA = (f) => f === "DeferredToolPlaceholder";
    const linha = (nome, v, modelo, esforco, pede) => {
      const falta = v && pede ? pede.filter((f) => !OPCIONAL(f) && !v.ferramentas.includes(f)) : [], sobra = v && pede ? v.ferramentas.filter((f) => !INTERNA(f) && !pede.includes(f)) : [];
      const ok = v && v.modelo.includes(modelo) && (!esforco || v.esforco === esforco) && !falta.length && !sobra.length; if (!ok) falhas++;
      console.log((ok ? "ok    " : "FALHA ") + nome.padEnd(28) + (v ? v.modelo.padEnd(20) + (v.esforco || "-").padEnd(8) + v.ferramentas.filter((f) => !INTERNA(f)).join(", ") : "não rodou") + (falta.length ? "  FALTA: " + falta.join(", ") : "") + (sobra.length ? "  SOBRA: " + sobra.join(", ") : ""));
    };
    linha("(coordenador)", vistos.principal, JSON.parse(fs.readFileSync(path.join(RAIZ, ".claude/settings.json"), "utf8")).model);
    for (const c of chamadas) linha(c.nome + (c.promovido ? " → " + c.promovido : ""), vistos[c.marca], c.promovido || c.modelo, c.esforco, c.pede);
    for (const k of ["ANTHROPIC_MODEL", "CLAUDE_CODE_SUBAGENT_MODEL_FORCE", "CLAUDE_CODE_EFFORT_LEVEL"]) if (process.env[k]) console.log("AVISO: " + k + " está definida nesta máquina e, numa sessão real, passa por cima do que está acima.");
    process.exit(falhas ? 1 : 0);
  };
  p.on("error", fim); p.on("exit", () => fim());
});
