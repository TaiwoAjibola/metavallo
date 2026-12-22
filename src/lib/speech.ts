/** Small wrappers around the Web Speech API, with graceful fallbacks. */

type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}

function recognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function speechInputSupported(): boolean {
  return Boolean(recognitionCtor())
}

export function speechOutputSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function listenOnce(handlers: {
  onResult: (text: string) => void
  onError?: (message: string) => void
  onEnd?: () => void
}): () => void {
  const Ctor = recognitionCtor()
  if (!Ctor) {
    handlers.onError?.('Voice input is not supported in this browser.')
    return () => {}
  }
  const recognition = new Ctor()
  recognition.lang = navigator.language || 'en-NG'
  recognition.interimResults = false
  recognition.maxAlternatives = 1
  recognition.continuous = false
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript ?? ''
    if (transcript) handlers.onResult(transcript)
  }
  recognition.onerror = (event) => handlers.onError?.(event.error === 'not-allowed' ? 'Microphone access was blocked.' : 'Could not hear you. Please try again.')
  recognition.onend = () => handlers.onEnd?.()
  try {
    recognition.start()
  } catch {
    handlers.onError?.('Voice input is already running.')
  }
  return () => {
    try {
      recognition.stop()
    } catch {
      /* ignore */
    }
  }
}

export function speak(text: string) {
  if (!speechOutputSupported()) return
  const plain = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[#*_`>]/g, '')
    .replace(/\n+/g, '. ')
    .slice(0, 4000)
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(plain)
  utterance.lang = navigator.language || 'en-NG'
  utterance.rate = 0.98
  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if (speechOutputSupported()) window.speechSynthesis.cancel()
}
