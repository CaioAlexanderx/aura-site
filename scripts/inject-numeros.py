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


NOMES_UF = {"AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas", "BA": "Bahia", "CE": "Ceará",
            "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás", "MA": "Maranhão",
            "MT": "Mato Grosso", "MS": "Mato Grosso do Sul", "MG": "Minas Gerais", "PA": "Pará",
            "PB": "Paraíba", "PR": "Paraná", "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro",
            "RN": "Rio Grande do Norte", "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima",
            "SC": "Santa Catarina", "SP": "São Paulo", "SE": "Sergipe", "TO": "Tocantins"}
MAPA = os.path.join(ROOT, "data", "mapa-br.json")


def lista_nomes(nomes):
    if len(nomes) == 1:
        return nomes[0]
    return ", ".join(nomes[:-1]) + " e " + nomes[-1]


def mapa_html(p, d):
    """Mapa do Brasil em SVG inline: as UFs de d['estados'] acesas, as outras apagadas. Sem valor por estado."""
    geo = json.load(open(MAPA, encoding="utf-8"))
    acesas = list(d["estados"])
    for u in acesas:
        if u not in geo["ufs"]:
            raise SystemExit("UF desconhecida em data/numeros.json: " + u)
    sp = geo["ufs"]["SP"]["c"]
    # as acesas acendem em sequencia, de Sao Paulo para fora
    ordem = sorted(acesas, key=lambda u: (geo["ufs"][u]["c"][0] - sp[0]) ** 2 + (geo["ufs"][u]["c"][1] - sp[1]) ** 2)
    apagadas = [u for u in sorted(geo["ufs"]) if u not in acesas]
    defs = "".join('<path id="uf-%s" d="%s"/>' % (u.lower(), geo["ufs"][u]["d"]) for u in sorted(geo["ufs"]))
    off = "".join('<use href="#uf-%s"/>' % u.lower() for u in apagadas)
    on = "".join('<use href="#uf-%s" style="--i:%d"/>' % (u.lower(), i) for i, u in enumerate(ordem))
    pt = "".join('<use href="#uf-%s" style="--i:%d"/>' % (u.lower(), i) for i, u in enumerate(ordem))
    rotulo = "Mapa do Brasil com %d estados em destaque, onde há lojas cadastradas." % len(acesas)
    nomes = lista_nomes([NOMES_UF[u] for u in sorted(acesas, key=lambda u: NOMES_UF[u])])
    linhas = [
        '<figure class="mapa">',
        '  <svg class="mapa-svg" viewBox="' + geo["viewBox"] + '" role="img" aria-label="' + escape(rotulo, quote=True) + '" focusable="false">',
        '    <defs><linearGradient id="mapa-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b0ff"/><stop offset=".5" stop-color="#8b5cf6"/><stop offset="1" stop-color="#5b21b6"/></linearGradient>'
        '<pattern id="mapa-p" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#fff" fill-opacity=".55"/></pattern>' + defs + "</defs>",
        '    <g class="off">' + off + '</g><g class="on">' + on + '</g><g class="pt">' + pt + "</g>",
        "  </svg>",
        '  <p class="so-leitor"' + attr_texto(p, "mapa-lista") + ">Estados com lojas cadastradas: " + escape(nomes) + ".</p>",
        "</figure>",
    ]
    return "\n".join(linhas)

def reforma_home_html(p):
    """Na home, no lugar do mapa: o resumo da reforma tributária (texto aprovado pelo Caio em 21/12/2026).
    O mapa continua na /sobre. A pagina completa e /reforma-tributaria-para-lojas."""
    def li(i, forte, resto):
        return ('      <li' + attr_texto(p, "ref-" + i) + "><b>" + forte + "</b> " + resto + "</li>")
    linhas = [
        '<aside class="ref-home rv" aria-labelledby="ref-home-titulo">',
        '  <p class="rh-eb"' + attr_texto(p, "ref-rotulo") + ">Reforma tributária em 2027</p>",
        '  <h3 id="ref-home-titulo"' + attr_texto(p, "ref-titulo") + ">Saiba o básico. Do resto, a gente cuida pra você.</h3>",
        '  <div class="rh-g">',
        "    <div>",
        '      <p class="rh-t"' + attr_texto(p, "ref-mei") + ">Se você é MEI</p>",
        "      <ul>",
        li("mei-1", "O MEI precisa de nota fiscal das vendas.", "A partir de 1º de janeiro de 2027, também para pessoa física. Serviço também. Para pessoa física, a regra aceita uma nota só no fim do mês, com o total. Para empresa, é uma nota por venda."),
        li("mei-2", "O limite subiu.", "Em 2027 você pode faturar até R$ 110 mil no ano."),
        li("mei-3", "O boleto do mês fica R$ 1,00 mais caro", "por causa da reforma, fora o reajuste do salário mínimo."),
        "      </ul>",
        "    </div>",
        "    <div>",
        '      <p class="rh-t"' + attr_texto(p, "ref-simples") + ">Se a sua loja está no Simples Nacional</p>",
        "      <ul>",
        li("simples-1", "A alíquota não muda em 2027", "para quem faturou até R$ 3,6 milhões nos últimos 12 meses."),
        li("simples-2", "A nota fiscal passa a mostrar o imposto da reforma.", "É só informação, você não paga a mais por isso. Na nota de venda, começa em 1º de março. Na de serviço, em 1º de janeiro."),
        li("simples-3", "O imposto do mês passa a seguir as notas fiscais emitidas.", "Acaba a opção de declarar pelo que entrou no caixa."),
        "      </ul>",
        "    </div>",
        "  </div>",
        '  <p class="rh-mais"' + attr_texto(p, "ref-link") + '><a href="/reforma-tributaria-para-lojas">Ler a página completa →</a></p>',
        "</aside>",
    ]
    return "\n".join(linhas)


def bloco_lista(p, d, chave, reforma=False):
    """Titulo, os numeros (na faixa, o primeiro em destaque) e a nota com a data."""
    f = d[chave]
    itens = f["itens"]
    partes = [item_html(p, i + 1, it, chave == "faixa" and i == 0) for i, it in enumerate(itens)]
    if chave == "faixa":
        # o mapa fica ao lado do primeiro numero (os estados)
        # (na home o resumo da reforma ocupa o lugar do mapa; o mapa fica na /sobre)
        lado = reforma_home_html(p) if reforma else mapa_html(p, d)
        partes.insert(1, "\n".join("      " + x for x in lado.split("\n")))
    corpo = "\n".join(partes)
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
    "home": ("index.html", "home-numeros", lambda p, d: bloco_lista(p, d, "faixa", reforma=True)),
    "sobre": ("sobre.html", "sobre-4", lambda p, d: bloco_lista(p, d, "faixa")),
    "crediario": ("sistema-de-crediario.html", "crediario-n", lambda p, d: bloco_lista(p, d, "crediario")),
    "roupas": ("sistema-para-loja-de-roupas.html", "roupas-6", bloco_roupas),
    "llms": ("llms.txt", "", bloco_llms),
}


def sem_quebra(bloco):
    """Na tela, "R$" nunca fica numa linha e o numero na outra (so no texto, nao nos atributos)."""
    partes = re.split(r"(<[^>]*>)", bloco)
    partes[::2] = [re.sub(r"R\$[ \t\r\n]+", "R$&nbsp;", t) for t in partes[::2]]
    return "".join(partes)


def monta(nome, d):
    arq, p, fn = DESTINOS[nome]
    bloco = fn(p, d)
    return arq, bloco if arq.endswith(".txt") else sem_quebra(bloco)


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
