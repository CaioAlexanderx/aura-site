#!/usr/bin/env python3
"""
Gera data/mapa-br.json: o contorno simplificado de cada UF para o mapa da faixa
"A Aura em numeros". Roda uma vez (o contorno nao muda); o dia a dia do mapa
(quais UFs acendem) vem de data/numeros.json e e gravado por scripts/inject-numeros.py.

Fonte: malha municipal/estadual publica do IBGE (servicodados.ibge.gov.br, API de
malhas v3, qualidade minima). Geometria do IBGE, simplificada aqui; nenhum asset de
terceiros e copiado.

Uso (na raiz do repo):
    python scripts/gera-mapa-br.py                 # baixa do IBGE
    python scripts/gera-mapa-br.py malha-uf.json   # usa um arquivo ja baixado
"""
import json
import math
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = ("https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR"
       "?intrarregiao=UF&formato=application/vnd.geo+json&qualidade=minima")

# codigo IBGE -> sigla
UF = {"11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
      "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL",
      "28": "SE", "29": "BA", "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR",
      "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF"}

ESCALA = 11.0          # unidades por grau
COS = math.cos(math.radians(15))  # latitude media do Brasil
TOLERANCIA = 0.42      # simplificacao (Douglas-Peucker), em unidades do desenho
AREA_MINIMA = 14.0     # descarta ilhas menores que isso (unidades ao quadrado)


def projeta(lon, lat):
    return (lon * COS * ESCALA, -lat * ESCALA)


def dp(pts, tol):
    """Douglas-Peucker iterativo, mantem os extremos."""
    if len(pts) < 3:
        return pts
    manter = [False] * len(pts)
    manter[0] = manter[-1] = True
    pilha = [(0, len(pts) - 1)]
    while pilha:
        a, b = pilha.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        n = math.hypot(dx, dy) or 1e-9
        mx, mi = 0.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / n
            if d > mx:
                mx, mi = d, i
        if mx > tol:
            manter[mi] = True
            pilha.append((a, mi))
            pilha.append((mi, b))
    return [p for p, m in zip(pts, manter) if m]


def area(pts):
    s = 0.0
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        s += x1 * y2 - x2 * y1
    return s / 2


def main(argv):
    if argv:
        dados = json.load(open(argv[0], encoding="utf-8"))
    else:
        dados = json.load(urllib.request.urlopen(URL, timeout=60))
    brutos = {}
    for f in dados["features"]:
        sig = UF[f["properties"]["codarea"]]
        g = f["geometry"]
        pols = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        aneis = []
        for pol in pols:
            ext = [projeta(x, y) for x, y in pol[0]]
            aneis.append(ext)
        brutos[sig] = aneis
    minx = min(x for a in brutos.values() for r in a for x, _ in r)
    miny = min(y for a in brutos.values() for r in a for _, y in r)
    maxx = max(x for a in brutos.values() for r in a for x, _ in r)
    maxy = max(y for a in brutos.values() for r in a for _, y in r)
    margem = 6
    ufs = {}
    for sig, aneis in sorted(brutos.items()):
        partes = []
        cx = cy = ar = 0.0
        for r in aneis:
            pts = [(x - minx + margem, y - miny + margem) for x, y in r]
            if pts[0] == pts[-1]:
                pts = pts[:-1]
            pts = dp(pts, TOLERANCIA)
            pts = [(round(x), round(y)) for x, y in pts]
            ded = [pts[0]]
            for p in pts[1:]:
                if p != ded[-1]:
                    ded.append(p)
            if len(ded) < 3 or abs(area(ded)) < AREA_MINIMA:
                continue
            a = abs(area(ded))
            sx = sum(x for x, _ in ded) / len(ded)
            sy = sum(y for _, y in ded) / len(ded)
            cx += sx * a
            cy += sy * a
            ar += a
            d = "M%d %d" % ded[0]
            ant = ded[0]
            seq = []
            for p in ded[1:]:
                seq.append("%d %d" % (p[0] - ant[0], p[1] - ant[1]))
                ant = p
            d += "l" + " ".join(seq).replace(" -", "-") + "z"
            partes.append(d)
        ufs[sig] = {"d": "".join(partes), "c": [round(cx / ar), round(cy / ar)]}
    saida = {
        "_leia": "Gerado por scripts/gera-mapa-br.py a partir da malha de UFs do IBGE (simplificada). Nao edite a mao.",
        "viewBox": "0 0 %d %d" % (round(maxx - minx + 2 * margem), round(maxy - miny + 2 * margem)),
        "ufs": ufs,
    }
    caminho = os.path.join(ROOT, "data", "mapa-br.json")
    with open(caminho, "w", encoding="utf-8", newline="") as f:
        json.dump(saida, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print("gravado data/mapa-br.json,", os.path.getsize(caminho), "bytes, viewBox", saida["viewBox"])


if __name__ == "__main__":
    main(sys.argv[1:])
