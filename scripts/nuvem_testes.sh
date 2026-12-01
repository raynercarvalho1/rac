#!/usr/bin/env bash
# Roda os testes do RAC na nuvem do mesmo jeito que o CI (.github/workflows/testes.yml): Node 24, CI=true, Grupo 1 e Grupo 2.
# Uso:  bash scripts/nuvem_testes.sh                      Grupo 1 e Grupo 2, com as regras do CI (preparação da publicação)
#       bash scripts/nuvem_testes.sh tests/x.test.mjs ...  só esses arquivos (teste do módulo, durante o trabalho)
#       bash scripts/nuvem_testes.sh --grupo2              só mostra os arquivos do Grupo 2 (lidos do testes.yml)
#       bash scripts/nuvem_testes.sh --sugerir [base]      só SUGERE (não roda) os testes do que mudou desde a base (padrão origin/main) ou diz "suíte completa"; política: docs/nuvem.md
#       bash scripts/nuvem_testes.sh --node scripts/x.mjs ...  roda um script de validação visual com o mesmo ambiente
# Prepara a máquina antes, se preciso (scripts/nuvem_preparar.sh). Detalhes: docs/nuvem.md
set -uo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="${RAC_NUVEM_DIR:-/opt/rac-nuvem}"
WF="$RAIZ/.github/workflows/testes.yml"

# o Grupo 2 é o que o testes.yml tira do Grupo 1: grep -v -E 'tests/(a|b|c)\.test\.mjs'
G2_NOMES="$(sed -n "s/.*grep -v -E 'tests\/(\([a-z0-9_|]*\))\\\\.test\\\\.mjs'.*/\1/p" "$WF" | head -1)"
if [ -z "$G2_NOMES" ]; then echo "nuvem_testes: não achei a lista do Grupo 2 no $WF" >&2; exit 1; fi
G2=""; for n in ${G2_NOMES//|/ }; do G2="$G2 tests/$n.test.mjs"; done
if [ "${1:-}" = "--grupo2" ]; then echo $G2; exit 0; fi

# --sugerir [base]: política de testes proporcional ao risco (docs/nuvem.md, "Política de testes"). Não prepara nada, não roda nada, só lê o Git e os arquivos de teste.
if [ "${1:-}" = "--sugerir" ]; then
  BASE="${2:-origin/main}"
  MUDOU="$( { git -C "$RAIZ" diff --name-only "$BASE"...HEAD 2>/dev/null; git -C "$RAIZ" diff --name-only HEAD 2>/dev/null; git -C "$RAIZ" ls-files -o --exclude-standard 2>/dev/null; } | sort -u | sed '/^$/d')"
  [ -n "$MUDOU" ] || { echo "nuvem_testes: nada mudou em relação a $BASE"; exit 0; }
  # só a versão (AAAA-MM-DD.N) mudou? então o arquivo não conta (publicação rotineira)
  so_versao() { ! git -C "$RAIZ" diff -U0 "$BASE" -- "$1" 2>/dev/null | grep -E '^[+-][^+-]' | grep -v -E '[0-9]{4}-[0-9]{2}-[0-9]{2}\.[0-9]+' | grep -q .; }
  COMPLETA=""; SUG=""; BANCO=""
  while IFS= read -r f; do
    case "$f" in
      sw.js|index.html|js/app.js) so_versao "$f" && continue ;;
    esac
    case "$f" in
      nucleo.js|js/app.js|js/rotas.js|js/kit.js|js/prov.js|js/workspace.js|sw.js|index.html|.github/*|scripts/nuvem_*|tests/_*|.claude/*|CLAUDE.md) COMPLETA="$COMPLETA $f"; continue ;;
      [s]upabase/*) BANCO=1; SUG="$SUG $(cd "$RAIZ" && ls tests/seguranca*.test.mjs 2>/dev/null)" ;;
    esac
    stem="$(basename "$f")"; stem="${stem%.*}"
    SUG="$SUG $(cd "$RAIZ" && { grep -l -F "$f" tests/*.test.mjs 2>/dev/null; ls tests/"$stem"*.test.mjs 2>/dev/null; })"
  done <<< "$MUDOU"
  if [ -n "$COMPLETA" ]; then echo "SUÍTE COMPLETA (alteração transversal, estrutural ou de alto risco):$COMPLETA"; echo "  bash scripts/nuvem_testes.sh"; exit 0; fi
  LISTA="$(echo $SUG | tr ' ' '\n' | sed '/^$/d' | sort -u | tr '\n' ' ')"
  [ -n "$BANCO" ] && LISTA="$LISTA $G2"
  echo "Testes do que mudou (módulo): ${LISTA:-nenhum teste cita estes arquivos: escolha pelo mapa (node scripts/conhecimento.mjs mapa <termo>)}"
  [ -n "$LISTA" ] && echo "  bash scripts/nuvem_testes.sh $LISTA"
  echo "O CI do GitHub roda a suíte completa antes do merge."; exit 0
fi

bash "$RAIZ/scripts/nuvem_preparar.sh" >/dev/null || { echo "nuvem_testes: a preparação falhou (rode bash scripts/nuvem_preparar.sh)" >&2; exit 1; }
# shellcheck disable=SC1091
. "$DEST/env.sh"
export CI=true
cd "$RAIZ" || exit 1
echo "nuvem_testes: node $(node -v), python $(python3 --version 2>&1 | cut -d' ' -f2)"

# --node <script> ...: roda um script de validação (scripts/validacao_visual_*.mjs) com o mesmo ambiente dos testes (docs/validacao-visual.md)
if [ "${1:-}" = "--node" ]; then shift; exec node "$@"; fi
if [ $# -gt 0 ]; then node --test "$@"; exit $?; fi

LOGS="$(mktemp -d)"
G1="$(ls tests/*.test.mjs | grep -v -E "tests/($G2_NOMES)\.test\.mjs")"
resumo() { grep -E '^ℹ (tests|pass|fail|skipped|cancelled|todo)' "$1" | tr '\n' ' '; echo; }

# shellcheck disable=SC2086
node --test $G1 > "$LOGS/grupo1.txt" 2>&1; ST1=$?
echo "Grupo 1 · estrutura e regressão: $(resumo "$LOGS/grupo1.txt")"
[ "$ST1" = "0" ] || grep -E '^✖' "$LOGS/grupo1.txt" | sort -u | head -20

# shellcheck disable=SC2086
node --test --test-reporter=spec $G2 > "$LOGS/grupo2.txt" 2>&1; ST2=$?
echo "Grupo 2 · banco (PGlite): $(resumo "$LOGS/grupo2.txt")"
[ "$ST2" = "0" ] || grep -E '^\s*✖' "$LOGS/grupo2.txt" | sort -u | head -20
PULADOS="$(grep -E '^ℹ skipped' "$LOGS/grupo2.txt" | awk '{print $3}')"; TESTES="$(grep -E '^ℹ tests' "$LOGS/grupo2.txt" | awk '{print $3}')"
if [ "$PULADOS" != "0" ] || [ -z "$TESTES" ] || [ "$TESTES" -lt 20 ]; then
  echo "nuvem_testes: teste de banco ignorado ou não executado (ignorados=$PULADOS, total=$TESTES), como no CI isto é falha"; ST2=1
fi
echo "Registros completos: $LOGS"
[ "$ST1" = "0" ] && [ "$ST2" = "0" ]
