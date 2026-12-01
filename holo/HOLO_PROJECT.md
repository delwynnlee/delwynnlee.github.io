# Holo project context

Holo is an unofficial Pokémon Trading Card Game fan project in the `holo/` directory of [delwynnlee/delwynnlee.github.io](https://github.com/delwynnlee/delwynnlee.github.io/tree/main/holo). It ships as two static browser apps on GitHub Pages. File paths below are relative to `holo/`.

## What users can do

- **[Holo Card Browser](https://delwynnlee.github.io/holo/)** searches a bundled snapshot of English Pokémon TCG cards. It supports Scryfall-style queries for names, types, attacks, rarities, sets and formats. Opening a card shows its details and fetches live price data.
- **[Holo Arena](https://delwynnlee.github.io/holo/arena/)** lets users play against the AI, watch AI matches, simulate 100 games, and take seven interactive lessons. It also offers prebuilt decks and a deck generator, a Victory Road career with card rewards, World Championship finalist decks, and a journal of completed games.

## Source map

| Change | Start here |
| --- | --- |
| Card search, filters, result rendering or card details | `index.html` contains the browser's markup, styles and JavaScript. |
| Shared layout, theming, navigation or terminology | `theme.css` handles shared styles, `ui.js` handles interactions, and `glossary.js` annotates TCG terms. Fonts, art and icons are served alongside the pages. |
| Arena layout, controls, replay or saved play | `arena/index.html` and `arena/app.js`. The UI renders the engine's recorded state and handles browser storage. |
| Game rules, legal actions, simulation or AI | `arena/engine.js` is the shared JavaScript engine for the browser and Node. |
| Translating card text into game effects | `arena/compile.js` translates effects into a form the engine can execute. |
| Arena content | `arena/decks.js`, `arena/tutorial.js`, `arena/career.js`, `arena/finals.js` and `arena/journal.js`. |

## Data and game behavior

The search page reads `cards.json` in the browser and needs no API key for search. The Python builder packs the upstream Pokémon TCG dataset into positional rows and lookup tables. The row layout is documented at the top of `tools/build_data.py`. If the schema changes, check both the browser reader and the Arena builder. Format legality is computed during the data build and accounts for reprints. Check the builder before assuming the legality rules match the current season.

Card images load from external providers, primarily TCGdex, with a text-card fallback. Prices are fetched when a card opens. The upstream dataset and live providers can change independently of the bundled snapshot.

Arena uses its own generated `arena/cards.json`. The builder decodes the browser data and selects supported Scarlet & Violet and Mega Evolution cards. It groups equivalent prints and retains aliases and set membership. Card text the compiler cannot handle is excluded from the playable pool, so a card can appear in search and be unavailable in Arena.

Arena's engine runs synchronously with seeded randomness. A human match can be reconstructed from its seed and ordered list of player answers. The engine signals `NeedInput` when an answer is missing, then the UI reruns the match with the next answer. Undo truncates the answer list. Changes to random draws or choice ordering can affect replay and saved matches, so use a fixed seed when checking engine behavior.

## Run and rebuild

Run these commands from the repository root. Serve the static files over HTTP so the pages can fetch the JSON datasets.

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/holo/` for search and `http://localhost:8000/holo/arena/` for Arena. The checked-in datasets are sufficient to start the apps.

```sh
python3 holo/tools/build_data.py
node holo/tools/build_arena.js --report
```

The first command refreshes the browser's generated data and updates its cache-busting URL. The second regenerates the Arena pool from that snapshot and reports unsupported card text. Run the second command on its own for compiler changes that use the existing snapshot.

For search changes, verify text search, a structured query and card details. For Arena rule changes, verify the affected interaction with a fixed seed and check its replay or undo behavior if it involves player choices. For compiler changes, review the build report and confirm that a representative affected card is playable.

## References

- [Holo README](https://github.com/delwynnlee/delwynnlee.github.io/blob/main/holo/README.md) documents data sources, build commands and features.
- [Holo source](https://github.com/delwynnlee/delwynnlee.github.io/tree/main/holo) contains the current implementation. Check it for exact card support, persistence behavior and format legality.
