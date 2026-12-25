// Construit l'interface : node web/build.mjs
//  1. génère web/criteria-modules.gen.js à partir du dossier engine/criteria/
//     (un critère calculé ajouté est pris sans rien modifier d'autre) ;
//  2. écrit web/index.html (développement, modules chargés tels quels) ;
//  3. écrit dist/chaines-de-valeur-algerie.html : page autonome, données incluses.
import { build } from 'esbuild';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (p) => readFile(new URL(p, root), 'utf8');

const ids = (await readdir(new URL('engine/criteria/', root)))
  .filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3)).sort();
await writeFile(new URL('web/criteria-modules.gen.js', root),
  '// Fichier généré par web/build.mjs. Ne pas modifier à la main.\n' +
  ids.map((id) => `import ${id} from '../engine/criteria/${id}.js';`).join('\n') +
  `\nexport const computed = { ${ids.join(', ')} };\n`);

const TITLE = 'Chaînes de valeur Algérie';
const FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&display=swap">';
const body = await read('web/body.html');
const css = await read('web/style.css');

await writeFile(new URL('web/index.html', root), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>${FONTS}<link rel="stylesheet" href="style.css"></head>
<body>
${body}<script type="module" src="app.js"></script>
</body></html>
`);

const names = ['nodes', 'edges', 'capacities', 'criteria', 'firms', 'meta'];
const data = Object.fromEntries(await Promise.all(names.map(async (n) => [n, JSON.parse(await read(`data/out/${n}.json`))])));
// Allègement de la page autonome : on retire les champs vides et les textes répétés
// à l'identique sur chaque lien automatique (rappelés une fois dans meta).
const prune = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined));
data.meta.source_liens_auto = data.edges.find((e) => e.origine === 'auto')?.source ?? null;
data.edges = data.edges.map((e) => prune(e.origine === 'auto' ? { ...e, source: undefined, source_verifiee_en_ligne: undefined } : e));
// Sources des valeurs de critères : la plus fréquente par critère est rappelée une fois dans meta.
const commun = {};
for (const n of data.nodes) for (const [id, v] of Object.entries(n.criteria)) {
  const k = JSON.stringify([v.source ?? null, v.year ?? null]);
  ((commun[id] ??= {})[k] = (commun[id][k] ?? 0) + 1);
}
data.meta.sources_criteres = Object.fromEntries(Object.entries(commun).map(([id, c]) => [id, JSON.parse(Object.entries(c).sort((a, b) => b[1] - a[1])[0][0])]));
const arrondi = (x) => (typeof x === 'number' && !Number.isInteger(x) ? Math.round(x * 1e5) / 1e5 : x);
for (const n of data.nodes) for (const [id, v] of Object.entries(n.criteria)) {
  const [src, yr] = data.meta.sources_criteres[id];
  if ((v.source ?? null) === src && (v.year ?? null) === yr) { delete v.source; delete v.year; }
  if (v.raw != null) v.raw = arrondi(v.raw);
}
const out = await build({ entryPoints: [new URL('web/app.js', root).pathname], bundle: true, format: 'iife',
  minify: true, write: false, target: 'es2020' });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const json = JSON.stringify(data).replaceAll('<', '\\u003c');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/chaines-de-valeur-algerie.html', root),
  `<title>${TITLE}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n${FONTS}\n<style>\n${css}</style>\n${body}` +
  `<script>window.__DATA__=${json};</script>\n<script>${js}</script>\n`);
// Version publiable : document complet, script et données à côté (data.json chargé par fetch).
const SEARCH = "Outil d'aide à la décision sur les chaînes de valeur industrielles de l'Algérie : pour chaque filière, un graphe des produits de l'amont à l'aval, un score configurable, une feuille de route en vagues, des fiches produits, la comparaison de scénarios et un test de robustesse. Ressemble à un tableau de bord de politique industrielle.";
const site = new URL('dist/site/', root);
await mkdir(site, { recursive: true });
const appSite = await build({ entryPoints: [new URL('web/app.js', root).pathname], bundle: true, format: 'iife',
  minify: false, write: false, target: 'es2020' });
await writeFile(new URL('app.js', site), appSite.outputFiles[0].text);
await writeFile(new URL('data.json', site), JSON.stringify(data));
await writeFile(new URL('index.html', site), `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="claude:search" content="${SEARCH}">
${FONTS}
<style>
${css}</style></head>
<body>
${body}<script src="app.js"></script>
</body></html>
`);
console.log(`critères calculés : ${ids.join(', ')}`);
console.log(`page autonome : ${(js.length + json.length + css.length) / 1e3 | 0} ko`);
