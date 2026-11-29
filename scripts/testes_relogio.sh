#!/usr/bin/env bash
# Roda os testes que dependem do relógio em vários instantes (Consolidação Técnica, C2): quem passa só em certos horários ou dias aparece aqui.
# Uso: bash scripts/testes_relogio.sh                (todos os testes sem navegador que usam a data)
#      bash scripts/testes_relogio.sh tests/x.test.mjs  (só esse)
# Só testes de Node puro: os de navegador (relógio próprio) e os de banco PGlite (now() do Postgres) não aceitam o relógio simulado e dariam falha falsa.
# Instantes (sempre a partir de hoje): madrugada e 09:30 UTC de amanhã (janela do Monitor), virada do ano, 28/02, 29/02 do próximo bissexto e hoje + 400 dias.
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; . "${RAC_NUVEM_DIR:-/opt/rac-nuvem}/env.sh" 2>/dev/null || true; cd "$RAIZ" || exit 1
if [ $# -gt 0 ]; then ARQ="$*"; else ARQ="$(grep -lE 'Date\.now\(\)|new Date\(' tests/*.test.mjs | xargs grep -L -i -E 'playwright|chromium|_app_simulado|pglite')"; fi
# só instantes FUTUROS (o relógio real não volta; testes com data fixa no passado falhariam em datas anteriores à escrita, o que não é defeito)
INSTANTES="$(node -e '
const n = new Date(), y = n.getUTCFullYear(), d = (a, m, dia, h, mi, s) => new Date(Date.UTC(a, m, dia, h, mi, s));
const prox = (f) => { let t = f(y); if (t <= n) t = f(y + 1); return t; };
const bissexto = (a) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0; let by = y; while (!bissexto(by) || d(by, 1, 29, 12, 0, 0) <= n) by++;
const L = [ d(y, n.getUTCMonth(), n.getUTCDate() + 1, 0, 5, 0), d(y, n.getUTCMonth(), n.getUTCDate() + 1, 9, 30, 0), prox((a) => d(a, 11, 31, 23, 59, 30)), prox((a) => d(a, 1, 28, 23, 59, 30)), d(by, 1, 29, 12, 0, 0), new Date(n.getTime() + 400 * 864e5) ];
console.log(L.map((x) => x.toISOString().replace(".000Z", "Z")).join(" "));')"
RUIM=0
for T in $INSTANTES; do
  # shellcheck disable=SC2086
  SAIDA="$(RAC_RELOGIO=$T CI=true node --import ./scripts/relogio_falso.mjs --test $ARQ 2>&1)"
  FALHAS="$(echo "$SAIDA" | grep -E '^ℹ fail' | awk '{print $3}')"
  echo "relógio $T: $(echo "$SAIDA" | grep -E '^ℹ (tests|pass|fail)' | tr '\n' ' ')"
  if [ "${FALHAS:-0}" != "0" ]; then RUIM=1; echo "$SAIDA" | grep -E '^✖' | sort -u | head -8; fi
done
exit $RUIM
