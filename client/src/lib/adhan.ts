/**
 * Adhan playback. If /adhan.mp3 exists it is played; otherwise (or if it cannot be
 * decoded) a soft three-tone chime is synthesised so the alert is never silent.
 */
let audio: HTMLAudioElement | null = null;
let context: AudioContext | null = null;
let timers: number[] = [];

export function stopAdhan() {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    audio = null;
  }
  timers.forEach(id => window.clearTimeout(id));
  timers = [];
  if (context) {
    context.close().catch(() => {});
    context = null;
  }
}

function chime() {
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  context = new AudioCtx();
  const ctx = context;
  const notes = [659.25, 587.33, 523.25]; // E5, D5, C5
  notes.forEach((frequency, index) => {
    const start = ctx.currentTime + index * 1.4;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.3);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + 1.4);
  });
  timers.push(window.setTimeout(stopAdhan, notes.length * 1400 + 300));
}

/** Returns false only when the browser blocked playback (no user gesture yet). */
export async function playAdhan(): Promise<boolean> {
  stopAdhan();
  const element = new Audio("/adhan.mp3");
  audio = element;
  element.addEventListener("ended", () => {
    if (audio === element) audio = null;
  });
  try {
    await element.play();
    return true;
  } catch (error) {
    audio = null;
    if ((error as DOMException)?.name === "NotAllowedError") return false;
    try {
      chime();
      return true;
    } catch {
      return false;
    }
  }
}
