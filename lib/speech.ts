// lib/speech.ts — 19.2 / 20.2 Tarayıcı sesiyle okuma (Web Speech API, paket yok). Sadece istemcide kullanılır.

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking() {
  if (canSpeak()) speechSynthesis.cancel();
}

// Metni Türkçe oku; bitince (ya da iptal edilince) çözülür
export function speak(text: string, rate = 1) {
  return new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "tr-TR";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("tr"));
    if (voice) u.voice = voice;
    u.rate = rate;
    // Bazı tarayıcılar "bitti" olayını göndermeyebilir → en geç okuma süresi + 3 sn sonra devam et
    const safety = setTimeout(resolve, (text.length * 110) / rate + 3000);
    u.onend = u.onerror = () => {
      clearTimeout(safety);
      resolve();
    };
    speechSynthesis.speak(u);
  });
}
