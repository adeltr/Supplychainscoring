// Coût en ressources domestiques (DRC), par dollar de production :
//   DRC = (travail en DZD / taux de change + charge du capital en USD) / valeur ajoutée aux prix mondiaux.
// Les composantes viennent du pipeline (structure de coût des branches de l'UE,
// salaire moyen algérien, prix mondiaux). Le taux de change est choisi ici.
// Ancienne forme acceptée : dzd_par_usd_va (DZD de facteurs par dollar de valeur ajoutée).
export function drcAt(node, params, which) {
  const d = node.drc_inputs ?? {};
  const taux = params.taux?.[which];
  if (!taux) return null;
  if (d.travail_dzd_par_usd != null && d.capital_usd_par_usd != null && d.va_part != null) {
    if (d.va_part <= 0) return Infinity; // valeur ajoutée nulle ou négative aux prix mondiaux
    return (d.travail_dzd_par_usd / taux + d.capital_usd_par_usd) / d.va_part;
  }
  const ratio = d.dzd_par_usd_va ?? (params.demo ? node.demo?.drc_dzd_par_usd_va : null);
  return ratio == null ? null : ratio / taux;
}

const hasReal = (d) => d && (d.dzd_par_usd_va != null || d.travail_dzd_par_usd != null);

export default {
  compute(node, ctx) {
    const { params } = ctx;
    const raw = drcAt(node, params, params.taux_change);
    const d = node.drc_inputs;
    return {
      raw,
      quality: raw == null ? 'missing' : hasReal(d) ? d.quality : 'demo',
      detail: { officiel: drcAt(node, params, 'officiel'), parallele: drcAt(node, params, 'parallele'),
        composantes: d?.travail_dzd_par_usd != null ? { travail_dzd_par_usd: d.travail_dzd_par_usd,
          capital_usd_par_usd: d.capital_usd_par_usd, va_part: d.va_part, source: d.source } : null },
    };
  },
};
