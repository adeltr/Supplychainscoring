"""Nomenclatures : intitulés HS6 en français et correspondance HS6 → branche NACE.

- Intitulés : Eurostat Comext, liste de codes CXT_NC en français (nomenclature
  combinée ; ses six premiers chiffres sont le SH). Un code HS 2012 supprimé
  depuis garde son intitulé anglais BACI, signalé.
- HS 2012 → CPC 2.1 → CITI rév. 4 : tables de correspondance de la Division de
  statistique de l'ONU. La NACE rév. 2 est identique à la CITI rév. 4 aux
  niveaux de la division et du groupe, mais subdivise certaines classes avec
  des numéros différents (CITI 2013 = plastiques de base, NACE 20.13 = chimie
  inorganique). On s'arrête donc au groupe (3 chiffres).
"""
from __future__ import annotations

import re
import urllib.request
from pathlib import Path

import pandas as pd

RAW = Path(__file__).resolve().parents[2] / "data" / "raw"
NC_URL = "https://ec.europa.eu/eurostat/api/comext/dissemination/sdmx/2.1/codelist/ESTAT/CXT_NC/latest?format=TSV&lang=fr"
UN = "https://unstats.un.org/unsd/classifications/Econ/tables/CPC/"
FILES = {"cpc21-hs2012.txt": UN + "CPCv21_HS12/cpc21-hs2012.txt",
         "cpc21-isic4.txt": UN + "CPCv21_ISIC4/cpc21-isic4.txt"}


def _fetch(path: Path, url: str) -> Path:
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": "trade-data-pipeline/0.1"})
        with urllib.request.urlopen(req, timeout=300) as r:
            path.write_bytes(r.read())
    return path


def labels_fr() -> dict[str, str]:
    p = _fetch(RAW / "eurostat" / "cxt_nc_fr.tsv", NC_URL)
    out = {}
    for line in p.read_text(encoding="utf-8").splitlines():
        code, _, lab = line.partition("\t")
        if len(code) == 6 and code.isdigit():
            out[code] = clean_label(lab)
    return out


def clean_label(lab: str) -> str:
    """Retire les historiques de la NC (« …(2002-2500);ancien libellé (1988-1995) »)."""
    lab = re.split(r"\s*\(\d{4}-\d{4}\)", lab.strip())[0].strip()
    return lab.rstrip(" ;,")


BEC_URL = "https://unstats.un.org/unsd/classifications/Econ/tables/HS%202012%20to%20BEC%20Correlation%20and%20conversion%20tables.xls"
# Biens intermédiaires au sens de la BEC (ONU) : seuls ceux-ci peuvent être des intrants.
BEC_INTERMEDIAIRES = {"111", "121", "21", "22", "31", "322", "42", "53"}


def hs6_to_bec() -> dict[str, str]:
    p = _fetch(RAW / "un" / "hs2012_bec.xls", BEC_URL)
    d = pd.read_excel(p, "Conversion HS 2012-BEC", dtype=str, header=None).iloc[7:, 2:4].dropna()
    return dict(zip(d[2].str.strip(), d[3].str.strip()))


def section(division: str) -> str | None:
    d = int(division)
    for lo, hi, s in [(1, 3, "A"), (5, 9, "B"), (10, 33, "C"), (35, 35, "D"), (36, 39, "E")]:
        if lo <= d <= hi:
            return s
    return None


def hs6_to_nace() -> pd.DataFrame:
    """hs6, isic4, nace (groupe : lettre + 3 chiffres), nace_parent (division : lettre + 2 chiffres)."""
    h = pd.read_csv(_fetch(RAW / "un" / "cpc21-hs2012.txt", FILES["cpc21-hs2012.txt"]), dtype=str)
    c = pd.read_csv(_fetch(RAW / "un" / "cpc21-isic4.txt", FILES["cpc21-isic4.txt"]), dtype=str)
    h["hs6"] = h["HS12code"].str.replace(".", "", regex=False)
    m = h.merge(c, on="CPC21code").dropna(subset=["ISIC4code"])
    g = m.groupby("hs6")["ISIC4code"].agg(lambda s: s.value_counts().index[0]).reset_index()
    g = g.rename(columns={"ISIC4code": "isic4"})
    g["sec"] = g["isic4"].str[:2].map(section)
    g = g.dropna(subset=["sec"])
    g["nace"] = g["sec"] + g["isic4"].str[:3]
    g["nace_parent"] = g["sec"] + g["isic4"].str[:2]
    return g[["hs6", "isic4", "nace", "nace_parent"]]
