# Little Stuff 🧸

**A sticker journal for the small things you love.** Snap a little purchase (a charm, a candle, a blind-box figure), and the phone recognizes what it is, cuts it out as a die-cut sticker, and places it on today's page of a hand-drawn calendar. Over the month the stickers build into a collection and a recap. All the AI runs on the phone.

**Try it:** [yuanlee218.github.io/little-stuff](https://yuanlee218.github.io/little-stuff/) (best on an iPhone in Safari: Share → Add to Home Screen) · **Slides:** [final presentation](https://claude.ai/artifact/QZvDUCausnGZ95KEsEQFGS) · **Demo video:** [walkthrough on Loom](https://www.loom.com/share/b5960b7cbeb444dface5b55e2d4089db)

Hsin-Yuan Lee · CPSC 1710 Intro to AI Applications, Yale, fall 2026

| Snap → AI guess | Calendar | Collection | Monthly recap |
|---|---|---|---|
| <img src="docs/add_form.png" width="200" alt="New item form: a scarf cut out as a sticker, with the AI's guess 'Clothing & bags' and three type chips"> | <img src="docs/calendar.png" width="200" alt="December calendar with a sticker on each day something was bought"> | <img src="docs/collection.png" width="200" alt="Collection screen: stickers grouped by item type"> | <img src="docs/recap.png" width="200" alt="December recap: counts, top mood and a sticker collage"> |

<sub>Screenshots from the real app with 11 of my own purchases, in December 2026. The names and moods were filled in for the demo.</sub>

---

## 1. Introduction

### The problem
I buy little things: a candle, a lipstick, a postcard, a keychain. The photos disappear into my camera roll, and a few weeks later I've forgotten where I was, why I picked it up, and how I felt. The other feeling is a small guilt: *"Do I already have one like this?"*

I wanted a place that keeps the memory and answers the guilt gently. It should feel like a cute memoir, not a spending tracker. The target users are people from their teens to late 30s who collect small, cute things.

### What the app does
1. **Snap** a photo, or pick one from the camera roll.
2. **The AI recognizes it:** first the genre (e.g. 🌸 Fragrance & beauty), then three suggested item types (e.g. Perfume). If it isn't sure, it asks instead of guessing.
3. **The AI cuts it out** as a die-cut sticker with a white border.
4. **"Looks like your …"** appears if the item is very similar to something already in the journal.
5. **I add the human part:** a name, an emoji mood, why I got it and how I felt (in my own words), and a place.
6. The sticker lands on the **calendar**. Over time I get a **collection** grouped by type and a **monthly recap**.

### Three design rules
- **The AI never writes feelings.** Early on I decided against AI-written captions or moods. Generated text rarely matches what you actually felt, and it takes the feeling away. The AI handles the tedious parts (naming, sorting, cutting out); the words stay mine.
- **No prices, totals or budgets.** The "already have this" check is about memory and the joy of collecting, not bookkeeping.
- **Photos stay on the phone.** All three models run in the browser. Nothing is uploaded.

### Why it matters
Apps like LiveStamp and Stickerize already turn photos into sticker journals, and collector apps track one franchise (e.g. Pop Mart) with prices. What's new here is the combination: automatic sorting across every kind of small thing, a look-alike memory, moods and notes instead of prices, and on-device privacy. The AI question behind the project was:

> **How far can a phone recognize my stuff, and what really blocks it?**

---

## 2. Methods and results

### 2.1 System overview

```mermaid
flowchart LR
  P[📷 Photo] --> C1[CLIP ViT-B/32<br/>image embedding]
  C1 --> Z[Zero-shot vs. text prompts<br/>genre → top-3 types]
  C1 --> S[Cosine similarity<br/>vs. my past items]
  P --> R[RMBG-1.4<br/>foreground mask<br/>WebGPU]
  R --> K[Die-cut sticker]
  K --> C2[CLIP on the sticker]
  C2 --> A[Average photo + sticker<br/>embeddings → better guess]
  Z --> F[Form: name, mood, note, place]
  A --> F
  S -->|≥ 0.86| L["Looks like your …"]
  F --> DB[(IndexedDB on the phone)]
```

| Job | Technique | Model | Speed (MacBook) | Speed (iPhone) |
|---|---|---|---|---|
| Recognize | Zero-shot classification: genre first, then type. A second look on the cut-out. Asks when unsure (top type < 30%). | [CLIP ViT-B/32](https://huggingface.co/Xenova/clip-vit-base-patch32), 8-bit quantized, CPU | 0.2 s | 0.2 s |
| "Already have this?" | Image embeddings + cosine similarity ≥ 0.86 | Same CLIP model | instant | instant |
| Sticker | Foreground segmentation → mask → white outline + shadow | [RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4) on WebGPU (fp16) | 0.3 s GPU · 6 s CPU | 0.5 s GPU |
| Journal | Calendar, collection, monthly recap. No AI text. | none (HTML/CSS/JS) | | |

It's a mobile web app (a PWA) with plain JavaScript and no build step. The models run through [transformers.js](https://huggingface.co/docs/transformers.js) inside a Web Worker, so the page never freezes. Entries (sticker PNG, small photo, embedding, note) live in IndexedDB on the device. The first visit downloads about 130 MB of models, which are cached after that.

**Why zero-shot CLIP?** There's no labeled dataset of "my little things", and each user's things are different. CLIP compares an image to text prompts like *"a photo of a perfume bottle"*, so the label list is just text I can edit. No training is needed.

### 2.2 The twist: speed shaped the design
My first iPhone test got stuck on "Cutting out your sticker…" for a long time. The cause: the RMBG-1.4 ONNX export only accepts 1024×1024 input, and on a plain `http://` link the phone ran it single-threaded on the CPU. WebGPU only works in a secure context.

Two changes fixed it:
1. **Don't block the form.** Recognition (0.2 s) shows the form right away with a framed photo. The die-cut sticker swaps in when it's ready.
2. **Serve over https** (GitHub Pages) and run the cut-out on **WebGPU**. It went from 6 s on the CPU to about **0.5 s on my iPhone**.

The lesson: speed, not accuracy, ended up shaping how the whole app flows.

### 2.3 Evaluation: does it recognize my stuff?
**Test set:** 25 photos of things I actually bought (perfumes, a mug, a candle, a cap, sneakers, cookies, a ring, stickers…). I labeled each with a genre (7 classes) and an item type. The models are the same ones the app uses, run by [`eval/eval.html`](eval/eval.html).

Two numbers to keep apart: **genre** (7 broad groups, e.g. "Fragrance & beauty") is right **88%** of the time; **item type** (26 specific kinds, e.g. "Perfume") went from **24% to 80%**. Every percentage below is out of 25 photos, so one photo is 4 points.

<img src="docs/eval_chart.svg" width="640" alt="Bar chart. Item type right on the first guess: first label list 24%, rebuilt label list 72%, rebuilt list plus cut-out 80%. Genre: 88%.">

| What | Run 1 (first list, 11 types) | Run 2 (rebuilt list, 26 types) |
|---|---|---|
| Genre, top-1 (7 genres) | 21/25 (84%) | **22/25 (88%)** |
| Item type, top-1 (photo) | 6/25 (24%) | 18/25 (72%) |
| Item type, top-1 (photo + cut-out averaged) | n/a | **20/25 (80%)** |
| Clean die-cut stickers (my eyeball) | ~18/25 | same model |
| Look-alike false alarms (≥ 0.86) | 0 | 0 (closest: mug vs. tumbler, 0.77) |

**What moved the number.** The biggest problem wasn't the model. It was my label list. In run 1, **12 of my 25 purchases (perfume, lipstick, candle, mug, sneakers…) had no matching type at all**, because I had designed the list around toys and snacks, not around what I really buy. CLIP almost never picks "other", so it forced a wrong label instead (a Dior perfume became a "drink"). Rebuilding the list from my real purchases took item type from **24% to 72%**, with the same model and no training. Averaging the photo's embedding with the cut-out sticker's embedding added two more (**80%**). The cut-out removes the background clutter; averaging keeps the cases where the cut-out was messy from getting worse.

**Experiments that didn't make it in.**
- *Learning from my corrections* (a Tip-Adapter-style cache of my labeled embeddings, [Zhang et al., 2022](https://arxiv.org/abs/2207.09519)) doubled type accuracy in run 1 (24% → 52%). Once the list was fixed, though, it no longer helped: with only 1–2 examples per class, the cache pulled photos toward wrong neighbors.
- *Genre first, then type* didn't change top-1, but it raised top-3 from 20 to 22 of 25. That's why the form shows three type chips from the guessed genre.

**Fresh iPhone photos** (not used to design the list): body lotion → Skincare ✓, sneakers → Shoes ✓, towel → *"not sure"*. There's no towel type, so the app asked instead of forcing a wrong label, as designed.

**Where it still fails.**
- *Recognition:* a stapler (→ magnet), cookies in a cosmetics-like box (→ skincare; you can see this in the demo data too), porcelain forks (→ stationery).
- *Cut-out:* website screenshots, busy scenes (a shop shelf behind glass, a bin of squishies), many small pieces (forks), and soft, shapeless things that blend into the background (a cap, a towel).

### 2.4 How far can recognition go?

| Level | Example | Status | What blocks it |
|---|---|---|---|
| 1 · Genre | 🌸 Fragrance & beauty | Works: 88% | Look-alike genres (candle vs. perfume). One tap fixes it. |
| 2 · Item type | Perfume, mug, sneakers | Works: 80% on my photos | **Accuracy / the label list.** No list covers everything, so it asks when unsure. |
| 3 · Character / brand | Kuromi, a Jellycat bunny | Stretch, opt-in only | **Privacy.** Accurate models live in the cloud, so the photo would have to leave the phone. |
| 4 · Exact product | Labubu "Have a Seat", figure #3 | Out of scope | **Data.** There's no open catalog of blind boxes or merch. |

Each level down needs a different technique and hits a different wall: first accuracy, then privacy, then data.

---

## 3. Discussion

### What I think of the results
For a free, private, training-free model on a phone, **88% genre and 80% item type is good enough for this product.** In a journal, a wrong guess costs one tap: the form always shows three chips and a "more…" list, and it says "not sure" when it isn't. Recognition doesn't have to be perfect; it has to make logging feel effortless.

The most useful finding is a general one: **with zero-shot models, the label list is part of the model.** I got more from rewriting text prompts to match real purchases than from any model trick. Anyone building a zero-shot classifier for real users should look at what users actually have before choosing classes.

### Caveats (please read before quoting the numbers)
- **Small and personal.** Only 25 photos, so each photo is worth 4 points: 80% means 20 of 25, and one more miss would make it 76%. They're all things I bought, and someone who buys different things could get different numbers. Four of the 25 aren't my own photos (two shopping-site screenshots, two social-media images). It's a sanity check, not a benchmark.
- **80% is optimistic.** Run 1 scored 24% on item type. I then rebuilt the type list *after looking at these same 25 photos* and tested on the same 25 again, which gave 72% (photo) and 80% (photo + cut-out). That's like rewriting your study guide from the exam and retaking the same exam: a training-set score, not a test score. The more honest signal is three new iPhone photos that were never used to design the list: body lotion → Skincare ✓, sneakers → Shoes ✓, and a towel → "not sure" (there's no towel type, so asking was the right behavior). Three photos are far too few to turn into a percentage.
- **Sticker quality** was judged by eye, by me.
- **The look-alike check had no false alarms, but it hasn't been tested on real duplicates** (the same item photographed twice), so I don't yet know how often it catches them.
- **Speed numbers** come from one MacBook and one iPhone, read from the app's timing line.
- **Licensing:** RMBG-1.4 is released by BRIA AI under a non-commercial license. That's fine for a course prototype; a commercial version would need a license or another segmentation model.

### Broader implications
- **On-device AI in the browser is practical now.** Two neural networks (CLIP and a 1024×1024 segmentation model) run at interactive speed on a phone with no app store, no server and no data leaving the device. The catch is engineering, not modeling: https for WebGPU, a worker thread, and a UI that doesn't wait for the slow model.
- **Deciding what the AI should *not* do is a design decision.** Leaving feelings to the person and avoiding price tracking kept the app feeling like a memoir. Asking "not sure?" instead of always guessing builds more trust than a confident wrong label.

### Future work: one next step for each wall
- **Accuracy → my own types.** Name a new kind once (e.g. "towel"), and it learns from 1–2 of my photos, using the correction cache, but only for classes with a few examples or when zero-shot is unsure.
- **Privacy → characters, opt-in.** "Is this Kuromi?" goes to a cloud vision-language model only when I ask, one photo at a time.
- **Data → a shared catalog.** Collectors tag blind-box series together, so an exact match becomes possible.
- **More honest evaluation:** 30+ fresh photos, deliberate duplicate pairs for the look-alike threshold, and other people's collections.
- **What stays the same:** no AI-written moods, no prices, and photos stay on the phone unless the user says otherwise.

---

## 4. Run it yourself

### Requirements
- Any modern browser. For the fast GPU cut-out, use one with **WebGPU**: Safari on iOS 26+, or Chrome/Edge on desktop. Without WebGPU it falls back to the CPU (slower, but it works).
- Python 3 (only to serve the files locally). There's no build step and no `npm install`.
- About 130 MB of model downloads on first use (from Hugging Face via jsDelivr, then cached).

### Run locally
```bash
git clone https://github.com/yuanlee218/little-stuff.git
cd little-stuff
python3 -m http.server 5173
```
Open **http://localhost:5173**. `localhost` counts as a secure context, so WebGPU works. To test on a phone, use an https host (any static host works; this repo uses GitHub Pages). A phone on plain `http://<laptop-ip>` still works, but only on the slow CPU path.

### Code map
| File | What it does |
|---|---|
| `index.html`, `styles.css` | App shell and the hand-drawn "puffy outline" style |
| `js/main.js` | Screens (calendar, day page, collection, recap) and the add/edit flow. Thresholds: `SIMILAR = 0.86` (look-alike), `UNSURE = 0.30` (asks when unsure) |
| `js/types.js` | The 7 genres and 26 item types, each with CLIP text prompts. **Edit this to change what the app recognizes.** |
| `js/ai.js` | Model loading (CLIP + RMBG, WebGPU with CPU fallback), `recognize`, `classify`, `cutout` |
| `js/worker.js`, `js/ai-client.js` | Runs the AI in a Web Worker; promise-based client for the page |
| `js/sticker.js` | Mask → die-cut sticker (white outline, shadow), or a framed photo if the cut-out fails |
| `js/db.js` | IndexedDB storage for entries, plus a model cache for non-https pages |
| `eval/` | The evaluation page used for section 2.3 |

### Reproduce the evaluation
My 25 test photos aren't published (they're personal photos, plus a few third-party images), so the eval runs on your own photos:
1. Put photos in `eval/photos/` (JPG or PNG; browsers can't open HEIC, so convert first).
2. List them in `eval/eval_photos.json`, using the format of the example entries already there: file name, genre id and type id from `js/types.js`.
3. Run `python3 -m http.server 5173` in the repo root and open **http://localhost:5173/eval/eval.html**.
4. The page runs every variant (photo / cut-out / both; flat / genre-first; with and without the correction cache) and prints top-1 and top-3 tables, per-photo guesses, look-alike pairs and timings.

The detailed per-photo results for my set are in the [slides](https://claude.ai/artifact/QZvDUCausnGZ95KEsEQFGS) and summarized in section 2.3.

---

## How this was made
I built this with **Claude Code** (Anthropic) as a coding agent. I set the direction, chose the features and design rules, took and labeled the test photos, tested on my iPhone, and made the calls. The agent wrote the code, ran the evaluations and drafted this write-up. Every design decision in section 1 came from my own interview answers about how I collect.

**Built with:** [transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0) · [CLIP](https://arxiv.org/abs/2103.00020) (OpenAI, MIT; ONNX by Xenova) · [RMBG-1.4](https://huggingface.co/briaai/RMBG-1.4) (BRIA AI, non-commercial license) · fonts from Google Fonts.

<sub>Drafted by Claude (Anthropic), based on the direction of Hsin-Yuan Lee.</sub>
