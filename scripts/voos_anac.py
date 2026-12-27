#!/usr/bin/env python3
"""Histórico de 12 meses das passagens domésticas (módulo Viagens, docs/viagens.md).

Baixa os microdados públicos de tarifas aéreas domésticas da ANAC (tema 14; Resolução ANAC 437/2017), soma ida e volta de cada par de
aeroportos e grava só o resumo em dados/voos/: percentis do ano, percentis por companhia e a evolução por mês. Nada pessoal passa por aqui.

O mês da ANAC é o da VENDA da passagem, não o do voo (gov.br/anac, "Microdados de tarifas aéreas comercializadas"). A tarifa é por adulto,
por trecho, sem a taxa de embarque. Uso: python3 scripts/voos_anac.py [--zips PASTA] [--aeroportos ARQUIVO.csv]
"""
import argparse, bisect, collections, csv, html, http.cookiejar, io, json, os, re, sys, time, urllib.parse, urllib.request, zipfile
from datetime import date

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, "dados", "voos")
ANAC = "https://sas.anac.gov.br/sas/downloads/view/frmDownload?tema=14"
AEROPORTOS = "https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv"   # OurAirports, domínio público
CIAS = {"AZU": "Azul", "GLO": "Gol", "TAM": "LATAM", "PTB": "VOEPASS", "ABJ": "Abaeté", "ACN": "Azul Conecta", "PAM": "MAP"}
P = "ctl00$MainContent$"
MAX_ZIP, MAX_ABERTO = 400_000_000, 3_000_000_000   # muito acima do normal: um arquivo maior que isso está errado
MIN_ASSENTOS = 100          # par com menos vendas que isso no ano não sustenta faixa de preço
TARIFA_MIN, TARIFA_MAX = 30.0, 20000.0   # fora disso é erro de registro (há linhas com centavos)
QUANTIS = [i * 5 for i in range(21)]     # 0%, 5%, ... 100%


def baixar_ano(ano):
    """O site da ANAC é um formulário: busca os arquivos do ano, marca todos e baixa um zip só."""
    o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    o.addheaders = [("User-Agent", "Mozilla/5.0 (compatible; dados-abertos)")]
    def ocultos(t):
        return {html.unescape(n): html.unescape(v) for n, v in re.findall(r'<input type="hidden" name="([^"]+)"[^>]*? value="([^"]*)"', t)}
    t = o.open(ANAC, timeout=90).read().decode("utf8", "ignore")
    d = ocultos(t); d[P + "listAno"] = str(ano); d[P + "btnListaArquivos"] = "Buscar Arquivos"
    t = o.open(ANAC, urllib.parse.urlencode(d).encode(), timeout=90).read().decode("utf8", "ignore")
    caixas = re.findall(r'name="(ctl00\$MainContent\$gridArquivos\$ctl\d+\$chkDownload)"', t)
    if not caixas:
        return None
    d = ocultos(t); d[P + "listAno"] = str(ano); d[P + "btnBaixar"] = "Baixar Marcados"
    for c in caixas:
        d[c] = "on"
    b = o.open(ANAC, urllib.parse.urlencode(d).encode(), timeout=400).read(MAX_ZIP + 1)
    if len(b) > MAX_ZIP:
        raise RuntimeError("zip grande demais para %s" % ano)
    if b[:2] != b"PK":
        raise RuntimeError("a ANAC não devolveu um zip para %s" % ano)
    return b


def linhas(b):
    """(mes 'AAAA-MM', companhia, origem ICAO, destino ICAO, tarifa, assentos) de um zip (que pode ter zips dentro)."""
    with zipfile.ZipFile(io.BytesIO(b)) as z:
        if sum(i.file_size for i in z.infolist()) > MAX_ABERTO:
            raise SystemExit("arquivo da ANAC grande demais: nada foi alterado")
        for nome in z.namelist():
            c = z.read(nome)
            if nome.lower().endswith(".zip"):
                yield from linhas(c); continue
            if not re.search(r"\.(csv|txt)$", nome, re.I):
                continue
            t = c.decode("latin1").splitlines()
            for x in t[1:]:
                p = [v.strip().strip('"') for v in x.split(";")]
                if len(p) < 7:
                    continue
                try:
                    yield "%04d-%02d" % (int(p[0]), int(p[1])), p[2], p[3], p[4], float(p[5].replace(".", "").replace(",", ".") if "," in p[5] else p[5]), int(float(p[6].replace(",", ".")))
                except ValueError:
                    continue


def quantis(cont, qs=QUANTIS):
    """Quantis ponderados pelos assentos vendidos: cont = {tarifa: assentos}."""
    v = sorted(cont); ac, s = [], 0
    for x in v:
        s += cont[x]; ac.append(s)
    return [round(v[min(len(v) - 1, bisect.bisect_left(ac, max(1, s * q / 100)))]) for q in qs]


def aeroportos(texto):
    lin = list(csv.DictReader(io.StringIO(texto)))
    icao = {}; lista = []
    for a in lin:
        i = a["iata_code"].strip()
        if not re.fullmatch(r"[A-Z]{3}", i) or a["type"] == "closed":
            continue
        br = a["iso_country"] == "BR"
        if br:
            for k in ("icao_code", "gps_code", "ident"):
                if a[k]:
                    icao.setdefault(a[k], i)
        lista.append((i, a, br))
    return icao, lista


def gravar(caminho, obj):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, "w", encoding="utf8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":")); f.write("\n")


def principal():
    ap = argparse.ArgumentParser(); ap.add_argument("--zips"); ap.add_argument("--aeroportos"); a = ap.parse_args()
    hoje = date.today(); zips = []
    for ano in ((hoje.year - 2,) if hoje.month <= 2 else ()) + (hoje.year - 1, hoje.year):   # no começo do ano, dezembro pode ainda não ter saído
        if a.zips:
            c = os.path.join(a.zips, "%d.bin" % ano)
            b = open(c, "rb").read() if os.path.exists(c) else None
        else:
            for tent in range(3):
                try:
                    b = baixar_ano(ano); break
                except Exception as e:   # o site da ANAC cai de vez em quando
                    print("tentativa", tent + 1, ano, e, file=sys.stderr); time.sleep(20)
            else:
                if ano == hoje.year and hoje.month <= 2:   # o ano novo ainda não está no formulário
                    continue
                raise SystemExit("a ANAC não respondeu; o histórico publicado continua o do mês passado")
        if b:
            zips.append(b)
    csv_aer = open(a.aeroportos, encoding="utf8").read() if a.aeroportos else urllib.request.urlopen(AEROPORTOS, timeout=90).read(60_000_000).decode("utf8")
    icao, lista = aeroportos(csv_aer)
    pares = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(collections.Counter)))   # par > mês > cia > {tarifa: assentos}
    meses = set(); desc = 0; lidas = 0
    for b in zips:
        for mes, cia, o, d, tar, n in linhas(b):
            meses.add(mes); lidas += 1
            x, y = icao.get(o), icao.get(d)
            if not x or not y or x == y or n <= 0 or not TARIFA_MIN <= tar <= TARIFA_MAX:
                desc += 1; continue
            pares[tuple(sorted((x, y)))][mes][cia][round(tar, 2)] += n
    ult = sorted(meses)[-12:]
    if len(ult) < 12:
        raise SystemExit("só %d meses lidos: nada foi alterado" % len(ult))
    saida = collections.defaultdict(dict); usados = set()
    for (x, y), pm in pares.items():
        tot = collections.Counter(); por = collections.defaultdict(collections.Counter); serie = []
        for m in ult:
            mm = collections.Counter(); med = {}
            for cia, c in pm.get(m, {}).items():
                mm.update(c); por[cia].update(c)
                if sum(c.values()) >= 20:
                    med[cia] = quantis(c, [50])[0]
            tot.update(mm); n = sum(mm.values())
            serie.append([m, n] + (quantis(mm, [0, 25, 50]) if n else [None, None, None]) + [med])
        n = sum(tot.values())
        if n < MIN_ASSENTOS:
            continue
        saida[x][y] = {"n": n, "q": quantis(tot), "cias": {c: {"n": sum(v.values()), "q": quantis(v)} for c, v in sorted(por.items(), key=lambda k: -sum(k[1].values())) if sum(v.values()) >= MIN_ASSENTOS}, "meses": serie}
        usados.update((x, y))
    total = sum(len(v) for v in saida.values())
    if total < 200:
        raise SystemExit("só %d rotas: parece incompleto, nada foi alterado" % total)
    pasta = os.path.join(SAIDA, "rotas"); os.makedirs(pasta, exist_ok=True)
    for f in os.listdir(pasta):
        if f.endswith(".json") and f[:-5] not in saida:
            os.remove(os.path.join(pasta, f))
    for x, d in sorted(saida.items()):
        gravar(os.path.join(pasta, x + ".json"), {"v": 1, "de": ult[0], "ate": ult[-1], "pares": dict(sorted(d.items()))})
    ae = []; vistos = set()
    for i, r, br in lista:
        if i in vistos or not (i in usados or (not br and r["type"] == "large_airport" and r["scheduled_service"] == "yes")):
            continue
        vistos.add(i); ae.append([i, r["municipality"], r["name"].replace("International Airport", "").replace("Airport", "").strip(" -"), r["iso_region"][3:] if br else r["iso_country"], 1 if br else 0])
    ae.sort(key=lambda k: (-k[4], k[1], k[0]))
    gravar(os.path.join(SAIDA, "aeroportos.json"), {"v": 1, "lista": ae})
    gravar(os.path.join(SAIDA, "resumo.json"), {"v": 1, "de": ult[0], "ate": ult[-1], "gerado": hoje.isoformat(), "rotas": total, "cias": CIAS, "fonte": "ANAC, microdados de tarifas aéreas domésticas comercializadas"})
    print("meses %s a %s · %d rotas · %d aeroportos · %d linhas lidas, %d fora (%.1f%%)" % (ult[0], ult[-1], total, len(ae), lidas, desc, 100 * desc / max(1, lidas)))


if __name__ == "__main__":
    principal()
