// Test de bout en bout sur la page autonome : node web/tests/e2e.mjs
// Vérifie que l'interface affiche exactement ce que calcule le moteur.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { createModel, fromPreset, sequence } from '../../engine/index.js';

const root = new URL('../../', import.meta.url);
const page_url = new URL('dist/chaines-de-valeur-algerie.html', root).href;
const shots = process.argv.includes('--captures');
const names = ['nodes', 'edges', 'capacities', 'criteria', 'firms', 'meta'];
const data = Object.fromEntries(await Promise.all(names.map(async (n) => [n, JSON.parse(await readFile(new URL(`data/out/${n}.json`, root), 'utf8'))])));
// Sous-ensemble de la filière pilote, construit comme dans l'interface.
const pid = 'plasturgie';
const pf = data.meta.filieres.find((f) => f.id === pid);
const pnodes = data.nodes.filter((n) => n.filieres.includes(pid)).map((n) => ({ ...n, stage: n.etapes[pid], frontier: !!n.frontiere?.[pid] }));
const pids = new Set(pnodes.map((n) => n.hs6));
const pedges = data.edges.filter((e) => e.filieres.includes(pid) && pids.has(e.from) && pids.has(e.to));
const pdata = { ...data, nodes: pnodes, edges: pedges };
const model = await createModel(pdata);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: shots ? 2 : 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const shot = async (name) => { if (shots) await page.screenshot({ path: new URL(`docs/captures/${name}.png`, root).pathname, fullPage: true }); };
const go = async (v) => { await page.click(`a[href="#${v}"]`); await page.waitForSelector(`nav.tabs a[href="#${v}"][aria-current="page"]`); };
const cards = () => page.locator('.wave:not(.blocked) .card').count();

await page.goto(page_url);
await page.waitForSelector('g.node');
assert.equal(await page.locator('g.node').count(), pnodes.length, 'un nœud affiché par produit');
assert.equal(await page.locator('path.edge').count(), pedges.length, 'une arête affichée par lien');
assert.equal(await page.locator('#banner .banner').count(), 0, 'pas de bandeau démo par défaut');
await shot('01-chaine-score');

// Aucune arête ne remonte de l'aval vers l'amont.
const backwards = await page.evaluate(() => [...document.querySelectorAll('path.edge')].filter((p) => {
  const m = p.getAttribute('d').match(/M([\d.]+),.* ([\d.]+),[\d.]+$/); return +m[2] <= +m[1]; }).length);
assert.equal(backwards, 0);

// Lentilles
for (const lens of ['feuille', 'statut', 'critere']) { await page.click(`[data-lens="${lens}"]`); await shot(`02-lentille-${lens}`); }
await page.click('[data-lens="score"]');

// Clic sur un nœud : amont et aval mis en évidence, fiche affichée.
await page.click('g.node[data-node="390120"]');
assert.equal(await page.locator('g.node.up').count(), model.ancestors.get('390120').size);
assert.equal(await page.locator('g.node.down').count(), model.descendants.get('390120').size);
const base = sequence(model, fromPreset(model, 'equilibree'));
const sheet = await page.locator('#sheet').innerText();
assert.match(sheet, /Polyéthylène haute densité/);
assert.ok(sheet.includes(`vague ${base.planned.get('390120').vague}`), 'la fiche donne la vague du moteur');
assert.ok(sheet.includes('non une désignation'), 'la liste d\'entreprises est présentée comme indicative');
assert.ok(sheet.includes('Surcoût annuel estimé'), 'la protection est chiffrée');
await page.check('#isolate');
assert.ok(await page.locator('g.node.dim').count() > 0);
await shot('03-noeud-isole-et-fiche');
await page.keyboard.press('Escape');
assert.equal(await page.locator('#sheet').count(), 0);

// Feuille de route : mêmes chiffres que le moteur.
await go('feuille');
assert.equal(await cards(), base.ordre.length);
assert.equal(await page.locator('.wave:not(.blocked)').count(), base.vagues.length);
const first = await page.locator('.wave:not(.blocked) .card .t').first().innerText();
assert.ok(first.includes(model.nodes.get(base.ordre[0]).label));
await shot('04-feuille-de-route');

// Changer le seuil d'intrants modifie le nombre de projets comme dans le moteur.
await page.selectOption('#k-seuil_intrants', '100');
const s100 = fromPreset(model, 'equilibree'); s100.contraintes.seuil_intrants = 100;
const seq100 = sequence(model, s100);
assert.equal(await cards(), seq100.ordre.length);
assert.equal(await page.locator('.wave.blocked .card').count(), seq100.bloques.length + seq100.exclus.length);
assert.match(await page.locator('#settings legend').first().innerText(), /PERSONNALISÉ/i, 'passage en scénario personnalisé');
await shot('05-feuille-apres-changement');
await page.click('#undo');
assert.equal(await cards(), base.ordre.length);
assert.match(await page.locator('#settings legend').first().innerText(), /ÉQUILIBRÉE/i, 'retour au préréglage');

// Préréglage
await page.selectOption('#preset', 'souverainete');
assert.equal(await cards(), sequence(model, fromPreset(model, 'souverainete')).ordre.length);

// DRC indicatif : l'exclusion des maillons de DRC ≥ 1 suit le moteur, aux deux taux.
await page.check('#k-exclure_drc_sup_1');
const sd = fromPreset(model, 'souverainete'); sd.contraintes.exclure_drc_sup_1 = true;
assert.equal(await cards(), sequence(model, sd).ordre.length);
assert.equal(await page.locator('.wave.blocked .card').count(), sequence(model, sd).bloques.length + sequence(model, sd).exclus.length);
await shot('06-exclusion-drc');
await page.selectOption('#preset', 'equilibree');

// Fiche : économie du maillon et séries annuelles.
await page.click('.card[data-node="390210"]');
const fiche = await page.locator('#sheet').innerText();
assert.match(fiche, /Économie du maillon/);
assert.match(fiche, /Importations annuelles 2012-2024/);
assert.match(fiche, /Protection effective/i);

// Tous les critères désactivés : pas de score, pas d'erreur.
for (const c of data.criteria) await page.uncheck(`#on-${c.id}`);
assert.equal(errors.length, 0, errors.join('\n'));
await page.selectOption('#preset', 'equilibree');

// Comparaison : A = B donne des lignes plates et une corrélation de 1.
await go('comparer');
await shot('07-comparer');
await page.selectOption('#cmpB', 'equilibree');
assert.equal(await page.locator('.slope line.up, .slope line.down').count(), 0);
assert.match(await page.locator('.kv dd').first().innerText(), /^1,00/);

// Robustesse : reproductible à graine égale.
await go('robustesse');
const run = async () => { await page.click('#mc-run'); await page.waitForSelector('.rob'); return page.locator('.rob').innerText(); };
const r1 = await run(), r2 = await run();
assert.equal(r1, r2);
await shot('08-robustesse');

await go('donnees');
assert.equal(await page.locator('.fiche').count(), data.criteria.length);
void pf;
await shot('09-donnees');

// Vue d'ensemble : une ligne par filière ; changement de filière.
await go('ensemble');
const nf = data.meta.filieres?.length ?? 1;
assert.equal(await page.locator('[data-filiere]').count(), nf);
await shot('11-ensemble');
if (nf > 1) {
  const auto = data.meta.filieres.find((f) => f.source === 'auto');
  await page.click(`[data-filiere="${auto.id}"]`);
  await page.waitForSelector('g.node');
  const attendus = data.nodes.filter((n) => n.filieres.includes(auto.id)).length;
  assert.equal(await page.locator('g.node').count(), Math.min(60, attendus), 'filtre : 60 produits affichés par défaut');
  if (attendus > 30) {
    await page.selectOption('#nbAff', '30');
    assert.equal(await page.locator('g.node').count(), 30, 'filtre : 30 produits');
    await page.selectOption('#nbAff', 'tous');
    assert.equal(await page.locator('g.node').count(), attendus, 'filtre : tous les produits');
    await page.selectOption('#nbAff', '30');
  }
  assert.match(await page.locator('#banner').innerText(), /Réseau automatique/);
  await shot('12-filiere-automatique');
  await page.selectOption('#filiere', 'plasturgie');
  await page.waitForSelector('g.node');
}

// Téléphone : pas de défilement horizontal de la page.
await page.setViewportSize({ width: 400, height: 800 });
await page.goto(page_url + '#chaine'); await page.reload(); await page.waitForSelector('g.node');
assert.equal(await page.locator('#settings-box[open]').count(), 0, 'réglages repliés sur téléphone');
assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'pas de débordement à 400 px');
await shot('10-telephone');

assert.equal(errors.length, 0, errors.join('\n'));
await browser.close();
console.log('e2e : tout passe');
