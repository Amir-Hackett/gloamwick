// Small sounds made in code with Web Audio: no sound files. Silent until the first click or key,
// as browsers require, and silent in screenshot replays.

const TONES = {
  card: { freq: 520, to: 780, dur: 0.08, type: 'triangle', gain: 0.08 },
  hit: { freq: 160, to: 60, dur: 0.16, type: 'sawtooth', gain: 0.12 },
  clink: { freq: 900, to: 700, dur: 0.07, type: 'square', gain: 0.05 },
  block: { freq: 300, to: 420, dur: 0.1, type: 'triangle', gain: 0.08 },
  burn: { freq: 220, to: 140, dur: 0.2, type: 'sawtooth', gain: 0.06 },
  break: { freq: 880, to: 220, dur: 0.35, type: 'square', gain: 0.1 },
  turn: { freq: 392, to: 523, dur: 0.18, type: 'sine', gain: 0.08 },
  win: { freq: 523, to: 1046, dur: 0.5, type: 'triangle', gain: 0.1 },
};

export function createSound(enabled) {
  let audio = null;

  function unlock() {
    if (!enabled || audio) return;
    try {
      audio = new AudioContext();
    } catch {
      audio = null;
    }
  }

  function play(name, at = 0) {
    if (!audio) return;
    const tone = TONES[name];
    const start = audio.currentTime + at;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.freq, start);
    osc.frequency.exponentialRampToValueAtTime(tone.to, start + tone.dur);
    gain.gain.setValueAtTime(tone.gain, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + tone.dur + 0.02);
  }

  return { unlock, play, later: (delay, name) => play(name, delay) };
}
