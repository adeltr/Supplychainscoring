"""BEA (États-Unis) : tableaux entrées-sorties détaillés 2017 (402 produits),
et table de passage HS → NAICS du Census (2016, HS 2012).

Sources :
- https://apps.bea.gov/industry/iTables%20Static%20Files/AllTablesIO.zip
  (IOUse_Before_Redefinitions_PRO_2017_Detail.xlsx, domaine public) ;
- https://www.census.gov/foreign-trade/reference/codes/concordance/impconcord16.xls

Le coefficient technique a[C, I] = consommation du produit C par la branche I /
production totale de la branche I (prix producteurs, avant reclassements).
"""
from __future__ import annotations

import io
import re
import zipfile
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2] / "data" / "raw"
BEA_ZIP = ROOT / "bea" / "AllTablesIO.zip"
BEA_URL = "https://apps.bea.gov/industry/iTables%20Static%20Files/AllTablesIO.zip"
CENSUS = ROOT / "census" / "impconcord16.xls"
CENSUS_URL = "https://www.census.gov/foreign-trade/reference/codes/concordance/impconcord16.xls"
USE = "IOUse_Before_Redefinitions_PRO_2017_Detail.xlsx"


def _require(p: Path, url: str) -> None:
    if not p.exists():
        raise FileNotFoundError(f"Fichier absent : {p}\nTéléchargez {url}")


def _workbook() -> pd.ExcelFile:
    _require(BEA_ZIP, BEA_URL)
    with zipfile.ZipFile(BEA_ZIP) as z:
        return pd.ExcelFile(io.BytesIO(z.read(USE)))


def coefficients() -> tuple[pd.DataFrame, dict[str, str]]:
    """Matrice des coefficients techniques (produits × branches) et libellés des produits."""
    cache = ROOT / "bea" / "coefficients.parquet"
    labels_cache = ROOT / "bea" / "labels.parquet"
    if cache.exists() and labels_cache.exists():
        lab = pd.read_parquet(labels_cache)
        return pd.read_parquet(cache), dict(zip(lab["code"], lab["label"]))
    d = pd.read_excel(_workbook(), "2017", header=None)
    codes_row = d.iloc[5].map(lambda v: str(int(v)) if isinstance(v, float) and v == v else str(v))
    first_data = 6
    rows = d.iloc[first_data:]
    row_codes = rows[0].map(lambda v: str(int(v)) if isinstance(v, float) else str(v))
    is_comm = ~row_codes.str.match(r"^(T0|V0)")
    ind_cols = [j for j in range(2, d.shape[1]) if codes_row[j] not in ("nan", "") and not re.match(r"^(F|T)", codes_row[j])]
    use = rows.loc[is_comm, ind_cols].apply(pd.to_numeric, errors="coerce").fillna(0.0)
    use.index = pd.Index(row_codes[is_comm].values, name="commodity")
    use.columns = [codes_row[j] for j in ind_cols]
    out_row = rows[row_codes == "T008"].iloc[0]
    output = pd.to_numeric(out_row[ind_cols], errors="coerce")
    output.index = use.columns
    a = use.div(output.where(output > 0), axis=1).fillna(0.0)
    a.to_parquet(cache)
    lab = pd.DataFrame({"code": row_codes[is_comm].values, "label": rows.loc[is_comm, 1].astype(str).values})
    lab.to_parquet(labels_cache)
    return a, dict(zip(lab["code"], lab["label"]))


def use_and_output() -> tuple[pd.DataFrame, pd.Series]:
    """Table des emplois (millions USD, produits × branches) et production des produits."""
    a, _ = coefficients()
    cache = ROOT / "bea" / "output.parquet"
    if cache.exists():
        out = pd.read_parquet(cache)["output"]
    else:
        d = pd.read_excel(_workbook(), "2017", header=None)
        codes_row = d.iloc[5].map(lambda v: str(int(v)) if isinstance(v, float) and v == v else str(v))
        rows = d.iloc[6:]
        row_codes = rows[0].map(lambda v: str(int(v)) if isinstance(v, float) else str(v))
        tot_col = [j for j in range(d.shape[1]) if str(d.iloc[4, j]).strip() == "Total Commodity Output"][0]
        out = pd.to_numeric(rows[tot_col], errors="coerce")
        out.index = row_codes.values
        out = out[~out.index.str.match(r"^(T0|V0)")]
        pd.DataFrame({"output": out}).to_parquet(cache)
    ind_out = None
    return a, out


def _expand(token: str) -> list[str]:
    """« 11111-2 » → ['11111', '11112'] ; « 3251 » → ['3251']."""
    token = token.strip()
    m = re.match(r"^(\d+)-(\d+)$", token)
    if not m:
        return [token] if token.isdigit() else []
    base, end = m.group(1), m.group(2)
    stem, start = base[:-len(end)], int(base[-len(end):])
    return [stem + str(i).zfill(len(end)) for i in range(start, int(end) + 1)]


def naics_to_bea() -> dict[str, str]:
    """Préfixe NAICS → code BEA détaillé (feuille « NAICS Codes »)."""
    n = pd.read_excel(_workbook(), "NAICS Codes", header=None, dtype=str)
    out = {}
    for _, r in n.iterrows():
        code, rel = r[3], r[6]
        if isinstance(code, str) and isinstance(rel, str) and re.match(r"^[0-9A-Z]{6}$", code.strip()):
            for tok in rel.split(","):
                for p in _expand(tok):
                    out[p] = code.strip()
    return out


def hs6_to_bea() -> pd.DataFrame:
    """HS6 → NAICS (le plus fréquent parmi les lignes HTS10) → code BEA (plus long préfixe)."""
    _require(CENSUS, CENSUS_URL)
    c = pd.read_excel(CENSUS, dtype=str)
    c["hs6"] = c["commodity"].str[:6]
    c["naics"] = c["naics"].str.strip()
    c["end_use1"] = c["end_use"].str[:1]
    g = c.groupby("hs6").agg(naics=("naics", lambda s: s.value_counts().index[0]),
                             end_use=("end_use", lambda s: s.value_counts().index[0]))
    pref = naics_to_bea()
    def bea(naics: str) -> str | None:
        for L in range(len(naics), 2, -1):
            if naics[:L] in pref:
                return pref[naics[:L]]
        return None
    g["bea"] = g["naics"].map(bea)
    return g.reset_index()


def describe() -> dict:
    return {"nom": "BEA, tableaux entrées-sorties détaillés 2017 ; Census, table HS → NAICS 2016",
            "url": BEA_URL, "present": BEA_ZIP.exists() and CENSUS.exists()}
