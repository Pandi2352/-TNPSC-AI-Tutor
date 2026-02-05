import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Sparkles, AlertCircle, Loader2, Bot } from 'lucide-react';
import api from '../../services/api';

interface Topic {
  _id: string;
  name: string;
  notes: {
    en: string;
    ta: string;
    mix: string;
  };
  status?: string;
}

interface NoteSection {
  id: string;
  title: string;
  html: string;
  plainText: string;
}

interface Eli5State {
  text: string;
  analogyUsed: string;
}

interface LocationState {
  topicName?: string;
}

const extractSections = (html: string): NoteSection[] => {
  if (!html.trim()) return [];

  const parser = new DOMParser();
  const parsed = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild as HTMLElement | null;
  if (!root) return [];

  const sections: NoteSection[] = [];
  let currentTitle = 'Quick Notes';
  let currentParts: string[] = [];

  const pushSection = () => {
    const sectionHtml = currentParts.join('').trim();
    if (!sectionHtml) return;

    const textExtractor = parsed.createElement('div');
    textExtractor.innerHTML = sectionHtml;

    sections.push({
      id: `section-${sections.length + 1}`,
      title: currentTitle,
      html: sectionHtml,
      plainText: textExtractor.textContent?.replace(/\s+/g, ' ').trim() || '',
    });
  };

  root.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      const tag = element.tagName.toLowerCase();

      if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
        pushSection();
        currentTitle = element.textContent?.trim() || `Section ${sections.length + 1}`;
        currentParts = [element.outerHTML];
        return;
      }

      currentParts.push(element.outerHTML);
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) currentParts.push(`<p>${text}</p>`);
    }
  });

  pushSection();

  if (sections.length > 0) return sections;

  const fallbackText = root.textContent?.replace(/\s+/g, ' ').trim() || '';
  return [
    {
      id: 'section-1',
      title: 'Quick Notes',
      html,
      plainText: fallbackText,
    },
  ];
};

const NotesViewer = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [language, setLanguage] = useState<'en' | 'ta' | 'mix'>('en');
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState<NoteSection[]>([]);
  const [eli5Map, setEli5Map] = useState<Record<string, Eli5State>>({});
  const [eli5LoadingId, setEli5LoadingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const eventSent = useRef<boolean>(false);

  useEffect(() => {
    const fetchFullData = async () => {
      try {
        const [topicRes, userRes] = await Promise.all([
          api.get(`/syllabus/topics/${topicId}`),
          api.get('/auth/me'),
        ]);
        setTopic(topicRes.data);
        setLanguage(userRes.data.preferredLanguage || 'en');
        api.post('/events', { topicId, eventType: 'VIEW' });
      } catch (err) {
        console.error('Error fetching data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFullData();
  }, [topicId]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (topic?.status === 'pending') {
      interval = setInterval(async () => {
        try {
          const res = await api.get(`/syllabus/topics/${topicId}`);
          if (res.data.status === 'completed') {
            setTopic(res.data);
            if (interval) clearInterval(interval);
          }
        } catch (err) {
          console.error('Polling notes failed', err);
        }
      }, 3000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [topic?.status, topicId]);

  useEffect(() => {
    const handleScroll = () => {
      if (!scrollRef.current || eventSent.current) return;
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      const progress = (scrollTop + clientHeight) / scrollHeight;

      if (progress > 0.75) {
        eventSent.current = true;
        api.post('/events', { topicId, eventType: 'SCROLL_75' });
      }
    };

    const container = scrollRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
    }
    return () => container?.removeEventListener('scroll', handleScroll);
  }, [topicId]);

  useEffect(() => {
    if (!topic) return;
    const content = topic.notes[language] || '';
    setSections(content ? extractSections(content) : []);
    setEli5Map({});
    setEli5LoadingId(null);
  }, [topic, language]);

  const handleLanguageChange = (newLang: 'en' | 'ta' | 'mix') => {
    setLanguage(newLang);
    api.post('/events', { topicId, eventType: 'SWITCH_LANGUAGE', metadata: { from: language, to: newLang } });
  };

  const handleEli5 = async (section: NoteSection) => {
    if (!topicId || eli5LoadingId) return;
    setEli5LoadingId(section.id);
    try {
      const res = await api.post('/ai/eli5', {
        topicId,
        topicName: topic?.name,
        language,
        sectionText: section.plainText,
      });
      setEli5Map(prev => ({
        ...prev,
        [section.id]: {
          text: res.data.eli5,
          analogyUsed: res.data.analogyUsed || 'Cinema/Farming/Politics',
        },
      }));
      api.post('/events', { topicId, eventType: 'DOUBT', metadata: { action: 'ELI5', section: section.title } });
    } catch (err) {
      console.error('ELI5 generation failed', err);
    } finally {
      setEli5LoadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-blue-500 rounded-full blur-xl opacity-20 animate-pulse" />
          <div className="relative bg-white p-4 rounded-2xl shadow-xl border border-slate-100">
             <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        </div>
        <h2 className="text-xl font-bold text-slate-800 mb-2">Generating notes for topic</h2>
        <p className="text-slate-500 max-w-md text-center px-4 animate-pulse">
          {(location as any).state?.topicName || 'Please wait while we prepare your study material...'}
        </p>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <AlertCircle className="w-16 h-16 text-red-400 mb-4" />
        <h2 className="text-2xl font-bold text-slate-900">Topic not found</h2>
        <button onClick={() => navigate(-1)} className="mt-4 text-primary font-bold">Go Back</button>
      </div>
    );
  }

  const isPending = topic.status === 'pending' || !topic.notes[language];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-4 md:px-8 py-4">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-500"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{topic.name}</h1>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
                <span>TNPSC</span>
                <span className="w-1 h-1 bg-slate-200 rounded-full" />
                <span className={isPending ? 'text-orange-500 animate-pulse' : 'text-green-500'}>
                  {isPending ? 'Generating Content...' : 'Ready to Learn'}
                </span>
              </div>
            </div>
          </div>

          <div className="hidden md:flex bg-slate-100 p-1 rounded-xl">
            {(['en', 'ta', 'mix'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                disabled={isPending}
                className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${
                  language === lang
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 disabled:opacity-50'
                }`}
              >
                {lang === 'en' ? 'English' : lang === 'ta' ? 'Tamil' : 'Mixed'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative">
        <div ref={scrollRef} className="h-full overflow-y-auto px-4 md:px-8 py-10">
          <div className="w-full">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-slate-100 min-h-[80vh]"
            >
              <div className="mb-10 flex items-center gap-3 p-4 bg-primary/5 rounded-2xl border border-primary/10 text-primary">
                <Sparkles className="w-5 h-5" />
                <span className="font-bold text-sm">
                  {isPending
                    ? 'AI is currently writing deep research notes for this topic. Please wait...'
                    : 'Tap "ELI5 Mode" on any section for a simple Tanglish analogy-based explanation.'}
                </span>
              </div>
              {!isPending && (
                <div className="mb-8 rounded-2xl border border-cyan-100 bg-cyan-50 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] font-black text-cyan-700">3D Avatar Studio</p>
                    <p className="text-sm text-slate-700 mt-1">Open full-screen talking avatar for this topic with stable audio playback.</p>
                  </div>
                  <button
                    onClick={() => navigate(`/topic/${topicId}/avatar`)}
                    className="px-5 py-3 rounded-xl bg-cyan-600 text-white font-bold hover:bg-cyan-700 inline-flex items-center gap-2"
                  >
                    <Bot className="w-4 h-4" />
                    Open Avatar Full Screen
                  </button>
                </div>
              )}

              {isPending ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 rounded w-full" />
                  <div className="h-4 bg-slate-100 rounded w-5/6" />
                  <div className="h-32 bg-slate-100 rounded w-full mt-8" />
                  <div className="h-4 bg-slate-100 rounded w-1/2 mt-8" />
                </div>
              ) : sections.length > 0 ? (
                <div className="space-y-8">
                  {sections.map((section) => (
                    <div key={section.id} className="rounded-2xl border border-slate-100 p-6 md:p-8 bg-white">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <h3 className="text-lg font-black text-slate-900">{section.title}</h3>
                        <button
                          onClick={() => handleEli5(section)}
                          disabled={eli5LoadingId !== null}
                          className="px-4 py-2 rounded-xl bg-primary/10 text-primary font-bold hover:bg-primary/15 transition-all inline-flex items-center gap-2 disabled:opacity-60"
                        >
                          {eli5LoadingId === section.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                          ELI5 Mode
                        </button>
                      </div>

                      <div className="notes-content mt-5" dangerouslySetInnerHTML={{ __html: section.html }} />

                      {eli5Map[section.id] && (
                        <div className="mt-6 p-5 rounded-2xl bg-amber-50 border border-amber-100">
                          <p className="text-xs font-black uppercase tracking-widest text-amber-600 mb-2">Explain Like I&apos;m 5</p>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{eli5Map[section.id].text}</p>
                          <p className="text-xs text-amber-700 mt-3 font-bold">Analogy: {eli5Map[section.id].analogyUsed}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="notes-content" dangerouslySetInnerHTML={{ __html: topic.notes[language] || 'No notes available for this language.' }} />
              )}

              <div className="mt-20 pt-10 border-t border-slate-100 text-center">
                <p className="text-slate-400 font-bold text-sm uppercase mb-6 tracking-widest">End of Topic</p>
                <div className="flex flex-col md:flex-row gap-4 justify-center">
                  <button
                    onClick={() => navigate(`/practice/${topicId}`)}
                    className="px-8 py-4 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/25 hover:scale-105 transition-all"
                  >
                    Practice MCQs
                  </button>
                  <button
                    onClick={() => navigate(`/ai-tutor/${topicId}`)}
                    className="px-8 py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Ask AI Tutor
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotesViewer;
