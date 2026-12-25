(() => {
  // engine/graph.js
  function buildModel(data, modules = {}) {
    const nodes = new Map(data.nodes.map((n) => [n.hs6, n]));
    const parents = /* @__PURE__ */ new Map(), children = /* @__PURE__ */ new Map(), caps = /* @__PURE__ */ new Map();
    for (const id of nodes.keys()) {
      parents.set(id, []);
      children.set(id, []);
      caps.set(id, []);
    }
    for (const e of data.edges) {
      if (!nodes.has(e.from) || !nodes.has(e.to)) throw new Error(`ar\xEAte ${e.from}\u2192${e.to} : extr\xE9mit\xE9 inconnue`);
      parents.get(e.to).push(e);
      children.get(e.from).push(e);
    }
    for (const c of data.capacities ?? []) for (const id of c.required_by) caps.get(id)?.push(c);
    const model = {
      nodes,
      parents,
      children,
      caps,
      criteria: data.criteria,
      firms: data.firms ?? [],
      meta: data.meta ?? {},
      modules,
      descendants: /* @__PURE__ */ new Map(),
      ancestors: /* @__PURE__ */ new Map()
    };
    for (const id of nodes.keys()) {
      model.descendants.set(id, reach(id, children, "to"));
      model.ancestors.set(id, reach(id, parents, "from"));
    }
    return model;
  }
  function reach(start2, index, key) {
    const seen = /* @__PURE__ */ new Set(), stack = [start2];
    while (stack.length) {
      for (const e of index.get(stack.pop())) {
        if (!seen.has(e[key])) {
          seen.add(e[key]);
          stack.push(e[key]);
        }
      }
    }
    return seen;
  }
  var criticalInputs = (model, id) => model.parents.get(id).filter((e) => e.kind === "critique").map((e) => e.from);
  function criticalShare(model, id, dispo, horsFiliereImportes = false) {
    let ins = criticalInputs(model, id);
    if (horsFiliereImportes) ins = ins.filter((i) => !model.nodes.get(i).frontier);
    return ins.length ? ins.filter((i) => dispo.has(i)).length / ins.length : 1;
  }
  var initialAvailable = (model) => new Set([...model.nodes.values()].filter((n) => n.status === "couvert").map((n) => n.hs6));

  // engine/criteria/_donnee.js
  var donnee_default = {
    compute(node2, ctx, crit2) {
      const key = crit2.champ ?? crit2.id;
      const v = node2.criteria?.[key];
      if (v && v.raw != null) return { raw: v.raw, quality: v.quality, detail: v };
      const d = ctx.params.demo ? node2.demo?.[key] : null;
      if (d != null) return { raw: d, quality: "demo", detail: { source: "valeur de d\xE9monstration" } };
      return { raw: null, quality: "missing", detail: null };
    }
  };

  // engine/registry.js
  function modulesFrom(criteria, computed2) {
    const modules = {};
    for (const c of criteria) {
      modules[c.id] = c.type === "donnee" ? donnee_default : computed2[c.id];
      if (typeof modules[c.id]?.compute !== "function") throw new Error(`crit\xE8re ${c.id} : module sans compute()`);
    }
    return modules;
  }

  // engine/normalize.js
  var clamp = (x) => Math.max(0, Math.min(100, x));
  function minmax(values, f = (x) => x) {
    const xs = values.filter((v) => v != null).map(f);
    if (!xs.length) return values.map(() => null);
    const lo = Math.min(...xs), hi = Math.max(...xs);
    return values.map((v) => v == null ? null : hi === lo ? 50 : 100 * (f(v) - lo) / (hi - lo));
  }
  var methods = {
    direct: (values) => values.map((v) => v == null ? null : clamp(v)),
    minmax: (values) => minmax(values),
    // log(1 + x) : pour les montants très dispersés. Valeurs négatives ramenées à 0.
    logminmax: (values) => minmax(values, (x) => Math.log1p(Math.max(0, x))),
    bornes: (values, { min, max }) => values.map((v) => v == null ? null : clamp(100 * (v - min) / (max - min))),
    rang: (values) => {
      const xs = values.filter((v) => v != null).sort((a, b) => a - b);
      if (!xs.length) return values.map(() => null);
      return values.map((v) => {
        if (v == null) return null;
        if (xs.length === 1) return 50;
        const below = xs.filter((x) => x < v).length, same = xs.filter((x) => x === v).length;
        return 100 * (below + (same - 1) / 2) / (xs.length - 1);
      });
    }
  };
  function normalize(values, spec, sens) {
    const fn = methods[spec.methode];
    if (!fn) throw new Error(`m\xE9thode de normalisation inconnue : ${spec.methode}`);
    const out = fn(values, spec);
    return sens === "plus_bas_plus_favorable" ? out.map((v) => v == null ? null : 100 - v) : out;
  }

  // engine/score.js
  function paramsOf(model, scenario) {
    const m = model.meta, p = scenario.params ?? {};
    return {
      demo: !!p.demo,
      taux_change: scenario.contraintes?.taux_change ?? "officiel",
      taux: {
        officiel: p.taux_officiel ?? m.taux_change?.officiel?.valeur ?? null,
        parallele: p.taux_parallele ?? m.taux_change?.parallele?.valeur ?? null
      },
      taux_protection_pct: p.taux_protection_pct ?? m.parametres?.taux_protection_pct ?? 30,
      part_intrants_dans_valeur: p.part_intrants_dans_valeur ?? m.parametres?.part_intrants_dans_valeur ?? 0.6
    };
  }
  function evaluate(model, scenario, dispo, base = null) {
    const ctx = { model, dispo, params: paramsOf(model, scenario) };
    const ids = [...model.nodes.keys()];
    const table = /* @__PURE__ */ new Map();
    for (const c of model.criteria) {
      const mod = model.modules[c.id];
      if (!mod) throw new Error(`crit\xE8re ${c.id} : aucun module charg\xE9`);
      if (base && !mod.dynamique && base.has(c.id)) {
        table.set(c.id, base.get(c.id));
        continue;
      }
      const cells = ids.map((id) => mod.compute(model.nodes.get(id), ctx, c));
      const norm = normalize(cells.map((x) => x.raw), c.normalisation, c.sens);
      table.set(c.id, new Map(ids.map((id, i) => [id, { ...cells[i], norm: norm[i] }])));
    }
    return table;
  }
  function scoreNode(model, scenario, table, id) {
    const contributions = [];
    let sumW = 0, sumWAll = 0, sum = 0;
    const qualite = { real: 0, estimated: 0, demo: 0, missing: 0 };
    for (const c of model.criteria) {
      const s = scenario.criteres[c.id] ?? { actif: c.actif_par_defaut, poids: c.poids_defaut };
      if (!s.actif) continue;
      const cell = table.get(c.id).get(id);
      sumWAll += s.poids;
      qualite[cell.quality] += 1;
      if (cell.norm != null) {
        sumW += s.poids;
        sum += s.poids * cell.norm;
      }
      contributions.push({
        id: c.id,
        poids: s.poids,
        raw: cell.raw,
        norm: cell.norm,
        quality: cell.quality,
        detail: cell.detail
      });
    }
    const score = sumW ? sum / sumW : null;
    for (const k of contributions) k.points = k.norm == null || !sumW ? null : k.poids * k.norm / sumW;
    return { score, couverture: sumWAll ? sumW / sumWAll : 0, contributions, qualite };
  }
  function scoreAll(model, scenario, dispo, base = null) {
    const table = evaluate(model, scenario, dispo, base);
    const out = new Map([...model.nodes.keys()].map((id) => [id, scoreNode(model, scenario, table, id)]));
    out.table = table;
    return out;
  }

  // engine/criteria/c_drc.js
  function drcAt(node2, params, which) {
    const d = node2.drc_inputs ?? {};
    const taux = params.taux?.[which];
    if (!taux) return null;
    if (d.travail_dzd_par_usd != null && d.capital_usd_par_usd != null && d.va_part != null) {
      if (d.va_part <= 0) return Infinity;
      return (d.travail_dzd_par_usd / taux + d.capital_usd_par_usd) / d.va_part;
    }
    const ratio = d.dzd_par_usd_va ?? (params.demo ? node2.demo?.drc_dzd_par_usd_va : null);
    return ratio == null ? null : ratio / taux;
  }
  var hasReal = (d) => d && (d.dzd_par_usd_va != null || d.travail_dzd_par_usd != null);
  var c_drc_default = {
    compute(node2, ctx) {
      const { params } = ctx;
      const raw = drcAt(node2, params, params.taux_change);
      const d = node2.drc_inputs;
      return {
        raw,
        quality: raw == null ? "missing" : hasReal(d) ? d.quality : "demo",
        detail: {
          officiel: drcAt(node2, params, "officiel"),
          parallele: drcAt(node2, params, "parallele"),
          composantes: d?.travail_dzd_par_usd != null ? {
            travail_dzd_par_usd: d.travail_dzd_par_usd,
            capital_usd_par_usd: d.capital_usd_par_usd,
            va_part: d.va_part,
            source: d.source
          } : null
        }
      };
    }
  };

  // engine/constraints.js
  var DEFAULT_CONSTRAINTS = {
    taux_change: "officiel",
    // officiel | parallele
    exclure_drc_sup_1: false,
    inclure_partiels: true,
    seuil_intrants: 50,
    // 0 | 50 | 100
    projets_par_vague: 4,
    filtre_juridique: false,
    intrants_hors_filiere: "importes"
    // importes : restent importés et ne bloquent pas | bloquent
  };
  function classify(model, scenario) {
    const k = { ...DEFAULT_CONSTRAINTS, ...scenario.contraintes };
    const params = paramsOf(model, scenario);
    const seuilUe = (model.meta.parametres?.seuil_part_ue_pct ?? 50) / 100;
    const out = /* @__PURE__ */ new Map();
    for (const n of model.nodes.values()) {
      let r = { role: "candidat", motif: null, drc_inconnu: false };
      if (n.status === "couvert") r.role = "disponible";
      else if (n.frontier) r.role = "hors_filiere";
      else if (n.status === "partiel" && !k.inclure_partiels) r = { ...r, role: "exclu", motif: "partiel" };
      else {
        const drc = drcAt(n, params, k.taux_change);
        if (k.exclure_drc_sup_1) {
          if (drc == null) r.drc_inconnu = true;
          else if (drc >= 1) r = { ...r, role: "exclu", motif: "drc", drc };
        }
        const ue = n.juridique?.part_ue?.raw;
        if (r.role === "candidat" && k.filtre_juridique && ue != null && ue >= seuilUe) {
          r = { ...r, role: "exclu", motif: "juridique", part_ue: ue };
        }
      }
      out.set(n.hs6, r);
    }
    return out;
  }

  // engine/sequence.js
  var byRank = (model) => (a, b) => (b.score ?? -1) - (a.score ?? -1) || (model.nodes.get(b.hs6).imports_usd?.raw ?? 0) - (model.nodes.get(a.hs6).imports_usd?.raw ?? 0) || (a.hs6 < b.hs6 ? -1 : 1);
  function sequence(model, scenario) {
    const k = { ...DEFAULT_CONSTRAINTS, ...scenario.contraintes };
    const roles = classify(model, scenario);
    const dispo = initialAvailable(model);
    const today = scoreAll(model, scenario, dispo);
    const base = today.table;
    const remaining = new Set([...roles].filter(([, r]) => r.role === "candidat").map(([id]) => id));
    const seuil = k.seuil_intrants / 100;
    const hfi = k.intrants_hors_filiere !== "bloquent";
    const vagues = [];
    const planned = /* @__PURE__ */ new Map();
    while (remaining.size) {
      const scores = scoreAll(model, scenario, dispo, base);
      const eligibles = [...remaining].filter((id) => criticalShare(model, id, dispo, hfi) >= seuil).map((id) => ({ hs6: id, score: scores.get(id).score, detail: scores.get(id) })).sort(byRank(model));
      if (!eligibles.length) break;
      const vague = eligibles.slice(0, Math.max(1, k.projets_par_vague)).map((e) => ({
        hs6: e.hs6,
        vague: vagues.length + 1,
        score_lancement: e.score,
        score_aujourdhui: today.get(e.hs6).score,
        detail: e.detail,
        intrants_importes_au_lancement: criticalInputs(model, e.hs6).filter((i) => !dispo.has(i)),
        drc_inconnu: roles.get(e.hs6).drc_inconnu
      }));
      vagues.push(vague);
      for (const p of vague) {
        remaining.delete(p.hs6);
        planned.set(p.hs6, p);
      }
      for (const p of vague) dispo.add(p.hs6);
    }
    const why = (id) => {
      const r = roles.get(id);
      if (r.role === "exclu") return r.motif === "partiel" ? "partiel" : "exclu";
      if (r.role === "hors_filiere") return "hors_filiere";
      return "non_planifie";
    };
    const rootCause = (id, seen = /* @__PURE__ */ new Set()) => {
      if (seen.has(id)) return null;
      seen.add(id);
      for (const i of criticalInputs(model, id).filter((x) => !dispo.has(x) && !(hfi && model.nodes.get(x).frontier))) {
        const w = why(i);
        if (w !== "non_planifie") return { hs6: i, raison: w, motif: roles.get(i).motif };
        const deeper = rootCause(i, seen);
        if (deeper) return deeper;
      }
      return null;
    };
    const bloques = [...remaining].sort().map((id) => {
      const par = criticalInputs(model, id).filter((i) => !dispo.has(i) && !(hfi && model.nodes.get(i).frontier)).map((i) => ({ hs6: i, raison: why(i), motif: roles.get(i).motif }));
      return {
        hs6: id,
        bloque_par: par,
        cause_premiere: rootCause(id),
        part_disponible: criticalShare(model, id, dispo, hfi),
        score_aujourdhui: today.get(id).score
      };
    });
    const exclus = [...roles].filter(([, r]) => r.role === "exclu").map(([id, r]) => ({
      hs6: id,
      motif: r.motif,
      drc: r.drc ?? null,
      part_ue: r.part_ue ?? null,
      score_aujourdhui: today.get(id).score
    }));
    const ordre = vagues.flat().map((p) => p.hs6);
    ordre.forEach((id, i) => {
      planned.get(id).rang = i + 1;
    });
    const imports = (id) => model.nodes.get(id).imports_usd?.raw ?? 0;
    return {
      vagues,
      bloques,
      exclus,
      ordre,
      planned,
      roles,
      today,
      disponibles_au_depart: [...initialAvailable(model)],
      hors_filiere: [...roles].filter(([, r]) => r.role === "hors_filiere").map(([id]) => id),
      imports_vises_par_vague: vagues.map((v) => v.reduce((s, p) => s + imports(p.hs6), 0))
    };
  }
  function categoryOf(seq, id) {
    if (seq.planned.has(id)) return "planifie";
    const r = seq.roles.get(id).role;
    if (r === "disponible") return "couvert";
    if (r === "exclu") return "exclu";
    if (r === "hors_filiere") return "hors_filiere";
    return "bloque";
  }

  // engine/instruments.js
  function instrumentsFor(model, seq, id) {
    const p = seq.planned.get(id);
    if (!p) return [];
    const node2 = model.nodes.get(id);
    const label2 = (x) => model.nodes.get(x).label;
    const out = [];
    if (p.intrants_importes_au_lancement.length) {
      out.push({
        type: "facilitation_import_intrants",
        libelle: "Faciliter l'importation des intrants",
        raison: "Intrants critiques non disponibles localement au lancement : " + p.intrants_importes_au_lancement.map(label2).join(", ") + "."
      });
    }
    const caps = model.caps.get(id).filter((c) => c.state !== "disponible");
    if (caps.length) {
      out.push({
        type: "mise_en_place_capacites",
        libelle: "Lever les pr\xE9requis non marchands",
        raison: "Capacit\xE9s \xE0 \xE9tablir ou \xE0 v\xE9rifier : " + caps.map((c) => `${c.label} (${c.state})`).join(", ") + "."
      });
    }
    out.push(node2.status === "partiel" ? {
      type: "extension",
      libelle: "Incitation \xE0 l'extension de capacit\xE9",
      raison: "Une production locale existe d\xE9j\xE0 : il s'agit de la porter \xE0 l'\xE9chelle du march\xE9."
    } : {
      type: "investissement",
      libelle: "Incitation \xE0 l'investissement",
      raison: "Aucune production locale attest\xE9e : il s'agit de cr\xE9er une capacit\xE9."
    });
    out.push(protectionOption(model, p, node2));
    return out;
  }
  function protectionOption(model, planned, node2) {
    const c = planned.detail.contributions.find((x) => x.id === "c_surcout_aval");
    const chiffre = c && c.raw != null;
    return {
      type: "protection_temporaire",
      libelle: "Protection temporaire (option \xE9valu\xE9e)",
      recommandable: !!chiffre,
      raison: chiffre ? `Surco\xFBt annuel estim\xE9 pour les utilisateurs : ${Math.round(c.detail.surcout_usd).toLocaleString("fr-FR")} USD au taux de ${c.detail.taux_pct} % ; port\xE9 par : ${c.detail.porte_par}.` : "Non recommandable en l'\xE9tat : impact aval non chiffr\xE9.",
      impact_aval: chiffre ? c.detail : null
    };
  }
  function importPolicy(model, seq) {
    const besoin = /* @__PURE__ */ new Map();
    for (const p of seq.planned.values()) {
      for (const i of p.intrants_importes_au_lancement) {
        if (!besoin.has(i)) besoin.set(i, []);
        besoin.get(i).push(p.hs6);
      }
    }
    const out = [];
    for (const n of model.nodes.values()) {
      const cat = categoryOf(seq, n.hs6);
      if (cat === "couvert") continue;
      const pour = besoin.get(n.hs6) ?? [];
      if (pour.length) {
        out.push({
          hs6: n.hs6,
          avis: "faciliter",
          pour,
          raison: "Intrant critique de maillons lanc\xE9s avant qu'il soit disponible localement."
        });
      } else if (cat !== "planifie") {
        out.push({
          hs6: n.hs6,
          avis: "laisser_entrer",
          pour: [],
          raison: cat === "hors_filiere" ? "Intrant hors fili\xE8re, sans projet de production locale." : "Aucune production locale planifi\xE9e dans ce sc\xE9nario."
        });
      }
    }
    return out;
  }

  // engine/scenario.js
  function fromPreset(model, presetId = "equilibree") {
    const preset = model.meta.presets?.[presetId];
    if (!preset) throw new Error(`pr\xE9r\xE9glage inconnu : ${presetId}`);
    const criteres = {};
    for (const c of model.criteria) {
      criteres[c.id] = { actif: c.actif_par_defaut !== false, poids: preset.poids?.[c.id] ?? c.poids_defaut };
    }
    return {
      preset: presetId,
      criteres,
      contraintes: { ...DEFAULT_CONSTRAINTS, ...preset.contraintes },
      params: { demo: false, taux_parallele: null }
    };
  }
  function presetName(model, scenario) {
    for (const id of Object.keys(model.meta.presets ?? {})) {
      const ref = fromPreset(model, id);
      const same = JSON.stringify(sorted(ref.criteres)) === JSON.stringify(sorted(scenario.criteres)) && JSON.stringify(sorted(ref.contraintes)) === JSON.stringify(sorted({ ...DEFAULT_CONSTRAINTS, ...scenario.contraintes }));
      if (same) return id;
    }
    return "personnalise";
  }
  var sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k] && typeof o[k] === "object" ? sorted(o[k]) : o[k]]));
  var serialize = (scenario) => JSON.stringify(scenario);

  // engine/compare.js
  function diff(avant, apres) {
    const ids = /* @__PURE__ */ new Set([...avant.planned.keys(), ...apres.planned.keys()]);
    const out = [];
    for (const id of ids) {
      const a = avant.planned.get(id), b = apres.planned.get(id);
      out.push({
        hs6: id,
        rang_avant: a?.rang ?? null,
        rang_apres: b?.rang ?? null,
        ecart: a && b ? a.rang - b.rang : null,
        // positif : le nœud monte
        vague_avant: a?.vague ?? null,
        vague_apres: b?.vague ?? null,
        mouvement: !a ? "entre" : !b ? "sort" : a.rang === b.rang ? "stable" : a.rang > b.rang ? "monte" : "descend"
      });
    }
    return out.sort((x, y) => (x.rang_apres ?? 1e9) - (y.rang_apres ?? 1e9) || (x.rang_avant ?? 1e9) - (y.rang_avant ?? 1e9));
  }
  function spearman(a, b) {
    const ids = a.ordre.filter((id) => b.planned.has(id));
    const n = ids.length;
    if (n < 2) return null;
    const ra = rerank(ids, a), rb = rerank(ids, b);
    const d2 = ids.reduce((s, id) => s + (ra.get(id) - rb.get(id)) ** 2, 0);
    return 1 - 6 * d2 / (n * (n * n - 1));
  }
  var rerank = (ids, seq) => new Map([...ids].sort((x, y) => seq.planned.get(x).rang - seq.planned.get(y).rang).map((id, i) => [id, i + 1]));
  function compare(a, b, topN = 10) {
    const d = diff(a, b);
    const communs = d.filter((x) => x.ecart != null);
    const top = (s) => new Set(s.ordre.slice(0, topN));
    const ta = top(a), tb = top(b);
    return {
      lignes: d,
      spearman: spearman(a, b),
      communs_top_n: [...ta].filter((id) => tb.has(id)).length,
      top_n: topN,
      plus_grandes_montees: [...communs].sort((x, y) => y.ecart - x.ecart).filter((x) => x.ecart > 0).slice(0, 5),
      plus_grandes_descentes: [...communs].sort((x, y) => x.ecart - y.ecart).filter((x) => x.ecart < 0).slice(0, 5),
      seulement_a: d.filter((x) => x.mouvement === "sort").map((x) => x.hs6),
      seulement_b: d.filter((x) => x.mouvement === "entre").map((x) => x.hs6)
    };
  }
  function settingsDiff(a, b) {
    const out = [];
    for (const id of /* @__PURE__ */ new Set([...Object.keys(a.criteres), ...Object.keys(b.criteres)])) {
      const x = a.criteres[id], y = b.criteres[id];
      if (x?.actif !== y?.actif || x?.poids !== y?.poids) out.push({ type: "critere", id, a: x, b: y });
    }
    for (const k of /* @__PURE__ */ new Set([...Object.keys(a.contraintes), ...Object.keys(b.contraintes)])) {
      if (a.contraintes[k] !== b.contraintes[k]) out.push({ type: "contrainte", id: k, a: a.contraintes[k], b: b.contraintes[k] });
    }
    return out;
  }

  // engine/montecarlo.js
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function perturb(scenario, amplitude, random) {
    const criteres = {};
    for (const [id, c] of Object.entries(scenario.criteres)) {
      const w = c.actif ? Math.min(5, Math.max(1, c.poids * Math.exp((2 * random() - 1) * amplitude))) : c.poids;
      criteres[id] = { ...c, poids: w };
    }
    return { ...scenario, criteres };
  }
  var quantile = (sorted2, q) => sorted2[Math.min(sorted2.length - 1, Math.floor(q * sorted2.length))];
  function monteCarloRunner(model, scenario, { amplitude = 0.5, topN = 10, seed = 1 } = {}) {
    const random = rng(seed);
    const stats = /* @__PURE__ */ new Map();
    let tirages = 0;
    const get = (id) => stats.get(id) ?? stats.set(id, { top: 0, vague1: 0, planifie: 0, rangs: [], vagues: [] }).get(id);
    return {
      get tirages() {
        return tirages;
      },
      step(n) {
        for (let t = 0; t < n; t++) {
          const seq = sequence(model, perturb(scenario, amplitude, random));
          seq.ordre.forEach((id, i) => {
            const s = get(id), p = seq.planned.get(id);
            s.planifie += 1;
            if (i < topN) s.top += 1;
            if (p.vague === 1) s.vague1 += 1;
            s.rangs.push(i + 1);
            s.vagues.push(p.vague);
          });
        }
        tirages += n;
      },
      result() {
        const out = /* @__PURE__ */ new Map();
        for (const [id, s] of stats) {
          const r = [...s.rangs].sort((a, b) => a - b), v = [...s.vagues].sort((a, b) => a - b);
          out.set(id, {
            part_top_n: s.top / tirages,
            part_vague_1: s.vague1 / tirages,
            part_planifie: s.planifie / tirages,
            vague_mediane: quantile(v, 0.5),
            rang_p5: quantile(r, 0.05),
            rang_median: quantile(r, 0.5),
            rang_p95: quantile(r, 0.95)
          });
        }
        return { par_noeud: out, tirages, amplitude, topN, seed };
      }
    };
  }
  function sensitivity(model, scenario, topN = 10) {
    const base = new Set(sequence(model, scenario).ordre.slice(0, topN));
    return Object.entries(scenario.criteres).filter(([, c]) => c.actif).map(([id]) => {
      const s = { ...scenario, criteres: { ...scenario.criteres, [id]: { ...scenario.criteres[id], actif: false } } };
      const top = sequence(model, s).ordre.slice(0, topN);
      return { id, sortants: [...base].filter((x) => !top.includes(x)), entrants: top.filter((x) => !base.has(x)) };
    });
  }

  // engine/criteria/c_surcout_aval.js
  var c_surcout_aval_default = {
    compute(node2, ctx) {
      const imports = node2.imports_usd?.raw;
      if (imports == null) return { raw: null, quality: "missing", detail: null };
      const taux = ctx.params.taux_protection_pct;
      const users = ctx.model.children.get(node2.hs6).map((e) => ({
        hs6: e.to,
        label: ctx.model.nodes.get(e.to).label,
        lien: e.kind
      }));
      return {
        raw: taux / 100 * imports,
        quality: "estimated",
        detail: {
          surcout_usd: taux / 100 * imports,
          taux_pct: taux,
          tarif_actuel_pct: node2.tarif?.raw ?? null,
          protection_effective_actuelle_pct: node2.protection_effective_pct ?? null,
          utilisateurs: users,
          porte_par: users.length ? "industries en aval, puis consommateurs" : "consommateurs et acheteurs finals",
          repartition_par_utilisateur: null
          // non calculable sans données de douane par entreprise (V2)
        }
      };
    }
  };

  // engine/criteria/f_capacites.js
  var VALEUR = { disponible: 1, partielle: 0.5, manquante: 0, inconnue: 0 };
  var f_capacites_default = {
    compute(node2, ctx) {
      if (node2.capacites_recensees === false) return { raw: null, quality: "missing", detail: { total: 0, inconnues: 0 } };
      const caps = ctx.model.caps.get(node2.hs6);
      if (!caps.length) return { raw: 100, quality: "real", detail: { total: 0, inconnues: 0 } };
      const sum = caps.reduce((s, c) => s + VALEUR[c.state], 0);
      const inconnues = caps.filter((c) => c.state === "inconnue").length;
      return {
        raw: 100 * sum / caps.length,
        quality: inconnues ? "estimated" : "real",
        detail: { total: caps.length, inconnues }
      };
    }
  };

  // engine/criteria/f_intrants_critiques.js
  var f_intrants_critiques_default = {
    dynamique: true,
    // dépend de l'état de la chaîne : recalculé à chaque vague
    compute(node2, ctx) {
      const ins = criticalInputs(ctx.model, node2.hs6);
      const ok = ins.filter((i) => ctx.dispo.has(i));
      return {
        raw: ins.length ? 100 * ok.length / ins.length : 100,
        quality: "real",
        detail: { total: ins.length, disponibles: ok, manquants: ins.filter((i) => !ctx.dispo.has(i)) }
      };
    }
  };

  // engine/bayes.js
  var coefficients = (model) => model.meta?.bayes?.coefficients ?? null;
  function probability(coef, prox, share, has) {
    if (!coef || prox == null) return null;
    const z = coef.constante + coef.proximite * prox + coef.part_intrants * share + coef.a_des_intrants * (has ? 1 : 0);
    return 1 / (1 + Math.exp(-z));
  }
  function probabilityOf(model, id, dispo, extra = null) {
    const coef = coefficients(model);
    const n = model.nodes.get(id);
    const ins = criticalInputs(model, id);
    const ok = ins.filter((q) => dispo.has(q) || q === extra).length;
    return probability(coef, n.criteria?.f_proximite?.raw ?? null, ins.length ? ok / ins.length : 0, ins.length > 0);
  }
  function percentileLocal(model, p) {
    const ref = model.meta?.bayes?.p_produits_locaux;
    if (!ref?.length || p == null) return null;
    let lo = 0, hi = ref.length;
    while (lo < hi) {
      const m = lo + hi >> 1;
      if (ref[m] < p) lo = m + 1;
      else hi = m;
    }
    return lo / ref.length;
  }

  // engine/criteria/f_probabilite.js
  var f_probabilite_default = {
    dynamique: true,
    // les intrants lancés dans une vague antérieure l'augmentent
    compute(node2, ctx) {
      const coef = coefficients(ctx.model);
      const p = probabilityOf(ctx.model, node2.hs6, ctx.dispo);
      if (p == null) return { raw: null, quality: "missing", detail: null };
      const ins = criticalInputs(ctx.model, node2.hs6);
      const prox = node2.criteria?.f_proximite?.raw;
      return {
        raw: 100 * p,
        quality: "estimated",
        detail: {
          probabilite: p,
          a_priori: probability(coef, prox, 0, ins.length > 0),
          // aucun intrant disponible
          si_tous_intrants: probability(coef, prox, 1, ins.length > 0),
          // tous disponibles
          taux_de_base: ctx.model.meta?.bayes?.taux_de_base ?? null,
          percentile_produits_locaux: percentileLocal(ctx.model, p),
          intrants_disponibles: ins.filter((q) => ctx.dispo.has(q)).length,
          intrants: ins.length
        }
      };
    }
  };

  // engine/criteria/v_entrainement.js
  var v_entrainement_default = {
    dynamique: true,
    // dépend de l'état de la chaîne : recalculé à chaque vague
    compute(node2, ctx) {
      let total = 0;
      const aval = [];
      for (const id of ctx.model.descendants.get(node2.hs6)) {
        if (ctx.dispo.has(id)) continue;
        const v = ctx.model.nodes.get(id).imports_usd?.raw ?? 0;
        total += v;
        aval.push(id);
      }
      return { raw: total, quality: "real", detail: { descendants: aval } };
    }
  };

  // engine/criteria/v_gain_aval.js
  var v_gain_aval_default = {
    dynamique: true,
    compute(node2, ctx) {
      const { model, dispo } = ctx;
      if (!model.meta?.bayes?.coefficients) return { raw: null, quality: "missing", detail: null };
      let total = 0;
      const aval = [];
      for (const e of model.children.get(node2.hs6)) {
        if (e.kind !== "critique" || dispo.has(e.to)) continue;
        const before = probabilityOf(model, e.to, dispo);
        const after = probabilityOf(model, e.to, dispo, node2.hs6);
        if (before == null || after == null) continue;
        const imp = model.nodes.get(e.to).imports_usd?.raw ?? 0;
        const g = (after - before) * imp;
        total += g;
        aval.push({ hs6: e.to, hausse_probabilite: after - before, gain_usd: g });
      }
      aval.sort((a, b) => b.gain_usd - a.gain_usd);
      return { raw: total, quality: "estimated", detail: { aval } };
    }
  };

  // engine/criteria/v_imports_evites.js
  var v_imports_evites_default = {
    dynamique: true,
    // dépend de l'état de la chaîne : recalculé à chaque vague
    compute(node2, ctx) {
      const imports = node2.imports_usd?.raw;
      if (imports == null) return { raw: null, quality: "missing", detail: null };
      const part = ctx.params.part_intrants_dans_valeur;
      const manque = 1 - criticalShare(ctx.model, node2.hs6, ctx.dispo);
      const induites = imports * part * manque;
      return {
        raw: imports - induites,
        quality: "estimated",
        detail: { importations: imports, importations_d_intrants_induites: induites }
      };
    }
  };

  // web/criteria-modules.gen.js
  var computed = { c_drc: c_drc_default, c_surcout_aval: c_surcout_aval_default, f_capacites: f_capacites_default, f_intrants_critiques: f_intrants_critiques_default, f_probabilite: f_probabilite_default, v_entrainement: v_entrainement_default, v_gain_aval: v_gain_aval_default, v_imports_evites: v_imports_evites_default };

  // web/app.js
  var $ = (s) => document.querySelector(s);
  var esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var fmt = (x, d = 0) => x == null ? "n.d." : x.toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d });
  var usd = (x) => x == null ? "non disponible" : x >= 1e9 ? `${fmt(x / 1e9, 2)} Md USD` : x >= 1e6 ? `${fmt(x / 1e6, x >= 1e8 ? 0 : 1)} M USD` : x >= 1e3 ? `${fmt(x / 1e3, 0)} k USD` : `${fmt(x, 0)} USD`;
  var short = (t, n = 70) => t.length > n ? t.slice(0, n - 1).trimEnd() + "\u2026" : t;
  var pct = (x) => x == null ? "n.d." : `${fmt(100 * x, 0)} %`;
  var clone = (o) => JSON.parse(JSON.stringify(o));
  var VIEWS = { ensemble: "Vue d'ensemble", chaine: "Cha\xEEne", feuille: "Feuille de route", comparer: "Comparer", robustesse: "Robustesse", donnees: "Donn\xE9es et crit\xE8res" };
  var FAMILLES = { faisabilite: "Faisabilit\xE9", cout: "Co\xFBt", valeur: "Valeur" };
  var STATUTS = { couvert: "couvert", partiel: "partiel", manquant: "manquant", absent: "absent" };
  var QUAL = { real: "r\xE9el", estimated: "estim\xE9", demo: "d\xE9mo", missing: "non disponible" };
  var RAISON = { exclu: "exclu", partiel: "partiel non inclus", non_planifie: "non planifi\xE9", hors_filiere: "intrant import\xE9 hors fili\xE8re" };
  var MOTIF = { drc: "DRC \u2265 1", partiel: "d\xE9j\xE0 produit en partie, non inclus", juridique: "exposition \xE0 l'Accord d'association UE" };
  var S = {
    nbAff: 60,
    triAff: "score",
    settingsOpen: window.innerWidth > 900,
    view: "chaine",
    lens: "score",
    critLens: null,
    selected: null,
    isolate: false,
    cmpA: "equilibree",
    cmpB: "souverainete",
    mc: null,
    mcStale: false,
    mcOpts: { tirages: 300, amplitude: 0.5, topN: 10, seed: 1 }
  };
  async function loadData() {
    if (window.__DATA__) return window.__DATA__;
    try {
      const r = await fetch("data.json");
      if (r.ok && r.body) {
        const reader = r.body.getReader(), parts2 = [];
        let n = 0;
        for (; ; ) {
          const { done, value } = await reader.read();
          if (done) break;
          parts2.push(value);
          n += value.length;
          const m = document.getElementById("main");
          if (m) m.textContent = `Chargement des donn\xE9es : ${(n / 1e6).toFixed(1)} Mo re\xE7us\u2026`;
        }
        return JSON.parse(new TextDecoder().decode(await new Blob(parts2).arrayBuffer()));
      }
    } catch {
    }
    const names = ["nodes", "edges", "capacities", "criteria", "firms", "meta"];
    const parts = await Promise.all(names.map((n) => fetch(`../data/out/${n}.json`).then((r) => r.json())));
    return Object.fromEntries(names.map((n, i) => [n, parts[i]]));
  }
  function recompute() {
    S.seq = sequence(S.model, S.scenario);
    S.table = evaluate(S.model, S.scenario, initialAvailable(S.model));
    S.mcStale = !!S.mc;
  }
  function change(mutate) {
    S.prevScenario = clone(S.scenario);
    S.prevSeq = S.seq;
    mutate(S.scenario);
    S.scenario.preset = presetName(S.model, S.scenario);
    recompute();
    render();
  }
  var label = (id) => S.all.get(id)?.label ?? id;
  var node = (id) => S.model.nodes.get(id);
  var crit = (id) => S.model.criteria.find((c) => c.id === id);
  var presetLabel = (id) => id === "personnalise" ? "Personnalis\xE9" : S.model.meta.presets[id]?.libelle ?? id;
  var usesDemo = () => !!S.scenario.params.demo;
  var qtag = (q) => q === "real" ? "" : `<span class="tag ${q}">${QUAL[q]}</span>`;
  var stTag = (n) => `<span class="tag st"><span class="dot" style="background:var(--st-${n.status})"></span>${STATUTS[n.status]}</span>${n.a_verifier ? ' <span class="tag verif">\xE0 v\xE9rifier</span>' : ""}`;
  var nodeBtn = (id) => `<button class="linkish" data-node="${id}" title="${esc(label(id))}">${esc(short(label(id), 90))}</button>`;
  function rankedIds() {
    const ids = [...S.model.nodes.keys()];
    const sc = (id) => S.seq.today.get(id).score ?? -1, im = (id) => node(id).imports_usd.raw ?? 0;
    return S.triAff === "importations" ? ids.sort((a, b) => im(b) - im(a) || sc(b) - sc(a)) : ids.sort((a, b) => sc(b) - sc(a) || im(b) - im(a));
  }
  function shownIds() {
    const all = rankedIds();
    const set = new Set(S.nbAff === "tous" ? all : all.slice(0, S.nbAff));
    if (S.selected && S.model.nodes.has(S.selected)) {
      set.add(S.selected);
      for (const x of S.model.ancestors.get(S.selected)) set.add(x);
      for (const x of S.model.descendants.get(S.selected)) set.add(x);
    }
    return set;
  }
  function ensureLayout() {
    const key = [S.filiere, S.nbAff, S.triAff, S.selected, S.scenario && JSON.stringify(S.scenario.criteres)].join("|");
    if (S.layoutKey !== key) {
      S.shown = shownIds();
      S.layout = layout(S.model, S.shown);
      S.layoutKey = key;
    }
  }
  var filtreHtml = () => {
    const n = S.model.nodes.size, opts = [30, 60, 100, 200, "tous"].filter((v) => v === "tous" || v < n);
    const cur = S.nbAff === "tous" || S.nbAff >= n ? "tous" : S.nbAff;
    return `<label class="row small">Produits affich\xE9s <select id="nbAff" class="btn">${opts.map((v) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${v === "tous" ? `tous (${n})` : v}</option>`).join("")}</select></label>
    <label class="row small">class\xE9s par <select id="triAff" class="btn"><option value="score" ${S.triAff === "score" ? "selected" : ""}>score</option><option value="importations" ${S.triAff === "importations" ? "selected" : ""}>importations</option></select></label>
    <span class="muted small">${S.shown ? S.shown.size : n} sur ${n} affich\xE9s ; score et feuille de route portent sur tous.</span>`;
  };
  var NW = 184;
  var NH = 36;
  var GY = 8;
  var GX = 64;
  var PADX = 8;
  var PADY = 30;
  function layout(model, only = null) {
    const cols = /* @__PURE__ */ new Map();
    for (const n of model.nodes.values()) if (!only || only.has(n.hs6)) (cols.get(n.stage) ?? cols.set(n.stage, []).get(n.stage)).push(n.hs6);
    const pos = /* @__PURE__ */ new Map();
    const stages = [...cols.keys()].sort((a, b) => a - b);
    for (const s of stages) {
      const ids = cols.get(s);
      const bary = (id) => {
        const ys = model.parents.get(id).map((e) => pos.get(e.from)?.y).filter((y) => y != null);
        return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 1e9;
      };
      ids.sort((a, b) => bary(a) - bary(b) || (a < b ? -1 : 1));
      ids.forEach((id, i) => pos.set(id, { x: PADX + (s - 1) * (NW + GX), y: PADY + i * (NH + GY) }));
    }
    const maxRows = Math.max(1, ...[...cols.values()].map((c) => c.length));
    return {
      pos,
      stages,
      w: PADX * 2 + stages.length * NW + (stages.length - 1) * GX,
      h: PADY + maxRows * (NH + GY) + 4,
      stageLabels: stages.map((s) => model.nodes.get(cols.get(s)[0]).stage_label)
    };
  }
  var ramp = (p) => `color-mix(in oklab, var(--ramp-hi) ${Math.round(100 * Math.max(0, Math.min(1, p)))}%, var(--ramp-lo))`;
  function paint(id) {
    const n = node(id), seq = S.seq;
    if (S.lens === "statut") return { fill: `var(--st-${n.status})`, badge: STATUTS[n.status] + (n.a_verifier ? " ?" : "") };
    if (S.lens === "feuille") {
      const cat = categoryOf(seq, id);
      if (cat === "planifie") {
        const p = seq.planned.get(id), k = seq.vagues.length;
        return { fill: ramp(k > 1 ? 1 - (p.vague - 1) / (k - 1) : 1), badge: `vague ${p.vague}` };
      }
      if (cat === "couvert") return { fill: "var(--st-couvert)", badge: "couvert", hollow: true };
      return { fill: "url(#hatch)", badge: { bloque: "bloqu\xE9", exclu: "exclu", hors_filiere: "import\xE9" }[cat] };
    }
    if (S.lens === "robustesse") {
      const r = S.mc?.par_noeud.get(id);
      return r ? { fill: ramp(r.part_top_n), badge: pct(r.part_top_n) } : { fill: "none", badge: "" };
    }
    if (S.lens === "critere") {
      const cell = S.table.get(S.critLens).get(id);
      return cell.norm == null ? { fill: "none", badge: "n.d." } : { fill: ramp(cell.norm / 100), badge: fmt(cell.norm) };
    }
    const sc = seq.today.get(id).score;
    return sc == null ? { fill: "none", badge: "n.d." } : { fill: ramp(sc / 100), badge: fmt(sc) };
  }
  function graphSvg() {
    const { pos, w, h, stages, stageLabels } = S.layout;
    const sel = S.selected, up = sel ? S.model.ancestors.get(sel) : /* @__PURE__ */ new Set(), down = sel ? S.model.descendants.get(sel) : /* @__PURE__ */ new Set();
    const inUp = (id) => id === sel || up.has(id), inDown = (id) => id === sel || down.has(id);
    let edges = "";
    for (const [to, list] of S.model.parents) for (const e of list) {
      const a = pos.get(e.from), b = pos.get(to);
      if (!a || !b) continue;
      const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2, mx = (x1 + x2) / 2;
      const cls = sel && inUp(e.from) && inUp(to) ? "up" : sel && inDown(e.from) && inDown(to) ? "down" : sel && S.isolate ? "dim" : "";
      edges += `<path class="edge ${e.kind === "secondaire" ? "sec" : ""} ${cls}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
    }
    let nodes = "";
    for (const [id, p] of pos) {
      const n = node(id), c = paint(id);
      const cls = id === sel ? "sel" : up.has(id) ? "up" : down.has(id) ? "down" : sel && S.isolate ? "dim" : "";
      const text = n.label.length > 27 ? n.label.slice(0, 26) + "\u2026" : n.label;
      nodes += `<g class="node ${cls} ${n.frontier ? "frontier" : ""}" data-node="${id}" tabindex="0" role="button" aria-label="${esc(n.label)}" transform="translate(${p.x},${p.y})">
      <title>${esc(n.label)} (${id}) : ${STATUTS[n.status]}, importations ${usd(n.imports_usd.raw)}</title>
      <rect class="box" width="${NW}" height="${NH}" rx="5"/>
      <rect x="5" y="5" width="10" height="${NH - 10}" rx="2" fill="${c.hollow ? "none" : c.fill}" stroke="${c.hollow ? c.fill : "var(--line-2)"}" stroke-width="${c.hollow ? 2 : 0.5}"/>
      <text x="21" y="15">${esc(text)}</text><text class="code" x="21" y="29">${id}</text>
      <text class="badge" x="${NW - 7}" y="29">${esc(c.badge)}</text></g>`;
    }
    const heads = stages.map((s, i) => `<text class="stage-label" x="${PADX + i * (NW + GX)}" y="14">${esc(stageLabels[i])}</text>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Graphe de la fili\xE8re, de l'amont \xE0 gauche vers l'aval \xE0 droite">
    <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--panel)"/><rect width="2" height="5" fill="var(--ink-3)"/></pattern></defs>
    ${heads}${edges}${nodes}</svg>`;
  }
  function legend() {
    const base = `<span><span class="ln"></span>intrant critique</span><span><span class="ln sec"></span>intrant secondaire</span>`;
    const sel = S.selected ? `<span><span class="ln up"></span>ce qu'il faut avant</span><span><span class="ln down"></span>ce qu'il d\xE9bloque</span>` : "";
    let l = "";
    if (S.lens === "statut") l = Object.keys(STATUTS).map((s) => `<span><span class="dot" style="background:var(--st-${s})"></span>${s}</span>`).join("");
    else if (S.lens === "feuille") l = `<span>vague tardive<span class="ramp"></span>premi\xE8re vague</span><span>hachur\xE9 : bloqu\xE9, exclu ou import\xE9</span>`;
    else if (S.lens === "robustesse") l = `<span>0 %<span class="ramp"></span>100 % des tirages dans le top ${S.mc?.topN ?? ""}</span>`;
    else l = `<span>0<span class="ramp"></span>100</span>`;
    return `<div class="legend">${l}${base}${sel}</div>`;
  }
  function coverage(id) {
    const ids = [...S.model.nodes.values()].filter((n) => !n.frontier).map((n) => n.hs6);
    return ids.filter((x) => S.table.get(id).get(x).norm != null).length / ids.length;
  }
  function settingsHtml() {
    const sc = S.scenario, k = sc.contraintes, m = S.model.meta;
    const presets = Object.entries(m.presets).map(([id, p]) => `<option value="${id}" ${sc.preset === id ? "selected" : ""}>${esc(p.libelle)}</option>`).join("");
    const fam = (f) => S.model.criteria.filter((c) => c.famille === f).map((c) => {
      const s = sc.criteres[c.id], cov = coverage(c.id);
      return `<div class="crit ${s.actif ? "" : "off"}" title="${esc(c.definition)} Source : ${esc(c.source.nom)}. Couverture : ${pct(cov)} des n\u0153uds.">
      <input type="checkbox" id="on-${c.id}" data-crit-on="${c.id}" ${s.actif ? "checked" : ""} aria-label="Activer ${esc(c.libelle)}">
      <label for="w-${c.id}">${esc(c.libelle)}${cov === 0 ? ' <span class="tag missing">sans donn\xE9e</span>' : ""}</label>
      <input type="range" id="w-${c.id}" min="1" max="5" step="1" value="${s.poids}" data-crit-w="${c.id}" ${s.actif ? "" : "disabled"}>
      <span class="w num" id="wv-${c.id}">${s.poids}</span></div>`;
    }).join("");
    const sel = (id, opts, cur) => `<select id="k-${id}" data-k="${id}">${opts.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    return `<details class="panel settings" id="settings-box" ${S.settingsOpen ? "open" : ""}><summary>R\xE9glages</summary>
    <fieldset><legend>Sc\xE9nario : ${esc(presetLabel(sc.preset))}</legend>
      <select class="big" id="preset" aria-label="Pr\xE9r\xE9glage">${sc.preset === "personnalise" ? "<option selected disabled>Personnalis\xE9</option>" : ""}${presets}</select>
      <div class="row"><button class="btn" id="undo" ${S.prevScenario ? "" : "disabled"}>Annuler le dernier changement</button></div>
    </fieldset>
    ${Object.entries(FAMILLES).map(([f, t]) => `<fieldset><legend>${t} (poids 1 \xE0 5)</legend>${fam(f)}</fieldset>`).join("")}
    <fieldset><legend>Contraintes</legend>
      <div class="field"><label for="k-taux_change">Taux de change du DRC</label>${sel("taux_change", [["officiel", "officiel"], ["parallele", "parall\xE8le"]], k.taux_change)}</div>
      <div class="field"><label for="k-seuil_intrants">Intrants critiques exig\xE9s</label>${sel("seuil_intrants", [[0, "0 %"], [50, "50 %"], [100, "100 %"]], k.seuil_intrants)}</div>
      <div class="field"><label for="k-intrants_hors_filiere">Intrants hors fili\xE8re</label>${sel("intrants_hors_filiere", [["importes", "restent import\xE9s"], ["bloquent", "bloquent"]], k.intrants_hors_filiere)}</div>
      <div class="field"><label for="k-projets_par_vague">Projets par vague</label><input type="number" id="k-projets_par_vague" data-k="projets_par_vague" min="1" max="20" value="${k.projets_par_vague}"></div>
      <label class="field"><span>Exclure les maillons de DRC \u2265 1</span><input type="checkbox" id="k-exclure_drc_sup_1" data-kb="exclure_drc_sup_1" ${k.exclure_drc_sup_1 ? "checked" : ""}></label>
      <label class="field"><span>Inclure les maillons d\xE9j\xE0 produits en partie</span><input type="checkbox" id="k-inclure_partiels" data-kb="inclure_partiels" ${k.inclure_partiels ? "checked" : ""}></label>
      <label class="field"><span>\xC9carter les maillons expos\xE9s \xE0 l'Accord UE</span><input type="checkbox" id="k-filtre_juridique" data-kb="filtre_juridique" ${k.filtre_juridique ? "checked" : ""}></label>
    </fieldset>
    <fieldset><legend>Param\xE8tres</legend>
      <div class="field"><span>Taux officiel (DZD/USD)</span><span class="num">${fmt(m.taux_change.officiel.valeur, 2)} <span class="muted small">(${m.taux_change.officiel.annee ?? "n.d."})</span></span></div>
      <div class="field"><label for="p-taux_parallele">Taux parall\xE8le (DZD/USD)</label><input type="number" id="p-taux_parallele" data-p="taux_parallele" min="1" step="1" placeholder="\xE0 saisir" value="${sc.params.taux_parallele ?? ""}"></div>
      <div class="field"><label for="p-taux_protection_pct">Protection simul\xE9e (%)</label><input type="number" id="p-taux_protection_pct" data-p="taux_protection_pct" min="0" max="200" value="${sc.params.taux_protection_pct ?? m.parametres.taux_protection_pct}"></div>
    </fieldset></details>`;
  }
  function sheetHtml(id) {
    const n = node(id), seq = S.seq, cat = categoryOf(seq, id), p = seq.planned.get(id);
    const today = seq.today.get(id), launch = p?.detail ?? today, ev = n.status_evidence;
    const dispo = new Set(seq.disponibles_au_depart);
    const drc = S.table.get("c_drc")?.get(id);
    const situation = { planifie: p ? `Planifi\xE9 en vague ${p.vague}, rang ${p.rang}` : "", couvert: "D\xE9j\xE0 couvert : disponible pour l'aval", bloque: "Bloqu\xE9", exclu: "Exclu par une contrainte", hors_filiere: "Intrant import\xE9, hors fili\xE8re" }[cat];
    const contribs = [...launch.contributions].sort((a, b) => (b.points ?? -1) - (a.points ?? -1)).map((c) => `
    <span title="${esc(crit(c.id).definition)}${c.detail?.growthlab_hs4 != null ? ` Growth Lab, niveau HS4 : ${fmt(c.detail.growthlab_hs4, 2)}.` : ""}">${esc(crit(c.id).libelle)} <span class="muted">\xD7${fmt(c.poids, c.poids % 1 ? 1 : 0)}</span></span>
    <span class="bar"><i style="width:${c.norm ?? 0}%"></i></span>
    <span class="num">${c.norm == null ? '<span class="tag missing">non disponible</span>' : `${fmt(c.norm)} <span class="muted">\u2192 ${fmt(c.points, 1)} pt</span> ${qtag(c.quality)}`}</span>`).join("");
    const inputs = S.model.parents.get(id).map((e) => {
      const i = node(e.from), ic = categoryOf(seq, e.from), ip = seq.planned.get(e.from);
      const etat = ic === "planifie" ? `lanc\xE9 en vague ${ip.vague}` : ic === "couvert" ? "disponible" : ic === "hors_filiere" ? "import\xE9 (hors fili\xE8re)" : ic === "exclu" ? `exclu (${MOTIF[seq.roles.get(e.from).motif]})` : "bloqu\xE9";
      const coef = e.coef_t_par_t != null ? ` <span class="muted small num" title="${esc(e.coef_source ?? "")}">${fmt(e.coef_t_par_t, 2)} t par t</span>` : "";
      return `<li>${nodeBtn(e.from)} <span class="tag">${e.kind}</span>${coef} ${stTag(i)} <span class="muted">${etat}</span></li>`;
    }).join("") || '<li class="muted">Aucun intrant dans la fili\xE8re (mati\xE8re premi\xE8re).</li>';
    const caps = S.model.caps.get(id).map((c) => `<li>${esc(c.label)} <span class="tag ${c.state === "inconnue" ? "verif" : ""}">${c.type} : ${c.state}</span> <span class="muted small">${esc(c.note ?? "")} ${c.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(" ")}</span></li>`).join("") || '<li class="muted">Aucune capacit\xE9 recens\xE9e.</li>';
    let gains = "";
    if (!dispo.has(id) && S.model.descendants.get(id).size) {
      const after = scoreAll(S.model, S.scenario, /* @__PURE__ */ new Set([...dispo, id]));
      gains = [...S.model.descendants.get(id)].map((d) => ({ d, g: (after.get(d).score ?? 0) - (seq.today.get(d).score ?? 0) })).filter((x) => Math.abs(x.g) > 0.05).sort((a, b) => b.g - a.g).map((x) => `<li>${nodeBtn(x.d)} <span class="num mv ${x.g > 0 ? "up" : "down"}">${x.g > 0 ? "+" : ""}${fmt(x.g, 1)} pt</span></li>`).join("");
    }
    const aval = [...S.model.children.get(id)].map((e) => `${nodeBtn(e.to)} <span class="tag">${e.kind}</span>`).join(" \xB7 ");
    const instr = instrumentsFor(S.model, seq, id).map((i) => `<li><strong>${esc(i.libelle)}</strong> <span class="muted">${esc(i.raison)}</span>${i.impact_aval?.utilisateurs?.length ? ` <span class="muted">Utilisateurs en aval : ${i.impact_aval.utilisateurs.map((u) => esc(u.label)).join(", ")}. R\xE9partition par utilisateur : non disponible sans donn\xE9es de douane par entreprise.</span>` : ""}</li>`).join("");
    const blk = seq.bloques.find((b) => b.hs6 === id), exc = seq.exclus.find((x) => x.hs6 === id);
    const why = blk ? `<section><h3>Pourquoi ce maillon est bloqu\xE9</h3><ul class="plain">${blk.bloque_par.map((b) => `<li>${nodeBtn(b.hs6)} <span class="tag">${RAISON[b.raison]}${b.motif ? " : " + MOTIF[b.motif] : ""}</span></li>`).join("")}</ul>
      ${blk.cause_premiere ? `<p class="muted">Cause premi\xE8re : ${esc(label(blk.cause_premiere.hs6))} (${RAISON[blk.cause_premiere.raison]}).</p>` : ""}
      <p class="muted">Pour le d\xE9bloquer : abaisser le seuil d'intrants critiques exig\xE9s (${pct(blk.part_disponible)} disponibles), ou lever la contrainte qui \xE9carte l'intrant.</p></section>` : exc ? `<section><h3>Pourquoi ce maillon est exclu</h3><p>${MOTIF[exc.motif]}${exc.drc != null ? ` (DRC ${fmt(exc.drc, 2)})` : ""}${exc.part_ue != null ? ` (${pct(exc.part_ue)} des importations viennent de l'UE)` : ""}.</p></section>` : "";
    const firms = S.model.firms.filter((f) => f.proximity[id]).sort((a, b) => b.proximity[id].score - a.proximity[id].score).map((f, i) => `<li><details class="why"><summary>Rang ${i + 1} \xB7 ${esc(f.name)} <span class="tag">${esc(f.statut)}</span> <span class="num muted">proximit\xE9 ${f.proximity[id].score}/100</span></summary>
      <p class="muted">\xC9ligible parce que : ${f.proximity[id].reasons.map(esc).join(" ; ")}.</p>
      <p class="muted">\xC0 v\xE9rifier : capacit\xE9 financi\xE8re non disponible${f.note ? " ; " + esc(f.note) : ""}. Sources : ${f.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(" ")}</p></details></li>`).join("");
    return `<div class="panel sheet stack" id="sheet">
    <h2>${esc(n.label)} <span class="tag">${id}</span> ${stTag(n)} ${n.frontier ? '<span class="tag">hors fili\xE8re</span>' : ""}</h2>
    <p class="muted">${esc(n.stage_label)} \xB7 ${esc(situation)}${n.note ? " \xB7 " + esc(n.note) : ""}</p>
    <dl class="kv">
      <div><dt>Score aujourd'hui</dt><dd class="num">${fmt(today.score)}<small> /100</small></dd></div>
      <div><dt>Score au lancement</dt><dd class="num">${p ? fmt(p.score_lancement) : "n.d."}<small>${p ? ` vague ${p.vague}` : ""}</small></dd></div>
      <div><dt>Importations par an</dt><dd class="num">${usd(n.imports_usd.raw)}</dd></div>
      <div><dt>Donn\xE9es renseign\xE9es</dt><dd class="num">${pct(launch.couverture)}<small> du poids</small></dd></div>
      <div><dt>DRC officiel / parall\xE8le</dt><dd class="num">${fmt(drc?.detail?.officiel ?? null, 2)} / ${fmt(drc?.detail?.parallele ?? null, 2)} ${drc?.quality === "demo" ? qtag("demo") : ""}</dd></div>
      <div><dt>Droit appliqu\xE9</dt><dd class="num">${n.tarif?.raw == null ? "n.d." : fmt(n.tarif.raw) + " %"}<small> ${n.tarif?.year ?? ""}</small></dd></div>
      <div><dt>Protection effective</dt><dd class="num">${n.protection_effective_pct == null ? "n.d." : fmt(n.protection_effective_pct) + " %"}</dd></div>
      <div><dt>Prix mondial</dt><dd class="num">${n.prix_unitaire_usd_t == null ? "n.d." : fmt(n.prix_unitaire_usd_t) + "<small> USD/t</small>"}</dd></div>
      <div><dt>Croissance des importations</dt><dd class="num">${n.series?.croissance_imports == null ? "n.d." : (n.series.croissance_imports > 0 ? "+" : "") + fmt(100 * n.series.croissance_imports, 1) + "<small> %/an</small>"}</dd></div>
    </dl>
    ${sparkline(n)}
    ${economics(n, drc)}
    ${p && Math.abs(p.score_lancement - p.score_aujourdhui) > 0.5 ? `<p class="muted">Le score passe de ${fmt(p.score_aujourdhui)} \xE0 ${fmt(p.score_lancement)} parce que des intrants critiques auront \xE9t\xE9 lanc\xE9s avant la vague ${p.vague}.</p>` : ""}
    <section><h3>Statut : la preuve</h3><p>${esc(ev.regle)}. RCA ${fmt(ev.rca, 2)}${ev.rca_hors_27 != null ? ` (hors hydrocarbures : ${fmt(ev.rca_hors_27, 2)})` : ""} ; ${esc(S.model.meta.pays_reference)} : ${fmt(ev.rca_reference, 2)}. Exportations ${usd(ev.exports_usd)}.</p>
      ${ev.note ? `<p class="muted">${esc(ev.note)} ${ev.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(" ")}</p>` : ""}
      ${n.fournisseurs.length ? `<p class="muted">Fournisseurs : ${n.fournisseurs.map((f) => `${esc(f.pays)} ${pct(f.part)}`).join(", ")}. Part de l'UE : ${pct(n.juridique.part_ue.raw)}.</p>` : ""}</section>
    ${probaHtml(launch, p)}
    ${why}
    <section><h3>Contribution de chaque crit\xE8re ${p ? "(au lancement)" : ""}</h3><div class="bars">${contribs}</div></section>
    <section><h3>Ce qu'il faut avant : intrants</h3><ul class="plain">${inputs}</ul></section>
    <section><h3>Ce qui le rend possible : capacit\xE9s</h3><ul class="plain">${caps}</ul></section>
    <section><h3>Ce qu'il d\xE9bloque</h3><p>${aval || '<span class="muted">Produit fini : aucun maillon en aval dans la fili\xE8re.</span>'}</p>
      ${gains ? `<p class="muted">Gain de score donn\xE9 \xE0 l'aval s'il devient disponible :</p><ul class="plain">${gains}</ul>` : ""}</section>
    ${instr ? `<section><h3>Instruments</h3><ul class="plain">${instr}</ul></section>` : ""}
    <section><h3>Entreprises \xE9ligibles (liste indicative, non une d\xE9signation)</h3>
      ${firms ? `<ul class="plain">${firms}</ul>` : '<p class="muted">Aucune entreprise proche recens\xE9e dans les sources publiques. Cela oriente vers un partenariat ou un investissement nouveau.</p>'}</section>
  </div>`;
  }
  function sparkline(n) {
    const sr = n.series?.imports ?? {}, years = Object.keys(sr).map(Number).sort((a, b) => a - b);
    if (!years.length) return "";
    const vals = years.map((y2) => sr[y2] ?? 0), max = Math.max(...vals);
    if (!max) return '<p class="muted small">Aucune importation enregistr\xE9e de ' + years[0] + " \xE0 " + years.at(-1) + ".</p>";
    const W = 520, H = 110, L = 44, B = 18, bw = (W - L) / years.length;
    const y = (v) => H - B - (H - B - 8) * v / max;
    const bars = years.map((yr, i) => `<rect x="${L + i * bw + 2}" y="${y(vals[i])}" width="${bw - 4}" height="${H - B - y(vals[i])}" rx="2" fill="var(--st-couvert)"><title>${yr} : ${usd(vals[i])}</title></rect>`).join("");
    const lab = years.map((yr, i) => i % 2 === 0 || i === years.length - 1 ? `<text x="${L + i * bw + bw / 2}" y="${H - 4}" text-anchor="middle">${yr}</text>` : "").join("");
    return `<section><h3>Importations annuelles ${years[0]}-${years.at(-1)}</h3><div class="scroll-x"><svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Importations annuelles">
    <line x1="${L}" x2="${W}" y1="${y(max)}" y2="${y(max)}" class="grid"/><line x1="${L}" x2="${W}" y1="${H - B}" y2="${H - B}" class="grid"/>
    <text x="${L - 6}" y="${y(max) + 4}" text-anchor="end">${usd(max).replace(" USD", "")}</text><text x="${L - 6}" y="${H - B + 4}" text-anchor="end">0</text>
    ${bars}${lab}</svg></div><p class="muted small">BACI, donn\xE9es miroir, dollars courants.</p></section>`;
  }
  function probaHtml(det, planned) {
    const c = det.contributions.find((x) => x.id === "f_probabilite");
    const g = det.contributions.find((x) => x.id === "v_gain_aval");
    const d = c?.detail;
    if (!d) return "";
    const b = S.data.meta.bayes ?? {};
    const pc = (x) => x == null ? "n.d." : `${fmt(100 * x, 1)} %`;
    const rel = d.taux_de_base ? ` soit ${fmt(d.probabilite / d.taux_de_base, 1)} fois le taux moyen (${pc(d.taux_de_base)})` : "";
    const aval = (g?.detail?.aval ?? []).filter((x) => x.gain_usd > 0).slice(0, 3).map((x) => `${esc(short(label(x.hs6), 50))} : +${fmt(100 * x.hausse_probabilite, 1)} point${x.hausse_probabilite >= 0.02 ? "s" : ""}`).join(" ; ");
    return `<section><h3>Probabilit\xE9 de r\xE9ussite ${planned ? "(au lancement)" : ""}</h3>
    <p><strong>${pc(d.probabilite)}</strong> de parvenir \xE0 exporter ce produit avec avantage comparatif d'ici dix ans${rel}. ${qtag("estimated")}</p>
    <p class="muted">Sans aucun intrant critique local : ${pc(d.a_priori)} ; avec tous (${d.intrants_disponibles} sur ${d.intrants} disponibles aujourd'hui) : ${pc(d.si_tous_intrants)}.
      ${d.percentile_produits_locaux != null ? `Plus probable que ${pct(d.percentile_produits_locaux)} des produits que l'Alg\xE9rie fabrique d\xE9j\xE0.` : ""}</p>
    ${aval ? `<p class="muted">Ce qu'il rend plus probable en aval : ${aval}. Gain esp\xE9r\xE9 : ${usd(g.raw)} d'importations par an.</p>` : ""}
    <p class="muted small">Mod\xE8le estim\xE9 sur ${fmt(b.pays)} pays et ${fmt(b.observations)} cas (2012 \u2192 2022-2024) ; pouvoir pr\xE9dictif AUC ${fmt(b.auc_validation, 2)} sur des pays mis de c\xF4t\xE9.</p></section>`;
  }
  function economics(n, drc) {
    const va = n.valeur_ajoutee, d = n.drc_inputs, m = S.model.meta;
    if (!va && !d) return "";
    const ins = (va?.intrants ?? []).map((x) => `${esc(label(x.hs6))} : ${fmt(x.coef_t_par_t, 2)} t \xE0 ${fmt(x.prix_usd_t)} USD/t, soit ${pct(x.part_valeur)} de la valeur`).join(" ; ");
    const taux = m.taux_change?.officiel?.valeur;
    const comp = d?.travail_dzd_par_usd != null && taux ? `Pour 1 USD produit : travail ${fmt(d.travail_dzd_par_usd, 2)} DZD (${fmt(100 * d.travail_dzd_par_usd / taux, 1)} cents au taux officiel), charge du capital ${fmt(100 * d.capital_usd_par_usd, 1)} cents, valeur ajout\xE9e aux prix mondiaux ${fmt(100 * d.va_part, 1)} cents.` : "";
    return `<section><h3>\xC9conomie du maillon</h3>
    <p>${va?.part == null ? "Valeur ajout\xE9e aux prix mondiaux : non disponible." : va.part <= 0 ? `<strong>Valeur ajout\xE9e n\xE9gative aux prix mondiaux (${pct(va.part)}) :</strong> les intrants valent plus que le produit.` : `Valeur ajout\xE9e aux prix mondiaux : ${pct(va.part)} de la valeur du produit (${esc(va.methode)}).`}${ins ? " " + ins + "." : ""}</p>
    ${comp ? `<p class="muted">${comp} DRC ${fmt(drc?.detail?.officiel ?? null, 2)} au taux officiel${drc?.detail?.parallele != null ? `, ${fmt(drc.detail.parallele, 2)} au taux parall\xE8le` : ""}. ${qtag("estimated")}</p>` : ""}
    ${n.nace ? `<p class="muted small">Branche de r\xE9f\xE9rence : ${esc(n.nace.code)}, ${esc(n.nace.libelle)} (Eurostat, UE \xE0 27). Salaire : ONS 2022. Structure de co\xFBt europ\xE9enne : un ordre de grandeur, pas une mesure alg\xE9rienne.</p>` : ""}</section>`;
  }
  function viewChaine() {
    ensureLayout();
    const lens = [["score", "Score"], ["feuille", "Feuille de route"], ["statut", "Statut actuel"], ["critere", "Un crit\xE8re"], ...S.mc ? [["robustesse", "Robustesse"]] : []];
    const cs = S.model.criteria.map((c) => `<option value="${c.id}" ${S.critLens === c.id ? "selected" : ""}>${esc(c.libelle)}</option>`).join("");
    return `<div class="panel stack">
    <div class="row"><div class="seg" role="group" aria-label="Lentille">${lens.map(([v, t]) => `<button data-lens="${v}" aria-pressed="${S.lens === v}">${t}</button>`).join("")}</div>
      ${S.lens === "critere" ? `<select id="critLens" class="btn" aria-label="Crit\xE8re affich\xE9">${cs}</select>` : ""}
      ${S.selected ? `<label class="row"><input type="checkbox" id="isolate" ${S.isolate ? "checked" : ""}> Isoler ce chemin</label><button class="btn" id="unselect">D\xE9s\xE9lectionner</button>` : `<span class="muted small">Cliquez un produit pour voir ce qu'il faut avant et ce qu'il d\xE9bloque.</span>`}</div>
    <div class="row">${filtreHtml()}</div>
    ${legend()}<div class="graph scroll-x">${graphSvg()}</div></div>
    ${S.selected ? sheetHtml(S.selected) : ""}`;
  }
  function viewFeuille() {
    const seq = S.seq, d = S.prevSeq ? new Map(diff(S.prevSeq, seq).map((x) => [x.hs6, x])) : /* @__PURE__ */ new Map();
    const move = (id) => {
      const x = d.get(id);
      if (!x || x.mouvement === "stable") return "";
      if (x.mouvement === "entre") return '<span class="mv up">entre</span>';
      const w = x.vague_avant !== x.vague_apres ? ` (vague ${x.vague_avant} \u2192 ${x.vague_apres})` : "";
      return `<span class="mv ${x.ecart > 0 ? "up" : "down"}">${x.ecart > 0 ? "\u25B2" : "\u25BC"} ${Math.abs(x.ecart)}${w}</span>`;
    };
    let cum = 0;
    const lim = S.nbAff === "tous" ? Infinity : S.nbAff;
    const cache = seq.ordre.length > lim ? `<p class="muted small">${seq.ordre.length - lim} projets suivants non affich\xE9s (filtre \xAB produits affich\xE9s \xBB). La CSV copi\xE9e contient toute la feuille de route.</p>` : "";
    const waves = seq.vagues.map((v, i) => {
      cum += seq.imports_vises_par_vague[i];
      v = v.filter((p) => p.rang <= lim);
      if (!v.length) return "";
      return `<div class="wave"><header><h3>Vague ${i + 1}</h3><p class="small muted num">${v.length} projet${v.length > 1 ? "s" : ""} \xB7 ${usd(seq.imports_vises_par_vague[i])} vis\xE9s \xB7 cumul ${usd(cum)}</p></header>
      ${v.map((p) => `<button class="card" data-node="${p.hs6}"><span class="t">${p.rang}. ${esc(label(p.hs6))}</span>
        <span class="m"><span class="num">score ${fmt(p.score_lancement)}</span><span class="num">${usd(node(p.hs6).imports_usd.raw)}</span>${move(p.hs6)}</span>
        <span class="m">${p.intrants_importes_au_lancement.length ? `<span class="tag">intrants \xE0 importer : ${p.intrants_importes_au_lancement.length}</span>` : ""}${p.detail.qualite.demo ? qtag("demo") : ""}${p.drc_inconnu ? '<span class="tag missing">DRC inconnu</span>' : ""}${node(p.hs6).a_verifier ? '<span class="tag verif">statut \xE0 v\xE9rifier</span>' : ""}</span></button>`).join("")}</div>`;
    }).join("");
    const blocked = seq.bloques.length ? `<div class="wave blocked"><header><h3>Bloqu\xE9s</h3><p class="small muted">${seq.bloques.length} maillon${seq.bloques.length > 1 ? "s" : ""}</p></header>
    ${seq.bloques.slice(0, lim).map((b) => `<button class="card" data-node="${b.hs6}"><span class="t">${esc(label(b.hs6))}</span>${b.bloque_par.map((x) => `<span class="m">par ${esc(label(x.hs6))} <span class="tag">${RAISON[x.raison]}</span></span>`).join("")}</button>`).join("")}</div>` : "";
    const excl = seq.exclus.length ? `<div class="wave blocked"><header><h3>Exclus</h3><p class="small muted">${seq.exclus.length} maillon${seq.exclus.length > 1 ? "s" : ""}</p></header>
    ${seq.exclus.slice(0, lim).map((x) => `<button class="card" data-node="${x.hs6}"><span class="t">${esc(label(x.hs6))}</span><span class="m">${MOTIF[x.motif]}${x.drc != null ? ` (${fmt(x.drc, 2)})` : ""}</span></button>`).join("")}</div>` : "";
    const sortis = [...d.values()].filter((x) => x.mouvement === "sort");
    const pol = importPolicy(S.model, seq);
    const polRows = pol.sort((a, b) => a.avis < b.avis ? -1 : a.avis > b.avis ? 1 : (node(b.hs6).imports_usd.raw ?? 0) - (node(a.hs6).imports_usd.raw ?? 0)).map((x) => `<tr><td>${nodeBtn(x.hs6)}</td><td><span class="tag">${x.avis === "faciliter" ? "faciliter" : "laisser entrer"}</span></td><td class="n">${usd(node(x.hs6).imports_usd.raw)}</td><td class="n">${node(x.hs6).tarif.raw == null ? "n.d." : fmt(node(x.hs6).tarif.raw) + " %"}</td><td>${esc(x.raison)}${x.pour.length ? " Pour : " + x.pour.map((y) => esc(label(y))).join(", ") + "." : ""}</td></tr>`).join("");
    return `<div class="panel stack"><div class="row"><h2>Feuille de route</h2><span class="muted">${seq.ordre.length} projets en ${seq.vagues.length} vagues \xB7 sc\xE9nario ${esc(presetLabel(S.scenario.preset))}</span>
      <button class="btn" id="copy-csv">Copier la feuille de route (CSV)</button><button class="btn" id="copy-json">Copier le sc\xE9nario (JSON)</button></div>
    ${S.prevSeq ? `<p class="muted small">Les fl\xE8ches montrent la variation de rang depuis le dernier changement de r\xE9glage.${sortis.length ? " Sortis de la feuille de route : " + sortis.map((x) => esc(label(x.hs6))).join(", ") + "." : ""}</p>` : ""}
    <textarea id="copy-out" hidden rows="6" style="width:100%" aria-label="Texte \xE0 copier"></textarea>
    <div class="row">${filtreHtml()}</div>${cache}
    <div class="scroll-x"><div class="waves">${waves}${blocked}${excl}</div></div></div>
    <div class="panel stack"><h2>Que faire des importations</h2><p class="muted">Produits sans production locale planifi\xE9e, ou intrants n\xE9cessaires \xE0 un maillon lanc\xE9 avant eux. Aucune restriction n'est propos\xE9e ici.</p>
    <div class="scroll-x"><table><thead><tr><th>Produit</th><th>Avis</th><th class="n">Importations</th><th class="n">Droit actuel</th><th>Raison</th></tr></thead><tbody>${polRows}</tbody></table></div></div>
    ${S.selected ? sheetHtml(S.selected) : ""}`;
  }
  var scenarioOf = (id) => id === "courant" ? S.scenario : { ...fromPreset(S.model, id), params: S.scenario.params };
  function viewComparer() {
    const opts = (cur) => [["courant", `Sc\xE9nario courant (${presetLabel(S.scenario.preset)})`], ...Object.entries(S.model.meta.presets).map(([id, p]) => [id, p.libelle])].map(([v, t]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${esc(t)}</option>`).join("");
    const sa = scenarioOf(S.cmpA), sb = scenarioOf(S.cmpB);
    const a = sequence(S.model, sa), b = sequence(S.model, sb), c = compare(a, b, 10);
    const rows = Math.max(a.ordre.length, b.ordre.length), RH = 21, W = 760, LX = 250, RX = W - 250, top = 30;
    const y = (r) => top + (r - 1) * RH + 6;
    const short2 = (id) => {
      const l = label(id);
      return l.length > 30 ? l.slice(0, 29) + "\u2026" : l;
    };
    let svg = `<text class="h" x="${LX}" y="14" text-anchor="end">A</text><text class="h" x="${RX}" y="14">B</text>`;
    a.ordre.forEach((id, i) => {
      svg += `<text x="${LX - 8}" y="${y(i + 1) + 4}" text-anchor="end">${esc(short2(id))} \xB7 ${i + 1}</text>`;
    });
    b.ordre.forEach((id, i) => {
      svg += `<text x="${RX + 8}" y="${y(i + 1) + 4}">${i + 1} \xB7 ${esc(short2(id))}</text>`;
    });
    for (const l of c.lignes) if (l.ecart != null) {
      const big = Math.abs(l.ecart) >= 3;
      svg += `<line class="${l.ecart > 0 ? "up" : l.ecart < 0 ? "down" : "flat"}" x1="${LX}" y1="${y(l.rang_avant)}" x2="${RX}" y2="${y(l.rang_apres)}" opacity="${big || l.ecart === 0 ? 0.9 : 0.35}" stroke-width="${big ? 2.2 : 1.2}"><title>${esc(label(l.hs6))} : rang ${l.rang_avant} \u2192 ${l.rang_apres}</title></line>`;
    }
    const names = (xs) => xs.map((x) => `${esc(label(x.hs6 ?? x))}${x.ecart ? ` (${x.ecart > 0 ? "+" : ""}${x.ecart})` : ""}`).join(", ") || "aucun";
    const sd = settingsDiff(sa, sb).map((x) => `<tr><td>${esc(x.type === "critere" ? crit(x.id).libelle : x.id.replaceAll("_", " "))}</td><td>${x.type === "critere" ? x.a.actif ? "poids " + x.a.poids : "inactif" : esc(x.a)}</td><td>${x.type === "critere" ? x.b.actif ? "poids " + x.b.poids : "inactif" : esc(x.b)}</td></tr>`).join("");
    const sumW = (s) => s.imports_vises_par_vague.slice(0, 3).reduce((x, v) => x + v, 0);
    return `<div class="panel stack"><h2>Comparer deux sc\xE9narios</h2>
    <div class="row"><label>A <select id="cmpA" class="btn">${opts(S.cmpA)}</select></label><label>B <select id="cmpB" class="btn">${opts(S.cmpB)}</select></label></div>
    <dl class="kv"><div><dt>Corr\xE9lation de rang</dt><dd class="num">${fmt(c.spearman, 2)}</dd></div>
      <div><dt>Communs au top 10</dt><dd class="num">${c.communs_top_n}<small> sur 10</small></dd></div>
      <div><dt>Importations vis\xE9es, 3 premi\xE8res vagues</dt><dd class="num">${usd(sumW(a))}<small> A</small> \xB7 ${usd(sumW(b))}<small> B</small></dd></div></dl>
    <p><strong>Montent le plus de A \xE0 B :</strong> ${names(c.plus_grandes_montees)}. <strong>Descendent le plus :</strong> ${names(c.plus_grandes_descentes)}.</p>
    <p class="muted">Seulement dans A : ${names(c.seulement_a)}. Seulement dans B : ${names(c.seulement_b)}.</p>
    <div class="legend"><span><span class="ln up" style="border-color:var(--accent)"></span>monte de A \xE0 B</span><span><span class="ln" style="border-color:var(--bad)"></span>descend</span><span>trait \xE9pais : 3 rangs ou plus</span></div>
    <div class="scroll-x"><svg class="slope" viewBox="0 0 ${W} ${top + rows * RH + 6}" width="${W}" height="${top + rows * RH + 6}" role="img" aria-label="Rangs des deux sc\xE9narios c\xF4te \xE0 c\xF4te">${svg}</svg></div>
    <h3>R\xE9glages qui diff\xE8rent</h3>
    <div class="scroll-x"><table><thead><tr><th>R\xE9glage</th><th>A</th><th>B</th></tr></thead><tbody>${sd || '<tr><td colspan="3" class="muted">Les deux sc\xE9narios sont identiques.</td></tr>'}</tbody></table></div></div>`;
  }
  function viewRobustesse() {
    const o = S.mcOpts, r = S.mc;
    const order = S.seq.ordre;
    const ids = r ? [.../* @__PURE__ */ new Set([...order, ...r.par_noeud.keys()])] : [];
    const group = (x) => x >= 0.8 ? "solide" : x >= 0.4 ? "sensible aux poids" : "rarement dans le top";
    const rows = ids.map((id) => {
      const x = r.par_noeud.get(id) ?? { part_top_n: 0, part_vague_1: 0, rang_p5: null, rang_p95: null, vague_mediane: null };
      const rang = order.indexOf(id) + 1, fragile = rang && rang <= r.topN && x.part_top_n < 0.8;
      return `<span class="num muted">${rang || ""}</span>${nodeBtn(id)}<span class="bar" title="${pct(x.part_top_n)} des tirages"><i style="width:${100 * x.part_top_n}%"></i></span><span class="num">${pct(x.part_top_n)}</span>
      <span class="muted small">${group(x.part_top_n)}${fragile ? ' <span class="tag verif">bien class\xE9 mais fragile</span>' : ""} \xB7 rang ${x.rang_p5 ?? "n.d."} \xE0 ${x.rang_p95 ?? "n.d."} \xB7 vague m\xE9diane ${x.vague_mediane ?? "n.d."} \xB7 vague 1 : ${pct(x.part_vague_1)}</span>`;
    }).join("");
    const sens = r ? sensitivity(S.model, S.scenario, o.topN).filter((s) => s.sortants.length).map((s) => `<tr><td>${esc(crit(s.id).libelle)}</td><td>${s.sortants.map((x) => esc(label(x))).join(", ")}</td><td>${s.entrants.map((x) => esc(label(x))).join(", ")}</td></tr>`).join("") : "";
    const num = (k, lab, min, max, step) => `<label class="field" style="gap:6px">${lab} <input type="number" id="mc-${k}" data-mc="${k}" min="${min}" max="${max}" step="${step}" value="${o[k]}" style="width:80px"></label>`;
    return `<div class="panel stack"><h2>Robustesse du classement</h2>
    <p class="muted" style="max-width:75ch">Les poids sont tir\xE9s au hasard autour du sc\xE9nario courant, et la feuille de route est refaite \xE0 chaque tirage. La barre donne la part des tirages o\xF9 le produit reste parmi les ${o.topN} premiers.</p>
    <div class="row">${num("tirages", "Tirages", 50, 2e3, 50)}${num("amplitude", "Amplitude", 0, 2, 0.1)}${num("topN", "Top", 1, 40, 1)}${num("seed", "Graine", 1, 99999, 1)}
      <button class="btn primary" id="mc-run">Lancer</button><span id="mc-prog" class="muted small"></span></div>
    <p class="banner" style="margin:0">La robustesse porte sur les poids, pas sur la qualit\xE9 des donn\xE9es. DRC, intensit\xE9 en capital et emplois sont des estimations fond\xE9es sur la structure des branches europ\xE9ennes.</p>
    ${r ? `${S.mcStale ? '<p class="muted">Les r\xE9glages ont chang\xE9 depuis ce calcul : relancez-le.</p>' : ""}
      <p class="muted small">${r.tirages} tirages, amplitude ${fmt(r.amplitude, 1)}, graine ${r.seed}. Seuils : solide \xE0 partir de 80 %, sensible de 40 \xE0 80 %.</p>
      <div class="rob">${rows}</div>
      <h3>Retirer un crit\xE8re : qui sort du top ${o.topN}</h3>
      <div class="scroll-x"><table><thead><tr><th>Crit\xE8re retir\xE9</th><th>Sortent</th><th>Entrent</th></tr></thead><tbody>${sens || '<tr><td colspan="3" class="muted">Aucun crit\xE8re ne change le top \xE0 lui seul.</td></tr>'}</tbody></table></div>` : '<p class="muted">Aucun calcul lanc\xE9.</p>'}</div>${S.selected ? sheetHtml(S.selected) : ""}`;
  }
  function viewDonnees() {
    const m = S.model.meta, nodes = [...S.model.nodes.values()];
    const st = nodes.map((n) => `<tr><td>${nodeBtn(n.hs6)}</td><td class="n">${n.hs6}</td><td>${esc(n.stage_label)}</td><td>${stTag(n)}</td><td class="n">${fmt(n.status_evidence.rca, 2)}</td><td class="n">${n.status_evidence.rca_hors_27 == null ? "" : fmt(n.status_evidence.rca_hors_27, 2)}</td><td class="n">${usd(n.imports_usd.raw)}</td><td class="n">${usd(n.status_evidence.exports_usd)}</td><td class="n">${n.series?.croissance_imports == null ? "" : fmt(100 * n.series.croissance_imports, 1) + " %"}</td><td class="n">${n.valeur_ajoutee?.part == null ? "" : pct(n.valeur_ajoutee.part)}</td><td class="n">${n.protection_effective_pct == null ? "" : fmt(n.protection_effective_pct) + " %"}</td><td>${esc(n.status_evidence.regle)} ${n.status_evidence.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(" ")}</td></tr>`).join("");
    const fiches = S.model.criteria.map((c) => `<div class="fiche"><h3>${esc(c.libelle)} <span class="tag">${FAMILLES[c.famille]}</span> <span class="tag">${c.type === "calcule" ? "calcul\xE9" : "donn\xE9e"}</span> <span class="tag">couverture ${pct(coverage(c.id))}</span></h3>
    <p>${esc(c.definition)}</p><p class="muted"><strong>Formule.</strong> ${esc(c.formule)}</p>
    <p class="muted"><strong>Source.</strong> ${c.source.url ? `<a href="${esc(c.source.url)}" target="_blank" rel="noopener">${esc(c.source.nom)}</a>` : esc(c.source.nom)}${c.source.millesime ? ", " + esc(c.source.millesime) : ""}. <strong>Normalisation.</strong> ${esc(c.normalisation.methode)}, ${c.sens === "plus_haut_plus_favorable" ? "plus haut = plus favorable" : "plus bas = plus favorable"}. <strong>Poids par d\xE9faut.</strong> ${c.poids_defaut}.</p>
    <p class="muted"><strong>Limites.</strong> ${esc(c.limites)}</p></div>`).join("");
    const Q = { real: "R", estimated: "E", demo: "D", missing: "\xB7" };
    const cov = nodes.filter((n) => !n.frontier).map((n) => `<tr><td>${esc(n.label)}</td>${S.model.criteria.map((c) => {
      const q2 = S.table.get(c.id).get(n.hs6).quality;
      return `<td class="q q-${q2}" title="${esc(c.libelle)} : ${QUAL[q2]}">${Q[q2]}</td>`;
    }).join("")}</tr>`).join("");
    const caps = [...new Map([...S.model.caps.values()].flat().map((c) => [c.id, c])).values()].map((c) => `<tr><td>${esc(c.label)}</td><td>${c.type}</td><td><span class="tag ${c.state === "inconnue" ? "verif" : ""}">${c.state}</span></td><td>${c.required_by.length} produits</td><td>${esc(c.note)} ${c.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(" ")}</td></tr>`).join("");
    const firms = S.model.firms.map((f) => `<tr><td>${esc(f.name)}</td><td>${esc(f.statut)}</td><td>${f.products.map((p) => esc(label(p))).join(", ") || '<span class="muted">aucun \xE0 ce jour</span>'}</td><td>${f.projets.map((p) => esc(label(p))).join(", ")}</td><td>${f.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.titre)}">${esc(s.id)}</a>`).join(" ")}</td></tr>`).join("");
    const q = m.decompte_qualite, tot = Object.values(q).reduce((a, b) => a + b, 0);
    return `<div class="panel stack"><h2>D'o\xF9 viennent les chiffres</h2>
    <dl class="kv"><div><dt>Importations de la fili\xE8re</dt><dd class="num">${usd(m.importations_filiere_usd)}<small> par an, ${pct(m.importations_filiere_usd / m.importations_pays_usd)} du pays</small></dd></div>
      <div><dt>Valeurs r\xE9elles</dt><dd class="num">${pct(q.real / tot)}</dd></div><div><dt>Estim\xE9es</dt><dd class="num">${pct((q.estimated ?? 0) / tot)}</dd></div><div><dt>Non disponibles</dt><dd class="num">${pct((q.missing ?? 0) / tot)}</dd></div></dl>
    <ul class="plain">${m.avertissements.map((a) => `<li class="muted">${esc(a)}</li>`).join("")}</ul>
    <p class="muted small">Commerce : BACI (CEPII), HS 2012, moyenne ${esc(m.periode_baci)} ; s\xE9ries 2012-2024 ; prix mondiaux 2015-2024. Complexit\xE9 et proximit\xE9 : calcul\xE9es sur BACI au niveau HS6 (le Growth Lab, au niveau HS4, sert de contr\xF4le). Structure de co\xFBt, emplois, capital : Eurostat (UE \xE0 27, NACE \xE0 4 chiffres). Salaire : ONS 2022. Droits : WITS-TRAINS. G\xE9n\xE9r\xE9 le ${esc(m.genere_le)}.</p></div>
  <div class="panel stack"><h2>Statut des produits</h2><p class="muted" style="max-width:75ch">Couvert : RCA \u2265 1. Partiel : production locale attest\xE9e. Manquant : import\xE9, sans production attest\xE9e. Absent : ni import\xE9 ni produit. Les donn\xE9es ne voient que les exportations : une production vendue seulement en Alg\xE9rie est invisible.</p>
    <div class="scroll-x"><table><thead><tr><th>Produit</th><th class="n">HS6</th><th>\xC9tape</th><th>Statut</th><th class="n">RCA</th><th class="n">RCA hors hydroc.</th><th class="n">Importations</th><th class="n">Exportations</th><th class="n">Croiss. import. /an</th><th class="n">VA prix mondiaux</th><th class="n">Protection effective</th><th>Preuve</th></tr></thead><tbody>${st}</tbody></table></div></div>
  <div class="panel stack"><h2>Fiches des crit\xE8res</h2>${fiches}</div>
  <div class="panel stack"><h2>Couverture des donn\xE9es</h2><p class="muted">R : r\xE9el \xB7 E : estim\xE9 \xB7 D : d\xE9mo \xB7 point : non disponible. Colonnes dans l'ordre des fiches ci-dessus.</p>
    <div class="scroll-x"><table class="cov"><thead><tr><th>Produit</th>${S.model.criteria.map((c) => `<th title="${esc(c.libelle)}">${esc(c.id.replace(/^._/, "").slice(0, 9))}</th>`).join("")}</tr></thead><tbody>${cov}</tbody></table></div></div>
  <div class="panel stack"><h2>Capacit\xE9s non marchandes</h2><div class="scroll-x"><table><thead><tr><th>Capacit\xE9</th><th>Type</th><th>\xC9tat</th><th>Requise par</th><th>Preuve</th></tr></thead><tbody>${caps}</tbody></table></div></div>
  <div class="panel stack"><h2>Entreprises recens\xE9es</h2><p class="muted">Sources publiques seulement. La liste est biais\xE9e vers les entreprises visibles en ligne.</p><div class="scroll-x"><table><thead><tr><th>Entreprise</th><th>Statut</th><th>Fabrique</th><th>Projets annonc\xE9s</th><th>Sources</th></tr></thead><tbody>${firms}</tbody></table></div></div>`;
  }
  function render() {
    const m = S.model.meta, keep = document.activeElement?.id;
    const fm = filiereMeta();
    $("#top").innerHTML = `<h1>Cha\xEEnes de valeur Alg\xE9rie</h1>
    <label class="row small"><span class="muted">Fili\xE8re</span> <select id="filiere" class="btn">${S.data.meta.filieres.map((f) => `<option value="${f.id}" ${f.id === S.filiere ? "selected" : ""}>${esc(f.nom)}</option>`).join("")}</select></label>
    <span class="sub">${S.model.nodes.size} produits HS6 \xB7 commerce ${esc(m.periode_baci)} \xB7 r\xE9f\xE9rence ${esc(m.pays_reference)}</span>`;
    $("#banner").innerHTML = (fm?.source === "auto" && S.view !== "ensemble" ? `<div class="banner"><strong>R\xE9seau automatique.</strong> Les liens de cette fili\xE8re viennent des tableaux entr\xE9es-sorties de la BEA (\xC9tats-Unis, 2017), du commerce mondial et des intitul\xE9s HS. Ils sont plausibles, pas v\xE9rifi\xE9s : \xE0 faire relire par des experts de la fili\xE8re. Les statuts sont calcul\xE9s (RCA, importations), sans recherche de sources.</div>` : "") + (usesDemo() ? '<div class="banner"><strong>Valeurs de d\xE9monstration actives.</strong></div>' : "");
    $("#tabs").innerHTML = Object.entries(VIEWS).map(([v, t]) => `<a href="#${v}" ${S.view === v ? 'aria-current="page"' : ""}>${t}</a>`).join("");
    $("#settings").innerHTML = settingsHtml();
    $("#main").innerHTML = { ensemble: viewEnsemble, chaine: viewChaine, feuille: viewFeuille, comparer: viewComparer, robustesse: viewRobustesse, donnees: viewDonnees }[S.view]();
    if (keep) document.getElementById(keep)?.focus();
  }
  function selectNode(id, scroll = true) {
    S.selected = id;
    if (S.view === "comparer" || S.view === "donnees") {
      S.view = "chaine";
      history.replaceState(null, "", "#chaine");
    }
    render();
    if (scroll) document.getElementById("sheet")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const out = $("#copy-out");
      out.hidden = false;
      out.value = text;
      out.select();
    }
  }
  function csv() {
    const m = S.model.meta, rows = [["rang", "vague", "hs6", "produit", "score_lancement", "score_aujourdhui", "importations_usd", "statut", "valeurs_demo"]];
    for (const id of S.seq.ordre) {
      const p = S.seq.planned.get(id);
      rows.push([p.rang, p.vague, id, `"${label(id)}"`, p.score_lancement.toFixed(1), p.score_aujourdhui.toFixed(1), node(id).imports_usd.raw, node(id).status, usesDemo() ? "oui" : "non"]);
    }
    return `# Sc\xE9nario : ${presetLabel(S.scenario.preset)} ; donn\xE9es du ${m.genere_le} ; valeurs de d\xE9monstration : ${usesDemo() ? "oui" : "non"}
` + rows.map((r) => r.join(",")).join("\n");
  }
  function runMc() {
    const o = S.mcOpts, run = monteCarloRunner(S.model, clone(S.scenario), o), prog = $("#mc-prog");
    $("#mc-run").disabled = true;
    const tick = () => {
      run.step(Math.min(40, o.tirages - run.tirages));
      if (run.tirages < o.tirages) {
        if (prog) prog.textContent = `${run.tirages} / ${o.tirages}`;
        setTimeout(tick, 0);
        return;
      }
      S.mc = run.result();
      S.mcStale = false;
      render();
    };
    setTimeout(tick, 0);
  }
  function bind() {
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-filiere],[data-node],[data-lens],#unselect,#undo,#copy-csv,#copy-json,#mc-run");
      if (!t) return;
      if (t.dataset.filiere) {
        setFiliere(t.dataset.filiere);
        S.view = "chaine";
        history.replaceState(null, "", "#chaine");
        return render();
      }
      if (t.dataset.node) return selectNode(t.dataset.node);
      if (t.dataset.lens) {
        S.lens = t.dataset.lens;
        if (S.lens === "critere" && !S.critLens) S.critLens = S.model.criteria[0].id;
        return render();
      }
      if (t.id === "unselect") {
        S.selected = null;
        S.isolate = false;
        return render();
      }
      if (t.id === "undo" && S.prevScenario) {
        const back = S.prevScenario;
        return change((s) => {
          Object.assign(s, clone(back));
        });
      }
      if (t.id === "copy-csv") return copy(csv());
      if (t.id === "copy-json") return copy(serialize(S.scenario));
      if (t.id === "mc-run") return runMc();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && S.selected) {
        S.selected = null;
        S.isolate = false;
        render();
      }
      if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("g.node")) {
        e.preventDefault();
        selectNode(e.target.dataset.node);
      }
    });
    document.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.critW) $(`#wv-${t.dataset.critW}`).textContent = t.value;
    });
    document.addEventListener("change", (e) => {
      const t = e.target, d = t.dataset;
      if (t.id === "nbAff") {
        S.nbAff = t.value === "tous" ? "tous" : +t.value;
        return render();
      }
      if (t.id === "triAff") {
        S.triAff = t.value;
        return render();
      }
      if (t.id === "filiere") {
        setFiliere(t.value);
        if (S.view === "ensemble") {
          S.view = "chaine";
          history.replaceState(null, "", "#chaine");
        }
        return render();
      }
      if (t.id === "preset") return change((s) => {
        const p = s.params;
        Object.assign(s, fromPreset(S.model, t.value));
        s.params = p;
      });
      if (d.critW) return change((s) => {
        s.criteres[d.critW].poids = +t.value;
      });
      if (d.critOn) return change((s) => {
        s.criteres[d.critOn].actif = t.checked;
      });
      if (d.k) return change((s) => {
        s.contraintes[d.k] = ["taux_change", "intrants_hors_filiere"].includes(d.k) ? t.value : Math.max(d.k === "projets_par_vague" ? 1 : 0, +t.value || 0);
      });
      if (d.kb) return change((s) => {
        s.contraintes[d.kb] = t.checked;
      });
      if (d.p) return change((s) => {
        s.params[d.p] = t.value === "" ? null : +t.value;
      });
      if (d.pb) return change((s) => {
        s.params[d.pb] = t.checked;
      });
      if (d.mc) {
        S.mcOpts[d.mc] = +t.value;
        return;
      }
      if (t.id === "critLens") {
        S.critLens = t.value;
        return render();
      }
      if (t.id === "isolate") {
        S.isolate = t.checked;
        return render();
      }
      if (t.id === "cmpA" || t.id === "cmpB") {
        S[t.id] = t.value;
        return render();
      }
    });
    document.addEventListener("toggle", (e) => {
      if (e.target.id === "settings-box") S.settingsOpen = e.target.open;
    }, true);
    const route = () => {
      const v = location.hash.slice(1);
      S.view = VIEWS[v] ? v : "chaine";
      render();
    };
    window.addEventListener("hashchange", route);
    route();
  }
  function filiereData(fid) {
    const d = S.data, f = d.meta.filieres.find((x) => x.id === fid);
    const nodes = d.nodes.filter((n) => n.filieres.includes(fid)).map((n) => ({
      ...n,
      stage: n.etapes[fid],
      stage_label: f.etapes_libelles[String(n.etapes[fid])] ?? `\xC9tape ${n.etapes[fid]}`,
      frontier: !!n.frontiere?.[fid]
    }));
    const ids = new Set(nodes.map((n) => n.hs6));
    const seen = /* @__PURE__ */ new Set();
    const edges = d.edges.filter((e) => e.filieres.includes(fid) && ids.has(e.from) && ids.has(e.to) && !seen.has(e.from + ">" + e.to) && seen.add(e.from + ">" + e.to));
    return { ...d, nodes, edges, capacities: d.capacities.filter((c) => c.required_by.some((x) => ids.has(x))) };
  }
  var MODELS = /* @__PURE__ */ new Map();
  function modelFor(fid) {
    if (!MODELS.has(fid)) MODELS.set(fid, buildModel(filiereData(fid), modulesFrom(S.data.criteria, computed)));
    return MODELS.get(fid);
  }
  function setFiliere(fid) {
    S.filiere = fid;
    S.model = modelFor(fid);
    S.mcOpts.tirages = S.model.nodes.size > 300 ? 50 : S.model.nodes.size > 100 ? 100 : 300;
    S.layoutKey = null;
    S.selected = null;
    S.isolate = false;
    S.mc = null;
    S.prevSeq = null;
    recompute();
  }
  var filiereMeta = () => S.data.meta.filieres.find((f) => f.id === S.filiere);
  function viewEnsemble() {
    const key = JSON.stringify([S.scenario.criteres, S.scenario.contraintes, S.scenario.params]);
    if (S.ensembleKey !== key) {
      S.ensembleSeq = /* @__PURE__ */ new Map();
      S.ensembleKey = key;
    }
    const rows = S.data.meta.filieres.map((f) => {
      const m = modelFor(f.id);
      const seq = S.ensembleSeq.get(f.id) ?? S.ensembleSeq.set(f.id, sequence(m, S.scenario)).get(f.id);
      const first = seq.ordre.slice(0, 4).map((id) => `<span title="${esc(m.nodes.get(id).label)}">${esc(short(m.nodes.get(id).label, 60))}</span>`).join(" ; ");
      const imp = [...m.nodes.values()].reduce((s, n) => s + (n.imports_usd.raw ?? 0), 0);
      return { f, seq, first, imp, n: m.nodes.size };
    }).sort((a, b) => b.imp - a.imp);
    const tot = rows.reduce((s, r) => s + r.imp, 0);
    return `<div class="panel stack"><h2>Vue d'ensemble des fili\xE8res</h2>
    <p class="muted" style="max-width:80ch">${S.data.meta.filieres.length} fili\xE8res, ${S.data.nodes.length} produits HS6, ${usd(S.data.meta.importations_filiere_usd)} d'importations par an (${pct(S.data.meta.importations_filiere_usd / S.data.meta.importations_pays_usd)} des importations alg\xE9riennes). La p\xE9trochimie et plasturgie a un graphe saisi \xE0 la main et sourc\xE9 ; les ${S.data.meta.filieres.length - 1} autres utilisent un r\xE9seau automatique (tableaux entr\xE9es-sorties BEA, commerce mondial, intitul\xE9s HS), qui retrouve ${pct(S.data.meta.validation_reseau?.rappel_critiques)} des liens critiques de la plasturgie. Ces r\xE9seaux sont un premier jet \xE0 faire valider par des experts de chaque fili\xE8re.</p>
    <div class="scroll-x"><table><thead><tr><th>Fili\xE8re</th><th>Graphe</th><th class="n">Produits</th><th class="n">Importations</th><th class="n">Projets</th><th class="n">Bloqu\xE9s</th><th>Premiers projets (sc\xE9nario ${esc(presetLabel(S.scenario.preset))})</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td><button class="linkish" data-filiere="${r.f.id}">${esc(r.f.nom)}</button></td><td><span class="tag ${r.f.source === "auto" ? "estimated" : ""}">${r.f.source === "auto" ? "automatique" : "saisi et sourc\xE9"}</span></td><td class="n">${r.n}</td><td class="n">${usd(r.imp)}</td><td class="n">${r.seq.ordre.length}</td><td class="n">${r.seq.bloques.length + r.seq.exclus.length}</td><td>${r.first}</td></tr>`).join("")}
    </tbody></table></div><p class="muted small">Importations de l'ensemble des produits de chaque fili\xE8re, intrants compris ; un m\xEAme produit peut appartenir \xE0 plusieurs fili\xE8res (total sans doublon : ${usd(tot === 0 ? 0 : S.data.meta.importations_filiere_usd)}).</p></div>`;
  }
  async function start() {
    const data = await loadData();
    S.data = data;
    S.all = new Map(data.nodes.map((n) => [n.hs6, n]));
    if (!data.meta.filieres) data.meta.filieres = [{ id: "plasturgie", nom: data.meta.filiere, source: "manuel", etapes_libelles: {} }];
    for (const n of data.nodes) {
      n.filieres ?? (n.filieres = ["plasturgie"]);
      n.etapes ?? (n.etapes = { plasturgie: n.stage });
      n.frontiere ?? (n.frontiere = { plasturgie: n.frontier });
    }
    for (const e of data.edges) {
      e.filieres ?? (e.filieres = ["plasturgie"]);
      e.source ?? (e.source = data.meta.source_liens_auto);
    }
    const sc = data.meta.sources_criteres ?? {};
    for (const n of data.nodes) for (const [id, v] of Object.entries(n.criteria)) {
      if (!("source" in v) && sc[id]) {
        v.source = sc[id][0];
        v.year = sc[id][1];
      }
    }
    S.model = modelFor("plasturgie");
    S.scenario = fromPreset(S.model, "equilibree");
    setFiliere("plasturgie");
    bind();
  }
  start().catch((err) => {
    $("#main").innerHTML = `<div class="banner">Chargement impossible : ${esc(err.message)}</div>`;
  });
})();
