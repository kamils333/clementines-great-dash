// Every sound in the game is synthesized with the Web Audio API on the fly: no audio files are
// shipped. The engine starts lazily on the first user gesture (autoplay policies block it
// otherwise) and every voice runs through a single gain node so Mute mutes everything at once.

let audioCtx = null;
let masterGain = null;
let muted = false;

function ensureContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  audioCtx = new Ctx();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
  return audioCtx;
}

export function resumeAudio() {
  const ctx = ensureContext();
  if (ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.35) {
  if (!audioCtx) return;
  const ctx = audioCtx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  const now = ctx.currentTime;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + duration * 0.15);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(masterGain);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noiseBurst(duration, gainPeak = 0.3) {
  if (!audioCtx) return;
  const ctx = audioCtx;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = gainPeak;
  source.connect(gain).connect(masterGain);
  source.start();
}

export function playFootstep() {
  tone(140, 90, 0.08, 'triangle', 0.08);
}

export function playGobble() {
  tone(320, 180, 0.22, 'sawtooth', 0.22);
  setTimeout(() => tone(260, 150, 0.18, 'sawtooth', 0.18), 110);
}

export function playCornChime() {
  tone(880, 1320, 0.14, 'sine', 0.2);
}

export function playAcornChime() {
  tone(660, 1760, 0.26, 'sine', 0.26);
  setTimeout(() => tone(990, 1980, 0.2, 'sine', 0.18), 90);
}

export function playHitThud() {
  noiseBurst(0.18, 0.4);
  tone(120, 50, 0.22, 'square', 0.25);
}

export function playDangerRiser(level) {
  tone(200 + level * 30, 500 + level * 60, 0.3, 'sawtooth', 0.12);
}

export function playVictoryFanfare() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((freq, i) => setTimeout(() => tone(freq, freq, 0.25, 'triangle', 0.25), i * 140));
}

export function playCaughtSting() {
  tone(220, 60, 0.6, 'sawtooth', 0.3);
}

export function playDogBark() {
  tone(180, 140, 0.12, 'square', 0.3);
  setTimeout(() => tone(170, 120, 0.1, 'square', 0.25), 130);
}

export function playUiClick() {
  tone(440, 620, 0.07, 'square', 0.15);
}
