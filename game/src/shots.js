// Deterministic ?shot= scenes for screenshots/. Each stages a real game
// state through the same world functions a player uses, then freezes it:
//   cover — mid-duel, your King on fuse 1: play it for 16 or it burns you
//   table — a fresh duel table, both hands face-up, fuses ticking
//   win   — the Keeper at 0, victory screen over the table
//   loss  — you burned yourself down, defeat screen over the table
import { newGame, startDuel, playerMove, greedyMove } from './world.js';

function setCard(card, rank, suit, fuse) {
  card.rank = rank; card.suit = suit; card.fuse = fuse;
  return card;
}

export function stageShot(name, seed = 7) {
  const state = newGame(seed);
  if (name === 'title') return state; // title panel over the dealt table
  startDuel(state);

  if (name === 'table') {
    // A couple of honest turns in, so life totals and fuses have moved.
    for (let i = 0; i < 2 && state.phase === 'play'; i++) {
      const m = greedyMove(state);
      playerMove(state, m.index, m.toss);
    }
    state.banner = 'His hand is face-up. Watch both fuses — every card burns in 4 turns.';
    return state;
  }

  if (name === 'cover') {
    // The decision the whole game is about, staged legibly:
    // K♥ on fuse 1 kindles on the 9♥ pyre top for 16 — or burns you for 5.
    state.turn = 6;
    state.you.life = 34; state.you.shield = 2; state.you.dealt = 34; state.you.burned = 1;
    state.keeper.life = 22; state.keeper.shield = 0; state.keeper.dealt = 27; state.keeper.burned = 2;
    setCard(state.pyreTop, '9', 'ember', 3);
    const yours = [['K', 'ember', 1], ['4', 'leaf', 2], ['Q', 'wave', 3], ['7', 'stone', 2], ['A', 'leaf', 3]];
    yours.forEach(([r, s, f], i) => setCard(state.you.hand[i], r, s, f));
    const his = [['10', 'stone', 1], ['J', 'ember', 2], ['5', 'wave', 3], ['8', 'leaf', 2], ['3', 'ember', 3]];
    his.forEach(([r, s, f], i) => setCard(state.keeper.hand[i], r, s, f));
    state.log = [
      'PYRE KEEPER plays 9♥ — 9 damage.',
      'Your K♥ is on its last turn: play it for 16 with kindling, or it burns YOU for 5.',
    ];
    state.banner = 'YOUR KING BURNS NEXT TURN — PLAY IT FOR 16, OR IT HITS YOU FOR 5';
    state.highlight = 0;
    return state;
  }

  if (name === 'win' || name === 'loss') {
    // Play greedy turns until near the end, then stage the finish so the
    // end screen sits over a believable table.
    for (let i = 0; i < 4 && state.phase === 'play'; i++) {
      const m = greedyMove(state);
      playerMove(state, m.index, m.toss);
    }
    state.turn = 11;
    if (name === 'win') {
      state.keeper.life = 0; state.you.life = 17; state.you.shield = 4;
      state.you.dealt = 58; state.keeper.burned = 4; state.you.burned = 2;
      state.phase = 'won'; state.winner = 'you';
      setCard(state.pyreTop, 'K', 'ember', 3);
      state.log = ['YOU play K♥ — 16 damage with kindling.', 'The Pyre Keeper collapses. The fire is yours.'];
    } else {
      state.you.life = 0; state.keeper.life = 24; state.keeper.shield = 2;
      state.you.dealt = 41; state.you.burned = 5; state.keeper.burned = 1;
      state.phase = 'lost'; state.winner = 'keeper';
      setCard(state.pyreTop, '8', 'stone', 3);
      state.log = ['A♥ BURNS in YOUR hand — 4 damage to its holder!', 'You fall into the ash. The Keeper keeps the fire.'];
    }
    return state;
  }

  return state;
}
