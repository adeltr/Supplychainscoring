"""Télécharge les sources brutes volumineuses : python -m pipeline.download

Les autres sources (WITS, Banque mondiale, Eurostat, ONU) sont téléchargées et
mises en cache par leurs chargeurs au premier usage.
"""
from __future__ import annotations

import shutil
import urllib.request
from pathlib import Path

RAW = Path(__file__).resolve().parents[1] / "data" / "raw"
FILES = {
    "baci/BACI_HS12_V202601.zip": "https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS12_V202601.zip",
    "growthlab/hs12_country_product_year_4.csv": "https://dataverse.harvard.edu/api/access/datafile/13685176?format=original",
    "bea/AllTablesIO.zip": "https://apps.bea.gov/industry/iTables%20Static%20Files/AllTablesIO.zip",
    "census/impconcord16.xls": "https://www.census.gov/foreign-trade/reference/codes/concordance/impconcord16.xls",
}


def main() -> None:
    for rel, url in FILES.items():
        dest = RAW / rel
        if dest.exists() and dest.stat().st_size > 0:
            print(f"présent : {rel}")
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_suffix(dest.suffix + ".part")
        req = urllib.request.Request(url, headers={"User-Agent": "trade-data-pipeline/0.1"})
        try:
            with urllib.request.urlopen(req, timeout=1800) as r, open(tmp, "wb") as f:
                shutil.copyfileobj(r, f, length=1 << 20)
        except OSError as exc:
            tmp.unlink(missing_ok=True)
            print(f"ÉCHEC : {rel} ({exc}) ; source : {url}")
            continue
        tmp.rename(dest)
        print(f"téléchargé : {rel} ({dest.stat().st_size / 1e6:.0f} Mo)")


if __name__ == "__main__":
    main()
