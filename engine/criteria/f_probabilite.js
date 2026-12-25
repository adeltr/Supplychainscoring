import { coefficients, percentileLocal, probability, probabilityOf } from '../bayes.js';
import { criticalInputs } from '../graph.js';

// Probabilité de réussite (en %) : proximité et intrants critiques disponibles.
export default {
  dynamique: true, // les intrants lancés dans une vague antérieure l'augmentent
  compute(node, ctx) {
    const coef = coefficients(ctx.model);
    const p = probabilityOf(ctx.model, node.hs6, ctx.dispo);
    if (p == null) return { raw: null, quality: 'missing', detail: null };
    const ins = criticalInputs(ctx.model, node.hs6);
    const prox = node.criteria?.f_proximite?.raw;
    return {
      raw: 100 * p, quality: 'estimated',
      detail: {
        probabilite: p,
        a_priori: probability(coef, prox, 0, ins.length > 0),          // aucun intrant disponible
        si_tous_intrants: probability(coef, prox, 1, ins.length > 0),  // tous disponibles
        taux_de_base: ctx.model.meta?.bayes?.taux_de_base ?? null,
        percentile_produits_locaux: percentileLocal(ctx.model, p),
        intrants_disponibles: ins.filter((q) => ctx.dispo.has(q)).length, intrants: ins.length,
      },
    };
  },
};
