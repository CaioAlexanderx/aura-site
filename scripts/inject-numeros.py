#!/usr/bin/env python3
"""
Grava os numeros da Aura no HTML das paginas (sem depender de JS).

Uso (na raiz do repo):
    python scripts/inject-numeros.py            # grava
    python scripts/inject-numeros.py --check    # nao grava; sai 1 se algo mudaria

Fonte unica: data/numeros.json (valores, legendas e a data de referencia).
Mudou o mes? Edite so o JSON, rode este script e commite os arquivos que mudarem.
Crawlers de IA nao rodam JS, por isso os numeros ficam no HTML estatico.

Cada destino tem um bloco entre
    <!-- numeros:NOME:start (gerado ...) -->  e  <!-- numeros:NOME:end -->
(no llms.txt os mesmos marcadores). Rodar de novo substitui o bloco.
Regras de texto (decisao do Caio, 06/12/2026) estao em data/numeros.json e no
scripts/tests/numeros.test.js, que tambem falha se a data passar de 40 dias.
"""
import json
import os
import re
import sys
from html import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(ROOT, "data", "numeros.json")

# nome do bloco -> (arquivo, prefixo dos data-texto, funcao que monta o bloco)
AVISO = " (gerado por scripts/inject-numeros.py a partir de data/numeros.json; edite la)"


def data_br(iso):
    a, m, d = iso.split("-")
    return d + "/" + m + "/" + a


def sub_data(txt, d):
    return txt.replace("{data}", data_br(d["referencia"]))


def attr_texto(p, nome):
    return ' data-texto="' + p + "-" + nome + '"'


def item_html(p, i, it, destaque):
    """Um numero: 'antes' (opcional), o numero com o 'depois' (opcional) e a legenda."""
    classe = "num num-dest rv" if destaque else "num rv"
    partes = ['<div class="' + classe + '">']
    if it.get("antes"):
        partes.append('  <p class="na"' + attr_texto(p, str(i) + "-antes") + ">" + escape(it["antes"]) + "</p>")
    n = escape(it["numero"])
    if it.get("depois"):
        n += '<span class="nd"> ' + escape(it["depois"]) + "</span>"
    partes.append('  <p class="n"' + attr_texto(p, str(i) + "-numero") + ">" + n + "</p>")
    partes.append('  <p class="l"' + attr_texto(p, str(i) + "-legenda") + ">" + escape(it["legenda"]) + "</p>")
    partes.append("</div>")
    return "\n".join("      " + x for x in partes)


def bloco_lista(p, d, chave):
    """Titulo, os numeros (o primeiro em destaque) e a nota com a data."""
    f = d[chave]
    itens = f["itens"]
    corpo = "\n".join(item_html(p, i + 1, it, i == 0) for i, it in enumerate(itens))
    return (
        '<div class="numeros">\n'
        '  <h2 class="rv pf"' + attr_texto(p, "titulo") + ">" + escape(f["titulo"]) + "</h2>\n"
        '  <div class="num-lista">\n' + corpo + "\n  </div>\n"
        '  <p class="num-nota"' + attr_texto(p, "nota") + ">" + escape(sub_data(f["nota"], d)) + "</p>\n"
        "</div>"
    )


def bloco_roupas(p, d):
    return '<p class="prova rv"' + attr_texto(p, "prova") + ">" + escape(sub_data(d["roupas"]["texto"], d)) + "</p>"


def bloco_llms(p, d):
    return sub_data(d["llms"], d)


DESTINOS = {
    "home": ("index.html", "home-numeros", lambda p, d: bloco_lista(p, d, "faixa")),
    "sobre": ("sobre.html", "sobre-4", lambda p, d: bloco_lista(p, d, "faixa")),
    "roupas": ("sistema-para-loja-de-roupas.html", "roupas-6", bloco_roupas),
    "llms": ("llms.txt", "", bloco_llms),
}


def monta(nome, d):
    arq, p, fn = DESTINOS[nome]
    return arq, fn(p, d)


def aplica(texto, nome, bloco):
    ini = "<!-- numeros:" + nome + ":start"
    fim = "<!-- numeros:" + nome + ":end -->"
    padrao = re.compile(re.escape(ini) + r"[^\n]*-->\n.*?" + re.escape(fim), re.S)
    if not padrao.search(texto):
        raise SystemExit("faltam os marcadores numeros:" + nome + " no arquivo")
    novo = ini + AVISO + " -->\n" + bloco + "\n" + fim
    return padrao.sub(lambda m: novo, texto, count=1)


def main(argv):
    check = "--check" in argv
    d = json.load(open(DADOS, encoding="utf-8"))
    mudaram = 0
    for nome in DESTINOS:
        arq, bloco = monta(nome, d)
        caminho = os.path.join(ROOT, arq)
        antigo = open(caminho, encoding="utf-8", newline="").read()
        novo = aplica(antigo, nome, bloco)
        if novo != antigo:
            mudaram += 1
            if not check:
                open(caminho, "w", encoding="utf-8", newline="").write(novo)
                print("gravado", arq)
    if check:
        print(str(mudaram) + " arquivo(s) mudariam.")
        return 1 if mudaram else 0
    print(str(len(DESTINOS)) + " destino(s) em dia.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
