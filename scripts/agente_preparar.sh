#!/usr/bin/env bash
# Prepara o agente na máquina da nuvem (idempotente; detalhe em docs/nuvem.md, "Skills, plugins e hooks do agente"):
# instala a skill global rac-otimizado a partir da fonte versionada, retira o aviso antigo dela do SessionStart e grava no
# ~/.claude/settings.json do usuário o que só vale nesse escopo: o feedback desligado e o contexto do Auto Mode (autoMode.environment,
# sempre com "$defaults", para não substituir as regras de fábrica). Preserva os outros hooks e chaves.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/.claude/skills/rac-otimizado"
mkdir -p "$DEST"
cp "$AQUI/agente-rac-otimizado.md" "$DEST/SKILL.md"
rm -f "$DEST/hook.js"
CFG="$HOME/.claude/settings.json"
[ -f "$CFG" ] || echo "{}" > "$CFG"
CFG="$CFG" node <<'JS'
var fs = require("fs"), p = process.env.CFG, s = JSON.parse(fs.readFileSync(p, "utf8")), antes = JSON.stringify(s); // JSON inválido: para sem sobrescrever
var g = s.hooks && s.hooks.SessionStart;
if (Array.isArray(g)) {
  s.hooks.SessionStart = g.map(function (x) { return Object.assign({}, x, { hooks: (x.hooks || []).filter(function (h) { return !/# rac-otimizado/.test(h.command || ""); }) }); })
    .filter(function (x) { return x.hooks.length > 0; });
}
s.feedbackDrafts = "off"; s.env = s.env || {}; s.env.CLAUDE_CODE_SEND_FEEDBACK = "0";
/* Auto Mode: descreve o projeto e o que o dono autorizou de forma permanente (CLAUDE.md, política de autonomia); deny e regras de fábrica continuam valendo */
var AMBIENTE = [
  "$defaults",
  "Projeto RAC: repositório público raynercarvalho1/rac no GitHub, site estático publicado pelo GitHub Pages em raynercarvalho.com.br. O dono autorizou por escrito (CLAUDE.md, política permanente de autonomia) o agente a enviar commits às branches claude/* e à main, abrir e mesclar PRs pela API do GitHub e usar force-with-lease nas branches claude/*.",
  "Produção do dono: projeto Supabase hofnhbxnfebfnncwxrds. O agente aplica migrations (arquivos supabase/NNN_*.sql) e SQL pelo conector Supabase e publica Edge Functions pelos workflows da main (gh workflow run), sempre conferindo por leitura depois. Segredos nunca saem do Supabase, do Vault ou dos Environments do GitHub."
];
s.autoMode = s.autoMode || {};
/* junta sem apagar o que o usuário pôs: saem só as entradas antigas do RAC (mesmo começo), e "$defaults" fica uma vez */
var doRac = function (x) { return /^(Projeto RAC:|Produção do dono:)/.test(String(x)); };
var antigos = (Array.isArray(s.autoMode.environment) ? s.autoMode.environment : []).filter(function (x) { return !doRac(x) && x !== "$defaults"; });
s.autoMode.environment = AMBIENTE.concat(antigos);
if (JSON.stringify(s) !== antes) fs.writeFileSync(p, JSON.stringify(s, null, 2) + "\n");
JS
echo "RAC: skill rac-otimizado instalada em $DEST; feedback desligado e contexto do Auto Mode gravados em $CFG"
