import { config } from '~/config';
import { current } from './store';

/**
 * All sounds are made here from filtered noise, so there are no audio files.
 * The browser only starts sound after a tap or a key, and `wake` waits for it.
 */
export type Sound = 'lift' | 'slide' | 'snap' | 'peg';

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function wake() {
  if (!config.parts.sound || !current().sound) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
}

function rustle(
  at: number,
  length: number,
  loud: number,
  low: number,
  high: number,
  sharp = 0.6
) {
  const c = context!;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = noise.getChannelData(0);
    // Slightly brown noise with a grain, closer to linen than to static.
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = last * 0.72 + (Math.random() * 2 - 1) * 0.28;
      data[i] = last * (0.65 + 0.35 * Math.sin(i / 97) * Math.sin(i / 41));
    }
  }
  const source = c.createBufferSource();
  source.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = sharp;
  filter.frequency.setValueAtTime(low, at);
  filter.frequency.linearRampToValueAtTime(high, at + length);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(loud, at + length * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(c.destination);
  source.start(at, Math.random() * 0.5, length + 0.05);
}

function knock(at: number, pitch: number, length: number, loud: number) {
  const c = context!;
  const tone = c.createOscillator();
  tone.type = 'sine';
  tone.frequency.setValueAtTime(pitch, at);
  tone.frequency.exponentialRampToValueAtTime(pitch * 0.55, at + length);
  const gain = c.createGain();
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  tone.connect(gain).connect(c.destination);
  tone.start(at);
  tone.stop(at + length);
}

export function play(sound: Sound) {
  if (!config.parts.sound || !current().sound) return;
  if (!context || context.state !== 'running') return;
  const t = context.currentTime;
  if (sound === 'lift') rustle(t, 0.16, 0.16, 900, 2400);
  else if (sound === 'slide') rustle(t, 0.28, 0.13, 1900, 700);
  else if (sound === 'snap') {
    rustle(t, 0.09, 0.42, 1500, 500, 0.4);
    knock(t, 120, 0.09, 0.2);
  } else {
    // A clothespin: 2 small wooden clicks.
    knock(t, 1750, 0.025, 0.12);
    knock(t + 0.06, 1180, 0.04, 0.14);
    rustle(t + 0.06, 0.05, 0.1, 2600, 1800, 2);
  }
}
