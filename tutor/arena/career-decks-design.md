# Career decks and rewards: design

**Status:** proposal, nothing built yet. **Written:** 29 November 2026. **About:** the Arena's Career (`/tutor/arena/#career`), Cloud's Journey and Frodo's Journey.

When built, this touches `career.js`, `rules.js`, the career screens in `index.html`, and three small hooks in `engine.js`. Everything stays seeded, so fights still replay, and old saves carry on.

## Summary

Today each win offers one decision: take one of three four-card packs. The game then decides what leaves the deck. In simulation, the pack you take moves late-road win rates by 6–11 points, while taking packs at all, rather than never taking one, is worth 32–43 points. The hero starts with a pile of plain cards that has no plan, and finishes with a pile of whatever strong cards happened to be dealt.

Five changes, in order of value:

1. **Spoils instead of packs.** A win opens four offers of three cards each. You take one card from each offer, or pass, and you choose what each card replaces. Today's screen also shows twelve cards and adds four, but asks for one decision; this one asks for four.
2. **Paths.** Each hero has three plans drawn from their own world: SOLDIER, the Party and Summoner for Cloud; the Ring, the Shire and Gondor for Frodo. You choose one when the journey starts, the starting deck is built for it, and every card on offer shows its path. Eight cards of a path in the deck earn its first perk, sixteen its second.
3. **Look ahead.** The reward screen shows the next fight, and cards that are especially good or bad against the next villain's rule say so, and why.
4. **The satchel.** Cards that leave the deck are kept. Between fights you can swap them back in, one for one, to get ready for the next villain.
5. **Camps that read the deck.** Each camp adds a third choice: recruit a top card from your leading path instead of taking a blessing.

Smaller pieces go alongside: wider card pools for both worlds (needed early, so offers don't repeat), villain decks with a plan, vows that trade a harder fight for a better reward, and story gifts on Cloud's road. [Section 7](#7-phases) splits the work into phases that can each ship on their own.

## 1. How it works today

**The starting deck.** `newRun()` in `career.js` builds a Commander deck: the hero as commander (Cloud, Midgar Mercenary, white; Frodo, Sauron's Bane, white-black), their keepsake (the Buster Sword; the One Ring), 61 plain cards and 37 basic lands. Plain means non-legendary, in the hero's colours, from outside their world, and between the 15th and 50th percentile of the engine's `value` for such cards. Frodo's plain cards come only from the classic core sets in `sets.js`; Cloud's can come from anywhere but Final Fantasy. `buildCommanderDeck()` in `engine.js` assembles them with its midrange template.

**Rewards.** The win that opens the next stage sets `run.reward = { k, seed }`. `packsFor()` deals three packs of four cards (`PACK`) from the hero's world (the FIN or LTR list in `sets.js`) in the hero's colours, one per kind: artifacts (Weapons, Heirlooms), creatures (Allies, Companions), and everything else (Magic, Lore). The cards come from a band of `value` that climbs with the stage: from the lowest card to the 55th percentile after stage 1, and from the 60th percentile to the highest after stage 9. A kind that runs short is topped up from any kind. `addCards()` puts the chosen pack in and, for each new card, takes out the card with the lowest `value`: starting cards first, then earned ones, never the keepsake or a gift.

**Gifts.** Frodo also gets Sting and the Mithril Coat after Weathertop (stage 3), and the Phial of Galadriel and Lembas after the Balrog (stage 5). They never leave the deck. Cloud's road has no gifts.

**Camps.** After stages 3, 5 and 7, the hero takes one of two fixed blessings (`rules.js`), which last the rest of the journey.

**Villains.** `stageDeck()` builds each villain with the same builder, in their colours, from cards up to a quantile of `value` (`q`) plus a few `include`s. Each has a life total, an AI (Hard from stage 3 for Cloud and from stage 4 for Frodo) and one rule.

**Losing** costs nothing: a stage can be fought as often as it takes.

**Saves.** A run lives in `arena.career.v1` (Cloud) or `arena.career.frodo.v1`. A fight in progress lives in `arena.career[.frodo].game.v1` as its seed, the answers so far, the Hard AI's memo and both players' rules. Both decks are rebuilt from code and the run when a fight resumes; `qWas` and `lifeWas` keep villains who have changed since then as they were, so an old fight replays exactly.

## 2. What's wrong with it

The numbers come from a Node harness that loads the Arena the way the page does and plays whole careers, AI against AI ([Appendix A](#appendix-a-how-the-numbers-were-measured)). The hero is played by the Normal AI, which plays Equipment and the Ring by rules of thumb, so read the numbers as comparisons, not as what a person will do.

### 2.1 The one decision barely matters

Win rates with both sides on the Normal AI, over 48 games per stage (one standard error is about 7 points for one stage, 3 for the average of five):

| Reward taken every time | Cloud, stages 6–10 | Frodo, stages 6–10 | Cloud, stage 10 | Frodo, stage 10 |
| --- | --- | --- | --- | --- |
| Weapons / Heirlooms | 54% | 52% | 50% | 38% |
| Allies / Companions | 63% | 49% | 52% | 48% |
| Magic / Lore | 61% | 55% | 46% | 40% |
| The pack with the highest total `value` | 65% | 55% | 63% | 52% |
| None | 21% | 16% | 6% | 17% |

Taking rewards is what keeps the hero level with the villains; which reward you take hardly matters. And the one pack that fits Cloud's commander, Weapons, is his weakest choice. The low value bands fill it with Equipment the engine underrates (2.4), and the Normal AI may play Equipment less well than a person would.

With the villains on the AI their stage names, the same hero wins about a third of the late fights, and lost all twelve of Frodo's final fights in the sample. The road is already hard. Anything in this design that adds power has to be paid for ([section 6](#6-balance-and-tests)).

### 2.2 Packs are bundles, and the game decides what leaves

All four cards of a pack come together. You can't take the best card from two packs, or turn down one card that doesn't fit. What leaves is chosen by `value`, out of sight: the summary after the choice is the first you hear of it.

### 2.3 One pack is usually best on paper

In one sample run each (seed 5000), the Allies or Companions pack had the highest total `value` in 8 of Cloud's 9 rewards and in all 9 of Frodo's. After Cloud's fifth win, the Allies pack (Summon: Bahamut; Ultima, Origin of Oblivion; G'raha Tia; Summon: Knights of Round) totalled 46.4, against 13.8 for Weapons and 14.7 for Magic. When one option is that far ahead, there isn't much to decide.

### 2.4 The engine's `value` misjudges many world cards

`value` adds up what the engine's reader understood of a card's text. Many Final Fantasy and Middle-earth cards are scripted (`fin.js`, `ltr.js`), and `value` misses what the scripts do. Aettir and Priwen scores −0.95, Excalibur II −0.25, The Regalia and Sidequest: Catch a Fish 0, Lunatic Pandora 0.48 and The Masamune 1.0, while Summon: Bahamut scores 21.1. Packs are dealt by value band, so the underrated cards all turn up in the first rewards: Cloud's first Weapons pack was Adventurer's Airship, Excalibur II, Lunatic Pandora and Monk's Fist, 2.9 in all. Once they're in the deck, `addCards()` would also cut them before any other earned card. The Commander-deck cards have the same problem (Farewell 0.5, SOLDIER Military Program 0).

### 2.5 The headings stop being true, and the same cards come back

Cloud's world in white is 63 cards (29 artifacts, 22 creatures and 12 others), and a run takes 36 of them. A kind that runs short is topped up from anywhere, so after stage 9 the "Allies" pack held Sidequest: Catch a Fish, Monk's Fist, Aerith Rescue Mission and Moogles' Valor: not one ally. Cards you turn down come straight back. In the sample runs, Slash of Light and Ultima were each offered in 7 of Cloud's 9 rewards, and Palantír of Orthanc and Horn of Gondor in 7 of Frodo's 9.

### 2.6 The decks have no plan

- Cloud fetches an Equipment when he enters, and while he's equipped, his triggers and his Equipment's triggers happen twice. His starting deck (seed 12345) holds one Equipment, the Buster Sword, and 32 of its 62 spells cost one mana. It also borrows cards from other worlds: Esquire of the King from Middle-earth, Helicarrier Strike and Ultimate Alliance from Marvel, Aang's Defense and Jeong Jeong's Deserters from Avatar. Frodo's plain cards were limited to the core sets to stop exactly this; Cloud's never were.
- Frodo wins on the spot when, as a Rogue, he hits a player after the Ring has tempted him four times. Nineteen cards in his world and colours make the Ring tempt him. None of them are in his starting deck, and packs are dealt by kind, so they only arrive by luck.
- Rewards are dealt at random within a band, so the commander's plan never becomes the deck's plan. Taking the highest-value pack every time, Cloud ends the road with four Equipment.

### 2.7 New cards are thin on the ground

With 99 different cards, a card from the latest reward turns up in 29% of the next stage's games on average: 32% for Cloud and 26% for Frodo, falling to between a fifth and a quarter in the last fights. (A card "turns up" if it has left the library by the end of the game.) In about a quarter of fights, none of the four new cards turns up at all. One reward rarely changes how the next fight plays.

### 2.8 Nothing to plan for

You can open the next villain's deck, and every villain's rule is shown on the road. But nothing you can choose answers them: packs are fixed by kind, and everyone is offered the same two blessings at each camp. The camps are probably the strongest choices on the road, since a blessing works in every game and can't be diluted, but they're also the shallowest.

### 2.9 Villain decks are piles too

Villains come from the same generic builder, using any cards in their colours, so few of their cards come from their own world or play to their rule or commander. Gilgamesh looks through the top six cards of his library for Equipment whenever he enters or attacks, and his deck holds none. The five villains sampled (Gilgamesh, the Emperor, Kefka, Saruman and Gollum) each hold 2–4 cards from their own world among 61–64 spells. Scouting tells you a villain's colours and curve, not their plan.

## 3. Goals

1. **Every reward is a decision with a cost.** Taking one card means not taking another, and adding a card means cutting one.
2. **The deck becomes yours.** By the last stage, two players' Cloud decks should differ in plan, not just in which pack each took.
3. **The commander's plan is the spine.** Equipment for Cloud and the Ring for Frodo, with other plans that work alongside them.
4. **What you choose is felt in play.** The deck's plan shows up in every fight, even though any single card shows up in only some of them. A deck with 16 cards of its path shows four or five of them a fight (around 28 of its 99 cards are seen a game).
5. **Look ahead.** What's coming next informs what you take, and the hints teach why. This is a site for learning Magic.
6. **Keep what works.** Losing costs nothing. Everything is seeded and replayable. `career.js` stays data and pure functions that run in Node. Old runs carry on, and a waiting fight resumes exactly as it was.
7. **Phone first.** Each screen asks one kind of question, and a sensible default is always one tap away.

**Not goals:** a free deck editor; changing the ten stages, the villains' rules or where the camps are; new engine mechanics beyond three small hooks (5.4); new journeys, though 5.7 lists what adding one would take. Holo's Victory Road (`holo/arena/career.js`) uses today's pack-and-replace design too, and could take the same ideas later.

## 4. The design

### 4.1 Paths

A path is a plan the hero can build toward, drawn from their own world. Each journey has three:

```js
paths: [{ id: 'soldier', name: 'SOLDIER', plan: 'Arm Cloud and hit hard.', perks: ['soldier1', 'soldier2'] }, …]
```

Every card in the hero's world and colours belongs to exactly one path, set by hand in a table (4.4). Neutral cards, like removal and card draw, go to the path they help most. The keepsake and gifts have paths too. Plain cards have none.

**Cloud: white, Final Fantasy**

| Path | The plan | Cards from his world (examples) |
| --- | --- | --- |
| **SOLDIER** | Arm Cloud and hit hard. He fetches an Equipment when he enters; while he's equipped, his triggers and his Equipment's triggers happen twice, so a Buster Sword hit draws two cards and can cast two free spells. | Buster Sword, Lion Heart, Paladin's Arms, Dragoon's Lance, Genji Glove, The Masamune, Aettir and Priwen, Excalibur II, Adelbert Steiner, Weapons Vendor, Zack Fair |
| **The Party** | Gather heroes and moogles, and go wide. | Cloudbound Moogle, Delivery Moogle, Stiltzkin, Summon: Choco/Mog, Moogles' Valor, Aerith Gainsborough, Ashe, Minwu, Venat, G'raha Tia, Dion |
| **Summoner** | Hold the line with white magic, then call down a Summon. | Summon: Bahamut, Summon: Knights of Round, Summon: Primal Garuda, The Crystal's Chosen, Ultima, Fate of the Sun-Cryst, Battle Menu, Phoenix Down |

**Frodo: white-black, Middle-earth**

| Path | The plan | Cards from his world (examples) |
| --- | --- | --- |
| **The Ring** | Let the Ring tempt you four times, then make Frodo a Rogue and land one more hit. | The One Ring, Call of the Ring, Claim the Precious, Slip On the Ring, Sam's Desperate Rescue, Inherited Envelope, One Ring to Rule Them All, Gollum's Bite, The Black Breath, Nazgûl, Gollum, Patient Plotter |
| **The Shire** | Hobbits, Food and second breakfasts: outlast them. | Samwise the Stouthearted, Rosie Cotton of South Lane, Eastfarthing Farmer, Nimble Hobbit, Took Reaper, Shire Shirriff, Lotho, Corrupt Shirriff, Bill the Pony, Lembas, Second Breakfast, The Battle of Bywater |
| **Gondor** | The Men of the West and the oathbound Dead: soldiers, captains and eagles. | Faramir, Field Commander; Boromir, Warden of the Tower; Protector of Gondor; Errand-Rider of Gondor; Stalwarts of Osgiliath; Soldier of the Grey Host; King of the Oathbreakers; Oath of the Grey Host; Éowyn, Lady of Rohan; Eagles of the North; Landroval, Horizon Witness; Gandalf the White |

A rough tagging by text and type gives about 16 SOLDIER, 18 Party and 15 Summoner cards in Cloud's 63, with 19 left for the table to place. In Frodo's 96 there are 19 cards that make the Ring tempt you, about 18 Halflings and Food cards, and about 27 Humans, Soldiers, Spirits and Birds. That's thin for three paths across nine rewards, so the worlds should grow first (4.9c).

**Counts and perks.** A deck's count for a path is the number of its cards with that path, the keepsake and gifts included. Eight cards reach **rank I** and sixteen reach **rank II**. Each rank is a perk: a rule in `rules.js`, added to the hero's `deck.rules` after the blessings, so it is announced when a fight starts and works like any other emblem. Ranks are worked out from the deck each time, with nothing saved, so cutting a deck below a threshold loses the perk. That makes cutting and tuning (4.6) real trades.

Draft perks. Each is within reach of existing hooks unless marked:

| Perk | Rule text | How |
| --- | --- | --- |
| SOLDIER I | Equipped creatures you control get +1/+1. | A static with an `fn` filter using `equipmentOn()`, the way the Elven cloak picks out the commander. |
| SOLDIER II | The first equip ability you activate each turn costs {0}. | `equipFree`, which only permanents can grant today (hook, 5.4). |
| Party I | You start every fight with a 1/1 white Moogle creature token with flying. | `start`, like the Chocobo blessing. |
| Party II | While you control four or more creatures, creatures you control get +1/+0. | A static with `cond`, like Trance. |
| Summoner I | The first instant or sorcery you cast each turn costs {1} less. | An emblem `discount`, the opposite of `tax` (hook, 5.4). |
| Summoner II | Whenever a Saga you control finishes, draw a card. | The `sagaFinal` trigger. |
| The Ring I | At the start of every fight, the Ring tempts you. | `start`, calling `tempt`. |
| The Ring II | Whenever the Ring tempts you, each opponent loses 1 life and you gain 1 life. | The `tempt` trigger. |
| The Shire I | You start every fight with a Food token. | `start`, with `makeTokens(FOOD)`. |
| The Shire II | Whenever you gain life for the first time each turn, put a +1/+1 counter on target Halfling you control. | The `gain` trigger, once a turn through the emblem's `mem`. |
| Gondor I | Other Humans and Soldiers you control get +1/+0. | A static with an `fn` filter. |
| Gondor II | Whenever a nontoken creature you control dies, create a 1/1 white Spirit creature token with flying. | The `die` trigger. |

Budget a rank I perk at about the strength of a camp blessing, and rank II a little above it. The road already pushes back on some of them, which is the point: the Ring perks make Gollum's Precious (+1/+0 for each temptation) hit harder and Sauron's weight of the Ring cost more life, but they also bring Frodo's win closer.

### 4.2 The starting deck

"Begin the journey" asks for a path first: three cards, each with the path's name, plan, art and what it starts with. The starting deck is then built as today, with these changes:

- **Plain cards from the core sets for both heroes**, as Frodo's already are (`plain: 'core'` for Cloud too), so no more Marvel or Avatar cards in Cloud's deck.
- **Built for the path.** The builder gives plain cards that fit the path a bonus, so the deck holds about eight of them. SOLDIER gets the core sets' Equipment (ten a white deck can play, such as Loxodon Warhammer, Vulshok Morningstar, Leonin Scimitar and Kite Shield). The Party gets token makers and anthems, and Summoner gets removal and card draw. The Ring gets black removal and evasive creatures, the Shire cheap creatures and lifegain, and Gondor Humans and Soldiers. These are still plain cards, and count for no path.
- **Two or three path cards from the world**, from the path's lowest tier (for SOLDIER, say, Dragoon's Lance and Monk's Fist). With the keepsake, the path count starts at 3 or 4, so rank I is one or two committed rewards away. The "Begin" text changes to match ("plain cards, and a few from his world").
- **A real curve.** Apply the midrange template's curve to the plain pool, with at most about eight one-drops; today's value band leaves 32.
- **Still weak.** The value band stays, so rewards keep mattering. Path cards may need a looser band to find enough.

`buildCommanderDeck()` gains a `bonus(def)` option, as `buildDeck()` already has. Runs store their card names, so all of this changes new runs only.

### 4.3 Spoils: the reward screen

After the win that opens the next stage:

**Four offers of three cards.** Offers one to three each hold one card from each path, from the stage's tiers. The fourth, the pick of the spoils, holds one card from each path at a higher tier. Each card shows its path. The headings are just "First pick", "Second pick" and so on, not kinds, so they can't be wrong.

| Reward after stage | Offers 1–3 | Offer 4 |
| --- | --- | --- |
| 1–3 | tiers 1–2 | tier 3 |
| 4–6 | tiers 2–3 | tier 4 |
| 7–9 | tiers 3–4 | tier 4 |

**Take one from each offer, or pass.** Tap a card to choose it. Its ⓘ button opens the inspector to read it, which tapping does today. Each offer is a radio group to assistive tech. Arrow keys move between cards and offers through `UI.arrows`, and Enter chooses, as elsewhere on the page.

**Choose what it replaces.** A chosen card shows "Replaces Elite Vanguard" under it. The default is like for like: a creature replaces a creature, and anything else replaces a noncreature. The default starts with plain cards (lowest `value` first), then earned cards (lowest tier first). It is never the keepsake, a gift, or a card taken in this reward. Tapping the line opens a sheet (`#sheet`) with the ten likeliest cards to cut, and "Show all".

**Confirm.** The summary shows what went in and what came out, as now, plus each path's count before and after and any rank reached ("SOLDIER rank I: equipped creatures you control get +1/+1").

**Gifts** stay as they are, shown above the offers. They replace like for like too.

**The next fight** is one line above the offers: the villain, their rule and its short text, their AI and their life ("Next: The Emperor. Imperial conscription: if you control more creatures than he does, he creates a 2/2 Soldier each turn"). Tap it for the full rule and their deck.

**Leaving and coming back.** Offers come from the reward's seed and the run as it stands, so closing the screen and opening it again shows the same twelve cards. Choices made so far are saved in `run.reward.picks`, so a reload loses nothing. "You can close this and choose later" stays true.

**Suggest** is a small link that marks the card the page would take from each offer: the highest tier, with ties going to the leading path, skipping cards marked as bad for the next fight (4.5). It's there for people still learning what's good.

How offers are dealt:

- Never a card that's in the deck or the satchel, a keepsake or a gift.
- Never a villain's commander. Today Frodo can be offered Lobelia Sackville-Baggins, and is offered the Witch-king of Angmar straight after beating him.
- Never a card offered in the previous reward. Other cards are weighted `1 / (1 + times offered)`, from `run.offered`.
- If a path has nothing left in the tier window, widen the window by a tier. If it still has nothing, take a card from another path and show that card's own path. A card is never shown under a path it doesn't belong to.
- Where possible, an offer doesn't hold three cards of the same type.
- Seeded by `run.reward.seed` and the run's state only, as `packsFor()` is today.

Why four offers of three: the same twelve cards on screen and four cards in as today, but four decisions instead of one. Each is a straight comparison of three cards, nothing comes bundled, and the cuts are visible and can be changed. On a phone, rows of three cards are also bigger than today's rows of four.

Until paths exist (phase 1 in [section 7](#7-phases)), an offer's three cards are one of each kind instead: an artifact, a creature and anything else, as today's packs. Phase 2 switches the slots to paths.

### 4.4 Ratings and tiers

The career stops judging rewards by the engine's `value`. A table in `career.js` gives every card in each hero's world and colours a home path and a tier:

| Tier | Meaning |
| --- | --- |
| 1 | A fair card: better than a plain one, nothing special. |
| 2 | Solid: most decks of its path would play it. |
| 3 | Strong: worth building toward. |
| 4 | A bomb or a legend: a reason to choose a path. |

Tiers deal the offers, set the default cuts and drive Suggest. `value` stays what the builder and the AI use. Plain cards don't need tiers: they're simple, and `value` reads them well enough to order cuts.

The first draft of the table can be generated from `value`, each card's text and its role, then corrected by hand, starting with the misreads in 2.4. Fixing those cards' `value` in `fin.js` and `ltr.js`, as the scripts already do for The One Ring and Frodo, would help the builder and the AI too, but that's separate work.

### 4.5 Looking ahead

Each stage gets a short read in `career.js`: tests on a card, and the reason to show when a card on offer passes one.

```js
read: [{ bad: (d) => d.sub.includes('Equipment'), why: 'Each Equipment you control gives his creatures +1/+0, up to +2.' }]
```

The reads show on offered cards in the reward screen ("Good against the Emperor", "Bad against Kefka"), in the Tune screen (4.6), and as "What to expect" in the villain's deck view. A first draft for every stage:

| Stage | Good here | Bad here |
| --- | --- | --- |
| The Turks (Reno’s pyramid) | Token makers: tokens slip past the pyramid. | Haste: the first creature each turn enters tapped. |
| The President (Shinra’s payroll) | Equipment on Cloud: 21 commander damage ignores the life he gains. | |
| The Sword Collector | | Equipment: each gives his creatures +1/+0, up to +2. |
| The Emperor (Imperial conscription) | A few big threats. | Going wide: having more creatures than him gives him a Soldier each turn. |
| The Sorceress (time compression) | Instant-speed removal and blockers: her creatures have haste. | |
| The Angel of Death (Trance) | Removal and burst damage: at 20 life or less his creatures get +1/+1. | |
| The Punishment (Sin rebuilds) | Equipment and noncreature threats. | Tokens and chump blocks: each creature of yours that dies gives Sin 2 life. |
| The Mad Mage (the poisoned river) | Fast damage. | Lifegain: you can't gain life. |
| The Calamity (Jenova’s cells) | Removal that answers her biggest creature early. | |
| The One-Winged Angel (Supernova) | Speed and commander damage: every fourth turn of his, you lose half your life. | |
| The Sackville-Bagginses (Lobelia’s umbrella) | Going wide: only your strongest attacker gets whacked. | |
| The Swindler (Bree prices) | Cheap spells you can cast two of in a turn, since only the first costs more, and Frodo's own abilities, which aren't spells. | |
| The Black Riders (night on Weathertop) | Blockers, lifegain and removal: you start at 20 and only have to last until your tenth turn. | |
| The Watcher (the Watcher’s grip) | Lots of creatures: it taps your biggest each turn. | Relying on one big threat. |
| Durin’s Bane (Flame of Udûn) | Toughness 2 or more, and the Mithril Coat. | X/1 attackers: whatever attacks takes 1 damage. |
| The White Hand (the forges of Isengard) | Evasive attackers: attacking him every turn stops the Orcs. | |
| The Stalker (Precious) | Removal. | Cards that make the Ring tempt you: each temptation gives his creatures +1/+0, up to +3. |
| The Witch-king (terror of the Nine) | Black creatures and artifact creatures: only they can block his. | |
| Shelob’s Lair (webs and poison) | Removal and noncreature threats: your creatures enter tapped. | Combat tricks: her creatures have deathtouch. |
| The Dark Lord (the weight of the Ring) | Lifegain, and a Rogue Frodo: the Ring will have tempted you four times by your fourth turn. | |

These are drafts to refine. The tests should stay simple (types, subtypes, keywords, role, a text pattern such as lifegain), and the reasons should say what the rule does, so the hint teaches something.

### 4.6 The satchel, and tuning the deck

- Every card cut from the deck goes to the satchel (`run.satchel`), including the starting deck's plain cards. Cards passed over in an offer don't, so turning a card down still means losing it.
- **Tune the deck**, a button on the career page, opens two lists: the deck's nonland cards and the satchel's, each filterable by path and type. Tap a card in each list to swap them. Path counts, ranks and the next fight's reads update as you go.
- Swaps are one for one, so the deck stays at 99 cards with 37 lands. The keepsake and gifts can't leave.
- Only between fights. While a fight is waiting, the button explains why it's off. (The alternative, giving up the waiting fight, is too easy to tap by mistake.)
- Why: it turns scouting into preparation. Take Equipment out before Gilgamesh, lifegain out before Kefka, and put black creatures in before the Witch-king. And because a cut is no longer for ever, trying a path feels safer.

### 4.7 Camps that read the deck

Each camp keeps its two blessings and adds a third choice, **Recruit**: one of three tier-4 cards from the deck's leading path that the hero doesn't already have. The card replaces another like for like, through the same sheet as a reward. A camp becomes a real trade: a lasting but general rule, or a bomb for your plan.

With art budget later, the third choice could instead be a blessing belonging to the leading path, painted in the camp's style.

### 4.8 Villain decks worth scouting

- **Built from their own world first.** A villain draws from their own world (Final Fantasy on Cloud's road and Middle-earth on Frodo's, including the Commander-deck cards of 4.9c) before anything else, and fills the rest from the core sets, never from another world.
- **A plan.** Each stage gets a one-line `plan`, shown as "What to expect" in their deck view with the stage's reads, and `include`s that make their rule and commander work: Equipment for Gilgamesh, token makers for the Emperor, and so on.
- **Safe for saved fights.** With decks stored in the saved fight (5.3), a waiting fight resumes with the villain as they were.

### 4.9 Smaller pieces

**a. Vows.** Before a fight, take up to one vow for a better reward: the villain starts with 10 more life, or you start with 10 less, or (on the stages where they'd play on the Normal AI) the villain plays on the Hard AI. Win, and the reward has a fifth offer of three tier-4 cards. Lose, and nothing is lost: fight again, with the vow or without it. A vow is one more rule in the fight, saved with the others.

**b. Story gifts for Cloud.** Two moments on Cloud's road give a card for good, as Frodo's do. For example: Aerith Gainsborough after the Turks ("In a ruined church in the slums, a flower seller asks you to be her bodyguard"), and Zack Fair with the reward for beating Sin, as the road reaches Mideel ("Out of the Lifestream, you remember whose sword you carry").

**c. Wider worlds.** Add the cards of each world's Commander decks to the hero's world: FINAL FANTASY Commander (FIC) for Cloud, and Tales of Middle-earth Commander (LTC) for Frodo, chosen by hand. In Cloud's colours, about 57 cards appear in the FIC decks and in none of the career's other card lists. They include the Final Fantasy VII deck's Equipment (Puresteel Paladin, Armory Automaton, Champion's Helm, Darksteel Plate, Hero's Heirloom, Cloud's Limit Break and SOLDIER Military Program). In Frodo's colours, about 51 appear only in the LTC decks, including Food (Of Herbs and Stewed Rabbit, Field-Tested Frying Pan) and Lobelia, Defender of Bag End. Leave out generic staples such as Sun Titan and Go for the Throat (or make them tier 4), and the villains' own commanders, such as Gollum, Obsessed Stalker. The rules about repeats and headings in 4.3 depend on this, so it comes early, in phase 0.

## 5. Data and code

### 5.1 `career.js`

All pure, taking the engine and the compiled pool as now:

```js
JOURNEYS.cloud = {
  …,
  plain: 'core',                          // Cloud's plain cards from the core sets too (new runs only)
  extra: ['Puresteel Paladin', …],        // 4.9c: Commander-deck cards added to his world
  paths: [{ id: 'soldier', name: 'SOLDIER', plan: '…', perks: ['soldier1', 'soldier2'], plainBonus: (d) => … }, …],
  stages: [{ …, read: [{ good: (d) => …, why: '…' }], plan: '…' }, …],
};
// Home path and tier of every card in each hero's world and colours (4.4)
const CARDS = { cloud: { 'Lion Heart': ['soldier', 3], 'Summon: Bahamut': ['summoner', 4], 'Phoenix Down': ['party', 2], … }, frodo: { … } };
const RANKS = [8, 16];
const TIERS = [[1, 2], [1, 2], [1, 2], [2, 3], [2, 3], [2, 3], [3, 4], [3, 4], [3, 4]]; // offers 1–3, by the stage just cleared
```

| Function | What it does |
| --- | --- |
| `pathOf(J, name)` | A card's path, or null. |
| `pathCounts(run)` | `{ soldier: 9, party: 4, summoner: 3 }`, counting `run.cards` (keepsake and gifts included). |
| `perksOf(run)` | The perk rule ids the counts have reached. |
| `newRun(A, pool, world, seed, j, plain, path)` | As now, plus the path's starting deck (4.2). Sets `v: 2`. |
| `offersFor(A, pool, world, run, k, seed)` | The four offers (4.3), each `{ cards: [{ name, path, tier }] }`. |
| `cutFor(pool, run, name, taken)` | The card a pick replaces by default. |
| `takePicks(pool, run, picks)` | `picks` is `[{ in, out }]`. Checks each one (`out` is in the deck and isn't a keepsake, a gift or a card just taken; no card twice), moves cuts to the satchel, counts what was offered and clears `run.reward`. Returns `{ run, out }`. |
| `swap(run, pairs)` | Tune the deck: `[{ out, in }]` between the deck and the satchel, checked the same way. |
| `readsFor(J, k, def)` | The reads for stage `k` that apply to a card. |
| `heroDeck()` | As now, with `deck.rules` set to the blessings, then the perks. |

Keep `packsFor()` and `addCards()` for a v1 reward that's already waiting (5.2).

### 5.2 Save format and migration

A v2 run:

```js
{ v: 2, j, seed, stage, cmd, path,          // path: the starting path; null for runs from before paths
  cards, lands, starter, got,               // as now
  satchel: [], offered: { [name]: n },      // 4.6, 4.3
  reward: { k, seed, picks: [{ in, out }] },
  camps, fights, started, done }
```

- A v1 run carries on with `path` set to null (its leading path is whatever its cards say) and an empty `satchel` and `offered`. A v1 reward that's already waiting opens as spoils from its own seed.
- The deck a v1 run fights with doesn't change: `heroDeck()` still builds from `run.cards`. Perks are new rules, and a waiting fight resumes with the rules it was saved with, so nothing changes mid-fight.
- The journal records the hero's deck name. Keep `J.deck` ("Cloud’s Party") as the name so the journal's statistics don't split by path, and show the path beside it.

### 5.3 Saved fights keep their decks

Today a waiting fight rebuilds both decks from code when it resumes, so changing a builder (4.2, 4.8) or a stage would make it replay differently. `qWas` and `lifeWas` exist to patch over that. Instead, store both lists in the saved fight (card names and land counts, a few kilobytes) and rebuild from them when they're there. Every later change is then safe for waiting fights. The Hard AI's memo is only valid for the same decks, which this also guarantees. Keep the `legacy` path for fights saved before the change.

### 5.4 `engine.js`: three small hooks

1. `buildCommanderDeck(pool, { …, bonus })`: add `bonus(def)` to each card's score, as `buildDeck()` does.
2. An emblem `discount(G, em, P, card)`, applied after `tax` and never taking a cost below zero, like a permanent's `spellDiscount`. A negative `tax` won't do: taxes aren't clamped.
3. Read `equipFree` from the player's emblems as well as their permanents, in the two places that check it.

### 5.5 `rules.js`

Add the twelve perks from 4.1, marked `perk: true` with their `path` and `rank`, and written like the blessings: the text says exactly what the code does. The fight's rule chip, which says "3 blessings" today, would say "2 blessings, 1 perk".

### 5.6 `index.html`

| Screen | Change |
| --- | --- |
| Begin the journey | Three path cards before the first fight. |
| Career page | Each path's count and its next threshold ("SOLDIER 6/8"); perks as chips beside the blessings; Tune the deck. |
| Reward | Four offers of three, one choice per offer with what it replaces, the next fight, Suggest; a summary with path counts and ranks. |
| Replaces sheet | The likeliest cuts, and Show all. |
| Tune the deck | The deck and the satchel side by side (stacked on a phone), filters, live counts and reads. |
| Camp | A third option, Recruit. |
| Deck view | Cards grouped by path; a villain's "What to expect" and reads. |

Each of these needs the dark and light themes, a keyboard path, and Back closing it, like the screens around it.

### 5.7 Adding a journey later

With all of this in place, a third journey needs:

- A `JOURNEYS` entry: the hero, their keepsake, the world's sets and `extra` cards, three paths, three camps of two blessings each, and ten stages, each with a rule, read, plan, AI and life.
- Its rows in `CARDS`.
- Ten villain rules, six blessings and six perks in `rules.js`.
- Art for the camps, blessings and paths.
- A pass through the harness (section 6).

## 6. Balance and tests

**The harness.** Commit the harness from Appendix A as `tutor/tools/career-sim.js`. It plays whole careers under different strategies: commit to each path, take the highest tier, take at random, take nothing.

**Targets**, with both sides on the Normal AI and at least 200 games per group of stages:

- Each path, committed to, wins within 8 points of the others over stages 6–10.
- Committing beats taking the highest tier regardless of path by at least 5 points over stages 6–10, but by no more than 15. Building around a plan should pay, without punishing a newcomer who just takes good cards.
- A committed deck shows at least three of its path's cards a fight, on average, from stage 6 on.
- Taking nothing stays far behind.
- With the villains on their own AI, the last stage stays about as winnable as today, measured before and after. Perks and better-chosen cards add power, so pay for them with the villains' `q` and life, not by weakening the perks. Watch the steep steps already on the road: for Cloud, the Hard AI's arrival at stage 3 (92% to 42% in Appendix A); for Frodo, Weathertop (100% to 50%).

**Unit tests**, in Node with no page:

- `offersFor()` is deterministic: the same run and seed give the same offers.
- No card appears in two rewards in a row. No card shows under a path it doesn't have. No card in the deck, the satchel, the keepsakes or the gifts is offered.
- `takePicks()` and `swap()` refuse to cut a keepsake, a gift or a card just taken, and refuse duplicates; the deck stays at 99.
- A v1 run builds the same `heroDeck()` before and after the change.
- Ranks turn on at exactly 8 and 16 cards, and off below them.
- A fight saved before a builder change resumes and replays to the same result.
- Every perk's text matches what its code does, checked on a small fixed board.

## 7. Phases

Each phase ships on its own and leaves old runs working.

| Phase | What | Done when |
| --- | --- | --- |
| **0. Groundwork** (nothing visible) | Decks stored in saved fights; the harness; the three engine hooks; the `CARDS` table drafted and corrected; the wider worlds' card lists. | The harness reproduces Appendix A within noise, and a fight saved before a builder change replays the same. |
| **1. Spoils** | `offersFor`, `cutFor` and `takePicks`; the reward screen and summary, with the next fight's line; tiers deal the offers and set the cuts; no repeats, and headings that are true; v2 runs with `offered`, `satchel` and `reward.picks`. Slots are kinds until phase 2. | Unit tests pass, and taking the highest tier does at least as well as today's highest-value pack. |
| **2. Paths** | Paths and the Begin screen; path starting decks, with core-set plain cards for Cloud too; paths shown on offers, in the deck view and on the career page; ranks and perks; offer slots by path. | The path targets in section 6 are met. |
| **3. Look ahead and tune** | Reads on the reward screen and in deck views; Tune the deck; Recruit at camps; villain plans, built from their own world first. | Reads are tested, tuning is off while a fight waits, and old saved fights resume. |
| **4. Extras** | Vows; Cloud's story gifts. | |

## 8. Alternatives considered

- **Keep three packs, but one per path.** Simpler, but it's still one decision per win, with bundles and hidden cuts. It's the fallback if four offers prove too much on a phone.
- **60-card career decks.** Each card would turn up about 1.7 times as often (around 28 cards are seen a game, out of 59 instead of 99). But it would teach the wrong deck size on a site whose lessons teach Commander, and the villains would need the same.
- **Decks that grow**, starting at 40 cards and adding without cutting, as many deckbuilding games do. Adding a card becomes a trade against dilution, but it isn't Commander, and the builder and the AI are tuned for 99 cards.
- **Gold and a shop.** Another currency and another screen, for what the offers and the satchel already give: choice and control. Worth another look alongside vows.
- **A free deck editor**, with any card from the world. Scarcity would go, and with it the point of choosing.
- **A branching road.** Choosing the order of the middle fights suits Cloud's tour of the worlds, but not Frodo's road, which follows the book. Perhaps later, for Cloud.

## 9. Open questions

1. Are thresholds of 8 and 16, and two or three path cards to start, right for both heroes? The harness will say.
2. Four picks a win adds as many cards as today, but better-chosen ones. Does that make the road too easy, or should early rewards have three offers?
3. Should the fourth offer lean toward the leading path, or stay one card per path?
4. Should passing on an offer give something back, such as an extra card in hand next fight?
5. Art: six path medals and twelve perk icons, made the way the blessings' art was?
6. Is a vow worth its screen, when losing already costs nothing?

## Appendix A: How the numbers were measured

A Node script loads the Arena the way the page does:

```js
const A = require('./engine.js');
for (const f of ['ltr', 'fin', 'msh', 'mshjmp', 'precon', 'core', 'classic', 'arena23', 'cmdr', 'ltc', 'fic', 'msc']) require(`./${f}.js`);
const STD = Object.keys(require('./std.js'));   // the Famous Finals cards, kept out of the career pool as on the page
require('./rules.js');
const SETS = require('./sets.js'), CAR = require('./career.js');
// Compile every card in cards.json as the page's loadData() does (faces: b back, a adventure, m meld, mdfc),
// then A.lib.setLookup(byName). The career pool is every compiled card not in STD.
// A world: the names in its set's list (an entry may be [name, …]). Frodo's plain cards: every set's but MSH, FIN and LTR.
// One fight: const G = A.createGame({ decks: [CAR.heroDeck(A, pool, run), CAR.stageDeck(A, pool, k, j)], seed, record: false });
//            A.playGame(G); G.winner === 0 is a win for the hero.
```

**Strategies (2.1, 2.7).** For each journey and strategy, two runs (seeds 5000 and 5017) and 24 games per stage per run: 48 games per stage. Both sides on the Normal AI. After each win the strategy picks from `packsFor()` (seeded with 4242 + k + 31r, counting stages k and runs r from 0), gifts are taken, and each camp's blessing is picked at random. A card counts as turned up if it isn't in the hero's library when the game ends.

| Cloud: win % by stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Always Weapons | 88 | 79 | 58 | 90 | 81 | 48 | 52 | 73 | 46 | 50 |
| Always Allies | 88 | 79 | 63 | 79 | 83 | 60 | 52 | 75 | 75 | 52 |
| Always Magic | 88 | 71 | 60 | 79 | 85 | 56 | 63 | 81 | 60 | 46 |
| Highest value | 88 | 79 | 63 | 79 | 83 | 60 | 52 | 73 | 75 | 63 |
| No rewards | 88 | 65 | 75 | 54 | 73 | 17 | 40 | 31 | 13 | 6 |

| Frodo: win % by stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Always Heirlooms | 63 | 83 | 50 | 90 | 73 | 56 | 58 | 60 | 48 | 38 |
| Always Companions | 63 | 81 | 56 | 88 | 75 | 38 | 63 | 56 | 40 | 48 |
| Always Lore | 63 | 83 | 60 | 92 | 63 | 71 | 67 | 52 | 46 | 40 |
| Highest value | 63 | 83 | 58 | 83 | 79 | 58 | 67 | 60 | 38 | 52 |
| No rewards | 63 | 73 | 73 | 73 | 48 | 21 | 29 | 8 | 6 | 17 |

How often the latest reward's cards turned up in the next stage's games (stages 2–10, by strategy):

| | Each card | At least one of the four |
| --- | --- | --- |
| Cloud | 28–34% (32% on average) | 73–81% |
| Frodo | 25–26% | 67–70% |

**The road as designed (2.1).** One run (seed 5000) taking the highest-value pack, the first blessing at each camp, and each villain on their stage's AI; 12 games per stage (one standard error is about 14 points). A Hard AI game takes about 1.2 seconds, against about 30 ms on the Normal AI.

| Win % by stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Cloud | 100 | 92 | 42 H | 50 H | 17 H | 50 H | 42 H | 50 H | 33 H | 33 H |
| Frodo | 67 | 100 | 50 | 50 H | 33 H | 33 H | 42 H | 42 H | 25 H | 0 H |

H: the villain plays on the Hard AI.

**Other figures.** The starting decks in 2.6 use seed 12345; the pack contents and repeats in 2.3–2.5 come from the run with seed 5000, taking the highest-value pack. Path sizes in 4.1 come from rough tags on card text and types, and the counts of Commander-deck cards in 4.9c from cards that appear in those decks and in no other list in `sets.js` or `official.json`. Both still need checking by hand.
