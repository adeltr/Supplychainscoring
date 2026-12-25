// Interface. Toute la logique de score et de séquençage vient de engine/ :
// ce fichier ne fait qu'afficher et transmettre les réglages.
import * as E from '../engine/index.js';
import { computed } from './criteria-modules.gen.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 0) => (x == null ? 'n.d.' : x.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d }));
const usd = (x) => (x == null ? 'non disponible' : x >= 1e9 ? `${fmt(x / 1e9, 2)} Md USD` : x >= 1e6 ? `${fmt(x / 1e6, x >= 1e8 ? 0 : 1)} M USD` : x >= 1e3 ? `${fmt(x / 1e3, 0)} k USD` : `${fmt(x, 0)} USD`);
const short = (t, n = 70) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
const pct = (x) => (x == null ? 'n.d.' : `${fmt(100 * x, 0)} %`);
const clone = (o) => JSON.parse(JSON.stringify(o));

const VIEWS = { ensemble: 'Vue d\'ensemble', chaine: 'Chaîne', feuille: 'Feuille de route', comparer: 'Comparer', robustesse: 'Robustesse', donnees: 'Données et critères' };
const FAMILLES = { faisabilite: 'Faisabilité', cout: 'Coût', valeur: 'Valeur' };
const STATUTS = { couvert: 'couvert', partiel: 'partiel', manquant: 'manquant', absent: 'absent' };
const QUAL = { real: 'réel', estimated: 'estimé', demo: 'démo', missing: 'non disponible' };
const RAISON = { exclu: 'exclu', partiel: 'partiel non inclus', non_planifie: 'non planifié', hors_filiere: 'intrant importé hors filière' };
const MOTIF = { drc: 'DRC ≥ 1', partiel: 'déjà produit en partie, non inclus', juridique: 'exposition à l\'Accord d\'association UE' };

const S = { nbAff: 60, triAff: 'score', settingsOpen: window.innerWidth > 900, view: 'chaine', lens: 'score', critLens: null, selected: null, isolate: false,
  cmpA: 'equilibree', cmpB: 'souverainete', mc: null, mcStale: false,
  mcOpts: { tirages: 300, amplitude: 0.5, topN: 10, seed: 1 } };

async function loadData() {
  if (window.__DATA__) return window.__DATA__;
  try {   // version publiée : données à côté de la page
    const r = await fetch('data.json');
    if (r.ok && r.body) {   // progression visible : les données pèsent plusieurs mégaoctets
      const reader = r.body.getReader(), parts = [];
      let n = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); n += value.length;
        const m = document.getElementById('main');
        if (m) m.textContent = `Chargement des données : ${(n / 1e6).toFixed(1)} Mo reçus…`;
      }
      return JSON.parse(new TextDecoder().decode(await new Blob(parts).arrayBuffer()));
    }
  } catch { /* version de développement : fichiers séparés ci-dessous */ }
  const names = ['nodes', 'edges', 'capacities', 'criteria', 'firms', 'meta'];
  const parts = await Promise.all(names.map((n) => fetch(`../data/out/${n}.json`).then((r) => r.json())));
  return Object.fromEntries(names.map((n, i) => [n, parts[i]]));
}

function recompute() {
  S.seq = E.sequence(S.model, S.scenario);
  S.table = E.evaluate(S.model, S.scenario, E.initialAvailable(S.model));
  S.mcStale = !!S.mc;
}

function change(mutate) {
  S.prevScenario = clone(S.scenario);
  S.prevSeq = S.seq;
  mutate(S.scenario);
  S.scenario.preset = E.presetName(S.model, S.scenario);
  recompute();
  render();
}

const label = (id) => S.all.get(id)?.label ?? id;
const node = (id) => S.model.nodes.get(id);
const crit = (id) => S.model.criteria.find((c) => c.id === id);
const presetLabel = (id) => (id === 'personnalise' ? 'Personnalisé' : S.model.meta.presets[id]?.libelle ?? id);
const usesDemo = () => !!S.scenario.params.demo;
const qtag = (q) => (q === 'real' ? '' : `<span class="tag ${q}">${QUAL[q]}</span>`);
const stTag = (n) => `<span class="tag st"><span class="dot" style="background:var(--st-${n.status})"></span>${STATUTS[n.status]}</span>${n.a_verifier ? ' <span class="tag verif">à vérifier</span>' : ''}`;
const nodeBtn = (id) => `<button class="linkish" data-node="${id}" title="${esc(label(id))}">${esc(short(label(id), 90))}</button>`;

// ---------- Filtre d'affichage : le score porte sur tous les produits ----------
// Rang de chaque produit selon le tri choisi (score du jour ou importations).
function rankedIds() {
  const ids = [...S.model.nodes.keys()];
  const sc = (id) => S.seq.today.get(id).score ?? -1, im = (id) => node(id).imports_usd.raw ?? 0;
  return S.triAff === 'importations' ? ids.sort((a, b) => im(b) - im(a) || sc(b) - sc(a))
    : ids.sort((a, b) => sc(b) - sc(a) || im(b) - im(a));
}
// Produits affichés : les N premiers, plus le produit sélectionné, son amont et son aval.
function shownIds() {
  const all = rankedIds();
  const set = new Set(S.nbAff === 'tous' ? all : all.slice(0, S.nbAff));
  if (S.selected && S.model.nodes.has(S.selected)) {
    set.add(S.selected);
    for (const x of S.model.ancestors.get(S.selected)) set.add(x);
    for (const x of S.model.descendants.get(S.selected)) set.add(x);
  }
  return set;
}
function ensureLayout() {
  const key = [S.filiere, S.nbAff, S.triAff, S.selected, S.scenario && JSON.stringify(S.scenario.criteres)].join('|');
  if (S.layoutKey !== key) { S.shown = shownIds(); S.layout = layout(S.model, S.shown); S.layoutKey = key; }
}
const filtreHtml = () => {
  const n = S.model.nodes.size, opts = [30, 60, 100, 200, 'tous'].filter((v) => v === 'tous' || v < n);
  const cur = S.nbAff === 'tous' || S.nbAff >= n ? 'tous' : S.nbAff;
  return `<label class="row small">Produits affichés <select id="nbAff" class="btn">${opts.map((v) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${v === 'tous' ? `tous (${n})` : v}</option>`).join('')}</select></label>
    <label class="row small">classés par <select id="triAff" class="btn"><option value="score" ${S.triAff === 'score' ? 'selected' : ''}>score</option><option value="importations" ${S.triAff === 'importations' ? 'selected' : ''}>importations</option></select></label>
    <span class="muted small">${S.shown ? S.shown.size : n} sur ${n} affichés ; score et feuille de route portent sur tous.</span>`;
};

// ---------- Graphe : disposition calculée une fois ----------
const NW = 184, NH = 36, GY = 8, GX = 64, PADX = 8, PADY = 30;
function layout(model, only = null) {
  const cols = new Map();
  for (const n of model.nodes.values()) if (!only || only.has(n.hs6)) (cols.get(n.stage) ?? cols.set(n.stage, []).get(n.stage)).push(n.hs6);
  const pos = new Map();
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
  return { pos, stages, w: PADX * 2 + stages.length * NW + (stages.length - 1) * GX, h: PADY + maxRows * (NH + GY) + 4,
    stageLabels: stages.map((s) => model.nodes.get(cols.get(s)[0]).stage_label) };
}

const ramp = (p) => `color-mix(in oklab, var(--ramp-hi) ${Math.round(100 * Math.max(0, Math.min(1, p)))}%, var(--ramp-lo))`;

// Couleur de la pastille et texte du badge selon la lentille.
function paint(id) {
  const n = node(id), seq = S.seq;
  if (S.lens === 'statut') return { fill: `var(--st-${n.status})`, badge: STATUTS[n.status] + (n.a_verifier ? ' ?' : '') };
  if (S.lens === 'feuille') {
    const cat = E.categoryOf(seq, id);
    if (cat === 'planifie') {
      const p = seq.planned.get(id), k = seq.vagues.length;
      return { fill: ramp(k > 1 ? 1 - (p.vague - 1) / (k - 1) : 1), badge: `vague ${p.vague}` };
    }
    if (cat === 'couvert') return { fill: 'var(--st-couvert)', badge: 'couvert', hollow: true };
    return { fill: 'url(#hatch)', badge: { bloque: 'bloqué', exclu: 'exclu', hors_filiere: 'importé' }[cat] };
  }
  if (S.lens === 'robustesse') {
    const r = S.mc?.par_noeud.get(id);
    return r ? { fill: ramp(r.part_top_n), badge: pct(r.part_top_n) } : { fill: 'none', badge: '' };
  }
  if (S.lens === 'critere') {
    const cell = S.table.get(S.critLens).get(id);
    return cell.norm == null ? { fill: 'none', badge: 'n.d.' } : { fill: ramp(cell.norm / 100), badge: fmt(cell.norm) };
  }
  const sc = seq.today.get(id).score;
  return sc == null ? { fill: 'none', badge: 'n.d.' } : { fill: ramp(sc / 100), badge: fmt(sc) };
}

function graphSvg() {
  const { pos, w, h, stages, stageLabels } = S.layout;
  const sel = S.selected, up = sel ? S.model.ancestors.get(sel) : new Set(), down = sel ? S.model.descendants.get(sel) : new Set();
  const inUp = (id) => id === sel || up.has(id), inDown = (id) => id === sel || down.has(id);
  let edges = '';
  for (const [to, list] of S.model.parents) for (const e of list) {
    const a = pos.get(e.from), b = pos.get(to);
    if (!a || !b) continue;   // extrémité hors de l'affichage
    const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2, mx = (x1 + x2) / 2;
    const cls = sel && inUp(e.from) && inUp(to) ? 'up' : sel && inDown(e.from) && inDown(to) ? 'down' : sel && S.isolate ? 'dim' : '';
    edges += `<path class="edge ${e.kind === 'secondaire' ? 'sec' : ''} ${cls}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
  }
  let nodes = '';
  for (const [id, p] of pos) {
    const n = node(id), c = paint(id);
    const cls = id === sel ? 'sel' : up.has(id) ? 'up' : down.has(id) ? 'down' : sel && S.isolate ? 'dim' : '';
    const text = n.label.length > 27 ? n.label.slice(0, 26) + '…' : n.label;
    nodes += `<g class="node ${cls} ${n.frontier ? 'frontier' : ''}" data-node="${id}" tabindex="0" role="button" aria-label="${esc(n.label)}" transform="translate(${p.x},${p.y})">
      <title>${esc(n.label)} (${id}) : ${STATUTS[n.status]}, importations ${usd(n.imports_usd.raw)}</title>
      <rect class="box" width="${NW}" height="${NH}" rx="5"/>
      <rect x="5" y="5" width="10" height="${NH - 10}" rx="2" fill="${c.hollow ? 'none' : c.fill}" stroke="${c.hollow ? c.fill : 'var(--line-2)'}" stroke-width="${c.hollow ? 2 : 0.5}"/>
      <text x="21" y="15">${esc(text)}</text><text class="code" x="21" y="29">${id}</text>
      <text class="badge" x="${NW - 7}" y="29">${esc(c.badge)}</text></g>`;
  }
  const heads = stages.map((s, i) => `<text class="stage-label" x="${PADX + i * (NW + GX)}" y="14">${esc(stageLabels[i])}</text>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Graphe de la filière, de l'amont à gauche vers l'aval à droite">
    <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--panel)"/><rect width="2" height="5" fill="var(--ink-3)"/></pattern></defs>
    ${heads}${edges}${nodes}</svg>`;
}

function legend() {
  const base = `<span><span class="ln"></span>intrant critique</span><span><span class="ln sec"></span>intrant secondaire</span>`;
  const sel = S.selected ? `<span><span class="ln up"></span>ce qu'il faut avant</span><span><span class="ln down"></span>ce qu'il débloque</span>` : '';
  let l = '';
  if (S.lens === 'statut') l = Object.keys(STATUTS).map((s) => `<span><span class="dot" style="background:var(--st-${s})"></span>${s}</span>`).join('');
  else if (S.lens === 'feuille') l = `<span>vague tardive<span class="ramp"></span>première vague</span><span>hachuré : bloqué, exclu ou importé</span>`;
  else if (S.lens === 'robustesse') l = `<span>0 %<span class="ramp"></span>100 % des tirages dans le top ${S.mc?.topN ?? ''}</span>`;
  else l = `<span>0<span class="ramp"></span>100</span>`;
  return `<div class="legend">${l}${base}${sel}</div>`;
}

// ---------- Réglages ----------
function coverage(id) {
  const ids = [...S.model.nodes.values()].filter((n) => !n.frontier).map((n) => n.hs6);
  return ids.filter((x) => S.table.get(id).get(x).norm != null).length / ids.length;
}

function settingsHtml() {
  const sc = S.scenario, k = sc.contraintes, m = S.model.meta;
  const presets = Object.entries(m.presets).map(([id, p]) => `<option value="${id}" ${sc.preset === id ? 'selected' : ''}>${esc(p.libelle)}</option>`).join('');
  const fam = (f) => S.model.criteria.filter((c) => c.famille === f).map((c) => {
    const s = sc.criteres[c.id], cov = coverage(c.id);
    return `<div class="crit ${s.actif ? '' : 'off'}" title="${esc(c.definition)} Source : ${esc(c.source.nom)}. Couverture : ${pct(cov)} des nœuds.">
      <input type="checkbox" id="on-${c.id}" data-crit-on="${c.id}" ${s.actif ? 'checked' : ''} aria-label="Activer ${esc(c.libelle)}">
      <label for="w-${c.id}">${esc(c.libelle)}${cov === 0 ? ' <span class="tag missing">sans donnée</span>' : ''}</label>
      <input type="range" id="w-${c.id}" min="1" max="5" step="1" value="${s.poids}" data-crit-w="${c.id}" ${s.actif ? '' : 'disabled'}>
      <span class="w num" id="wv-${c.id}">${s.poids}</span></div>`;
  }).join('');
  const sel = (id, opts, cur) => `<select id="k-${id}" data-k="${id}">${opts.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<details class="panel settings" id="settings-box" ${S.settingsOpen ? 'open' : ''}><summary>Réglages</summary>
    <fieldset><legend>Scénario : ${esc(presetLabel(sc.preset))}</legend>
      <select class="big" id="preset" aria-label="Préréglage">${sc.preset === 'personnalise' ? '<option selected disabled>Personnalisé</option>' : ''}${presets}</select>
      <div class="row"><button class="btn" id="undo" ${S.prevScenario ? '' : 'disabled'}>Annuler le dernier changement</button></div>
    </fieldset>
    ${Object.entries(FAMILLES).map(([f, t]) => `<fieldset><legend>${t} (poids 1 à 5)</legend>${fam(f)}</fieldset>`).join('')}
    <fieldset><legend>Contraintes</legend>
      <div class="field"><label for="k-taux_change">Taux de change du DRC</label>${sel('taux_change', [['officiel', 'officiel'], ['parallele', 'parallèle']], k.taux_change)}</div>
      <div class="field"><label for="k-seuil_intrants">Intrants critiques exigés</label>${sel('seuil_intrants', [[0, '0 %'], [50, '50 %'], [100, '100 %']], k.seuil_intrants)}</div>
      <div class="field"><label for="k-intrants_hors_filiere">Intrants hors filière</label>${sel('intrants_hors_filiere', [['importes', 'restent importés'], ['bloquent', 'bloquent']], k.intrants_hors_filiere)}</div>
      <div class="field"><label for="k-projets_par_vague">Projets par vague</label><input type="number" id="k-projets_par_vague" data-k="projets_par_vague" min="1" max="20" value="${k.projets_par_vague}"></div>
      <label class="field"><span>Exclure les maillons de DRC ≥ 1</span><input type="checkbox" id="k-exclure_drc_sup_1" data-kb="exclure_drc_sup_1" ${k.exclure_drc_sup_1 ? 'checked' : ''}></label>
      <label class="field"><span>Inclure les maillons déjà produits en partie</span><input type="checkbox" id="k-inclure_partiels" data-kb="inclure_partiels" ${k.inclure_partiels ? 'checked' : ''}></label>
      <label class="field"><span>Écarter les maillons exposés à l'Accord UE</span><input type="checkbox" id="k-filtre_juridique" data-kb="filtre_juridique" ${k.filtre_juridique ? 'checked' : ''}></label>
    </fieldset>
    <fieldset><legend>Paramètres</legend>
      <div class="field"><span>Taux officiel (DZD/USD)</span><span class="num">${fmt(m.taux_change.officiel.valeur, 2)} <span class="muted small">(${m.taux_change.officiel.annee ?? 'n.d.'})</span></span></div>
      <div class="field"><label for="p-taux_parallele">Taux parallèle (DZD/USD)</label><input type="number" id="p-taux_parallele" data-p="taux_parallele" min="1" step="1" placeholder="à saisir" value="${sc.params.taux_parallele ?? ''}"></div>
      <div class="field"><label for="p-taux_protection_pct">Protection simulée (%)</label><input type="number" id="p-taux_protection_pct" data-p="taux_protection_pct" min="0" max="200" value="${sc.params.taux_protection_pct ?? m.parametres.taux_protection_pct}"></div>
    </fieldset></details>`;
}

// ---------- Fiche du nœud ----------
function sheetHtml(id) {
  const n = node(id), seq = S.seq, cat = E.categoryOf(seq, id), p = seq.planned.get(id);
  const today = seq.today.get(id), launch = p?.detail ?? today, ev = n.status_evidence;
  const dispo = new Set(seq.disponibles_au_depart);
  const drc = S.table.get('c_drc')?.get(id);
  const situation = { planifie: p ? `Planifié en vague ${p.vague}, rang ${p.rang}` : '', couvert: 'Déjà couvert : disponible pour l\'aval', bloque: 'Bloqué', exclu: 'Exclu par une contrainte', hors_filiere: 'Intrant importé, hors filière' }[cat];

  const contribs = [...launch.contributions].sort((a, b) => (b.points ?? -1) - (a.points ?? -1)).map((c) => `
    <span title="${esc(crit(c.id).definition)}${c.detail?.growthlab_hs4 != null ? ` Growth Lab, niveau HS4 : ${fmt(c.detail.growthlab_hs4, 2)}.` : ''}">${esc(crit(c.id).libelle)} <span class="muted">×${fmt(c.poids, c.poids % 1 ? 1 : 0)}</span></span>
    <span class="bar"><i style="width:${c.norm ?? 0}%"></i></span>
    <span class="num">${c.norm == null ? '<span class="tag missing">non disponible</span>' : `${fmt(c.norm)} <span class="muted">→ ${fmt(c.points, 1)} pt</span> ${qtag(c.quality)}`}</span>`).join('');

  const inputs = S.model.parents.get(id).map((e) => {
    const i = node(e.from), ic = E.categoryOf(seq, e.from), ip = seq.planned.get(e.from);
    const etat = ic === 'planifie' ? `lancé en vague ${ip.vague}` : ic === 'couvert' ? 'disponible' : ic === 'hors_filiere' ? 'importé (hors filière)' : ic === 'exclu' ? `exclu (${MOTIF[seq.roles.get(e.from).motif]})` : 'bloqué';
    const coef = e.coef_t_par_t != null ? ` <span class="muted small num" title="${esc(e.coef_source ?? '')}">${fmt(e.coef_t_par_t, 2)} t par t</span>` : '';
    return `<li>${nodeBtn(e.from)} <span class="tag">${e.kind}</span>${coef} ${stTag(i)} <span class="muted">${etat}</span></li>`;
  }).join('') || '<li class="muted">Aucun intrant dans la filière (matière première).</li>';

  const caps = S.model.caps.get(id).map((c) => `<li>${esc(c.label)} <span class="tag ${c.state === 'inconnue' ? 'verif' : ''}">${c.type} : ${c.state}</span> <span class="muted small">${esc(c.note ?? '')} ${c.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(' ')}</span></li>`).join('') || '<li class="muted">Aucune capacité recensée.</li>';

  // Gain de score donné à l'aval si ce nœud devient disponible aujourd'hui.
  let gains = '';
  if (!dispo.has(id) && S.model.descendants.get(id).size) {
    const after = E.scoreAll(S.model, S.scenario, new Set([...dispo, id]));
    gains = [...S.model.descendants.get(id)].map((d) => ({ d, g: (after.get(d).score ?? 0) - (seq.today.get(d).score ?? 0) }))
      .filter((x) => Math.abs(x.g) > 0.05).sort((a, b) => b.g - a.g)
      .map((x) => `<li>${nodeBtn(x.d)} <span class="num mv ${x.g > 0 ? 'up' : 'down'}">${x.g > 0 ? '+' : ''}${fmt(x.g, 1)} pt</span></li>`).join('');
  }
  const aval = [...S.model.children.get(id)].map((e) => `${nodeBtn(e.to)} <span class="tag">${e.kind}</span>`).join(' · ');

  const instr = E.instrumentsFor(S.model, seq, id).map((i) => `<li><strong>${esc(i.libelle)}</strong> <span class="muted">${esc(i.raison)}</span>${i.impact_aval?.utilisateurs?.length ? ` <span class="muted">Utilisateurs en aval : ${i.impact_aval.utilisateurs.map((u) => esc(u.label)).join(', ')}. Répartition par utilisateur : non disponible sans données de douane par entreprise.</span>` : ''}</li>`).join('');

  const blk = seq.bloques.find((b) => b.hs6 === id), exc = seq.exclus.find((x) => x.hs6 === id);
  const why = blk ? `<section><h3>Pourquoi ce maillon est bloqué</h3><ul class="plain">${blk.bloque_par.map((b) => `<li>${nodeBtn(b.hs6)} <span class="tag">${RAISON[b.raison]}${b.motif ? ' : ' + MOTIF[b.motif] : ''}</span></li>`).join('')}</ul>
      ${blk.cause_premiere ? `<p class="muted">Cause première : ${esc(label(blk.cause_premiere.hs6))} (${RAISON[blk.cause_premiere.raison]}).</p>` : ''}
      <p class="muted">Pour le débloquer : abaisser le seuil d'intrants critiques exigés (${pct(blk.part_disponible)} disponibles), ou lever la contrainte qui écarte l'intrant.</p></section>`
    : exc ? `<section><h3>Pourquoi ce maillon est exclu</h3><p>${MOTIF[exc.motif]}${exc.drc != null ? ` (DRC ${fmt(exc.drc, 2)})` : ''}${exc.part_ue != null ? ` (${pct(exc.part_ue)} des importations viennent de l'UE)` : ''}.</p></section>` : '';

  const firms = S.model.firms.filter((f) => f.proximity[id]).sort((a, b) => b.proximity[id].score - a.proximity[id].score)
    .map((f, i) => `<li><details class="why"><summary>Rang ${i + 1} · ${esc(f.name)} <span class="tag">${esc(f.statut)}</span> <span class="num muted">proximité ${f.proximity[id].score}/100</span></summary>
      <p class="muted">Éligible parce que : ${f.proximity[id].reasons.map(esc).join(' ; ')}.</p>
      <p class="muted">À vérifier : capacité financière non disponible${f.note ? ' ; ' + esc(f.note) : ''}. Sources : ${f.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(' ')}</p></details></li>`).join('');

  return `<div class="panel sheet stack" id="sheet">
    <h2>${esc(n.label)} <span class="tag">${id}</span> ${stTag(n)} ${n.frontier ? '<span class="tag">hors filière</span>' : ''}</h2>
    <p class="muted">${esc(n.stage_label)} · ${esc(situation)}${n.note ? ' · ' + esc(n.note) : ''}</p>
    <dl class="kv">
      <div><dt>Score aujourd'hui</dt><dd class="num">${fmt(today.score)}<small> /100</small></dd></div>
      <div><dt>Score au lancement</dt><dd class="num">${p ? fmt(p.score_lancement) : 'n.d.'}<small>${p ? ` vague ${p.vague}` : ''}</small></dd></div>
      <div><dt>Importations par an</dt><dd class="num">${usd(n.imports_usd.raw)}</dd></div>
      <div><dt>Données renseignées</dt><dd class="num">${pct(launch.couverture)}<small> du poids</small></dd></div>
      <div><dt>DRC officiel / parallèle</dt><dd class="num">${fmt(drc?.detail?.officiel ?? null, 2)} / ${fmt(drc?.detail?.parallele ?? null, 2)} ${drc?.quality === 'demo' ? qtag('demo') : ''}</dd></div>
      <div><dt>Droit appliqué</dt><dd class="num">${n.tarif?.raw == null ? 'n.d.' : fmt(n.tarif.raw) + ' %'}<small> ${n.tarif?.year ?? ''}</small></dd></div>
      <div><dt>Protection effective</dt><dd class="num">${n.protection_effective_pct == null ? 'n.d.' : fmt(n.protection_effective_pct) + ' %'}</dd></div>
      <div><dt>Prix mondial</dt><dd class="num">${n.prix_unitaire_usd_t == null ? 'n.d.' : fmt(n.prix_unitaire_usd_t) + '<small> USD/t</small>'}</dd></div>
      <div><dt>Croissance des importations</dt><dd class="num">${n.series?.croissance_imports == null ? 'n.d.' : (n.series.croissance_imports > 0 ? '+' : '') + fmt(100 * n.series.croissance_imports, 1) + '<small> %/an</small>'}</dd></div>
    </dl>
    ${sparkline(n)}
    ${economics(n, drc)}
    ${p && Math.abs(p.score_lancement - p.score_aujourdhui) > 0.5 ? `<p class="muted">Le score passe de ${fmt(p.score_aujourdhui)} à ${fmt(p.score_lancement)} parce que des intrants critiques auront été lancés avant la vague ${p.vague}.</p>` : ''}
    <section><h3>Statut : la preuve</h3><p>${esc(ev.regle)}. RCA ${fmt(ev.rca, 2)}${ev.rca_hors_27 != null ? ` (hors hydrocarbures : ${fmt(ev.rca_hors_27, 2)})` : ''} ; ${esc(S.model.meta.pays_reference)} : ${fmt(ev.rca_reference, 2)}. Exportations ${usd(ev.exports_usd)}.</p>
      ${ev.note ? `<p class="muted">${esc(ev.note)} ${ev.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(' ')}</p>` : ''}
      ${n.fournisseurs.length ? `<p class="muted">Fournisseurs : ${n.fournisseurs.map((f) => `${esc(f.pays)} ${pct(f.part)}`).join(', ')}. Part de l'UE : ${pct(n.juridique.part_ue.raw)}.</p>` : ''}</section>
    ${probaHtml(launch, p)}
    ${why}
    <section><h3>Contribution de chaque critère ${p ? '(au lancement)' : ''}</h3><div class="bars">${contribs}</div></section>
    <section><h3>Ce qu'il faut avant : intrants</h3><ul class="plain">${inputs}</ul></section>
    <section><h3>Ce qui le rend possible : capacités</h3><ul class="plain">${caps}</ul></section>
    <section><h3>Ce qu'il débloque</h3><p>${aval || '<span class="muted">Produit fini : aucun maillon en aval dans la filière.</span>'}</p>
      ${gains ? `<p class="muted">Gain de score donné à l'aval s'il devient disponible :</p><ul class="plain">${gains}</ul>` : ''}</section>
    ${instr ? `<section><h3>Instruments</h3><ul class="plain">${instr}</ul></section>` : ''}
    <section><h3>Entreprises éligibles (liste indicative, non une désignation)</h3>
      ${firms ? `<ul class="plain">${firms}</ul>` : '<p class="muted">Aucune entreprise proche recensée dans les sources publiques. Cela oriente vers un partenariat ou un investissement nouveau.</p>'}</section>
  </div>`;
}

// Importations annuelles : barres à l'échelle, axe en millions de dollars.
function sparkline(n) {
  const sr = n.series?.imports ?? {}, years = Object.keys(sr).map(Number).sort((a, b) => a - b);
  if (!years.length) return '';
  const vals = years.map((y) => sr[y] ?? 0), max = Math.max(...vals);
  if (!max) return '<p class="muted small">Aucune importation enregistrée de ' + years[0] + ' à ' + years.at(-1) + '.</p>';
  const W = 520, H = 110, L = 44, B = 18, bw = (W - L) / years.length;
  const y = (v) => H - B - (H - B - 8) * v / max;
  const bars = years.map((yr, i) => `<rect x="${L + i * bw + 2}" y="${y(vals[i])}" width="${bw - 4}" height="${H - B - y(vals[i])}" rx="2" fill="var(--st-couvert)"><title>${yr} : ${usd(vals[i])}</title></rect>`).join('');
  const lab = years.map((yr, i) => (i % 2 === 0 || i === years.length - 1) ? `<text x="${L + i * bw + bw / 2}" y="${H - 4}" text-anchor="middle">${yr}</text>` : '').join('');
  return `<section><h3>Importations annuelles ${years[0]}-${years.at(-1)}</h3><div class="scroll-x"><svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Importations annuelles">
    <line x1="${L}" x2="${W}" y1="${y(max)}" y2="${y(max)}" class="grid"/><line x1="${L}" x2="${W}" y1="${H - B}" y2="${H - B}" class="grid"/>
    <text x="${L - 6}" y="${y(max) + 4}" text-anchor="end">${usd(max).replace(' USD', '')}</text><text x="${L - 6}" y="${H - B + 4}" text-anchor="end">0</text>
    ${bars}${lab}</svg></div><p class="muted small">BACI, données miroir, dollars courants.</p></section>`;
}

// Probabilité de réussite (modèle calibré sur 149 pays) et gain espéré en aval.
function probaHtml(det, planned) {
  const c = det.contributions.find((x) => x.id === 'f_probabilite');
  const g = det.contributions.find((x) => x.id === 'v_gain_aval');
  const d = c?.detail;
  if (!d) return '';
  const b = S.data.meta.bayes ?? {};
  const pc = (x) => (x == null ? 'n.d.' : `${fmt(100 * x, 1)} %`);
  const rel = d.taux_de_base ? ` soit ${fmt(d.probabilite / d.taux_de_base, 1)} fois le taux moyen (${pc(d.taux_de_base)})` : '';
  const aval = (g?.detail?.aval ?? []).filter((x) => x.gain_usd > 0).slice(0, 3)
    .map((x) => `${esc(short(label(x.hs6), 50))} : +${fmt(100 * x.hausse_probabilite, 1)} point${x.hausse_probabilite >= 0.02 ? 's' : ''}`).join(' ; ');
  return `<section><h3>Probabilité de réussite ${planned ? '(au lancement)' : ''}</h3>
    <p><strong>${pc(d.probabilite)}</strong> de parvenir à exporter ce produit avec avantage comparatif d'ici dix ans${rel}. ${qtag('estimated')}</p>
    <p class="muted">Sans aucun intrant critique local : ${pc(d.a_priori)} ; avec tous (${d.intrants_disponibles} sur ${d.intrants} disponibles aujourd'hui) : ${pc(d.si_tous_intrants)}.
      ${d.percentile_produits_locaux != null ? `Plus probable que ${pct(d.percentile_produits_locaux)} des produits que l'Algérie fabrique déjà.` : ''}</p>
    ${aval ? `<p class="muted">Ce qu'il rend plus probable en aval : ${aval}. Gain espéré : ${usd(g.raw)} d'importations par an.</p>` : ''}
    <p class="muted small">Modèle estimé sur ${fmt(b.pays)} pays et ${fmt(b.observations)} cas (2012 → 2022-2024) ; pouvoir prédictif AUC ${fmt(b.auc_validation, 2)} sur des pays mis de côté.</p></section>`;
}

// Économie du maillon : valeur ajoutée aux prix mondiaux, DRC et ses composantes, branche de référence.
function economics(n, drc) {
  const va = n.valeur_ajoutee, d = n.drc_inputs, m = S.model.meta;
  if (!va && !d) return '';
  const ins = (va?.intrants ?? []).map((x) => `${esc(label(x.hs6))} : ${fmt(x.coef_t_par_t, 2)} t à ${fmt(x.prix_usd_t)} USD/t, soit ${pct(x.part_valeur)} de la valeur`).join(' ; ');
  const taux = m.taux_change?.officiel?.valeur;
  const comp = d?.travail_dzd_par_usd != null && taux
    ? `Pour 1 USD produit : travail ${fmt(d.travail_dzd_par_usd, 2)} DZD (${fmt(100 * d.travail_dzd_par_usd / taux, 1)} cents au taux officiel), charge du capital ${fmt(100 * d.capital_usd_par_usd, 1)} cents, valeur ajoutée aux prix mondiaux ${fmt(100 * d.va_part, 1)} cents.` : '';
  return `<section><h3>Économie du maillon</h3>
    <p>${va?.part == null ? 'Valeur ajoutée aux prix mondiaux : non disponible.' : va.part <= 0 ? `<strong>Valeur ajoutée négative aux prix mondiaux (${pct(va.part)}) :</strong> les intrants valent plus que le produit.` : `Valeur ajoutée aux prix mondiaux : ${pct(va.part)} de la valeur du produit (${esc(va.methode)}).`}${ins ? ' ' + ins + '.' : ''}</p>
    ${comp ? `<p class="muted">${comp} DRC ${fmt(drc?.detail?.officiel ?? null, 2)} au taux officiel${drc?.detail?.parallele != null ? `, ${fmt(drc.detail.parallele, 2)} au taux parallèle` : ''}. ${qtag('estimated')}</p>` : ''}
    ${n.nace ? `<p class="muted small">Branche de référence : ${esc(n.nace.code)}, ${esc(n.nace.libelle)} (Eurostat, UE à 27). Salaire : ONS 2022. Structure de coût européenne : un ordre de grandeur, pas une mesure algérienne.</p>` : ''}</section>`;
}

// ---------- Vues ----------
function viewChaine() {
  ensureLayout();
  const lens = [['score', 'Score'], ['feuille', 'Feuille de route'], ['statut', 'Statut actuel'], ['critere', 'Un critère'], ...(S.mc ? [['robustesse', 'Robustesse']] : [])];
  const cs = S.model.criteria.map((c) => `<option value="${c.id}" ${S.critLens === c.id ? 'selected' : ''}>${esc(c.libelle)}</option>`).join('');
  return `<div class="panel stack">
    <div class="row"><div class="seg" role="group" aria-label="Lentille">${lens.map(([v, t]) => `<button data-lens="${v}" aria-pressed="${S.lens === v}">${t}</button>`).join('')}</div>
      ${S.lens === 'critere' ? `<select id="critLens" class="btn" aria-label="Critère affiché">${cs}</select>` : ''}
      ${S.selected ? `<label class="row"><input type="checkbox" id="isolate" ${S.isolate ? 'checked' : ''}> Isoler ce chemin</label><button class="btn" id="unselect">Désélectionner</button>` : '<span class="muted small">Cliquez un produit pour voir ce qu\'il faut avant et ce qu\'il débloque.</span>'}</div>
    <div class="row">${filtreHtml()}</div>
    ${legend()}<div class="graph scroll-x">${graphSvg()}</div></div>
    ${S.selected ? sheetHtml(S.selected) : ''}`;
}

function viewFeuille() {
  const seq = S.seq, d = S.prevSeq ? new Map(E.diff(S.prevSeq, seq).map((x) => [x.hs6, x])) : new Map();
  const move = (id) => {
    const x = d.get(id);
    if (!x || x.mouvement === 'stable') return '';
    if (x.mouvement === 'entre') return '<span class="mv up">entre</span>';
    const w = x.vague_avant !== x.vague_apres ? ` (vague ${x.vague_avant} → ${x.vague_apres})` : '';
    return `<span class="mv ${x.ecart > 0 ? 'up' : 'down'}">${x.ecart > 0 ? '▲' : '▼'} ${Math.abs(x.ecart)}${w}</span>`;
  };
  let cum = 0;
  const lim = S.nbAff === 'tous' ? Infinity : S.nbAff;
  const cache = seq.ordre.length > lim ? `<p class="muted small">${seq.ordre.length - lim} projets suivants non affichés (filtre « produits affichés »). La CSV copiée contient toute la feuille de route.</p>` : '';
  const waves = seq.vagues.map((v, i) => {
    cum += seq.imports_vises_par_vague[i];
    v = v.filter((p) => p.rang <= lim);
    if (!v.length) return '';
    return `<div class="wave"><header><h3>Vague ${i + 1}</h3><p class="small muted num">${v.length} projet${v.length > 1 ? 's' : ''} · ${usd(seq.imports_vises_par_vague[i])} visés · cumul ${usd(cum)}</p></header>
      ${v.map((p) => `<button class="card" data-node="${p.hs6}"><span class="t">${p.rang}. ${esc(label(p.hs6))}</span>
        <span class="m"><span class="num">score ${fmt(p.score_lancement)}</span><span class="num">${usd(node(p.hs6).imports_usd.raw)}</span>${move(p.hs6)}</span>
        <span class="m">${p.intrants_importes_au_lancement.length ? `<span class="tag">intrants à importer : ${p.intrants_importes_au_lancement.length}</span>` : ''}${p.detail.qualite.demo ? qtag('demo') : ''}${p.drc_inconnu ? '<span class="tag missing">DRC inconnu</span>' : ''}${node(p.hs6).a_verifier ? '<span class="tag verif">statut à vérifier</span>' : ''}</span></button>`).join('')}</div>`;
  }).join('');
  const blocked = seq.bloques.length ? `<div class="wave blocked"><header><h3>Bloqués</h3><p class="small muted">${seq.bloques.length} maillon${seq.bloques.length > 1 ? 's' : ''}</p></header>
    ${seq.bloques.slice(0, lim).map((b) => `<button class="card" data-node="${b.hs6}"><span class="t">${esc(label(b.hs6))}</span>${b.bloque_par.map((x) => `<span class="m">par ${esc(label(x.hs6))} <span class="tag">${RAISON[x.raison]}</span></span>`).join('')}</button>`).join('')}</div>` : '';
  const excl = seq.exclus.length ? `<div class="wave blocked"><header><h3>Exclus</h3><p class="small muted">${seq.exclus.length} maillon${seq.exclus.length > 1 ? 's' : ''}</p></header>
    ${seq.exclus.slice(0, lim).map((x) => `<button class="card" data-node="${x.hs6}"><span class="t">${esc(label(x.hs6))}</span><span class="m">${MOTIF[x.motif]}${x.drc != null ? ` (${fmt(x.drc, 2)})` : ''}</span></button>`).join('')}</div>` : '';
  const sortis = [...d.values()].filter((x) => x.mouvement === 'sort');
  const pol = E.importPolicy(S.model, seq);
  const polRows = pol.sort((a, b) => (a.avis < b.avis ? -1 : a.avis > b.avis ? 1 : (node(b.hs6).imports_usd.raw ?? 0) - (node(a.hs6).imports_usd.raw ?? 0)))
    .map((x) => `<tr><td>${nodeBtn(x.hs6)}</td><td><span class="tag">${x.avis === 'faciliter' ? 'faciliter' : 'laisser entrer'}</span></td><td class="n">${usd(node(x.hs6).imports_usd.raw)}</td><td class="n">${node(x.hs6).tarif.raw == null ? 'n.d.' : fmt(node(x.hs6).tarif.raw) + ' %'}</td><td>${esc(x.raison)}${x.pour.length ? ' Pour : ' + x.pour.map((y) => esc(label(y))).join(', ') + '.' : ''}</td></tr>`).join('');
  return `<div class="panel stack"><div class="row"><h2>Feuille de route</h2><span class="muted">${seq.ordre.length} projets en ${seq.vagues.length} vagues · scénario ${esc(presetLabel(S.scenario.preset))}</span>
      <button class="btn" id="copy-csv">Copier la feuille de route (CSV)</button><button class="btn" id="copy-json">Copier le scénario (JSON)</button></div>
    ${S.prevSeq ? `<p class="muted small">Les flèches montrent la variation de rang depuis le dernier changement de réglage.${sortis.length ? ' Sortis de la feuille de route : ' + sortis.map((x) => esc(label(x.hs6))).join(', ') + '.' : ''}</p>` : ''}
    <textarea id="copy-out" hidden rows="6" style="width:100%" aria-label="Texte à copier"></textarea>
    <div class="row">${filtreHtml()}</div>${cache}
    <div class="scroll-x"><div class="waves">${waves}${blocked}${excl}</div></div></div>
    <div class="panel stack"><h2>Que faire des importations</h2><p class="muted">Produits sans production locale planifiée, ou intrants nécessaires à un maillon lancé avant eux. Aucune restriction n'est proposée ici.</p>
    <div class="scroll-x"><table><thead><tr><th>Produit</th><th>Avis</th><th class="n">Importations</th><th class="n">Droit actuel</th><th>Raison</th></tr></thead><tbody>${polRows}</tbody></table></div></div>
    ${S.selected ? sheetHtml(S.selected) : ''}`;
}

const scenarioOf = (id) => (id === 'courant' ? S.scenario : { ...E.fromPreset(S.model, id), params: S.scenario.params });

function viewComparer() {
  const opts = (cur) => [['courant', `Scénario courant (${presetLabel(S.scenario.preset)})`], ...Object.entries(S.model.meta.presets).map(([id, p]) => [id, p.libelle])]
    .map(([v, t]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const sa = scenarioOf(S.cmpA), sb = scenarioOf(S.cmpB);
  const a = E.sequence(S.model, sa), b = E.sequence(S.model, sb), c = E.compare(a, b, 10);
  const rows = Math.max(a.ordre.length, b.ordre.length), RH = 21, W = 760, LX = 250, RX = W - 250, top = 30;
  const y = (r) => top + (r - 1) * RH + 6;
  const short = (id) => { const l = label(id); return l.length > 30 ? l.slice(0, 29) + '…' : l; };
  let svg = `<text class="h" x="${LX}" y="14" text-anchor="end">A</text><text class="h" x="${RX}" y="14">B</text>`;
  a.ordre.forEach((id, i) => { svg += `<text x="${LX - 8}" y="${y(i + 1) + 4}" text-anchor="end">${esc(short(id))} · ${i + 1}</text>`; });
  b.ordre.forEach((id, i) => { svg += `<text x="${RX + 8}" y="${y(i + 1) + 4}">${i + 1} · ${esc(short(id))}</text>`; });
  for (const l of c.lignes) if (l.ecart != null) {
    const big = Math.abs(l.ecart) >= 3;
    svg += `<line class="${l.ecart > 0 ? 'up' : l.ecart < 0 ? 'down' : 'flat'}" x1="${LX}" y1="${y(l.rang_avant)}" x2="${RX}" y2="${y(l.rang_apres)}" opacity="${big || l.ecart === 0 ? 0.9 : 0.35}" stroke-width="${big ? 2.2 : 1.2}"><title>${esc(label(l.hs6))} : rang ${l.rang_avant} → ${l.rang_apres}</title></line>`;
  }
  const names = (xs) => xs.map((x) => `${esc(label(x.hs6 ?? x))}${x.ecart ? ` (${x.ecart > 0 ? '+' : ''}${x.ecart})` : ''}`).join(', ') || 'aucun';
  const sd = E.settingsDiff(sa, sb).map((x) => `<tr><td>${esc(x.type === 'critere' ? crit(x.id).libelle : x.id.replaceAll('_', ' '))}</td><td>${x.type === 'critere' ? (x.a.actif ? 'poids ' + x.a.poids : 'inactif') : esc(x.a)}</td><td>${x.type === 'critere' ? (x.b.actif ? 'poids ' + x.b.poids : 'inactif') : esc(x.b)}</td></tr>`).join('');
  const sumW = (s) => s.imports_vises_par_vague.slice(0, 3).reduce((x, v) => x + v, 0);
  return `<div class="panel stack"><h2>Comparer deux scénarios</h2>
    <div class="row"><label>A <select id="cmpA" class="btn">${opts(S.cmpA)}</select></label><label>B <select id="cmpB" class="btn">${opts(S.cmpB)}</select></label></div>
    <dl class="kv"><div><dt>Corrélation de rang</dt><dd class="num">${fmt(c.spearman, 2)}</dd></div>
      <div><dt>Communs au top 10</dt><dd class="num">${c.communs_top_n}<small> sur 10</small></dd></div>
      <div><dt>Importations visées, 3 premières vagues</dt><dd class="num">${usd(sumW(a))}<small> A</small> · ${usd(sumW(b))}<small> B</small></dd></div></dl>
    <p><strong>Montent le plus de A à B :</strong> ${names(c.plus_grandes_montees)}. <strong>Descendent le plus :</strong> ${names(c.plus_grandes_descentes)}.</p>
    <p class="muted">Seulement dans A : ${names(c.seulement_a)}. Seulement dans B : ${names(c.seulement_b)}.</p>
    <div class="legend"><span><span class="ln up" style="border-color:var(--accent)"></span>monte de A à B</span><span><span class="ln" style="border-color:var(--bad)"></span>descend</span><span>trait épais : 3 rangs ou plus</span></div>
    <div class="scroll-x"><svg class="slope" viewBox="0 0 ${W} ${top + rows * RH + 6}" width="${W}" height="${top + rows * RH + 6}" role="img" aria-label="Rangs des deux scénarios côte à côte">${svg}</svg></div>
    <h3>Réglages qui diffèrent</h3>
    <div class="scroll-x"><table><thead><tr><th>Réglage</th><th>A</th><th>B</th></tr></thead><tbody>${sd || '<tr><td colspan="3" class="muted">Les deux scénarios sont identiques.</td></tr>'}</tbody></table></div></div>`;
}

function viewRobustesse() {
  const o = S.mcOpts, r = S.mc;
  const order = S.seq.ordre;
  const ids = r ? [...new Set([...order, ...r.par_noeud.keys()])] : [];
  const group = (x) => (x >= 0.8 ? 'solide' : x >= 0.4 ? 'sensible aux poids' : 'rarement dans le top');
  const rows = ids.map((id) => {
    const x = r.par_noeud.get(id) ?? { part_top_n: 0, part_vague_1: 0, rang_p5: null, rang_p95: null, vague_mediane: null };
    const rang = order.indexOf(id) + 1, fragile = rang && rang <= r.topN && x.part_top_n < 0.8;
    return `<span class="num muted">${rang || ''}</span>${nodeBtn(id)}<span class="bar" title="${pct(x.part_top_n)} des tirages"><i style="width:${100 * x.part_top_n}%"></i></span><span class="num">${pct(x.part_top_n)}</span>
      <span class="muted small">${group(x.part_top_n)}${fragile ? ' <span class="tag verif">bien classé mais fragile</span>' : ''} · rang ${x.rang_p5 ?? 'n.d.'} à ${x.rang_p95 ?? 'n.d.'} · vague médiane ${x.vague_mediane ?? 'n.d.'} · vague 1 : ${pct(x.part_vague_1)}</span>`;
  }).join('');
  const sens = r ? E.sensitivity(S.model, S.scenario, o.topN).filter((s) => s.sortants.length)
    .map((s) => `<tr><td>${esc(crit(s.id).libelle)}</td><td>${s.sortants.map((x) => esc(label(x))).join(', ')}</td><td>${s.entrants.map((x) => esc(label(x))).join(', ')}</td></tr>`).join('') : '';
  const num = (k, lab, min, max, step) => `<label class="field" style="gap:6px">${lab} <input type="number" id="mc-${k}" data-mc="${k}" min="${min}" max="${max}" step="${step}" value="${o[k]}" style="width:80px"></label>`;
  return `<div class="panel stack"><h2>Robustesse du classement</h2>
    <p class="muted" style="max-width:75ch">Les poids sont tirés au hasard autour du scénario courant, et la feuille de route est refaite à chaque tirage. La barre donne la part des tirages où le produit reste parmi les ${o.topN} premiers.</p>
    <div class="row">${num('tirages', 'Tirages', 50, 2000, 50)}${num('amplitude', 'Amplitude', 0, 2, 0.1)}${num('topN', 'Top', 1, 40, 1)}${num('seed', 'Graine', 1, 99999, 1)}
      <button class="btn primary" id="mc-run">Lancer</button><span id="mc-prog" class="muted small"></span></div>
    <p class="banner" style="margin:0">La robustesse porte sur les poids, pas sur la qualité des données. DRC, intensité en capital et emplois sont des estimations fondées sur la structure des branches européennes.</p>
    ${r ? `${S.mcStale ? '<p class="muted">Les réglages ont changé depuis ce calcul : relancez-le.</p>' : ''}
      <p class="muted small">${r.tirages} tirages, amplitude ${fmt(r.amplitude, 1)}, graine ${r.seed}. Seuils : solide à partir de 80 %, sensible de 40 à 80 %.</p>
      <div class="rob">${rows}</div>
      <h3>Retirer un critère : qui sort du top ${o.topN}</h3>
      <div class="scroll-x"><table><thead><tr><th>Critère retiré</th><th>Sortent</th><th>Entrent</th></tr></thead><tbody>${sens || '<tr><td colspan="3" class="muted">Aucun critère ne change le top à lui seul.</td></tr>'}</tbody></table></div>`
    : '<p class="muted">Aucun calcul lancé.</p>'}</div>${S.selected ? sheetHtml(S.selected) : ''}`;
}

function viewDonnees() {
  const m = S.model.meta, nodes = [...S.model.nodes.values()];
  const st = nodes.map((n) => `<tr><td>${nodeBtn(n.hs6)}</td><td class="n">${n.hs6}</td><td>${esc(n.stage_label)}</td><td>${stTag(n)}</td><td class="n">${fmt(n.status_evidence.rca, 2)}</td><td class="n">${n.status_evidence.rca_hors_27 == null ? '' : fmt(n.status_evidence.rca_hors_27, 2)}</td><td class="n">${usd(n.imports_usd.raw)}</td><td class="n">${usd(n.status_evidence.exports_usd)}</td><td class="n">${n.series?.croissance_imports == null ? '' : fmt(100 * n.series.croissance_imports, 1) + ' %'}</td><td class="n">${n.valeur_ajoutee?.part == null ? '' : pct(n.valeur_ajoutee.part)}</td><td class="n">${n.protection_effective_pct == null ? '' : fmt(n.protection_effective_pct) + ' %'}</td><td>${esc(n.status_evidence.regle)} ${n.status_evidence.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(' ')}</td></tr>`).join('');
  const fiches = S.model.criteria.map((c) => `<div class="fiche"><h3>${esc(c.libelle)} <span class="tag">${FAMILLES[c.famille]}</span> <span class="tag">${c.type === 'calcule' ? 'calculé' : 'donnée'}</span> <span class="tag">couverture ${pct(coverage(c.id))}</span></h3>
    <p>${esc(c.definition)}</p><p class="muted"><strong>Formule.</strong> ${esc(c.formule)}</p>
    <p class="muted"><strong>Source.</strong> ${c.source.url ? `<a href="${esc(c.source.url)}" target="_blank" rel="noopener">${esc(c.source.nom)}</a>` : esc(c.source.nom)}${c.source.millesime ? ', ' + esc(c.source.millesime) : ''}. <strong>Normalisation.</strong> ${esc(c.normalisation.methode)}, ${c.sens === 'plus_haut_plus_favorable' ? 'plus haut = plus favorable' : 'plus bas = plus favorable'}. <strong>Poids par défaut.</strong> ${c.poids_defaut}.</p>
    <p class="muted"><strong>Limites.</strong> ${esc(c.limites)}</p></div>`).join('');
  const Q = { real: 'R', estimated: 'E', demo: 'D', missing: '·' };
  const cov = nodes.filter((n) => !n.frontier).map((n) => `<tr><td>${esc(n.label)}</td>${S.model.criteria.map((c) => { const q = S.table.get(c.id).get(n.hs6).quality; return `<td class="q q-${q}" title="${esc(c.libelle)} : ${QUAL[q]}">${Q[q]}</td>`; }).join('')}</tr>`).join('');
  const caps = [...new Map([...S.model.caps.values()].flat().map((c) => [c.id, c])).values()].map((c) => `<tr><td>${esc(c.label)}</td><td>${c.type}</td><td><span class="tag ${c.state === 'inconnue' ? 'verif' : ''}">${c.state}</span></td><td>${c.required_by.length} produits</td><td>${esc(c.note)} ${c.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.id)}</a>`).join(' ')}</td></tr>`).join('');
  const firms = S.model.firms.map((f) => `<tr><td>${esc(f.name)}</td><td>${esc(f.statut)}</td><td>${f.products.map((p) => esc(label(p))).join(', ') || '<span class="muted">aucun à ce jour</span>'}</td><td>${f.projets.map((p) => esc(label(p))).join(', ')}</td><td>${f.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.titre)}">${esc(s.id)}</a>`).join(' ')}</td></tr>`).join('');
  const q = m.decompte_qualite, tot = Object.values(q).reduce((a, b) => a + b, 0);
  return `<div class="panel stack"><h2>D'où viennent les chiffres</h2>
    <dl class="kv"><div><dt>Importations de la filière</dt><dd class="num">${usd(m.importations_filiere_usd)}<small> par an, ${pct(m.importations_filiere_usd / m.importations_pays_usd)} du pays</small></dd></div>
      <div><dt>Valeurs réelles</dt><dd class="num">${pct(q.real / tot)}</dd></div><div><dt>Estimées</dt><dd class="num">${pct((q.estimated ?? 0) / tot)}</dd></div><div><dt>Non disponibles</dt><dd class="num">${pct((q.missing ?? 0) / tot)}</dd></div></dl>
    <ul class="plain">${m.avertissements.map((a) => `<li class="muted">${esc(a)}</li>`).join('')}</ul>
    <p class="muted small">Commerce : BACI (CEPII), HS 2012, moyenne ${esc(m.periode_baci)} ; séries 2012-2024 ; prix mondiaux 2015-2024. Complexité et proximité : calculées sur BACI au niveau HS6 (le Growth Lab, au niveau HS4, sert de contrôle). Structure de coût, emplois, capital : Eurostat (UE à 27, NACE à 4 chiffres). Salaire : ONS 2022. Droits : WITS-TRAINS. Généré le ${esc(m.genere_le)}.</p></div>
  <div class="panel stack"><h2>Statut des produits</h2><p class="muted" style="max-width:75ch">Couvert : RCA ≥ 1. Partiel : production locale attestée. Manquant : importé, sans production attestée. Absent : ni importé ni produit. Les données ne voient que les exportations : une production vendue seulement en Algérie est invisible.</p>
    <div class="scroll-x"><table><thead><tr><th>Produit</th><th class="n">HS6</th><th>Étape</th><th>Statut</th><th class="n">RCA</th><th class="n">RCA hors hydroc.</th><th class="n">Importations</th><th class="n">Exportations</th><th class="n">Croiss. import. /an</th><th class="n">VA prix mondiaux</th><th class="n">Protection effective</th><th>Preuve</th></tr></thead><tbody>${st}</tbody></table></div></div>
  <div class="panel stack"><h2>Fiches des critères</h2>${fiches}</div>
  <div class="panel stack"><h2>Couverture des données</h2><p class="muted">R : réel · E : estimé · D : démo · point : non disponible. Colonnes dans l'ordre des fiches ci-dessus.</p>
    <div class="scroll-x"><table class="cov"><thead><tr><th>Produit</th>${S.model.criteria.map((c) => `<th title="${esc(c.libelle)}">${esc(c.id.replace(/^._/, '').slice(0, 9))}</th>`).join('')}</tr></thead><tbody>${cov}</tbody></table></div></div>
  <div class="panel stack"><h2>Capacités non marchandes</h2><div class="scroll-x"><table><thead><tr><th>Capacité</th><th>Type</th><th>État</th><th>Requise par</th><th>Preuve</th></tr></thead><tbody>${caps}</tbody></table></div></div>
  <div class="panel stack"><h2>Entreprises recensées</h2><p class="muted">Sources publiques seulement. La liste est biaisée vers les entreprises visibles en ligne.</p><div class="scroll-x"><table><thead><tr><th>Entreprise</th><th>Statut</th><th>Fabrique</th><th>Projets annoncés</th><th>Sources</th></tr></thead><tbody>${firms}</tbody></table></div></div>`;
}

// ---------- Rendu et événements ----------
function render() {
  const m = S.model.meta, keep = document.activeElement?.id;
  const fm = filiereMeta();
  $('#top').innerHTML = `<h1>Chaînes de valeur Algérie</h1>
    <label class="row small"><span class="muted">Filière</span> <select id="filiere" class="btn">${S.data.meta.filieres.map((f) => `<option value="${f.id}" ${f.id === S.filiere ? 'selected' : ''}>${esc(f.nom)}</option>`).join('')}</select></label>
    <span class="sub">${S.model.nodes.size} produits HS6 · commerce ${esc(m.periode_baci)} · référence ${esc(m.pays_reference)}</span>`;
  $('#banner').innerHTML = (fm?.source === 'auto' && S.view !== 'ensemble' ? `<div class="banner"><strong>Réseau automatique.</strong> Les liens de cette filière viennent des tableaux entrées-sorties de la BEA (États-Unis, 2017), du commerce mondial et des intitulés HS. Ils sont plausibles, pas vérifiés : à faire relire par des experts de la filière. Les statuts sont calculés (RCA, importations), sans recherche de sources.</div>` : '') + (usesDemo() ? '<div class="banner"><strong>Valeurs de démonstration actives.</strong></div>' : '');
  $('#tabs').innerHTML = Object.entries(VIEWS).map(([v, t]) => `<a href="#${v}" ${S.view === v ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  $('#settings').innerHTML = settingsHtml();
  $('#main').innerHTML = { ensemble: viewEnsemble, chaine: viewChaine, feuille: viewFeuille, comparer: viewComparer, robustesse: viewRobustesse, donnees: viewDonnees }[S.view]();
  if (keep) document.getElementById(keep)?.focus();
}

function selectNode(id, scroll = true) {
  S.selected = id;
  if (S.view === 'comparer' || S.view === 'donnees') { S.view = 'chaine'; history.replaceState(null, '', '#chaine'); }
  render();
  if (scroll) document.getElementById('sheet')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch {
    const out = $('#copy-out'); out.hidden = false; out.value = text; out.select();
  }
}

function csv() {
  const m = S.model.meta, rows = [['rang', 'vague', 'hs6', 'produit', 'score_lancement', 'score_aujourdhui', 'importations_usd', 'statut', 'valeurs_demo']];
  for (const id of S.seq.ordre) { const p = S.seq.planned.get(id); rows.push([p.rang, p.vague, id, `"${label(id)}"`, p.score_lancement.toFixed(1), p.score_aujourdhui.toFixed(1), node(id).imports_usd.raw, node(id).status, usesDemo() ? 'oui' : 'non']); }
  return `# Scénario : ${presetLabel(S.scenario.preset)} ; données du ${m.genere_le} ; valeurs de démonstration : ${usesDemo() ? 'oui' : 'non'}\n` + rows.map((r) => r.join(',')).join('\n');
}

function runMc() {
  const o = S.mcOpts, run = E.monteCarloRunner(S.model, clone(S.scenario), o), prog = $('#mc-prog');
  $('#mc-run').disabled = true;
  const tick = () => {
    run.step(Math.min(40, o.tirages - run.tirages));
    if (run.tirages < o.tirages) { if (prog) prog.textContent = `${run.tirages} / ${o.tirages}`; setTimeout(tick, 0); return; }
    S.mc = run.result(); S.mcStale = false; render();
  };
  setTimeout(tick, 0);
}

function bind() {
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-filiere],[data-node],[data-lens],#unselect,#undo,#copy-csv,#copy-json,#mc-run');
    if (!t) return;
    if (t.dataset.filiere) { setFiliere(t.dataset.filiere); S.view = 'chaine'; history.replaceState(null, '', '#chaine'); return render(); }
    if (t.dataset.node) return selectNode(t.dataset.node);
    if (t.dataset.lens) { S.lens = t.dataset.lens; if (S.lens === 'critere' && !S.critLens) S.critLens = S.model.criteria[0].id; return render(); }
    if (t.id === 'unselect') { S.selected = null; S.isolate = false; return render(); }
    if (t.id === 'undo' && S.prevScenario) { const back = S.prevScenario; return change((s) => { Object.assign(s, clone(back)); }); }
    if (t.id === 'copy-csv') return copy(csv());
    if (t.id === 'copy-json') return copy(E.serialize(S.scenario));
    if (t.id === 'mc-run') return runMc();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.selected) { S.selected = null; S.isolate = false; render(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g.node')) { e.preventDefault(); selectNode(e.target.dataset.node); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.critW) $(`#wv-${t.dataset.critW}`).textContent = t.value;
  });
  document.addEventListener('change', (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === 'nbAff') { S.nbAff = t.value === 'tous' ? 'tous' : +t.value; return render(); }
    if (t.id === 'triAff') { S.triAff = t.value; return render(); }
    if (t.id === 'filiere') { setFiliere(t.value); if (S.view === 'ensemble') { S.view = 'chaine'; history.replaceState(null, '', '#chaine'); } return render(); }
    if (t.id === 'preset') return change((s) => { const p = s.params; Object.assign(s, E.fromPreset(S.model, t.value)); s.params = p; });
    if (d.critW) return change((s) => { s.criteres[d.critW].poids = +t.value; });
    if (d.critOn) return change((s) => { s.criteres[d.critOn].actif = t.checked; });
    if (d.k) return change((s) => { s.contraintes[d.k] = ['taux_change', 'intrants_hors_filiere'].includes(d.k) ? t.value : Math.max(d.k === 'projets_par_vague' ? 1 : 0, +t.value || 0); });
    if (d.kb) return change((s) => { s.contraintes[d.kb] = t.checked; });
    if (d.p) return change((s) => { s.params[d.p] = t.value === '' ? null : +t.value; });
    if (d.pb) return change((s) => { s.params[d.pb] = t.checked; });
    if (d.mc) { S.mcOpts[d.mc] = +t.value; return; }
    if (t.id === 'critLens') { S.critLens = t.value; return render(); }
    if (t.id === 'isolate') { S.isolate = t.checked; return render(); }
    if (t.id === 'cmpA' || t.id === 'cmpB') { S[t.id] = t.value; return render(); }
  });
  document.addEventListener('toggle', (e) => { if (e.target.id === 'settings-box') S.settingsOpen = e.target.open; }, true);
  const route = () => { const v = location.hash.slice(1); S.view = VIEWS[v] ? v : 'chaine'; render(); };
  window.addEventListener('hashchange', route);
  route();
}

// Données d'une filière : ses nœuds (avec l'étape propre à la filière) et ses liens.
function filiereData(fid) {
  const d = S.data, f = d.meta.filieres.find((x) => x.id === fid);
  const nodes = d.nodes.filter((n) => n.filieres.includes(fid)).map((n) => ({ ...n, stage: n.etapes[fid],
    stage_label: f.etapes_libelles[String(n.etapes[fid])] ?? `Étape ${n.etapes[fid]}`, frontier: !!n.frontiere?.[fid] }));
  const ids = new Set(nodes.map((n) => n.hs6));
  const seen = new Set();
  const edges = d.edges.filter((e) => e.filieres.includes(fid) && ids.has(e.from) && ids.has(e.to) && !seen.has(e.from + '>' + e.to) && seen.add(e.from + '>' + e.to));
  return { ...d, nodes, edges, capacities: d.capacities.filter((c) => c.required_by.some((x) => ids.has(x))) };
}
const MODELS = new Map();
function modelFor(fid) {
  if (!MODELS.has(fid)) MODELS.set(fid, E.buildModel(filiereData(fid), E.modulesFrom(S.data.criteria, computed)));
  return MODELS.get(fid);
}
function setFiliere(fid) {
  S.filiere = fid;
  S.model = modelFor(fid);
  // robustesse : moins de tirages par défaut pour les grandes filières (un tirage = un séquençage complet)
  S.mcOpts.tirages = S.model.nodes.size > 300 ? 50 : S.model.nodes.size > 100 ? 100 : 300;
  S.layoutKey = null;
  S.selected = null; S.isolate = false; S.mc = null; S.prevSeq = null;
  recompute();
}
const filiereMeta = () => S.data.meta.filieres.find((f) => f.id === S.filiere);

function viewEnsemble() {
  const key = JSON.stringify([S.scenario.criteres, S.scenario.contraintes, S.scenario.params]);
  if (S.ensembleKey !== key) { S.ensembleSeq = new Map(); S.ensembleKey = key; }   // résultats gardés tant que les réglages ne changent pas
  const rows = S.data.meta.filieres.map((f) => {
    const m = modelFor(f.id);
    const seq = S.ensembleSeq.get(f.id) ?? S.ensembleSeq.set(f.id, E.sequence(m, S.scenario)).get(f.id);
    const first = seq.ordre.slice(0, 4).map((id) => `<span title="${esc(m.nodes.get(id).label)}">${esc(short(m.nodes.get(id).label, 60))}</span>`).join(' ; ');
    const imp = [...m.nodes.values()].reduce((s, n) => s + (n.imports_usd.raw ?? 0), 0);
    return { f, seq, first, imp, n: m.nodes.size };
  }).sort((a, b) => b.imp - a.imp);
  const tot = rows.reduce((s, r) => s + r.imp, 0);
  return `<div class="panel stack"><h2>Vue d'ensemble des filières</h2>
    <p class="muted" style="max-width:80ch">${S.data.meta.filieres.length} filières, ${S.data.nodes.length} produits HS6, ${usd(S.data.meta.importations_filiere_usd)} d'importations par an (${pct(S.data.meta.importations_filiere_usd / S.data.meta.importations_pays_usd)} des importations algériennes). La pétrochimie et plasturgie a un graphe saisi à la main et sourcé ; les ${S.data.meta.filieres.length - 1} autres utilisent un réseau automatique (tableaux entrées-sorties BEA, commerce mondial, intitulés HS), qui retrouve ${pct(S.data.meta.validation_reseau?.rappel_critiques)} des liens critiques de la plasturgie. Ces réseaux sont un premier jet à faire valider par des experts de chaque filière.</p>
    <div class="scroll-x"><table><thead><tr><th>Filière</th><th>Graphe</th><th class="n">Produits</th><th class="n">Importations</th><th class="n">Projets</th><th class="n">Bloqués</th><th>Premiers projets (scénario ${esc(presetLabel(S.scenario.preset))})</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td><button class="linkish" data-filiere="${r.f.id}">${esc(r.f.nom)}</button></td><td><span class="tag ${r.f.source === 'auto' ? 'estimated' : ''}">${r.f.source === 'auto' ? 'automatique' : 'saisi et sourcé'}</span></td><td class="n">${r.n}</td><td class="n">${usd(r.imp)}</td><td class="n">${r.seq.ordre.length}</td><td class="n">${r.seq.bloques.length + r.seq.exclus.length}</td><td>${r.first}</td></tr>`).join('')}
    </tbody></table></div><p class="muted small">Importations de l'ensemble des produits de chaque filière, intrants compris ; un même produit peut appartenir à plusieurs filières (total sans doublon : ${usd(tot === 0 ? 0 : S.data.meta.importations_filiere_usd)}).</p></div>`;
}

async function start() {
  const data = await loadData();
  S.data = data;
  S.all = new Map(data.nodes.map((n) => [n.hs6, n]));
  if (!data.meta.filieres) data.meta.filieres = [{ id: 'plasturgie', nom: data.meta.filiere, source: 'manuel', etapes_libelles: {} }];
  for (const n of data.nodes) { n.filieres ??= ['plasturgie']; n.etapes ??= { plasturgie: n.stage }; n.frontiere ??= { plasturgie: n.frontier }; }
  for (const e of data.edges) { e.filieres ??= ['plasturgie']; e.source ??= data.meta.source_liens_auto; }
  const sc = data.meta.sources_criteres ?? {};
  for (const n of data.nodes) for (const [id, v] of Object.entries(n.criteria)) { if (!('source' in v) && sc[id]) { v.source = sc[id][0]; v.year = sc[id][1]; } }
  S.model = modelFor('plasturgie');
  S.scenario = E.fromPreset(S.model, 'equilibree');
  setFiliere('plasturgie');
  bind();
}
start().catch((err) => { $('#main').innerHTML = `<div class="banner">Chargement impossible : ${esc(err.message)}</div>`; });
