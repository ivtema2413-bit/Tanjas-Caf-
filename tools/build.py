#!/usr/bin/env python3
"""Erzeugt die Speisekarte in site/index.html aus menu/speisekarte.json.

Aufruf (im Hauptordner des Repositorys):

    python3 tools/build.py

Alles zwischen <!-- MENU:START --> und <!-- MENU:END --> in site/index.html
wird dabei neu geschrieben. Bilder liegen in site/img/menu/<name>.jpg und
werden im JSON über "img": "<name>" (ohne .jpg) zugeordnet.
"""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MENU = ROOT / "menu" / "speisekarte.json"
PAGE = ROOT / "site" / "index.html"
IMG_DIR = ROOT / "site" / "img" / "menu"
START, END = "<!-- MENU:START -->", "<!-- MENU:END -->"


def e(text):
    return escape(text, quote=True)


def img_tag(name, alt, cls):
    path = IMG_DIR / f"{name}.jpg"
    if not path.exists():
        raise SystemExit(f"Bild fehlt: {path}")
    src = f"/img/menu/{name}.jpg"
    return (
        f'<button type="button" class="{cls}" data-full="{src}" '
        f'aria-label="Foto vergrößern: {e(alt)}">'
        f'<img src="{src}" alt="{e(alt)}" loading="lazy" decoding="async"/></button>'
    )


def price_html(item):
    if "prices" in item:
        spans = "".join(f"<span>{e(p)}</span>" for p in item["prices"])
        return f'<span class="price-cols">{spans}</span>'
    out = e(item["price"])
    if item.get("sub"):
        out += f'<span class="menu-item-price-sub">{e(item["sub"])}</span>'
    return out


def item_html(item):
    classes = ["menu-item"]
    if item.get("img"):
        classes.append("has-img")
    if item.get("featured"):
        classes.append("featured")
    parts = [f'<div class="{" ".join(classes)}">']
    if item.get("img"):
        parts.append(img_tag(item["img"], item["name"], "menu-item-img"))
    parts.append('<div class="menu-item-left">')
    parts.append(f'<div class="menu-item-name">{e(item["name"])}</div>')
    if item.get("desc"):
        parts.append(f'<div class="menu-item-desc">{e(item["desc"])}</div>')
    parts.append("</div>")
    parts.append(f'<div class="menu-item-price">{price_html(item)}</div>')
    parts.append("</div>")
    return "".join(parts)


def extras_html(ex):
    rows = "".join(
        f'<div class="menu-extra-item"><span>{e(x["name"])}</span>'
        f'<span class="menu-extra-price">{e(x["price"])}</span></div>'
        for x in ex["items"]
    )
    return (
        f'<div class="menu-extras"><div class="menu-extras-title">{e(ex["title"])}</div>'
        f'<div class="menu-extras-grid">{rows}</div></div>'
    )


def group_html(group):
    parts = []
    if group.get("title"):
        parts.append(
            f'<div class="menu-subcategory"><div class="menu-subcategory-title">{e(group["title"])}</div>'
        )
    if group.get("banner"):
        parts.append(img_tag(group["banner"], group.get("title") or "Foto", "menu-banner group-banner"))
    if group.get("note"):
        parts.append(f'<p class="menu-note">{e(group["note"])}</p>')
    if group.get("cols"):
        cols = "".join(f"<span>{e(c)}</span>" for c in group["cols"])
        parts.append(f'<div class="menu-cols-header">{cols}</div>')
    if group["items"]:
        parts.append('<div class="menu-items">')
        parts.extend(item_html(i) for i in group["items"])
        parts.append("</div>")
    if group.get("extras"):
        parts.append(extras_html(group["extras"]))
    if group.get("title"):
        parts.append("</div>")
    return "".join(parts)


def category_html(cat, active):
    parts = [
        f'<div role="tabpanel" id="karte-{cat["id"]}" aria-labelledby="tab-{cat["id"]}" '
        f'class="menu-panel{" active" if active else ""}"><div>'
    ]
    if cat.get("banner"):
        parts.append(img_tag(cat["banner"], cat["title"], "menu-banner"))
    parts.append(f'<div class="menu-category-title">{e(cat["title"])}</div>')
    if cat.get("subtitle"):
        parts.append(f'<div class="menu-category-subtitle">{e(cat["subtitle"])}</div>')
    parts.extend(group_html(g) for g in cat["groups"])
    if cat.get("footnote"):
        parts.append(f'<p class="menu-footnote">{e(cat["footnote"])}</p>')
    parts.append("</div></div>")
    return "".join(parts)


def tab_html(cat, active):
    badge = ""
    if cat.get("seasonal"):
        badge = '<span class="menu-tab-badge">Winter</span>'
    elif cat.get("new"):
        badge = '<span class="menu-tab-badge">Neu</span>'
    return (
        f'<button type="button" role="tab" id="tab-{cat["id"]}" aria-controls="karte-{cat["id"]}" '
        f'aria-selected="{"true" if active else "false"}" data-tab="{cat["id"]}" '
        f'class="menu-tab{" active" if active else ""}">{e(cat["tab"])}{badge}</button>'
    )


def build():
    menu = json.loads(MENU.read_text(encoding="utf-8"))
    tabs = "".join(tab_html(c, i == 0) for i, c in enumerate(menu))
    panels = "\n".join(category_html(c, i == 0) for i, c in enumerate(menu))
    block = f'{START}\n<div class="menu-tabs" role="tablist">{tabs}</div>\n{panels}\n{END}'
    page = PAGE.read_text(encoding="utf-8")
    a, b = page.index(START), page.index(END) + len(END)
    PAGE.write_text(page[:a] + block + page[b:], encoding="utf-8")
    count = sum(len(g["items"]) for c in menu for g in c["groups"])
    print(f"Speisekarte geschrieben: {len(menu)} Kategorien, {count} Positionen")


if __name__ == "__main__":
    build()
