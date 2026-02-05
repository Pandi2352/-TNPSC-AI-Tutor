import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
import GLTFTalkingAvatar from './GLTFTalkingAvatar';
import WebGLTalkingHead from './WebGLTalkingHead';

type NoteLanguage = 'en' | 'ta' | 'mix';
type SpeakMode = 'topic' | 'eli5';
type CoachVariant = 'inline' | 'fullscreen' | 'immersive';

interface TalkingHeadCoachProps {
  topicName: string;
  language: NoteLanguage;
  summaryText: string;
  eli5Text?: string;
  variant?: CoachVariant;
}

interface SpeechQueue {
  chunks: string[];
  index: number;
  mode: SpeakMode;
}

const speakingLangMap: Record<NoteLanguage, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  mix: 'en-IN',
};

const maxSpeechLength = 2500;
const speechChunkSize = 150;
const chunkRetryLimit = 2;

const sanitizeSpeechText = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/[^\S\r\n]+/g, ' ')
    .trim()
    .slice(0, maxSpeechLength);

const chunkSpeechText = (text: string, maxChunkLength = speechChunkSize) => {
  if (text.length <= maxChunkLength) return [text];

  const sentences = text.split(/(?<=[.?!:;])\s+/).map((entry) => entry.trim()).filter(Boolean);
  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of sentences) {
    if (!buffer) {
      if (sentence.length <= maxChunkLength) {
        buffer = sentence;
      } else {
        for (let index = 0; index < sentence.length; index += maxChunkLength) {
          chunks.push(sentence.slice(index, index + maxChunkLength));
        }
      }
      continue;
    }

    if (buffer.length + sentence.length + 1 <= maxChunkLength) {
      buffer += ` ${sentence}`;
      continue;
    }

    chunks.push(buffer);
    if (sentence.length <= maxChunkLength) {
      buffer = sentence;
    } else {
      for (let index = 0; index < sentence.length; index += maxChunkLength) {
        chunks.push(sentence.slice(index, index + maxChunkLength));
      }
      buffer = '';
    }
  }

  if (buffer) chunks.push(buffer);
  return chunks.length > 0 ? chunks : [text];
};

const getLipSyncFromChar = (char: string) => {
  const lowered = char.toLowerCase();
  if ('a'.includes(lowered)) return 0.95;
  if ('eiy'.includes(lowered)) return 0.72;
  if ('ou'.includes(lowered)) return 0.84;
  if ('fv'.includes(lowered)) return 0.48;
  if ('mbp'.includes(lowered)) return 0.2;
  if ('sztdnlr'.includes(lowered)) return 0.36;
  return 0.5;
};

const pickVoice = (voices: SpeechSynthesisVoice[], langCode: string) => {
  const prefix = langCode.split('-')[0];
  const regionalVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix.toLowerCase()));
  if (regionalVoices.length === 0) return null;

  return (
    regionalVoices.find((voice) => /google|microsoft|india|tamil/i.test(voice.name)) ||
    regionalVoices[0]
  );
};

const avatarModelUrl =
  import.meta.env.VITE_READY_PLAYER_ME_MODEL_URL ||
  'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb';

const TalkingHeadCoach = ({
  topicName,
  language,
  summaryText,
  eli5Text,
  variant = 'inline',
}: TalkingHeadCoachProps) => {
  const [speaking, setSpeaking] = useState(false);
  const [mode, setMode] = useState<'topic' | 'eli5' | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [lipSyncStrength, setLipSyncStrength] = useState(0);

  const speechTokenRef = useRef(0);
  const queueRef = useRef<SpeechQueue | null>(null);
  const retryMapRef = useRef<Record<number, number>>({});
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const boundarySeenRef = useRef(false);
  const watchdogTimerRef = useRef<number | null>(null);
  const fallbackMouthTimerRef = useRef<number | null>(null);
  const mouthRelaxTimerRef = useRef<number | null>(null);
  const nextChunkTimerRef = useRef<number | null>(null);

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isFullscreen = variant === 'fullscreen';
  const isImmersive = variant === 'immersive';

  const topicSpeech = useMemo(() => sanitizeSpeechText(summaryText), [summaryText]);
  const eli5Speech = useMemo(() => sanitizeSpeechText(eli5Text || ''), [eli5Text]);

  const clearTimers = useCallback(() => {
    if (watchdogTimerRef.current) {
      window.clearInterval(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
    if (fallbackMouthTimerRef.current) {
      window.clearInterval(fallbackMouthTimerRef.current);
      fallbackMouthTimerRef.current = null;
    }
    if (mouthRelaxTimerRef.current) {
      window.clearTimeout(mouthRelaxTimerRef.current);
      mouthRelaxTimerRef.current = null;
    }
    if (nextChunkTimerRef.current) {
      window.clearTimeout(nextChunkTimerRef.current);
      nextChunkTimerRef.current = null;
    }
  }, []);

  const finishPlayback = useCallback((token: number) => {
    if (token !== speechTokenRef.current) return;
    clearTimers();
    activeUtteranceRef.current = null;
    queueRef.current = null;
    retryMapRef.current = {};
    boundarySeenRef.current = false;
    setLipSyncStrength(0);
    setSpeaking(false);
    setMode(null);
  }, [clearTimers]);

  const stopSpeech = useCallback((keepError = false) => {
    if (!isSupported) return;
    speechTokenRef.current += 1;
    window.speechSynthesis.cancel();
    clearTimers();
    queueRef.current = null;
    retryMapRef.current = {};
    activeUtteranceRef.current = null;
    boundarySeenRef.current = false;
    setSpeaking(false);
    setMode(null);
    setLipSyncStrength(0);
    if (!keepError) setVoiceError(null);
  }, [clearTimers, isSupported]);

  const startFallbackMouthMotion = useCallback(() => {
    if (fallbackMouthTimerRef.current) return;
    fallbackMouthTimerRef.current = window.setInterval(() => {
      if (!boundarySeenRef.current) {
        setLipSyncStrength(0.22 + Math.random() * 0.6);
      }
    }, 120);
  }, []);

  const scheduleMouthRelax = useCallback(() => {
    if (mouthRelaxTimerRef.current) {
      window.clearTimeout(mouthRelaxTimerRef.current);
    }
    mouthRelaxTimerRef.current = window.setTimeout(() => {
      setLipSyncStrength(0.08);
      boundarySeenRef.current = false;
    }, 110);
  }, []);

  const scheduleNextChunk = useCallback((callback: () => void, delayMs = 90) => {
    if (nextChunkTimerRef.current) {
      window.clearTimeout(nextChunkTimerRef.current);
    }
    nextChunkTimerRef.current = window.setTimeout(callback, delayMs);
  }, []);

  const playQueueChunk = useCallback((token: number) => {
    if (!isSupported || token !== speechTokenRef.current) return;

    const queue = queueRef.current;
    if (!queue) {
      finishPlayback(token);
      return;
    }

    if (queue.index >= queue.chunks.length) {
      finishPlayback(token);
      return;
    }

    const chunkText = queue.chunks[queue.index];
    if (!chunkText) {
      queue.index += 1;
      scheduleNextChunk(() => playQueueChunk(token), 20);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunkText);
    utterance.lang = speakingLangMap[language];
    utterance.voice = selectedVoice;
    utterance.rate = language === 'ta' ? 0.9 : 0.95;
    utterance.pitch = 1;

    utterance.onstart = () => {
      if (token !== speechTokenRef.current) return;
      activeUtteranceRef.current = utterance;
      setSpeaking(true);
      setMode(queue.mode);
      startFallbackMouthMotion();
    };

    utterance.onboundary = (event) => {
      if (token !== speechTokenRef.current) return;
      const index = Math.min(chunkText.length - 1, Math.max(0, event.charIndex || 0));
      const boundaryChar = chunkText[index] || 'a';
      boundarySeenRef.current = true;
      setLipSyncStrength(getLipSyncFromChar(boundaryChar));
      scheduleMouthRelax();
    };

    utterance.onend = () => {
      if (token !== speechTokenRef.current) return;
      activeUtteranceRef.current = null;
      queue.index += 1;
      setLipSyncStrength(0.1);
      scheduleNextChunk(() => playQueueChunk(token), 80);
    };

    utterance.onerror = () => {
      if (token !== speechTokenRef.current) return;
      activeUtteranceRef.current = null;
      const retries = retryMapRef.current[queue.index] || 0;

      if (retries < chunkRetryLimit) {
        retryMapRef.current[queue.index] = retries + 1;
        scheduleNextChunk(() => playQueueChunk(token), 120);
        return;
      }

      queue.index += 1;
      setVoiceError('Audio had minor interruption. Continuing playback automatically.');
      scheduleNextChunk(() => playQueueChunk(token), 60);
    };

    activeUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [
    finishPlayback,
    isSupported,
    language,
    scheduleMouthRelax,
    scheduleNextChunk,
    selectedVoice,
    startFallbackMouthMotion,
  ]);

  useEffect(() => {
    if (!isSupported) return undefined;

    const synth = window.speechSynthesis;
    const syncVoices = () => {
      const voices = synth.getVoices();
      setSelectedVoice(pickVoice(voices, speakingLangMap[language]));
    };

    syncVoices();
    synth.addEventListener('voiceschanged', syncVoices);
    return () => {
      synth.removeEventListener('voiceschanged', syncVoices);
      stopSpeech();
    };
  }, [isSupported, language, stopSpeech]);

  useEffect(() => {
    if (!isSupported || !speaking) return undefined;

    watchdogTimerRef.current = window.setInterval(() => {
      const token = speechTokenRef.current;
      const queue = queueRef.current;
      if (!queue) return;

      if (!window.speechSynthesis.speaking && !activeUtteranceRef.current) {
        playQueueChunk(token);
      }
    }, 850);

    return () => {
      if (watchdogTimerRef.current) {
        window.clearInterval(watchdogTimerRef.current);
        watchdogTimerRef.current = null;
      }
    };
  }, [isSupported, playQueueChunk, speaking]);

  const beginSpeak = (text: string, speakMode: SpeakMode) => {
    if (!isSupported || !text) return;

    stopSpeech();
    setVoiceError(null);
    setLipSyncStrength(0.2);

    const token = speechTokenRef.current;
    queueRef.current = {
      chunks: chunkSpeechText(text),
      index: 0,
      mode: speakMode,
    };

    scheduleNextChunk(() => playQueueChunk(token), 40);
  };

  const wrapperClass = isImmersive
    ? 'w-full h-full flex flex-col xl:flex-row gap-0 md:gap-8'
    : `rounded-3xl border border-cyan-100 bg-gradient-to-br from-cyan-50 via-sky-50 to-indigo-50 ${isFullscreen ? 'p-4 md:p-6 min-h-[calc(100vh-9rem)]' : 'mb-8 p-5 md:p-6'}`;

  const layoutClass = isImmersive
    ? 'flex flex-col xl:flex-row w-full h-full gap-0 md:gap-8 items-stretch'
    : `flex ${isFullscreen ? 'flex-col xl:flex-row' : 'flex-col lg:flex-row'} ${isFullscreen ? 'gap-8' : 'gap-6'} ${isFullscreen ? 'items-stretch' : 'lg:items-center'}`;

  const avatarContainerClass = isImmersive
    ? 'relative mx-auto w-full xl:flex-1 h-[60vh] md:h-[70vh] xl:h-[75vh]'
    : isFullscreen
      ? 'relative mx-auto xl:mx-0 w-full xl:w-[72%] h-[68vh] min-h-[520px]'
      : 'relative mx-auto lg:mx-0 w-40 h-40 md:w-52 md:h-52';

  const panelClass = isImmersive
    ? 'flex-1 xl:w-[25%] xl:max-w-md pt-6 xl:pt-0'
    : isFullscreen
      ? 'flex-1 xl:w-[28%] xl:max-w-md'
      : 'flex-1';

  return (
    <div className={wrapperClass}>
      <div className={layoutClass}>
        <div className={avatarContainerClass}>
          {!isImmersive && <div className="absolute -inset-2 rounded-[28px] bg-gradient-to-br from-cyan-300/45 to-indigo-400/45 blur-xl" />}

          {!avatarFailed ? (
            <GLTFTalkingAvatar
              modelUrl={avatarModelUrl}
              speaking={speaking}
              mode={mode}
              lipSyncStrength={lipSyncStrength}
              className={`relative w-full h-full ${
                isImmersive
                  ? 'rounded-3xl border border-white/10 shadow-2xl'
                  : `border-2 border-cyan-100 shadow-[0_18px_40px_rgba(30,64,175,0.2)] ${isFullscreen ? 'rounded-[26px]' : 'rounded-full'}`
              }`}
              onLoadError={() => setAvatarFailed(true)}
            />
          ) : (
            <WebGLTalkingHead
              speaking={speaking}
              mode={mode}
              className={`relative w-full h-full ${
                isImmersive
                  ? 'rounded-3xl'
                  : `border-2 border-cyan-100 shadow-[0_18px_40px_rgba(30,64,175,0.2)] ${isFullscreen ? 'rounded-[26px]' : 'rounded-full'}`
              }`}
            />
          )}
        </div>

        <div className={panelClass}>
          <p className={`text-xs uppercase tracking-[0.25em] font-black mb-2 ${isImmersive ? 'text-cyan-400' : 'text-cyan-700'}`}>Talking Head Coach</p>
          <h4 className={`${isFullscreen || isImmersive ? 'text-2xl md:text-4xl' : 'text-xl md:text-2xl'} font-black ${isImmersive ? 'text-white' : 'text-slate-900'}`}>{topicName}</h4>
          <p className={`${isFullscreen || isImmersive ? 'text-base mt-3 max-w-2xl' : 'text-sm mt-2'} ${isImmersive ? 'text-slate-300' : 'text-slate-600'}`}>
            GLTF avatar with bone-based lip sync and resilient audio queue. Playback auto-recovers from interruptions.
          </p>

          <div className={`flex flex-wrap gap-3 ${isFullscreen || isImmersive ? 'mt-6' : 'mt-4'}`}>
            <button
              onClick={() => beginSpeak(topicSpeech, 'topic')}
              disabled={!isSupported || !topicSpeech}
              className={`px-4 py-2 rounded-xl font-bold disabled:opacity-50 inline-flex items-center gap-2 ${isImmersive ? 'bg-cyan-500 text-slate-900 hover:bg-cyan-400' : 'bg-cyan-600 text-white hover:bg-cyan-700'}`}
            >
              <Volume2 className="w-4 h-4" />
              Speak Topic
            </button>

            <button
              onClick={() => beginSpeak(eli5Speech, 'eli5')}
              disabled={!isSupported || !eli5Speech}
              className={`px-4 py-2 rounded-xl font-bold disabled:opacity-50 inline-flex items-center gap-2 ${isImmersive ? 'bg-indigo-500 text-white hover:bg-indigo-600' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
            >
              <Mic className="w-4 h-4" />
              Speak ELI5
            </button>

            <button
              onClick={() => stopSpeech()}
              disabled={!isSupported || !speaking}
              className={`px-4 py-2 rounded-xl font-bold disabled:opacity-50 inline-flex items-center gap-2 ${isImmersive ? 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-700' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
          </div>

          {!isSupported && <p className="text-xs text-amber-500 mt-3 font-semibold">Speech synthesis is not supported in this browser.</p>}
          {avatarFailed && <p className="text-xs text-amber-500 mt-3 font-semibold">GLTF model not found. Add your model URL in `VITE_READY_PLAYER_ME_MODEL_URL`.</p>}
          {voiceError && <p className="text-xs text-red-500 mt-3 font-semibold">{voiceError}</p>}
          {speaking && <p className="text-xs text-emerald-500 mt-3 font-semibold">Live narration: {mode === 'eli5' ? 'ELI5 mode' : 'Topic mode'}</p>}
        </div>
      </div>
    </div>
  );
};

export default TalkingHeadCoach;
