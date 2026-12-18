// PYRE — every card you hold is burning.
// Play a card within 4 turns or it burns in your hand and deals its
// burn value to YOU. The twist is the whole game: a King is 13 damage
// now, or 5 damage to yourself in four turns. Hoarding is suicide.

export const TITLE = 'PYRE';
export const SUBTITLE = 'every card you hold is burning — play it in 4 turns or it burns YOU';

export const LIFE = 55;          // both duelists start here
export const HAND_SIZE = 5;      // draw back up to this each turn
export const FUSE_TURNS = 4;     // turns a card survives in hand before it burns
export const KINDLING_BONUS = 3; // extra damage when your suit matches the pyre card
export const TOSS_SHIELD = 2;    // shield gained by tossing a card into the pyre

// Suits are renamed for the fire table; glyphs stay readable at a glance.
export const SUITS = [
  { id: 'ember', glyph: '♥', name: 'Ember', color: '#d92d20' },
  { id: 'wave', glyph: '♦', name: 'Wave', color: '#d92d20' },
  { id: 'leaf', glyph: '♣', name: 'Leaf', color: '#1d2733' },
  { id: 'stone', glyph: '♠', name: 'Stone', color: '#1d2733' },
];

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// Face cards bend the duel instead of just hitting harder.
export const FACE_TEXT = {
  J: 'WARD +8',
  Q: 'MEND +8',
  K: 'heavy hit',
  A: 'wild suit',
};

export function rankValue(rank) {
  if (rank === 'A') return 11;
  if (rank === 'K') return 13;
  if (rank === 'Q') return 10;
  if (rank === 'J') return 8;
  return Number(rank);
}

// What a card deals to its holder when the fuse runs out.
export function burnValue(card) {
  return Math.ceil(rankValue(card.rank) / 3);
}
