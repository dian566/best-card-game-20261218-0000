// Tiny WebAudio synth: card snap, fire crackle, hit thud, burn hiss,
// ward chime, mend arpeggio, win/lose stingers. No audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, filterFreq = 1800, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  snap() { noise(0.07, 0.16, 3200); },
  hit(big = false) { tone(big ? 90 : 130, 0.22, 'triangle', 0.22, 45); noise(0.12, 0.12, 700); },
  burn() { noise(0.5, 0.18, 2400); tone(320, 0.4, 'sawtooth', 0.05, 70); },
  toss() { noise(0.25, 0.1, 1200); tone(220, 0.2, 'sine', 0.06, 330); },
  ward() { tone(523, 0.18, 'sine', 0.1); tone(784, 0.24, 'sine', 0.1, null, 0.09); },
  mend() { [392, 494, 587].forEach((f, i) => tone(f, 0.2, 'sine', 0.09, null, i * 0.09)); },
  kindling() { noise(0.3, 0.14, 2800); tone(660, 0.15, 'triangle', 0.08, 990); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.12, null, i * 0.15)); },
};
