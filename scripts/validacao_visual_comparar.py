#!/usr/bin/env python3
"""Validação visual · antes × depois (docs/validacao-visual.md).
Uso: python3 scripts/validacao_visual_comparar.py <pasta_antes> <pasta_depois> [limiar=24] [saida_montagens]
Compara as capturas de mesmo nome das duas pastas: conta os pixels que mudaram acima do limiar (diferença de luminância) e a caixa onde mudaram;
com <saida_montagens>, grava lado a lado (ANTES | DEPOIS) o que mudou. Serve para provar que uma tela que NÃO devia mudar (ex.: a Fernanda) ficou idêntica."""
import os, sys
from PIL import Image, ImageChops, ImageDraw

def main():
    if len(sys.argv) < 3:
        print(__doc__); return 2
    antes, depois = sys.argv[1], sys.argv[2]
    limiar = int(sys.argv[3]) if len(sys.argv) > 3 else 24
    saida = sys.argv[4] if len(sys.argv) > 4 else None
    if saida: os.makedirs(saida, exist_ok=True)
    mudou = 0
    for nome in sorted(os.listdir(antes)):
        if not nome.endswith(".png"): continue
        b = os.path.join(depois, nome)
        if not os.path.exists(b):
            print(nome, "SEM PAR"); continue
        A, B = Image.open(os.path.join(antes, nome)).convert("RGB"), Image.open(b).convert("RGB")
        if A.size != B.size:
            print(nome, "TAMANHO DIFERENTE", A.size, B.size); mudou += 1; continue
        d = ImageChops.difference(A.convert("L"), B.convert("L")).point(lambda x: 255 if x > limiar else 0)
        n = sum(1 for p in d.getdata() if p)
        print(nome, "igual" if n == 0 else "mudou %d px %s" % (n, d.getbbox()))
        if n:
            mudou += 1
            if saida:
                h = min(A.height, 1400); m = Image.new("RGB", (A.width * 2 + 12, h + 24), "white"); t = ImageDraw.Draw(m)
                t.text((4, 4), "ANTES", fill="black"); t.text((A.width + 16, 4), "DEPOIS", fill="black")
                m.paste(A.crop((0, 0, A.width, h)), (0, 24)); m.paste(B.crop((0, 0, A.width, h)), (A.width + 12, 24)); m.save(os.path.join(saida, nome))
    print("%d captura(s) mudaram" % mudou)
    return 0

if __name__ == "__main__":
    sys.exit(main())
