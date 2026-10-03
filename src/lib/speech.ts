"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { Lang } from "./types";

/*
  Voice in and voice out, using what the browser already has. No audio ever
  leaves the phone through our server: recognition runs in the browser's own
  engine, and the app only sends the resulting text.

  Speech recognition support is uneven (Chrome and iOS Safari have it, Firefox
  does not), so every screen that uses it also has a text box, where the
  phone keyboard's own dictation mic still works.
*/

// Mexico is the safest Spanish locale across Chrome and iOS dictation and
// understands Rioplatense speech well.
const RECOGNITION_LOCALE: Record<Lang, string> = { es: "es-MX", en: "en-US" };
const VOICE_PREFERENCE: Record<Lang, string[]> = {
  es: ["es-419", "es-MX", "es-US", "es-AR", "es-UY", "es-ES"],
  en: ["en-US", "en-GB"],
};

interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noop = () => () => {};

export function useSpeechSupported(): boolean {
  return useSyncExternalStore(
    noop,
    () => recognitionCtor() !== null,
    () => true,
  );
}

/**
 * Dictation into a piece of text. `onText` receives the full text so far
 * (everything finalized plus the words still being recognized).
 */
export function useDictation(lang: Lang, onText: (text: string, isFinal: boolean) => void) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  useEffect(() => () => recognition.current?.abort(), []);

  const stop = useCallback(() => {
    recognition.current?.stop();
  }, []);

  const start = useCallback(
    (prefix = "") => {
      const Ctor = recognitionCtor();
      if (!Ctor) return;
      recognition.current?.abort();

      const rec = new Ctor();
      rec.lang = RECOGNITION_LOCALE[lang];
      rec.continuous = true;
      rec.interimResults = true;

      let finalText = prefix ? `${prefix.trimEnd()} ` : "";
      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) finalText += `${result[0].transcript.trim()} `;
          else interim += result[0].transcript;
        }
        onTextRef.current((finalText + interim).trim(), interim === "");
      };
      rec.onerror = (event) => {
        if (event.error !== "aborted" && event.error !== "no-speech") {
          console.warn("Speech recognition error:", event.error);
        }
      };
      rec.onend = () => {
        setListening(false);
        onTextRef.current(finalText.trim(), true);
      };

      recognition.current = rec;
      rec.start();
      setListening(true);
    },
    [lang],
  );

  return { listening, start, stop };
}

function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  for (const locale of VOICE_PREFERENCE[lang]) {
    const exact = voices.find((v) => v.lang.replace("_", "-") === locale);
    if (exact) return exact;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith(lang));
}

/** Read text aloud. Must be called from a tap on iOS. */
export function speak(text: string, lang: Lang, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = VOICE_PREFERENCE[lang][0];
  const voice = pickVoice(lang);
  if (voice) utterance.voice = voice;
  utterance.rate = 0.98;
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
