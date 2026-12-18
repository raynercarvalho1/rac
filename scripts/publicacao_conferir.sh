#!/usr/bin/env bash
# Confere se o GitHub Pages já serve a versão do site deste repositório (docs/nuvem.md, "Publicação").
# Uso: bash scripts/publicacao_conferir.sh [arquivo ...]   (os arquivos opcionais são comparados byte a byte com os do ar)
# Só lê: não faz commit, push, SQL nem deploy. Espera até RAC_ESPERA segundos (padrão 600).
set -uo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
SITE="${RAC_SITE:-https://raynercarvalho.com.br}"
ESPERA="${RAC_ESPERA:-600}"
local_v="$(grep -o 'VERSAO *= *"[^"]*"' "$RAIZ/sw.js" | head -1 | sed 's/.*"\(.*\)"/\1/')"
[ -n "$local_v" ] || { echo "RAC: VERSAO não encontrada no sw.js"; exit 2; }
inicio=$(date +%s); ar=""
while :; do
  ar="$(curl -fsS -H 'Cache-Control: no-cache' "$SITE/sw.js?c=$(date +%s)" 2>/dev/null | grep -o 'VERSAO *= *"[^"]*"' | head -1 | sed 's/.*"\(.*\)"/\1/')"
  [ "$ar" = "$local_v" ] && break
  if [ $(( $(date +%s) - inicio )) -ge "$ESPERA" ]; then echo "RAC: o site serve '${ar:-?}', esperado '$local_v' (desisti após ${ESPERA}s)"; exit 1; fi
  sleep 20
done
echo "RAC: o site serve a versão $ar"
falhou=0
for f in "$@"; do
  if curl -fsS "$SITE/$f?c=$(date +%s)" 2>/dev/null | cmp -s - "$RAIZ/$f"; then echo "  igual ao repositório: $f"; else echo "  DIFERENTE ou ausente no ar: $f"; falhou=1; fi
done
exit $falhou
