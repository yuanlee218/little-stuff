// Provenance: AGENT-AUTHORED (Claude Code, Opus 5.5), 2026-12-07. v2: accuracy experiments.
// Runs the app's own on-device models on the human's photos and compares ways to recognize them:
//  - full photo vs. cut-out sticker vs. both (CLIP on the RMBG cut-out, background removed)
//  - flat type list vs. genre first, then type inside that genre
//  - "learns from my corrections": Tip-Adapter-style cache of labeled embeddings, replayed in photo order
//  - "you already have this": image-image similarity between different items (false alarms)
// Serve the repo root and open /eval/eval.html. Reads eval/eval_photos.json and photos from eval/photos/.
import { AutoTokenizer, CLIPTextModelWithProjection } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1';
import { loadModels, recognize, cutout, backend } from '../js/ai.js';
import { TYPES, GENRES, cosine } from '../js/types.js';
import { fileToCanvas, makeSticker, makeCanvas, toBlob } from '../js/sticker.js';

const SIMILAR = 0.86; // same threshold as app/js/main.js
const $ = (s) => document.querySelector(s);
const status = (t) => { $('#status').textContent = t; };
const norm = (v) => { let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s) || 1; return v.map((x) => x / s); };
const softmax = (xs) => { const m = Math.max(...xs); const e = xs.map((x) => Math.exp(x - m)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };
const argmax = (xs) => xs.indexOf(Math.max(...xs));
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[(s.length - 1) >> 1] : null; };

const typeIds = TYPES.map((t) => t.id);
const genreIds = GENRES.map((g) => g.id);
const genreOf = Object.fromEntries(TYPES.map((t) => [t.id, t.genre]));

async function textVectors(classes) {
  const id = 'Xenova/clip-vit-base-patch32';
  const tok = await AutoTokenizer.from_pretrained(id);
  const text = await CLIPTextModelWithProjection.from_pretrained(id, { dtype: 'q8' });
  const prompts = classes.flatMap((c) => c.prompts);
  const rows = (await text(tok(prompts, { padding: true, truncation: true }))).text_embeds.tolist();
  let i = 0;
  return classes.map((c) => {
    const vs = c.prompts.map(() => norm(rows[i++]));
    return norm(vs[0].map((_, d) => vs.reduce((s, v) => s + v[d], 0) / vs.length));
  });
}

let TV, GV; // text vectors for types and genres
const zs = (emb, vecs) => softmax(vecs.map((v) => cosine(v, emb) * 100));

// ---- the recognition variants ----
const embOf = { full: (r) => r.embFull, cut: (r) => r.embCut, both: (r) => r.embBoth };
const typeFlat = (emb) => zs(emb, TV);
const genreDirect = (emb) => zs(emb, GV);
const genreFromTypes = (emb) => { const p = typeFlat(emb); return genreIds.map((g) => typeIds.reduce((s, t, k) => s + (genreOf[t] === g ? p[k] : 0), 0)); };
function typeHier(emb) { // pick the genre first, then the best type inside it
  const g = genreIds[argmax(genreDirect(emb))];
  const p = typeFlat(emb);
  return p.map((x, k) => (genreOf[typeIds[k]] === g ? x + 1 : x)); // inside-genre types always win
}

// Tip-Adapter-style: zero-shot scores + affinity to labeled examples seen so far.
function withCache(scores, emb, cache, classes, alpha, beta = 5.5) {
  const out = scores.slice();
  for (const c of cache) { const k = classes.indexOf(c.label); if (k >= 0) out[k] += alpha * Math.exp(-beta * (1 - cosine(emb, c.emb))); }
  return out;
}
function replay(rows, truthKey, classes, scoreFn, embKey, alpha) {
  const cache = []; let ok = 0;
  for (const r of rows) {
    const emb = embOf[embKey](r);
    const pred = classes[argmax(alpha ? withCache(scoreFn(emb), emb, cache, classes, alpha) : scoreFn(emb))];
    ok += pred === r[truthKey];
    cache.push({ emb, label: r[truthKey] });
  }
  return ok;
}
const topk = (rows, truthKey, classes, scoreFn, embKey, k) => rows.filter((r) => {
  const s = scoreFn(embOf[embKey](r)); return [...s.keys()].sort((a, b) => s[b] - s[a]).slice(0, k).map((i) => classes[i]).includes(r[truthKey]);
}).length;

// Like sticker.js fileToCanvas, but with createImageBitmap: img.decode() can stall when the page is in the background.
async function loadCanvas(blob, maxSide) {
  const bmp = await createImageBitmap(blob);
  const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = makeCanvas(Math.round(bmp.width * s), Math.round(bmp.height * s));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

function whiteBg(canvas) {
  const c = makeCanvas(canvas.width, canvas.height);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0);
  return c;
}

async function main() {
  const photos = await (await fetch('./eval_photos.json', { cache: 'no-store' })).json();
  status('Loading models…');
  [, TV, GV] = await Promise.all([loadModels(), textVectors(TYPES), textVectors(GENRES)]);
  const rows = [];
  for (const [i, p] of photos.entries()) {
    const step = (s) => status(`Photo ${i + 1}/${photos.length}: ${p.file} · ${s}`);
    step('load');
    const canvas = await loadCanvas(await (await fetch(`./photos/${p.src || p.file}`)).blob(), 1024);
    const blob = await toBlob(canvas, 'image/jpeg', 0.92);
    step('recognize');
    let t0 = performance.now();
    const { embedding: embFull } = await recognize(blob);
    const recognizeMs = Math.round(performance.now() - t0);
    step('cutout');
    t0 = performance.now();
    const mask = await cutout(blob);
    const cutoutMs = Math.round(performance.now() - t0);
    step('sticker');
    const st = makeSticker(canvas, mask);
    step('recognize cut-out');
    const { embedding: embCut } = await recognize(await toBlob(whiteBg(st.canvas), 'image/jpeg', 0.92));
    const embBoth = norm(embFull.map((x, d) => x + embCut[d]));
    rows.push({ ...p, embFull, embCut, embBoth, cutout: st.cutout, recognizeMs, cutoutMs,
      photoURL: URL.createObjectURL(blob), stickerURL: URL.createObjectURL(await toBlob(st.canvas)) });
  }

  // ---- compare variants ----
  const T = {}, G = {};
  for (const e of ['full', 'cut', 'both']) {
    T[`flat · ${e}`] = { top1: topk(rows, 'type', typeIds, typeFlat, e, 1), top3: topk(rows, 'type', typeIds, typeFlat, e, 3),
      corr1: replay(rows, 'type', typeIds, typeFlat, e, 1), corrHalf: replay(rows, 'type', typeIds, typeFlat, e, 0.5) };
    T[`genre→type · ${e}`] = { top1: topk(rows, 'type', typeIds, typeHier, e, 1), top3: topk(rows, 'type', typeIds, typeHier, e, 3),
      corr1: replay(rows, 'type', typeIds, typeHier, e, 1), corrHalf: replay(rows, 'type', typeIds, typeHier, e, 0.5) };
    G[`genre prompts · ${e}`] = { top1: topk(rows, 'genre', genreIds, genreDirect, e, 1), top3: topk(rows, 'genre', genreIds, genreDirect, e, 3),
      corr1: replay(rows, 'genre', genreIds, genreDirect, e, 1), corrHalf: replay(rows, 'genre', genreIds, genreDirect, e, 0.5) };
    G[`sum of types · ${e}`] = { top1: topk(rows, 'genre', genreIds, genreFromTypes, e, 1), top3: topk(rows, 'genre', genreIds, genreFromTypes, e, 3),
      corr1: replay(rows, 'genre', genreIds, genreFromTypes, e, 1), corrHalf: replay(rows, 'genre', genreIds, genreFromTypes, e, 0.5) };
  }
  const diff = [];
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) if (rows[i].item !== rows[j].item)
    diff.push({ a: rows[i].item, b: rows[j].item, full: +cosine(rows[i].embFull, rows[j].embFull).toFixed(3), cut: +cosine(rows[i].embCut, rows[j].embCut).toFixed(3) });
  const best = (e) => rows.map((r) => { const s = typeFlat(embOf[e](r)); const g = genreDirect(embOf[e](r));
    return { item: r.item, type: r.type, typeGuess: typeIds[argmax(s)], genre: r.genre, genreGuess: genreIds[argmax(g)] }; });

  window.EVAL_RESULTS = {
    date: new Date().toISOString(), backend, n: rows.length, nTypes: TYPES.length, nGenres: GENRES.length, types: T, genres: G,
    lookAlike: { threshold: SIMILAR, falseAlarmsFull: diff.filter((d) => d.full >= SIMILAR).length, falseAlarmsCut: diff.filter((d) => d.cut >= SIMILAR).length,
      topFull: [...diff].sort((a, b) => b.full - a.full).slice(0, 3), topCut: [...diff].sort((a, b) => b.cut - a.cut).slice(0, 3) },
    medianRecognizeMs: median(rows.map((r) => r.recognizeMs)), medianCutoutMs: median(rows.map((r) => r.cutoutMs)),
    perPhotoFull: best('full'), perPhotoCut: best('cut'),
  };
  render(rows, T, G);
  status(`Done: ${rows.length} photos, ${TYPES.length} types, ${GENRES.length} genres, cut-out on ${backend}.`);
}

function render(rows, T, G) {
  const n = rows.length, pct = (a) => `${a}/${n} (${Math.round((100 * a) / n)}%)`;
  const table = (title, X) => `<h3>${title}</h3><table class="sum"><tr><th>Variant</th><th>Top-1</th><th>Top-3</th><th>+ corrections (α=1)</th><th>+ corrections (α=0.5)</th></tr>${
    Object.entries(X).map(([k, v]) => `<tr><td>${k}</td><td>${pct(v.top1)}</td><td>${pct(v.top3)}</td><td>${pct(v.corr1)}</td><td>${pct(v.corrHalf)}</td></tr>`).join('')}</table>`;
  $('#summary').innerHTML = table(`Item type (${TYPES.length})`, T) + table(`Genre (${GENRES.length})`, G);
  $('#grid').innerHTML = rows.map((r) => {
    const t = typeIds[argmax(typeFlat(r.embFull))], tc = typeIds[argmax(typeFlat(r.embCut))];
    return `<div class="card"><div class="pics"><img src="${r.photoURL}"><img class="st" src="${r.stickerURL}"></div>
      <b>${r.item}</b> <span class="small">(${r.type})</span><br>
      photo: <span class="${t === r.type ? 'ok' : 'bad'}">${t}</span> · cut-out: <span class="${tc === r.type ? 'ok' : 'bad'}">${tc}</span></div>`;
  }).join('');
}

main().catch((e) => { status(`Error: ${e.message}`); console.error(e); });
