export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking() {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
}

export function speakText(text, onEnd) {
  if (!canSpeak() || !text) return false;
  window.speechSynthesis.cancel();

  // Evita que la voz lea el símbolo "$" como "dólares"
  const spokenText = String(text)
    .replace(/\(\s*\$\s*([\d.,]+)\s*\)/g, (_, num) => `de ${num.replace(/[.,]/g, '')} pesos`)
    .replace(/\$\s*([\d.,]+)/g, (_, num) => `${num.replace(/[.,]/g, '')} pesos colombianos`);

  const utterance = new SpeechSynthesisUtterance(spokenText);
  utterance.lang = 'es-CO';
  utterance.rate = 0.88; // Slightly slower and clearer for older adults
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices();
  const spanishVoice =
    voices.find((v) => v.lang.toLowerCase() === 'es-co') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('es-419')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('es'));

  if (spanishVoice) {
    utterance.voice = spanishVoice;
  }

  if (typeof onEnd === 'function') {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

export function canListen() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startVoiceRecognition({ onResult, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    if (onError) onError('not-supported');
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'es-CO';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    if (onResult) onResult(transcript);
  };

  recognition.onerror = (event) => {
    if (onError) onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    if (onEnd) onEnd();
  };

  recognition.start();
  return recognition;
}
