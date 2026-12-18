// PYRE entry point: wires the pure duel logic (world.js) to the DOM
// table (render.js), mouse + keyboard input, and the synth sfx.
// ?seed=N fixes the shuffle; ?shot=cover|table|win|loss stages the
// deterministic screenshot scenes from shots.js.
import { newGame, startDuel, playerMove } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const root = document.getElementById('app');

let state = shot ? stageShot(shot, seed) : newGame(seed);
let busy = false;

function draw() {
  render(root, state, { muted: isMuted() });
  wire();
}

function soundFor(event) {
  if (!event) return;
  if (event.kind === 'burn') sfx.burn();
  else if (event.kind === 'toss') sfx.toss();
  else if (event.kind === 'ward') sfx.ward();
  else if (event.kind === 'mend') sfx.mend();
  else if (event.kind === 'hit') { sfx.snap(); sfx.hit(event.amount >= 13); }
}

function move(index) {
  if (busy || state.phase !== 'play') return;
  busy = true;
  const toss = state.tossMode;
  state.banner = null;
  state.highlight = -1;
  if (playerMove(state, index, toss)) {
    soundFor(state.lastEvent);
    if (state.phase === 'won') sfx.win();
    if (state.phase === 'lost') sfx.lose();
  }
  draw();
  busy = false;
}

function restart() {
  state = newGame((Math.random() * 1e9) | 0);
  startDuel(state);
  sfx.kindling();
  draw();
}

function wire() {
  root.querySelectorAll('.card.clickable').forEach((el) => {
    el.addEventListener('click', () => move(Number(el.dataset.index)));
  });
  const start = root.querySelector('#start-btn');
  if (start) start.addEventListener('click', () => { startDuel(state); sfx.kindling(); draw(); });
  const again = root.querySelector('#again-btn');
  if (again) again.addEventListener('click', restart);
  const tossBtn = root.querySelector('#toss-btn');
  if (tossBtn) tossBtn.addEventListener('click', () => { state.tossMode = !state.tossMode; draw(); });
  const muteBtn = root.querySelector('#mute-btn');
  if (muteBtn) muteBtn.addEventListener('click', () => { setMuted(!isMuted()); draw(); });
  const restartBtn = root.querySelector('#restart-btn');
  if (restartBtn) restartBtn.addEventListener('click', restart);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) {
    startDuel(state); sfx.kindling(); draw(); return;
  }
  if (key >= '1' && key <= '5') move(Number(key) - 1);
  else if (key === 't') { state.tossMode = !state.tossMode; draw(); }
  else if (key === 'm') { setMuted(!isMuted()); draw(); }
  else if (key === 'r') restart();
});

draw();
