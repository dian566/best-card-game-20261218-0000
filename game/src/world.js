// PYRE duel logic — pure, no DOM. The browser renders this state and a
// node test can play a full match through the same functions.
//
// Rules:
// - You and the Pyre Keeper each start at 55 life, 5 cards in hand.
// - Every card in a hand carries a fuse of 4. At the end of its owner's
//   turn every fuse drops by 1; a card whose fuse hits 0 BURNS: it deals
//   its burn value (ceil(rank/3)) to its own holder and turns to ash.
// - On your turn you play exactly one card (click it, or keys 1-5):
//     number card / K / A : damage = rank value (A=11, K=13)
//     J (WARD)            : +8 shield, no damage
//     Q (MEND)            : heal 8, no damage
//   If the played suit matches the card on top of the pyre, +3 KINDLING
//   damage (Aces are wild and always kindle). The played card becomes
//   the new pyre top.
// - Or TOSS a card into the pyre (T toggles toss mode): no damage, +2
//   shield, and the card can never burn you. Tossing is how you dump a
//   King whose fuse is about to run out — at the cost of your turn.
// - Shield absorbs damage before life. Draw back up to 5 at turn start.
// - The Keeper's hand is face-up: you can see exactly what is about to
//   burn him, and what he is about to hit you with.
// - First duelist to 0 life loses. Burning yourself to death counts.

import { LIFE, HAND_SIZE, FUSE_TURNS, KINDLING_BONUS, TOSS_SHIELD, SUITS, RANKS, rankValue, burnValue } from './config.js';
import { makeRng, shuffle } from './random.js';

let cardSeq = 0;

export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: 'c' + (cardSeq++), rank, suit: suit.id, fuse: FUSE_TURNS });
    }
  }
  return shuffle(rng, deck);
}

export function suitOf(card) {
  return SUITS.find((s) => s.id === card.suit);
}

export function cardName(card) {
  return card.rank + suitOf(card).glyph;
}

function duelist(name) {
  return { name, life: LIFE, shield: 0, hand: [], burned: 0, dealt: 0 };
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    phase: 'title', // title | play | won | lost
    turn: 1,
    you: duelist('YOU'),
    keeper: duelist('PYRE KEEPER'),
    deck: buildDeck(rng),
    ash: [],
    pyreTop: null,
    tossMode: false,
    log: [],
    lastEvent: null, // {kind, side, card, amount, text} for render/audio
    winner: null,
  };
  state.pyreTop = state.deck.pop();
  drawUp(state, state.you);
  drawUp(state, state.keeper);
  return state;
}

export function startDuel(state) {
  if (state.phase === 'title') {
    state.phase = 'play';
    say(state, 'The pyre is lit. Every card in your hand is burning — 4 turns each.');
  }
  return state;
}

function say(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawUp(state, who) {
  while (who.hand.length < HAND_SIZE) {
    if (state.deck.length === 0) {
      // Reshuffle the ash back into a deck; fuses reset on redraw.
      state.deck = shuffle(state.rng, state.ash.map((c) => ({ ...c, fuse: FUSE_TURNS })));
      state.ash = [];
      if (state.deck.length === 0) break;
      say(state, 'The ash is raked back into a fresh deck.');
    }
    const card = state.deck.pop();
    card.fuse = FUSE_TURNS;
    who.hand.push(card);
  }
}

// Damage through shield first. Returns life actually lost.
export function hurt(state, who, amount, source) {
  const absorbed = Math.min(who.shield, amount);
  who.shield -= absorbed;
  const lost = amount - absorbed;
  who.life = Math.max(0, who.life - lost);
  if (who.life <= 0 && state.phase === 'play') {
    state.phase = who === state.you ? 'lost' : 'won';
    state.winner = who === state.you ? 'keeper' : 'you';
    say(state, who === state.you
      ? 'You fall into the ash. The Keeper keeps the fire.'
      : 'The Pyre Keeper collapses. The fire is yours.');
  }
  return { absorbed, lost, source };
}

export function kindles(state, card) {
  return card.rank === 'A' || (state.pyreTop && card.suit === state.pyreTop.suit);
}

// Preview of what playing this card does right now (for hover text).
export function previewPlay(state, card) {
  if (card.rank === 'J') return { kind: 'ward', amount: 8, text: 'WARD: +8 shield' };
  if (card.rank === 'Q') return { kind: 'mend', amount: 8, text: 'MEND: heal 8 life' };
  const base = rankValue(card.rank);
  const bonus = kindles(state, card) ? KINDLING_BONUS : 0;
  return {
    kind: 'hit',
    amount: base + bonus,
    bonus,
    text: 'HIT ' + (base + bonus) + (bonus ? ' (kindle +' + bonus + ')' : ''),
  };
}

function applyPlay(state, actor, foe, card) {
  const preview = previewPlay(state, card);
  if (preview.kind === 'ward') {
    actor.shield += preview.amount;
    say(state, actor.name + ' plays ' + cardName(card) + ' — WARD +' + preview.amount + ' shield.');
  } else if (preview.kind === 'mend') {
    const healed = Math.min(preview.amount, LIFE - actor.life);
    actor.life += healed;
    say(state, actor.name + ' plays ' + cardName(card) + ' — MEND heals ' + healed + '.');
  } else {
    const res = hurt(state, foe, preview.amount, 'hit');
    actor.dealt += preview.amount;
    say(state, actor.name + ' plays ' + cardName(card) + ' — ' + preview.amount + ' damage'
      + (preview.bonus ? ' with kindling' : '')
      + (res.absorbed ? ' (' + res.absorbed + ' absorbed by shield)' : '') + '.');
  }
  state.lastEvent = { kind: preview.kind, side: actor === state.you ? 'you' : 'keeper', card, amount: preview.amount };
  if (state.pyreTop) state.ash.push(state.pyreTop);
  state.pyreTop = card;
}

// End of a duelist's turn: every fuse in their hand ticks down, and any
// card reaching 0 burns its holder. This is the twist doing its work.
export function tickFuses(state, who) {
  const burned = [];
  for (const card of [...who.hand]) {
    card.fuse -= 1;
    if (card.fuse <= 0) {
      who.hand.splice(who.hand.indexOf(card), 1);
      state.ash.push(card);
      who.burned += 1;
      const dmg = burnValue(card);
      hurt(state, who, dmg, 'burn');
      burned.push({ card, dmg });
      say(state, cardName(card) + ' BURNS in ' + who.name + "'s hand — " + dmg + ' damage to its holder!');
      state.lastEvent = { kind: 'burn', side: who === state.you ? 'you' : 'keeper', card, amount: dmg };
      if (state.phase !== 'play') break;
    }
  }
  return burned;
}

// The Keeper's brain: face-up hand, honest priorities.
// 1. Lethal hit if he has one. 2. Mend when hurt. 3. Dump a card about
// to burn him (toss the worst fuse-1 card if it is big). 4. Biggest hit,
// preferring kindling. He never tosses a small card — he eats the burn.
export function keeperChoose(state) {
  const hand = state.keeper.hand;
  const hits = hand.filter((c) => c.rank !== 'J' && c.rank !== 'Q');
  const lethal = hits
    .map((c) => ({ c, p: previewPlay(state, c) }))
    .filter((x) => x.p.amount >= state.you.life + state.you.shield)
    .sort((a, b) => a.p.amount - b.p.amount)[0];
  if (lethal) return { action: 'play', card: lethal.c };

  const mend = hand.find((c) => c.rank === 'Q');
  if (mend && state.keeper.life <= LIFE - 7) return { action: 'play', card: mend };

  const aboutToBurn = hand.filter((c) => c.fuse <= 1 && burnValue(c) >= 4)
    .sort((a, b) => burnValue(b) - burnValue(a))[0];
  const bestHit = hits
    .map((c) => ({ c, p: previewPlay(state, c) }))
    .sort((a, b) => b.p.amount - a.p.amount)[0];
  // If the burning card is not itself the best hit, toss it to be safe.
  if (aboutToBurn && (!bestHit || bestHit.c !== aboutToBurn) && burnValue(aboutToBurn) >= 5) {
    return { action: 'toss', card: aboutToBurn };
  }
  if (bestHit) return { action: 'play', card: bestHit.c };
  const ward = hand.find((c) => c.rank === 'J');
  if (ward) return { action: 'play', card: ward };
  if (mend) return { action: 'play', card: mend };
  return { action: 'toss', card: hand[0] };
}

function takeTurn(state, actor, foe, choice) {
  const idx = actor.hand.indexOf(choice.card);
  if (idx < 0) return false;
  actor.hand.splice(idx, 1);
  if (choice.action === 'toss') {
    actor.shield += TOSS_SHIELD;
    state.ash.push(choice.card);
    say(state, actor.name + ' tosses ' + cardName(choice.card) + ' into the pyre — +' + TOSS_SHIELD + ' shield, and it can never burn them.');
    state.lastEvent = { kind: 'toss', side: actor === state.you ? 'you' : 'keeper', card: choice.card, amount: TOSS_SHIELD };
  } else {
    applyPlay(state, actor, foe, choice.card);
  }
  if (state.phase !== 'play') return true;
  tickFuses(state, actor);
  return true;
}

// Player move: index into your hand. Then the Keeper answers, fuses tick
// on both sides, and both draw back up. Returns false on an illegal move.
export function playerMove(state, handIndex, toss = false) {
  if (state.phase !== 'play') return false;
  const card = state.you.hand[handIndex];
  if (!card) return false;
  takeTurn(state, state.you, state.keeper, { action: toss ? 'toss' : 'play', card });
  state.tossMode = false;
  if (state.phase !== 'play') return true;
  takeTurn(state, state.keeper, state.you, keeperChoose(state));
  if (state.phase !== 'play') return true;
  drawUp(state, state.you);
  drawUp(state, state.keeper);
  state.turn += 1;
  return true;
}

// A simple greedy policy used by the node test (and the ?shot= scenes):
// play the biggest hit, mend when hurt, toss a fuse-1 King rather than
// eat its burn when no hit is worth more.
export function greedyMove(state) {
  const hand = state.you.hand;
  const mend = hand.findIndex((c) => c.rank === 'Q');
  if (mend >= 0 && state.you.life <= LIFE - 8) return { index: mend, toss: false };
  let best = -1; let bestAmount = -1;
  hand.forEach((c, i) => {
    const p = previewPlay(state, c);
    if (p.kind === 'hit' && p.amount > bestAmount) { bestAmount = p.amount; best = i; }
  });
  if (best >= 0) return { index: best, toss: false };
  const ward = hand.findIndex((c) => c.rank === 'J');
  if (ward >= 0) return { index: ward, toss: false };
  if (mend >= 0) return { index: mend, toss: false };
  return { index: 0, toss: true };
}

export function scoreLine(state) {
  return 'Turn ' + state.turn
    + ' · damage dealt ' + state.you.dealt
    + ' · cards burned in your hand ' + state.you.burned
    + ' · in his ' + state.keeper.burned;
}
