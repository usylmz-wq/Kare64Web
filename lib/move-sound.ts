// lib/move-sound.ts — Taş sesi ve "düşünme" beklemesi (anlatımlı dersler). Sadece istemcide kullanılır.
// Ses dosyası yok: Web Audio API ile kısa bir tahta "tok" sesi üretilir (paket yok, telif yok).

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// Tek vuruş: kısa gürültü (tahtaya değme) + alçak ton (tahtanın gövdesi)
function knock(c: AudioContext, at: number, vol: number) {
  const len = Math.floor(c.sampleRate * 0.045);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4;
  const noise = c.createBufferSource();
  noise.buffer = buf;
  const band = c.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 1400;
  band.Q.value = 1.1;
  const ng = c.createGain();
  ng.gain.value = vol;
  noise.connect(band).connect(ng).connect(c.destination);
  noise.start(at);

  const tone = c.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(190, at);
  tone.frequency.exponentialRampToValueAtTime(110, at + 0.08);
  const tg = c.createGain();
  tg.gain.setValueAtTime(vol * 0.7, at);
  tg.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
  tone.connect(tg).connect(c.destination);
  tone.start(at);
  tone.stop(at + 0.1);
}

// Taş sesi; taş alındıysa daha güçlü, çift vuruş
export function playMoveSound(capture = false) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01;
  knock(c, t, capture ? 0.9 : 0.55);
  if (capture) knock(c, t + 0.07, 0.45);
}

// İki FEN arasında taş sayısı azaldıysa alma hamlesidir
export function isCapture(beforeFen: string, afterFen: string) {
  const count = (fen: string) => fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
  return count(afterFen) < count(beforeFen);
}

// Rakibin "düşünme" süresi: sabit değil, biraz rastgele (ms)
export function thinkMs(min = 1600, max = 2600) {
  return min + Math.random() * (max - min);
}
