"""WITS-TRAINS (Banque mondiale) : droit de douane appliqué par l'Algérie, par HS6.

Une requête groupée (tous les produits, une année) remplace les requêtes par
produit, devenues trop lentes (environ 35 s chacune en décembre 2026). Les
codes sont ceux que l'Algérie déclare pour l'année (HS 2022 en 2023) ; un code
HS 2012 qui n'y figure plus reste sans droit (valeur manquante).
"""
from __future__ import annotations

import json
import urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parents[2] / "data" / "raw" / "wits"
YEAR = 2023
BULK = ("https://wits.worldbank.org/API/V1/SDMX/V21/datasource/TRN/reporter/{rep}"
        "/partner/000/product/all/year/{year}/datatype/reported?format=JSON")


def _bulk(reporter: str, year: int) -> dict[str, float]:
    RAW.mkdir(parents=True, exist_ok=True)
    cache = RAW / f"bulk_{reporter}_{year}.json"
    if not cache.exists():
        req = urllib.request.Request(BULK.format(rep=reporter, year=year),
                                     headers={"User-Agent": "trade-data-pipeline/0.1"})
        with urllib.request.urlopen(req, timeout=900) as r:
            cache.write_bytes(r.read())
    d = json.loads(cache.read_text())
    dims = d["structure"]["dimensions"]["series"]
    dim = next(x for x in dims if x["id"] == "PRODUCTCODE")
    prods = [v["id"] for v in dim["values"]]
    series = d["dataSets"][0]["series"]
    # place du produit dans la clé de série : la seule composante qui varie
    # (la position déclarée dans la structure ne correspond pas aux clés renvoyées)
    parts = [k.split(":") for k in series]
    pos = next(i for i in range(len(parts[0])) if len({p[i] for p in parts}) > 1)
    out = {}
    for key, s in series.items():
        obs = s.get("observations", {})
        if not obs:
            continue
        val = next(iter(obs.values()))[0]
        if val is not None:
            out[prods[int(key.split(":")[pos])]] = float(val)
    return out


def load(codes: list[str], reporter: str = "012", year: int = YEAR) -> dict[str, dict | None]:
    """Droit moyen simple (%) par HS6, année `year`. None si le code est absent."""
    rates = _bulk(reporter, year)
    return {c: ({"taux_pct": rates[c], "annee": year} if c in rates else None) for c in codes}


def describe() -> dict:
    return {"nom": "WITS-TRAINS, droits appliqués (requête groupée)", "url": "https://wits.worldbank.org",
            "annee": YEAR, "present": (RAW / f"bulk_012_{YEAR}.json").exists()}
