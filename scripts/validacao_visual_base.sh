#!/usr/bin/env bash
# Validação visual · cópia limpa da main para o "antes" (docs/validacao-visual.md). Nunca compare com a árvore de trabalho: ela já tem a mudança e contamina o "antes".
# Uso: bash scripts/validacao_visual_base.sh <pasta_destino> [ref=origin/main]   →   depois: RAC_RAIZ=<pasta_destino> node scripts/validacao_visual_rotas.mjs ...
set -euo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; DEST="${1:?informe a pasta de destino}"; REF="${2:-origin/main}"
mkdir -p "$DEST"; git -C "$RAIZ" archive "$REF" | tar -x -C "$DEST"
[ -d "${RAC_NUVEM_DIR:-/opt/rac-nuvem}/node_modules" ] && ln -sfn "${RAC_NUVEM_DIR:-/opt/rac-nuvem}/node_modules" "$DEST/node_modules"
echo "cópia limpa de $REF em $DEST"
