#!/usr/bin/env bash
# Prepara o agente na máquina da nuvem (idempotente; detalhe em docs/nuvem.md, "Skills, plugins e hooks do agente"):
# instala a skill global rac-otimizado a partir da fonte versionada e retira o aviso antigo dela do SessionStart.
# Só mexe em ~/.claude/skills/rac-otimizado e na entrada "# rac-otimizado" do ~/.claude/settings.json; preserva os outros hooks.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/.claude/skills/rac-otimizado"
mkdir -p "$DEST"
cp "$AQUI/agente-rac-otimizado.md" "$DEST/SKILL.md"
rm -f "$DEST/hook.js"
CFG="$HOME/.claude/settings.json"
if [ -f "$CFG" ]; then
  CFG="$CFG" node <<'JS'
var fs = require("fs"), p = process.env.CFG, s = JSON.parse(fs.readFileSync(p, "utf8"));
var g = s.hooks && s.hooks.SessionStart;
if (Array.isArray(g)) {
  var novo = g.map(function (x) { return Object.assign({}, x, { hooks: (x.hooks || []).filter(function (h) { return !/# rac-otimizado/.test(h.command || ""); }) }); })
    .filter(function (x) { return x.hooks.length > 0; });
  if (JSON.stringify(novo) !== JSON.stringify(g)) { s.hooks.SessionStart = novo; fs.writeFileSync(p, JSON.stringify(s, null, 2) + "\n"); }
}
JS
fi
echo "RAC: skill rac-otimizado instalada em $DEST"
