# Tutor Career redesign: fixed Limit Break deck

Date: 30 Nov 2026 · Scope: Cloud's Journey in `tutor/arena`

## Summary

Cloud plays the official **Limit Break** precon for the whole journey, with no changes to the deck. There are no reward packs and no card swaps. All of the progression comes from the ten villains getting harder. The camp blessings stay, because they're fight rules, not cards.

## How it works today

- `newRun()` builds a plain starter deck around **Cloud, Midgar Mercenary**. It uses cards from outside Final Fantasy with mid-to-low card values, plus the Buster Sword.
- A win opens three reward packs (`packsFor()`) of 4 Final Fantasy cards each. The chosen cards replace the weakest ones in the deck (`addCards()`).
- Villains are built by `stageDeck()` from each stage's `q` (card quality), `life`, `ai` and `arch`. They currently range from `q` 0.30 / 24 life / normal AI up to Sephiroth at `q` 0.80 / 44 life / hard AI.
- After stages 3, 5 and 7, camps (Cosmo Canyon, Gold Saucer, Mideel) each offer one of two lasting blessings, defined in `rules.js`.

The current villain curve was tuned for a weak deck that gets stronger. A fixed precon-strength deck would beat the early stages too easily.

## New design

**Hero deck**
- Commander: **Cloud, Ex-SOLDIER**.
- The deck is the 99 cards of `fic-commander-limit-break-final-fantasy-vii` from `official.json`, exactly as printed. Tifa, Martial Artist is one of the 99.
- The list is the same in every fight. Only the camp blessings change how Cloud plays.

**Villain ramp.** The table below is a starting point. Simulation decides the final numbers.

| Stage | Villain | q now → new | Life now → new | AI now → new |
|---|---|---|---|---|
| 1 | The Turks | 0.30 → 0.45 | 24 → 32 | normal → normal |
| 2 | Rufus Shinra | 0.36 → 0.50 | 28 → 34 | normal → hard |
| 3 | Gilgamesh | 0.42 → 0.55 | 32 → 36 | hard |
| 4 | The Emperor | 0.47 → 0.60 | 36 → 38 | hard |
| 5 | Ultimecia | 0.52 → 0.64 | 40 → 40 | hard |
| 6 | Kuja | 0.56 → 0.68 | 40 → 42 | hard |
| 7 | Sin | 0.60 → 0.72 | 40 → 44 | hard |
| 8 | Kefka | 0.58 → 0.75 | 32 → 40 | hard |
| 9 | Jenova | 0.68 → 0.80 | 40 → 46 | hard |
| 10 | Sephiroth | 0.80 → 0.90 | 44 → 50 | hard |

Each villain keeps its fight rule (`stage.rule`). Those rules are the main way each fight feels different.

**Removed for Cloud:** reward packs, the "weakest card goes" swap, and the plain starter deck.

## Code changes

1. **`career.js`**
   - Add `fixed: 'fic-commander-limit-break-final-fantasy-vii'` and set `start: 'Cloud, Ex-SOLDIER'` on `JOURNEYS.cloud`.
   - In `newRun()`, when `J.fixed` is set, fill `run.cards` from the official list and set `run.lands` from its land count. Use the deck's real lands rather than basics only.
   - In `heroDeck()`, when `J.fixed` is set, build from the official list with the actual lands, and skip the basic-land split.
   - In `packsFor()` and `giftFor()`, return nothing when `J.fixed` is set.
   - Retune the `q`, `life` and `ai` values in `CLOUD_STAGES`.
   - Bump the run version (`v: 2`).
2. **`index.html`**
   - After a win, skip the pack-choice screen for fixed journeys and go straight to the camp or the next stage.
   - Update Cloud's intro and `begin` text to drop the plain deck and the packs.
   - Load `official.json` before Career builds a fixed deck.
3. **Saved runs:** treat old Cloud runs (`v: 1`) as finished or offer a fresh start, so a half-built plain deck doesn't carry over.
4. **Frodo's Journey:** no change.

## Balancing and testing

- Run 200 AI-vs-AI games per stage with Limit Break against each villain, with and without blessings.
- **Target win rates for the hero:** about 80% at stage 1, falling smoothly to 40–50% against Sephiroth, with no stage below 35%.
- Check that every Limit Break card resolves in `fic.js` and that there are no unplayable cards in the 99.
- Play stages 1, 5 and 10 by hand on a phone layout.

## Open questions

- Should the Buster Sword stay as Cloud's keepsake? It isn't in Limit Break, so it would have to replace one card.
- When the blessing tuning is done, should the blessings be stronger to make up for the lost rewards?
