// Probabilité de réussite d'une production nouvelle (modèle calibré dans
// pipeline/build/bayes.py) : la proximité donne la cote a priori, chaque
// intrant critique déjà disponible la multiplie (rapport de vraisemblance).
import { criticalInputs } from './graph.js';

export const coefficients = (model) => model.meta?.bayes?.coefficients ?? null;

// share : part des intrants critiques disponibles ; has : le produit a des intrants critiques.
export function probability(coef, prox, share, has) {
  if (!coef || prox == null) return null;
  const z = coef.constante + coef.proximite * prox + coef.part_intrants * share + coef.a_des_intrants * (has ? 1 : 0);
  return 1 / (1 + Math.exp(-z));
}

// Probabilité du nœud `id` dans l'état `dispo` (ensemble des produits disponibles).
export function probabilityOf(model, id, dispo, extra = null) {
  const coef = coefficients(model);
  const n = model.nodes.get(id);
  const ins = criticalInputs(model, id);
  const ok = ins.filter((q) => dispo.has(q) || q === extra).length;
  return probability(coef, n.criteria?.f_proximite?.raw ?? null, ins.length ? ok / ins.length : 0, ins.length > 0);
}

// Rang de p parmi les probabilités des produits déjà fabriqués en Algérie (0 à 1).
export function percentileLocal(model, p) {
  const ref = model.meta?.bayes?.p_produits_locaux;
  if (!ref?.length || p == null) return null;
  let lo = 0, hi = ref.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ref[m] < p) lo = m + 1; else hi = m; }
  return lo / ref.length;
}
