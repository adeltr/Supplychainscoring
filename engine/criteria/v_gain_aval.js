import { probabilityOf } from '../bayes.js';

// Gain espéré en aval : de combien la production locale de ce produit augmente
// la probabilité de réussite des produits qui l'utilisent comme intrant
// critique, multiplié par leurs importations (USD par an).
export default {
  dynamique: true,
  compute(node, ctx) {
    const { model, dispo } = ctx;
    if (!model.meta?.bayes?.coefficients) return { raw: null, quality: 'missing', detail: null };
    let total = 0;
    const aval = [];
    for (const e of model.children.get(node.hs6)) {
      if (e.kind !== 'critique' || dispo.has(e.to)) continue;
      const before = probabilityOf(model, e.to, dispo);
      const after = probabilityOf(model, e.to, dispo, node.hs6);
      if (before == null || after == null) continue;
      const imp = model.nodes.get(e.to).imports_usd?.raw ?? 0;
      const g = (after - before) * imp;
      total += g;
      aval.push({ hs6: e.to, hausse_probabilite: after - before, gain_usd: g });
    }
    aval.sort((a, b) => b.gain_usd - a.gain_usd);
    return { raw: total, quality: 'estimated', detail: { aval } };
  },
};
