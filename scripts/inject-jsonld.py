#!/usr/bin/env python3
"""
Injeta JSON-LD (schema.org) em todas as paginas publicas do site.

Uso (na raiz do repo):
    python scripts/inject-jsonld.py                      # todas as paginas
    python scripts/inject-jsonld.py index.html planos.html   # so essas

Idempotente: o bloco fica entre <!-- jsonld:start --> e <!-- jsonld:end -->
no <head>; rodar de novo substitui. Rode sempre que criar/alterar uma pagina
(principalmente FAQ e <title>/<meta description>), depois commite o HTML.
Se o bloco que ja esta na pagina tem o mesmo conteudo e so muda a formatacao
(ex.: /sistema-para-otica, escrito a mao), o arquivo nao e reescrito.

Em dia com o HTML: rodar na main nao muda nenhum arquivo. Se mudar, a fonte
abaixo (PLANS, FEATURES, textos) ficou para tras do HTML commitado; corrija a
fonte, nao o HTML. Para conferir sem gravar:
    python scripts/inject-jsonld.py --check    # sai com 1 se algo mudaria

O que gera por pagina:
  - Organization + WebSite (so na home)
  - SoftwareApplication com Offers dos 3 planos (home e /planos)
  - WebPage + BreadcrumbList (todas)
  - FAQPage extraida do HTML (paginas com .lp-faq-item ou .faq-item)

Por que: assistentes de IA (ChatGPT, Claude, Gemini, Perplexity) e o Google
leem esses blocos pra entender o que a Aura e, quanto custa e quais perguntas
cada pagina responde. Sem isso, dependem de inferir do texto solto.
"""
import glob
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://www.getaura.com.br"
ORG_ID = SITE + "/#organization"
SITE_ID = SITE + "/#website"
APP_ID = SITE + "/#software"

SKIP = {"termos.html", "privacidade.html", "dpa.html", "lista-gotica.html", "forca-combate.html"}
# "_": paginas internas de revisao (ex.: _skin-2026-demo.html), fora do indice.
SKIP_PREFIX = ("Casamento", "_")

# ---- Precos (fonte da verdade: js/plans-data.js + planos.html) ----
# (nome, ancora em /planos, mensal, anual equivalente por mes, o que o plano inclui)
# 15/10/2026: um Offer por plano, com o mensal e o anual-equivalente dentro do
# mesmo Offer. Antes eram 6 Offers soltos (mensal e anual de cada plano na mesma
# lista) e uma IA lendo a lista corrida podia colar o R$ 89 no pacote de R$ 169.
PLANS = [
    ("Essencial", "essencial", 89.00, 74.17,
     "PDV com NFC-e, 150 notas fiscais por mês (NF-e, NFC-e e NFS-e), estoque com variantes, financeiro básico, 1 usuário com login. Crediário (fiado) a partir do plano Negócio."),
    ("Negócio", "negocio", 169.00, 140.83,
     "Operação completa: notas fiscais ilimitadas (NF-e, NFC-e e NFS-e), crediário (fiado) com cobrança no WhatsApp, CRM, folha de pagamento, loja online, até 3 usuários com login. A parte de gráfica e personalizados vem incluída."),
    ("Expansão", "expansao", 269.00, 224.17,
     "Para quem tem mais de uma loja ou precisa de mais acessos. R$ 269 por mês, ou R$ 224,17 no plano anual."),
]

FEATURES = [
    "Caixa no celular, no tablet ou no computador, com NFC-e",
    "NFC-e e NFS-e nos planos Essencial e Negócio",
    "Estoque com cor e tamanho",
    "Troca no caixa e vale-troca no cupom",
    "Entrada de mercadoria pelo XML da nota do fornecedor",
    "Crediário (fiado) com limite por cliente e carnê",
    "Mensagem de cobrança pronta para enviar pelo WhatsApp",
    "Contas a pagar e a receber, conferência com o extrato e DRE para exportar",
    "Folha de pagamento, holerite e comissão",
    "Loja online com link para compartilhar",
]


def organization():
    return {
        "@type": "Organization",
        "@id": ORG_ID,
        "name": "Aura",
        "legalName": "AURA LTDA",
        "alternateName": "Aura. Tecnologia para Negócios",
        "taxID": "66.088.450/0001-96",
        "url": SITE + "/",
        "logo": {"@type": "ImageObject", "url": SITE + "/Icon.png"},
        "image": SITE + "/og-image.png",
        "description": "ERP e sistema de gestão em nuvem para lojas: PDV com NFC-e, estoque com grade, troca no caixa, financeiro e crediário com cobrança no WhatsApp. Preço fixo.",
        "areaServed": "BR",
        "contactPoint": [{
            "@type": "ContactPoint",
            "contactType": "sales",
            "telephone": "+55-11-95630-5269",
            "availableLanguage": ["Portuguese"],
            "url": "https://wa.me/5511956305269",
        }],
        "sameAs": ["https://www.instagram.com/aura_tecnologia"],
    }


def website():
    return {
        "@type": "WebSite",
        "@id": SITE_ID,
        "url": SITE + "/",
        "name": "Aura",
        "inLanguage": "pt-BR",
        "publisher": {"@id": ORG_ID},
    }


def software():
    offers = []
    for name, anchor, monthly, annual, desc in PLANS:
        mo = f"{monthly:.2f}"
        an = f"{annual:.2f}"
        mo_br = f"{monthly:.2f}".replace(".", ",")
        an_br = f"{annual:.2f}".replace(".", ",")
        mo_txt = mo_br[:-3] if mo_br.endswith(",00") else mo_br
        offers.append({
            "@type": "Offer",
            "name": f"Plano {name}",
            "price": mo,
            "priceCurrency": "BRL",
            "url": f"{SITE}/planos#{anchor}",
            "availability": "https://schema.org/InStock",
            # descrição que já traz o preço (texto do Marketing, 05/12) não repete a frase de preço
            "description": desc if "R$" in desc else (
                f"{desc} Preço: R$ {mo_txt} por mês no plano mensal; "
                f"R$ {an_br} por mês no plano anual, cobrado mês a mês, sem fidelidade."
            ),
            "priceSpecification": [
                {
                    "@type": "UnitPriceSpecification",
                    "name": f"Plano {name} mensal",
                    "price": mo,
                    "priceCurrency": "BRL",
                    "billingIncrement": 1,
                    "unitCode": "MON",
                },
                {
                    "@type": "UnitPriceSpecification",
                    "name": f"Plano {name} anual (valor por mês, cobrado mês a mês, sem fidelidade)",
                    "price": an,
                    "priceCurrency": "BRL",
                    "billingIncrement": 1,
                    "unitCode": "MON",
                },
            ],
        })
    return {
        "@type": "SoftwareApplication",
        "@id": APP_ID,
        "name": "Aura",
        "alternateName": ["Aura Negócio"],
        "url": SITE + "/",
        "applicationCategory": "BusinessApplication",
        "applicationSubCategory": "ERP para pequenas empresas, PDV e gestão para varejo",
        "operatingSystem": "Web, Android, iOS",
        "inLanguage": "pt-BR",
        "description": "ERP em nuvem para comércio e varejo: PDV com NFC-e, estoque com grade, troca no caixa, financeiro com DRE e crediário (fiado) com cobrança pronta para enviar pelo WhatsApp. Preço fixo por plano, teste grátis de 15 dias sem cartão.",
        "keywords": "ERP, ERP para pequenas empresas, ERP para loja, ERP em nuvem, sistema de gestão, PDV, frente de caixa, NFC-e, controle de estoque, crediário, fiado",
        "featureList": FEATURES,
        "offers": offers,
        "publisher": {"@id": ORG_ID},
        "installUrl": "https://app.getaura.com.br",
        "isAccessibleForFree": False,
        "audience": {"@type": "BusinessAudience", "audienceType": "Pequenos e medios comercios do Brasil (MEI, Simples Nacional)"},
        "countriesSupported": "BR",
    }


def strip_tags(s):
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()  # o &nbsp; da tela vira espaço comum


def get(pattern, src, flags=re.S):
    m = re.search(pattern, src, flags)
    return strip_tags(m.group(1)) if m else ""


def page_name(title):
    # "Sistema para loja de roupas — grade ... | Aura" -> "Sistema para loja de roupas"
    # "Planos · Aura — Escolha..." -> "Planos"
    t = re.split(r"\s+[—|·]\s+", title)[0].strip()
    return t or title


def extract_faq(src):
    items = []
    for q, a in re.findall(r'<div class="lp-faq-item">\s*<h3>(.*?)</h3>\s*<p>(.*?)</p>', src, re.S):
        items.append((strip_tags(q), strip_tags(a)))
    for q, a in re.findall(r'<div class="faq-q">(.*?)</div>\s*<div class="faq-a">(.*?)</div>', src, re.S):
        q = re.sub(r'<span class="ic">.*?</span>', "", q, flags=re.S)
        items.append((strip_tags(q), strip_tags(a)))
    # Linguagem Vidro (funil de 01/12/2026: index e sistema-para-loja-de-roupas):
    # <details class="faq"><summary><h3>pergunta</h3>...</summary><div class="faq-r">resposta</div></details>.
    # O h3 e o p levam data-texto (ids do Leo) e a resposta pode ter um trecho
    # marcado como provisorio (<span data-provisorio-trecho>); as tags saem no strip_tags.
    for q, a in re.findall(
        r'<details class="faq"[^>]*>\s*<summary[^>]*>\s*<h3[^>]*>(.*?)</h3>.*?</summary>\s*<div class="faq-r"[^>]*>(.*?)</div>\s*</details>',
        src, re.S,
    ):
        # link de apoio no fim da resposta (.faq-link) nao e parte da resposta
        a = re.sub(r'\s*<a class="txtlnk faq-link".*?</a>', "", a, flags=re.S)
        items.append((strip_tags(q), strip_tags(a)))
    return items


FUNCAO = ("sistema-de-crediario.html", "whatsapp-para-lojas.html", "frente-de-caixa.html", "emissor-de-nfce.html",
          "etiqueta-de-preco-com-codigo-de-barras.html", "controle-de-estoque-para-loja-pequena.html")
# migalha escrita pelo Leo, quando o comeco do titulo nao serve
MIGALHA = {"frente-de-caixa.html": "Frente de caixa (PDV)", "emissor-de-nfce.html": "Emissor de NFC-e",
           "etiqueta-de-preco-com-codigo-de-barras.html": "Etiqueta de preço com código de barras",
           "controle-de-estoque-para-loja-pequena.html": "Controle de estoque para loja pequena"}
# guias no desenho novo (07/12/2026): a migalha e a do Leo
GUIAS = {"quanto-custa-sistema-para-loja.html": "Quanto custa um sistema para loja",
         "como-cobrar-fiado.html": "Como cobrar fiado",
         "como-emitir-nfce-mei.html": "Como emitir nota fiscal sendo MEI",
         "erp-para-pequenas-empresas.html": "ERP para varejo e comércio",
         "reforma-tributaria-para-lojas.html": "Reforma tributária em 2027"}


def build_graph(fname, src):
    canonical = get(r'<link rel="canonical" href="([^"]+)"', src) or SITE + "/" + fname.replace(".html", "")
    title = get(r"<title>(.*?)</title>", src)
    desc = get(r'<meta name="description" content="([^"]*)"', src)
    # imagem da pagina: respeita o og:image (ex.: /sistema-para-otica usa screenshot proprio)
    image = get(r'<meta property="og:image" content="([^"]+)"', src) or SITE + "/og-image.png"
    is_home = fname == "index.html"
    name = "Início" if is_home else page_name(title)
    # Comparacoes (27/10): titulo "Aura vs Nex: o que cada plano inclui..." -> migalha "Aura vs Nex"
    if fname.startswith(("aura-vs-", "aura-ou-")):
        name = name.split(":")[0].strip()

    graph = []
    if is_home:
        graph += [organization(), website(), software()]
    elif fname == "planos.html":
        graph.append(software())

    # Paginas de funcao ja no texto novo (07/12/2026): nao sao um segmento, e o titulo
    # "Sistema de crediario para loja: carne, ..." vira a migalha antes dos dois-pontos.
    funcao = fname in FUNCAO
    if funcao:
        name = MIGALHA.get(fname, name.split(":")[0].strip())

    if fname == "graficas-e-personalizados.html":
        name = "Gráfica e personalizados"
    name = GUIAS.get(fname, name)

    # O indice e o guia da familia comparacao (07/12/2026)
    guia = fname == "melhores-sistemas-para-loja-de-roupas.html"
    if fname == "comparativo.html" or guia:
        name = name.split(":")[0].strip()

    crumbs = [("Início", SITE + "/")]
    if fname == "graficas-e-personalizados.html":
        crumbs.append(("Segmentos", SITE + "/segmentos"))
    elif not funcao and (fname.startswith("sistema-") or fname in ("frente-de-caixa.html", "emissor-de-nfce.html")):
        crumbs.append(("Segmentos", SITE + "/segmentos"))
    elif fname.startswith(("aura-vs-", "aura-ou-")) or guia:
        crumbs.append(("Comparativo", SITE + "/comparativo"))
    if not is_home:
        crumbs.append((name, canonical))

    breadcrumb = {
        "@type": "BreadcrumbList",
        "@id": canonical + "#breadcrumb",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": u}
            for i, (n, u) in enumerate(crumbs)
        ],
    }

    webpage = {
        "@type": "WebPage",
        "@id": canonical + "#webpage",
        "url": canonical,
        "name": title,
        "description": desc,
        "inLanguage": "pt-BR",
        "isPartOf": {"@id": SITE_ID},
        "about": {"@id": APP_ID},
        "breadcrumb": {"@id": canonical + "#breadcrumb"},
        "primaryImageOfPage": {"@type": "ImageObject", "url": image},
    }
    # comparacoes e guias: a data da pagina e a da linha visivel, em dd/mm/aaaa
    conf = re.search(r'data-texto="[a-z]+-1-(?:conferido|data)"[^>]*>[^<]*?(\d{2})/(\d{2})/(\d{4})', src)
    if conf:
        webpage["dateModified"] = "%s-%s-%s" % (conf.group(3), conf.group(2), conf.group(1))
    graph += [webpage, breadcrumb]

    faq = extract_faq(src)
    if faq:
        graph.append({
            "@type": "FAQPage",
            "@id": canonical + "#faq",
            "url": canonical,
            "inLanguage": "pt-BR",
            "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
                for q, a in faq
            ],
        })
    return graph, len(faq)


START, END = "<!-- jsonld:start -->", "<!-- jsonld:end -->"


BLOCK_RE = re.compile(
    re.escape(START) + r'\s*<script type="application/ld\+json">(.*?)</script>\s*' + re.escape(END), re.S
)


def current_data(src):
    """JSON do bloco que ja esta na pagina, ou None se nao houver/nao for valido."""
    m = BLOCK_RE.search(src)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except ValueError:
        return None


def inject(fname, check=False):
    """Devolve True se o arquivo muda. Com check=True so confere, nao grava."""
    path = os.path.join(ROOT, fname)
    src = open(path, encoding="utf-8").read()
    graph, nfaq = build_graph(fname, src)
    data = {"@context": "https://schema.org", "@graph": graph}
    kinds = sorted({g["@type"] for g in graph})
    if current_data(src) == data:
        # Mesmo conteudo, talvez com outra formatacao (ex.: /sistema-para-otica,
        # escrito a mao): nao reescreve so para reformatar.
        print(f"  {fname:52s} {', '.join(kinds)} (igual)")
        return False
    payload = json.dumps(data, ensure_ascii=False, indent=1)
    # </script> dentro de texto quebraria o bloco; escapa por seguranca
    payload = payload.replace("</", "<\\/")
    block = f'{START}\n<script type="application/ld+json">\n{payload}\n</script>\n{END}'
    if START in src and END in src:
        new = re.sub(re.escape(START) + r".*?" + re.escape(END), lambda _: block, src, flags=re.S)
    else:
        if "</head>" not in src:
            print(f"  ! {fname}: sem </head>, pulando")
            return False
        new = src.replace("</head>", block + "\n</head>", 1)
    if new == src:
        return False
    if not check:
        open(path, "w", encoding="utf-8", newline="\n").write(new)
    print(f"  {fname:52s} {', '.join(kinds)}{f' (FAQ x{nfaq})' if nfaq else ''} -> {'MUDARIA' if check else 'atualizado'}")
    return True


def main():
    # sem argumentos: todas as paginas; com argumentos: so esses arquivos
    # (ex.: python scripts/inject-jsonld.py index.html planos.html)
    # --check: nao grava nada; sai com 1 se alguma pagina mudaria.
    args = sys.argv[1:]
    check = "--check" in args
    args = [a for a in args if a != "--check"]
    if args:
        files = [os.path.basename(a) for a in args]
    else:
        files = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, "*.html")))
        files = [f for f in files if f not in SKIP and not f.startswith(SKIP_PREFIX)]
    print(f"{'Conferindo' if check else 'Injetando'} JSON-LD em {len(files)} paginas:")
    changed = [f for f in files if inject(f, check)]
    if check and changed:
        print(f"\n{len(changed)} pagina(s) mudariam: a fonte do script ficou para tras do HTML.")
        sys.exit(1)
    print(f"\n{len(changed)} pagina(s) {'mudariam' if check else 'atualizadas'}.")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
