let context: AudioContext | null = null;

/** Phones only allow sound after a tap, so this runs when she ticks a set. */
export function prepareChime() {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    // Lets her own music keep playing underneath.
    if (session) session.type = "ambient";
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
  } catch {
    context = null;
  }
}

/** Two soft bell notes. */
export function chime() {
  if (!context || context.state !== "running") return;
  const start = context.currentTime;
  [659.25, 987.77].forEach((frequency, index) => {
    if (!context) return;
    const at = start + index * 0.17;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.22, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.95);
  });
}

export function buzz(pattern: number | number[] = 12) {
  if ("vibrate" in navigator) navigator.vibrate(pattern);
}
