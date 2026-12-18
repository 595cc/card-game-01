# SECOND SERVING — 240 cards, 8 rivals, 24 relics: every card you play feeds your rival +1 mana

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/595cc/card-game-01/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/595cc/card-game-01/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A turn-based card battler with one twist that changes every decision:
**each card you play gives your rival +1 mana next turn (max +4).**
Flood the table with cheap cards and you serve your opponent a feast;
play one huge card and they go hungry. No timer, no hidden rules —
costs, attack, health and keywords are all on the card face.

Two counterplays keep the feed honest both ways:

- **Light serving** — play at most 1 card in a turn and you draw a card.
  Restraint is a real line, not just passing.
- **Overfeeding** — once the feed cap is full, playing more cards makes
  the foe draw instead (once a turn). Flooding past the cap is taxed too.

## Contents
- **240 cards**: 6 families (Brine, Bloom, Spark, Bone, Beast, Bot) ×
  32 units (8 archetypes × 4 tiers) + 48 spells, 8 keywords
  (Guard, Rush, Drain, Thorns, Grow, Shield, Splash, Draw)
- **3 decks** to choose from, 30 cards each, guaranteed low-cost openers
- **8 rivals** in a ladder, each with a house rule shown on the table:
  a pre-seated Guard, an audit tax on your first card, an extra draw
  every turn, recharging Shields, healing whenever you play a card, a
  hand limit of 6, and a Head Chef with feed cap 5 and a heavier deck.
  Later rivals also field heavier decks and play their own style
  (flood / control / aggro).
- **24 relics** and a card draft after each win (or skip the card and
  start the next battle +4 HP)
- 4 lanes per side, fatigue endgame, keyboard + mouse

## Play
Open `game/index.html` in a desktop browser (works from `file://`, offline).
Click a card, click a lane; targeted spells (Blast/Gust/Season) then
ask you to click their target — Blast can also hit the rival directly.
Click a glowing unit, then an enemy unit or the rival to attack
(Guard must be attacked first). Space/Enter ends the turn, number
keys select cards, Esc cancels. Affordable cards glow green; the END
TURN button pulses when nothing is left to do. All 24 relics are
fully wired, and the rival AI paces its plays around the feed: it
holds cheap cards rather than arm you (the flood rival excepted).
Hand cards shrink to fit, so a full hand never leaves the table.

## Dossier
`node main.ts` writes `out/dossier.txt`: card census plus 2000-game
greedy-bot balance simulations (deterministic), including a strategy
check (patient vs flood vs greedy) showing no degenerate line
dominates, and the first-player win rate with second-player
compensation applied.

## Licence
MIT. Original game, names and art (emoji glyphs), built for the
make.fun "best card game" bounty.
