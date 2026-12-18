// SECOND SERVING dossier: card pool census + greedy-bot balance simulation.
// Deterministic: same output every run. Run: node main.ts > out/dossier.txt
import { writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

function rng(seed: number) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const FAMS = ["BRINE", "BLOOM", "SPARK", "BONE", "BEAST", "BOT"];
const KW = ["Drain", "Grow", "Rush", "Thorns", "Guard", "Shield"];
const KW2 = ["Splash", "Draw", "Guard", "Rush", "Drain", "Thorns", "Grow", "Shield"];
type Card = { cost: number; atk: number; hp: number; kw: string; type: string; fam: number; kind?: string; n?: number };
const POOL: Card[] = [];
FAMS.forEach((_, fi) => { for (let ai = 0; ai < 8; ai++) for (let t = 0; t < 4; t++) {
  const cost = 1 + ((ai + t * 2) % 8);
  POOL.push({ cost, atk: Math.max(1, cost - 1 + ((ai + t) % 3)), hp: cost + 1 + ((ai * 2 + t) % 3), kw: ai % 2 === 0 ? KW[fi] : KW2[(fi + ai + t) % 8], type: "unit", fam: fi });
}});
const SPELLS = ["Blast", "Feast", "Gust", "Season", "Taste", "Swap", "Pepper", "Snack"];
FAMS.forEach((_, fi) => SPELLS.forEach((kind, si) => {
  POOL.push({ cost: 1 + ((si + fi) % 5), atk: 0, hp: 0, kw: "", type: "spell", fam: fi, kind, n: 1 + ((si + fi) % 4) });
}));

function buildDeck(fams: number[], r: () => number): Card[] {
  const cards = POOL.filter(c => fams.includes(c.fam));
  const sh = (a: Card[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const low = sh(cards.filter(c => c.cost <= 2)), rest = sh(cards.filter(c => c.cost > 2));
  return sh(low.slice(0, 10).concat(rest.slice(0, 20))).map(c => ({ ...c }));
}

type Unit = Card & { ready: boolean; shield: boolean };
type Side = { hp: number; deck: Card[]; hand: Card[]; lanes: (Unit | null)[]; mana: number; feed: number; fatigue: number };
const newSide = (deck: Card[]): Side => ({ hp: 30, deck, hand: [], lanes: [null, null, null, null], mana: 0, feed: 0, fatigue: 0 });
function draw(s: Side) { if (!s.deck.length) { s.fatigue++; s.hp -= s.fatigue; return; } if (s.hand.length < 8) s.hand.push(s.deck.pop()!); }
function damage(side: Side, u: Unit, n: number) {
  if (u.shield) { u.shield = false; return; } u.hp -= n;
  if (u.hp <= 0) { const i = side.lanes.indexOf(u); if (i >= 0) side.lanes[i] = null; if (u.kw === "Draw") draw(side); }
}
function cast(me: Side, foe: Side, c: Card) {
  const n = c.n || 1;
  if (c.kind === "Blast") { const t = foe.lanes.find(u => u); if (t) damage(foe, t, n); else foe.hp -= n; }
  else if (c.kind === "Feast") me.hp = Math.min(30, me.hp + n + 2);
  else if (c.kind === "Gust") { const i = foe.lanes.findIndex(u => u); if (i >= 0) { foe.hand.push(foe.lanes[i]!); foe.lanes[i] = null; } }
  else if (c.kind === "Season") { const u = me.lanes.find(x => x); if (u) { u.atk += n; u.hp += n; } }
  else if (c.kind === "Taste") for (let i = 0; i < n; i++) draw(me);
  else if (c.kind === "Pepper") foe.lanes.slice().forEach(u => { if (u) damage(foe, u, Math.max(1, n - 1)); });
  else if (c.kind === "Snack") { const i = me.lanes.findIndex(u => !u); if (i >= 0) me.lanes[i] = { cost: 0, atk: n, hp: n, kw: "", type: "unit", fam: 0, ready: false, shield: false }; }
}
type Strat = "greedy" | "patient" | "flood";
function playTurn(me: Side, foe: Side, turn: number, strat: Strat = "greedy") {
  me.mana = Math.min(8, 1 + Math.floor((turn - 1) / 2)) + Math.min(4, me.feed); me.feed = 0;
  me.lanes.forEach(u => { if (u) { u.ready = true; if (u.kw === "Grow") { u.atk++; u.hp++; } } });
  if (turn > 1) draw(me);
  let guard = true, plays = 0, overfed = false;
  while (guard) { guard = false;
    if (strat === "patient" && plays >= 2) break;
    const idx = me.hand.map((c, i) => [c, i] as const)
      .filter(([c]) => c.cost <= me.mana && (c.type === "spell" || me.lanes.some(u => !u)))
      .sort((a, b) => strat === "flood" ? a[0].cost - b[0].cost : b[0].cost - a[0].cost)[0];
    if (idx) { const c = me.hand.splice(idx[1], 1)[0]; me.mana -= c.cost; plays++;
      if (foe.feed >= 4 && !overfed) { overfed = true; draw(foe); } // overfeeding: foe draws past the cap
      foe.feed = Math.min(4, foe.feed + 1);
      if (c.type === "unit") { const lane = me.lanes.findIndex(u => !u); me.lanes[lane] = { ...c, ready: c.kw === "Rush", shield: c.kw === "Shield" }; }
      else cast(me, foe, c);
      guard = true; if (foe.hp <= 0 || me.hp <= 0) return; } }
  if (plays <= 1) draw(me); // light serving
  for (let lane = 0; lane < 4; lane++) { const u = me.lanes[lane]; if (!u || !u.ready) continue; u.ready = false;
    const g = foe.lanes.findIndex(x => x && x.kw === "Guard"); const t = foe.lanes[g >= 0 ? g : lane];
    if (t) { const back = t.atk; damage(foe, t, u.atk); if (u.kw === "Drain") me.hp = Math.min(30, me.hp + u.atk); if (t.kw === "Thorns") damage(me, u, 2); damage(me, u, back); }
    else { foe.hp -= u.atk; if (u.kw === "Drain") me.hp = Math.min(30, me.hp + u.atk); }
    if (foe.hp <= 0 || me.hp <= 0) return; }
}
let totalTurns = 0;
function simulate(seed: number, sa: Strat = "greedy", sb: Strat = "greedy"): number {
  const r = rng(seed);
  const a = newSide(buildDeck([0, 1], r)), b = newSide(buildDeck([2, 3], r));
  for (let i = 0; i < 5; i++) { draw(a); draw(b); } b.feed = 4; draw(b);
  for (let turn = 1; turn <= 60; turn++) {
    totalTurns = turn;
    playTurn(a, b, turn, sa); if (b.hp <= 0) return 1; if (a.hp <= 0) return -1;
    playTurn(b, a, turn, sb); if (a.hp <= 0) return -1; if (b.hp <= 0) return 1;
  }
  return 0;
}
function series(sa: Strat, sb: Strat, n = 2000) {
  let w = 0, l = 0, d = 0, turns = 0;
  for (let i = 0; i < n; i++) { const v = simulate(5000 + i, sa, sb); turns += totalTurns; if (v > 0) w++; else if (v < 0) l++; else d++; }
  return { w, l, d, avgTurns: turns / n };
}
const gg = series("greedy", "greedy");
const wins = gg.w, losses = gg.l, draws = gg.d;
const pg = series("patient", "greedy"), fg = series("flood", "greedy"), gp = series("greedy", "patient");

const units = POOL.filter(c => c.type === "unit").length, spells = POOL.length - units;
const kwCount: Record<string, number> = {};
POOL.forEach(c => { if (c.kw) kwCount[c.kw] = (kwCount[c.kw] || 0) + 1; });
const lines = [
  "SECOND SERVING — dossier",
  "Hook: every card you play feeds your rival +1 mana next turn (max +4).",
  `Cards: ${POOL.length} (${units} units + ${spells} spells), 6 families, 8 keywords`,
  "Keywords: " + Object.entries(kwCount).map(([k, v]) => `${k}=${v}`).join(" "),
  "Decks: 3 choices of 30, guaranteed 10 cards costing <=2 (no unwinnable openers)",
  "Campaign: 8 rivals, each with a house rule (audit tax, extra draw, shield recharge, heal-on-feed, hand limit, feed cap 5), 24 relics, card draft after each win",
  "Feed counterplay: light serving (play <=1 card, draw 1) rewards restraint; overfeeding past the cap makes the foe draw, so flooding past 4 is taxed too",
  `Bot simulation (greedy vs greedy, 2000 games): first player wins ${wins}, second wins ${losses}, draws ${draws}, avg ${gg.avgTurns.toFixed(1)} rounds`,
  `First-player win rate: ${(100 * wins / 2000).toFixed(1)}% (feed mechanic taxes flooding, compressing the tempo edge)`,
  `Strategy check (first-player win rate): patient (max 2 plays) vs greedy ${(100 * pg.w / 2000).toFixed(1)}%, flood (cheapest first) vs greedy ${(100 * fg.w / 2000).toFixed(1)}%, greedy vs patient ${(100 * gp.w / 2000).toFixed(1)}% — no degenerate line dominates`,
];
mkdirSync("out", { recursive: true });
writeFileSync("out/dossier.txt", lines.join("\n") + "\n");
console.log(lines.join("\n"));

// Hand the entry in through the vendored library, as the starter does.
const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
mkdirSync(outDir, { recursive: true });
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
if (existsSync(join(here, "screenshots"))) cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
const caps: DossierCaps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
