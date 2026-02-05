import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Maximize2, X, User, Sparkles, Volume2, Square, Mic, Palette } from 'lucide-react';
import ThreeJSTalkingHead from '../../components/ThreeJSTalkingHead';
import api from '../../services/api';

interface Topic {
  _id: string;
  name: string;
  notes: {
    en: string;
    ta: string;
    mix: string;
  };
}

type NoteLanguage = 'en' | 'ta' | 'mix';
type SpeakMode = 'topic' | 'eli5';

// Avatar presets with different color combinations
const avatarPresets = [
  {
    id: 'alex',
    name: 'Alex',
    skinColor: '#e8beac',
    eyeColor: '#4a3728',
    hairColor: '#2c1810',
    gradient: 'from-amber-500 to-orange-600',
  },
  {
    id: 'maya',
    name: 'Maya',
    skinColor: '#d4a574',
    eyeColor: '#2d1f1a',
    hairColor: '#1a1a1a',
    gradient: 'from-purple-500 to-pink-600',
  },
  {
    id: 'raj',
    name: 'Raj',
    skinColor: '#c68642',
    eyeColor: '#3d2314',
    hairColor: '#0a0a0a',
    gradient: 'from-cyan-500 to-blue-600',
  },
  {
    id: 'priya',
    name: 'Priya',
    skinColor: '#b5651d',
    eyeColor: '#1a1209',
    hairColor: '#0d0d0d',
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'sam',
    name: 'Sam',
    skinColor: '#fcd5c5',
    eyeColor: '#4169e1',
    hairColor: '#8b4513',
    gradient: 'from-rose-500 to-red-600',
  },
  {
    id: 'lee',
    name: 'Lee',
    skinColor: '#f5deb3',
    eyeColor: '#2f1f0f',
    hairColor: '#000000',
    gradient: 'from-indigo-500 to-violet-600',
  },
];

const speakingLangMap: Record<NoteLanguage, string> = {
  en: 'en-US',
  ta: 'ta-IN',
  mix: 'en-IN',
};

const stripHtml = (input: string) => {
  if (!input) return '';
  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div>${input}</div>`, 'text/html');
  return parsed.body.textContent?.replace(/\s+/g, ' ').trim() || '';
};

const AvatarStudioPage = () => {
  const navigate = useNavigate();
  const { topicId } = useParams();
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [language, setLanguage] = useState<NoteLanguage>('en');
  const [selectedAvatar, setSelectedAvatar] = useState(avatarPresets[0]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [mode, setMode] = useState<SpeakMode | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>([0, 0, 0, 0, 0]);
  const [avatarReady, setAvatarReady] = useState(false);

  const mainAvatarRef = useRef<HTMLDivElement>(null);
  const fullscreenAvatarRef = useRef<HTMLDivElement>(null);
  const audioLevelIntervalRef = useRef<number | null>(null);

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    const fetchTopic = async () => {
      try {
        const [topicRes, meRes] = await Promise.all([
          api.get(`/syllabus/topics/${topicId}`),
          api.get('/auth/me'),
        ]);
        setTopic(topicRes.data);
        const userLanguage = meRes.data.preferredLanguage;
        if (userLanguage === 'en' || userLanguage === 'ta' || userLanguage === 'mix') {
          setLanguage(userLanguage);
        }
      } catch (err) {
        console.error('Failed to load avatar studio topic', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTopic();
  }, [topicId]);

  const scriptText = useMemo(() => {
    if (!topic) return '';
    return stripHtml(topic.notes[language]);
  }, [topic, language]);

  const topicSpeech = useMemo(() => {
    const text = scriptText?.slice(0, 1000) || '';
    if (!text) {
      return 'Hello! I am your AI tutor. Welcome to the learning session. Let me help you understand this topic better. Feel free to ask any questions.';
    }
    return text;
  }, [scriptText]);

  const startAudioVisualization = useCallback(() => {
    if (audioLevelIntervalRef.current) return;
    audioLevelIntervalRef.current = window.setInterval(() => {
      setAudioLevels(() => Array(5).fill(0).map(() => 0.2 + Math.random() * 0.8));
    }, 100);
  }, []);

  const stopAudioVisualization = useCallback(() => {
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }
    setAudioLevels([0, 0, 0, 0, 0]);
  }, []);

  const getActiveAvatar = useCallback(() => {
    return (isFullscreen ? fullscreenAvatarRef.current : mainAvatarRef.current) as any;
  }, [isFullscreen]);

  const stopSpeech = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }

    const avatar = getActiveAvatar();
    avatar?.stopSpeaking?.();

    stopAudioVisualization();
    setSpeaking(false);
    setMode(null);
  }, [isSupported, getActiveAvatar, stopAudioVisualization]);

  const beginSpeak = useCallback((text: string, speakMode: SpeakMode) => {
    if (!text) return;

    stopSpeech();

    const avatar = getActiveAvatar();
    const speechRate = speakMode === 'eli5' ? 0.85 : 0.9;

    // Start lip sync with the actual text
    avatar?.startSpeaking?.(text, speechRate);

    setSpeaking(true);
    setMode(speakMode);
    startAudioVisualization();

    if (isSupported) {
      const utterance = new SpeechSynthesisUtterance(text);

      const voices = window.speechSynthesis.getVoices();
      const langCode = speakingLangMap[language];
      const preferredVoice = voices.find(v =>
        v.lang.startsWith(langCode.split('-')[0]) && /google|microsoft/i.test(v.name)
      ) || voices.find(v => v.lang.startsWith('en')) || voices[0];

      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.lang = preferredVoice?.lang || langCode;
      utterance.rate = speechRate;
      utterance.pitch = 1;
      utterance.volume = 1;

      // Sync lip animation with speech boundaries
      utterance.onboundary = (event) => {
        if (event.charIndex !== undefined) {
          avatar?.syncToBoundary?.(event.charIndex);
        }
      };

      utterance.onend = () => {
        avatar?.stopSpeaking?.();
        stopAudioVisualization();
        setSpeaking(false);
        setMode(null);
      };

      utterance.onerror = () => {
        avatar?.stopSpeaking?.();
        stopAudioVisualization();
        setSpeaking(false);
        setMode(null);
      };

      setTimeout(() => window.speechSynthesis.speak(utterance), 100);

      // Chrome workaround
      const keepAlive = setInterval(() => {
        if (!window.speechSynthesis.speaking) {
          clearInterval(keepAlive);
          return;
        }
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      }, 200);
      setTimeout(() => clearInterval(keepAlive), 120000);
    } else {
      // No TTS - lip sync will run on its own timing
      const estimatedDuration = text.length * 70 / speechRate;
      setTimeout(() => {
        avatar?.stopSpeaking?.();
        stopAudioVisualization();
        setSpeaking(false);
        setMode(null);
      }, estimatedDuration);
    }
  }, [isSupported, language, getActiveAvatar, stopSpeech, startAudioVisualization, stopAudioVisualization]);

  useEffect(() => {
    return () => {
      if (isSupported) window.speechSynthesis.cancel();
      if (audioLevelIntervalRef.current) clearInterval(audioLevelIntervalRef.current);
    };
  }, [isSupported]);

  useEffect(() => {
    if (isSupported) window.speechSynthesis.getVoices();
  }, [isSupported]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-cyan-400" />
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <p className="text-2xl font-black">Topic not found</p>
          <button onClick={() => navigate(-1)} className="mt-4 px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_10%,#164e63_0%,#020617_40%,#000000_100%)] text-white">
      <div className="w-full px-4 md:px-6 pt-4 pb-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-cyan-300 hover:text-cyan-100 mb-3 transition-colors">
              <ChevronLeft className="w-4 h-4" />
              Back to Notes
            </button>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
              Avatar Studio
            </h1>
            <p className="text-cyan-100/70 mt-1 text-sm">{topic.name}</p>
          </div>

          <div className="bg-slate-900/60 backdrop-blur-xl border border-cyan-900/50 rounded-2xl p-1 inline-flex shadow-lg">
            {(['en', 'ta', 'mix'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`px-4 py-2 rounded-xl font-bold text-sm transition-all duration-200 ${
                  language === lang
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/25'
                    : 'text-cyan-100/70 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                {lang === 'en' ? 'English' : lang === 'ta' ? 'Tamil' : 'Mixed'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Avatar Selection Panel */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-5 shadow-2xl">
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-cyan-100 uppercase tracking-wider">Choose Avatar</h3>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {avatarPresets.map((avatar) => (
                  <button
                    key={avatar.id}
                    onClick={() => {
                      setSelectedAvatar(avatar);
                      setAvatarReady(false);
                    }}
                    className={`relative aspect-square rounded-xl overflow-hidden transition-all duration-300 ${
                      selectedAvatar.id === avatar.id
                        ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-900 scale-105 z-10'
                        : 'opacity-70 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${avatar.gradient}`} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div
                        className="w-10 h-10 rounded-full border-2 border-white/30"
                        style={{ backgroundColor: avatar.skinColor }}
                      />
                    </div>
                    {selectedAvatar.id === avatar.id && speaking && (
                      <div className="absolute top-1 right-1 w-3 h-3 bg-emerald-400 rounded-full animate-pulse" />
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent">
                      <p className="text-[10px] text-white text-center truncate font-medium">{avatar.name}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Selected Avatar Info */}
              <div className="mt-4 p-3 bg-gradient-to-r from-slate-800/80 to-slate-800/40 rounded-xl border border-slate-700/30">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${selectedAvatar.gradient} flex items-center justify-center`}>
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 uppercase tracking-wider">Selected</p>
                    <p className="font-bold text-white">{selectedAvatar.name}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Controls Panel */}
            <div className="bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-5 shadow-2xl">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-purple-100 uppercase tracking-wider">Controls</h3>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => beginSpeak(topicSpeech, 'topic')}
                  disabled={speaking || !avatarReady}
                  className="w-full px-4 py-3 rounded-xl font-bold disabled:opacity-40 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-400 hover:to-blue-400 transition-all shadow-lg shadow-cyan-500/20 disabled:shadow-none"
                >
                  <Volume2 className="w-4 h-4" />
                  Speak Topic
                </button>

                <button
                  onClick={() => beginSpeak(topicSpeech, 'eli5')}
                  disabled={speaking || !avatarReady}
                  className="w-full px-4 py-3 rounded-xl font-bold disabled:opacity-40 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-400 hover:to-pink-400 transition-all shadow-lg shadow-purple-500/20 disabled:shadow-none"
                >
                  <Mic className="w-4 h-4" />
                  Speak ELI5
                </button>

                <button
                  onClick={stopSpeech}
                  disabled={!speaking}
                  className="w-full px-4 py-3 rounded-xl font-bold disabled:opacity-40 inline-flex items-center justify-center gap-2 bg-slate-800 text-white hover:bg-slate-700 border border-slate-700 transition-all"
                >
                  <Square className="w-4 h-4" />
                  Stop
                </button>
              </div>

              {speaking && (
                <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <div className="relative">
                      <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                      <div className="absolute inset-0 w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
                    </div>
                    <span className="text-xs font-semibold">
                      Speaking: {mode === 'eli5' ? 'ELI5 Mode' : 'Topic Mode'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1">
                    {audioLevels.map((level, i) => (
                      <div key={i} className="flex-1 h-1 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full transition-all duration-100"
                          style={{ width: `${level * 100}%` }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!avatarReady && (
                <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <p className="text-xs text-amber-400">Initializing 3D avatar...</p>
                </div>
              )}
            </div>
          </div>

          {/* Main Avatar Preview */}
          <div className="lg:col-span-2">
            <div className="relative bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
              <button
                onClick={() => setIsFullscreen(true)}
                className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-slate-800/80 backdrop-blur border border-white/10 text-white hover:bg-slate-700/80 transition-all group"
              >
                <Maximize2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
              </button>

              {/* Three.js Avatar */}
              <div className="aspect-[4/3] md:aspect-[16/10]" ref={mainAvatarRef}>
                <ThreeJSTalkingHead
                  key={selectedAvatar.id}
                  skinColor={selectedAvatar.skinColor}
                  eyeColor={selectedAvatar.eyeColor}
                  hairColor={selectedAvatar.hairColor}
                  className="w-full h-full"
                  onReady={() => setAvatarReady(true)}
                />
              </div>

              {/* Bottom Info Bar */}
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-cyan-400 uppercase tracking-wider font-bold">Three.js Talking Head</p>
                    <p className="text-white font-bold mt-1">{selectedAvatar.name}</p>
                  </div>
                  {speaking && (
                    <div className="flex items-end gap-[3px] h-8 px-3 py-1.5 bg-slate-900/60 backdrop-blur rounded-full border border-cyan-500/30">
                      {audioLevels.map((level, i) => (
                        <div
                          key={i}
                          className="w-1 bg-gradient-to-t from-cyan-500 to-cyan-300 rounded-full transition-all duration-100"
                          style={{ height: `${Math.max(4, level * 20)}px` }}
                        />
                      ))}
                      <span className="ml-2 text-[10px] text-cyan-400 font-bold uppercase">Live</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Topic Info */}
            <div className="mt-4 bg-slate-900/40 backdrop-blur-xl border border-white/5 rounded-2xl p-4">
              <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Current Topic</p>
              <p className="text-white font-semibold line-clamp-2">{topic.name}</p>
              {scriptText ? (
                <p className="text-slate-400 text-sm mt-2 line-clamp-3">{scriptText.slice(0, 200)}...</p>
              ) : (
                <p className="text-amber-400 text-sm mt-2">No notes available - using demo speech</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-xl flex items-center justify-center p-2 md:p-4">
          <button
            onClick={() => setIsFullscreen(false)}
            className="absolute top-4 right-4 p-3 rounded-xl bg-slate-800/80 backdrop-blur border border-white/10 text-white hover:bg-slate-700 transition-all z-10 group"
          >
            <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
          </button>

          <div className="w-full h-full relative">
            <div ref={fullscreenAvatarRef} className="w-full h-full">
              <ThreeJSTalkingHead
                key={`fullscreen-${selectedAvatar.id}`}
                skinColor={selectedAvatar.skinColor}
                eyeColor={selectedAvatar.eyeColor}
                hairColor={selectedAvatar.hairColor}
                className="w-full h-full rounded-3xl"
              />
            </div>

            {speaking && (
              <div className="absolute inset-0 rounded-3xl border-2 border-cyan-500/50 animate-pulse pointer-events-none" />
            )}

            {/* Fullscreen Controls */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-white/10 shadow-2xl">
              {speaking && (
                <div className="flex items-end gap-[2px] h-8 px-3 mr-2 border-r border-slate-700">
                  {audioLevels.map((level, i) => (
                    <div
                      key={i}
                      className="w-1.5 bg-gradient-to-t from-cyan-500 to-cyan-300 rounded-full transition-all duration-75"
                      style={{ height: `${Math.max(6, level * 28)}px` }}
                    />
                  ))}
                </div>
              )}

              <button
                onClick={() => beginSpeak(topicSpeech, 'topic')}
                disabled={speaking}
                className="px-6 py-3 rounded-xl font-bold disabled:opacity-40 inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white transition-all"
              >
                <Volume2 className="w-5 h-5" />
                Speak
              </button>
              <button
                onClick={stopSpeech}
                disabled={!speaking}
                className="px-6 py-3 rounded-xl font-bold disabled:opacity-40 inline-flex items-center gap-2 bg-slate-800 text-white border border-slate-700 transition-all"
              >
                <Square className="w-5 h-5" />
                Stop
              </button>
            </div>

            {/* Avatar Name */}
            <div className="absolute top-6 left-6 px-4 py-3 rounded-xl bg-slate-900/90 backdrop-blur border border-white/10">
              <p className="text-cyan-400 font-bold text-lg">{selectedAvatar.name}</p>
              {speaking && (
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  <span className="text-xs text-emerald-400">Speaking</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AvatarStudioPage;
