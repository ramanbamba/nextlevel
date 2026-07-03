"use client";

// Web Audio API tone generator — no audio files required.
// All functions are silent when AudioContext is unavailable.

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}

function tone(
  context: AudioContext,
  freq: number,
  startAt: number,
  duration: number,
  volume = 0.25,
  type: OscillatorType = "sine"
) {
  const osc  = context.createOscillator();
  const gain = context.createGain();
  osc.connect(gain);
  gain.connect(context.destination);
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

// Three-note ascending arpeggio — played on a PR.
// C5 → E5 → G5 → C6 (major chord spread over 400 ms).
export function playPRSound() {
  const c = ctx();
  if (!c) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(c, f, c.currentTime + i * 0.1, 0.3, 0.2));
}

// Single soft chime — played on set complete (non-PR).
export function playSetCompleteSound() {
  const c = ctx();
  if (!c) return;
  tone(c, 880, c.currentTime, 0.18, 0.12); // A5
}

// Short low pulse — rest timer elapsed.
export function playRestEndSound() {
  const c = ctx();
  if (!c) return;
  tone(c, 440, c.currentTime, 0.12, 0.15);       // A4
  tone(c, 440, c.currentTime + 0.18, 0.12, 0.15); // A4 (double)
}
