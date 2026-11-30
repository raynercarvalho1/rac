#!/usr/bin/env node
// Ganchos (hooks) do Claude Code para o RAC Knowledge, ligados em .claude/settings.json. Só leem arquivos do repositório: sem rede, banco, chave nem instalação.
//   node scripts/hook_conhecimento.mjs sessao   SessionStart: imprime o "antes" (checklist, regras, estado, erros recentes); a saída entra no contexto da sessão
//   node scripts/hook_conhecimento.mjs commit   PreToolUse (Bash): se o comando é "git commit", roda o "verificar"; registro inválido ou índice velho BLOQUEIA o commit (saída 2)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONHECIMENTO = path.join(RAIZ, "scripts/conhecimento.mjs");
/* "git commit" no comando (aceita opções do git antes, como git -C x commit); não casa "git commit-tree" nem texto dentro de aspas de outro comando */
export const ehCommit = (cmd) => /(^|[;&|(]\s*|\s)git\s+(-[-\w]+(=\S+)?\s+(\S+\s+)?)*commit(\s|$)/.test(String(cmd || "").replace(/(["'])(?:(?!\1).)*\1/g, '""')) && !/^\s*(echo|printf)\b/.test(String(cmd || ""));

export function sessao() {
  const r = spawnSync(process.execPath, [CONHECIMENTO, "antes", ""], { cwd: RAIZ, encoding: "utf8" });
  return (r.stdout || "") + (r.status ? "\n[hook sessao] o antes falhou: " + (r.stderr || "").slice(0, 300) : "") +
    "\nPrimeira ação de todo lote: node scripts/conhecimento.mjs antes \"a tarefa\" (esta saída é só o resumo de abertura, sem a tarefa).";
}
export function commit(stdin) {
  let j = {}; try { j = JSON.parse(stdin || "{}"); } catch (e) { return { codigo: 0, msg: "" }; }
  if (j.tool_name && j.tool_name !== "Bash") return { codigo: 0, msg: "" };
  if (!ehCommit(j.tool_input && j.tool_input.command)) return { codigo: 0, msg: "" };
  const r = spawnSync(process.execPath, [CONHECIMENTO, "verificar"], { cwd: RAIZ, encoding: "utf8" });
  if (r.status === 0) return { codigo: 0, msg: "" };
  return { codigo: 2, msg: "Commit bloqueado pelo RAC Knowledge (node scripts/conhecimento.mjs verificar falhou):\n" + (r.stderr || r.stdout || "").trim() + "\nCorrija o registro ou rode: node scripts/conhecimento.mjs indice  — e faça o commit de novo." };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const modo = process.argv[2];
  if (modo === "sessao") { process.stdout.write(sessao() + "\n"); process.exit(0); }
  if (modo === "commit") { const c = commit(fs.readFileSync(0, "utf8")); if (c.msg) process.stderr.write(c.msg + "\n"); process.exit(c.codigo); }
  process.stderr.write("uso: node scripts/hook_conhecimento.mjs sessao|commit\n"); process.exit(1);
}
