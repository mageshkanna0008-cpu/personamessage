import type { Lang } from '../../shared/types.js';
export function speak(text: string, lang: Lang, onEnd: () => void): string | null {
  if (!('speechSynthesis' in window)) return 'Voice is not supported on this browser';
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
  const voices = speechSynthesis.getVoices();
  const v = voices.find(v => v.lang.replace('_', '-') === u.lang) ?? voices.find(v => v.lang.startsWith(lang));
  if (v) u.voice = v;
  else if (lang === 'ta' && voices.length) return 'No Tamil voice is installed on this device';
  u.rate = 0.95; u.onend = u.onerror = onEnd;
  speechSynthesis.speak(u); return null;
}

// Soft generated chord pad, so no licensed audio files are needed.
let ctx: AudioContext | null = null;
export function setMusic(on: boolean) {
  if (!on) { void ctx?.close(); ctx = null; return; }
  if (ctx) return;
  ctx = new AudioContext();
  const master = ctx.createGain(); master.gain.value = 0.05; master.connect(ctx.destination);
  [130.81, 196, 261.63, 329.63].forEach((f, i) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(), lfo = ctx!.createOscillator(), depth = ctx!.createGain();
    o.frequency.value = f; g.gain.value = 0.3; lfo.frequency.value = 0.05 + i * 0.03; depth.gain.value = 0.25;
    lfo.connect(depth).connect(g.gain); o.connect(g).connect(master); o.start(); lfo.start();
  });
}
