"""Extrait des fiches Decathlon (JSON fournis par le défi Caméléon) les champs
utiles à la boutique du musée, au même format que l'API Decathlon.

Usage : python3 scripts/extraire_produits.py chaussettes.json velo.json
Écrit js/data/produits-data.js (chargé par boutique.html et par les tests).
"""
import json
import sys
from pathlib import Path

CHAMPS = [
    "supermodelId", "webLabel", "brandLabel", "catchline", "designedFor",
    "natureLabel", "description", "productBenefits", "functionalities",
    "careInstructions", "maintenanceAdv", "storageAdv", "usageRestriction",
    "guarantee", "climateImpactKgCO2e", "communicationWeight", "reviews",
    "structurationValues", "labTests", "notice", "url",
]
MAX_IMAGES = 4


def modele(m):
    images = m.get("medias", {}).get("images", {}).get("product", [])
    return {
        "modelId": m.get("modelId"),
        "webLabel": m.get("webLabel"),
        "colors": m.get("colors", []),
        "composition": m.get("composition"),
        "medias": {"images": {"product": [{"url": i["url"]} for i in images[:MAX_IMAGES]]}},
        "skus": [
            {
                "size": s.get("size"),
                "price": s.get("price"),
                "pricePerUnit": s.get("pricePerUnit"),
                "informativePrices": s.get("informativePrices", []),
            }
            for s in m.get("skus", [])
        ],
    }


def fiche(chemin):
    brut = json.loads(Path(chemin).read_text(encoding="utf-8"))
    out = {k: brut[k] for k in CHAMPS if brut.get(k) is not None}
    out["sports"] = [{"sportLabel": s["sportLabel"]} for s in brut.get("sports", [])]
    out["models"] = [modele(m) for m in brut.get("models", [])]
    return out


def main(fichiers):
    produits = [fiche(f) for f in fichiers]
    corps = json.dumps(produits, ensure_ascii=False, indent=1)
    js = (
        "/* Fiches produits Decathlon (défi Caméléon), extraites par scripts/extraire_produits.py. */\n"
        "(function (root, data) {\n"
        "  'use strict';\n"
        "  if (typeof module === 'object' && module.exports) module.exports = data;\n"
        "  else root.MuseeProduits = data;\n"
        "})(typeof globalThis === 'undefined' ? this : globalThis, Object.freeze(" + corps + "));\n"
    )
    cible = Path(__file__).resolve().parent.parent / "js" / "data" / "produits-data.js"
    cible.parent.mkdir(parents=True, exist_ok=True)
    cible.write_text(js, encoding="utf-8")
    print(f"{len(produits)} produits -> {cible} ({len(js)} octets)")


if __name__ == "__main__":
    main(sys.argv[1:])
