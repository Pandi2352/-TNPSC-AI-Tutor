import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, ChevronLeft, Loader2, Mic, MicOff, Send, Square, Volume2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type BrowserSpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: BrowserSpeechRecognitionCtor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionCtor;
}

interface InterviewTurn {
  question: string;
  answer: string;
  feedback: string;
  scores: {
    confidence: number;
    content: number;
    communication: number;
    overall: number;
  };
  strengths: string[];
  improvements: string[];
}

interface InterviewSummary {
  averageOverallScore: number;
  turns: number;
}

const scoreColor = (value: number) => {
  if (value >= 75) return 'text-green-600';
  if (value >= 50) return 'text-yellow-600';
  return 'text-red-500';
};

const MockInterviewBot = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [examName, setExamName] = useState(user?.targetExamName || 'TNPSC Interview');
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [summary, setSummary] = useState<InterviewSummary | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    const speechWindow = window as WindowWithSpeechRecognition;
    setVoiceSupported(Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition));

    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 0.95;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }, []);

  const getRecognitionInstance = () => {
    if (recognitionRef.current) return recognitionRef.current;

    const speechWindow = window as WindowWithSpeechRecognition;
    const RecognitionCtor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!RecognitionCtor) return null;

    const recognition = new RecognitionCtor();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (!transcript) return;
      setAnswer(prev => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = (event) => {
      setError(`Voice capture failed: ${event.error}`);
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    return recognition;
  };

  const startInterview = async () => {
    setStarting(true);
    setError(null);
    try {
      const res = await api.post('/ai/interview/start', { examName: user?.targetExamName });
      setSessionId(res.data.sessionId);
      setExamName(res.data.examName);
      setCurrentQuestion(res.data.question);
      setSummary(null);
      setTurns([]);
      speak(res.data.question);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to start interview now.');
    } finally {
      setStarting(false);
    }
  };

  const startListening = () => {
    const recognition = getRecognitionInstance();
    if (!recognition) {
      setError('Voice recognition is not available in this browser.');
      return;
    }
    setError(null);
    setListening(true);
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const submitAnswer = async () => {
    if (!sessionId || !answer.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    const candidateAnswer = answer.trim();
    const askedQuestion = currentQuestion;

    try {
      const res = await api.post('/ai/interview/respond', {
        sessionId,
        answer: candidateAnswer,
      });

      const turn: InterviewTurn = {
        question: askedQuestion,
        answer: candidateAnswer,
        feedback: res.data.feedback,
        scores: res.data.scores,
        strengths: res.data.strengths || [],
        improvements: res.data.improvements || [],
      };

      setTurns(prev => [turn, ...prev]);
      setAnswer('');
      setCurrentQuestion(res.data.nextQuestion);
      speak(res.data.nextQuestion);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit interview answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const finishInterview = async () => {
    if (!sessionId) return;
    setFinishing(true);
    setError(null);
    try {
      const res = await api.post(`/ai/interview/${sessionId}/finish`);
      setSummary({
        averageOverallScore: res.data.averageOverallScore || 0,
        turns: res.data.turns || turns.length,
      });
      setSessionId(null);
      setCurrentQuestion('');
      setAnswer('');
      stopListening();
      window.speechSynthesis?.cancel();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to finish interview session.');
    } finally {
      setFinishing(false);
    }
  };

  return (
    <div className="w-full min-h-screen p-4 md:p-8 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-3">
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
          <h1 className="text-3xl font-black text-slate-900">Mock Interview Bot</h1>
          <p className="text-slate-500 mt-2">{examName}</p>
        </div>
        <div className="flex items-center gap-3">
          {sessionId ? (
            <button
              onClick={finishInterview}
              disabled={finishing}
              className="px-6 py-3 rounded-2xl bg-red-50 text-red-600 border border-red-100 font-bold hover:bg-red-100 transition-all inline-flex items-center gap-2 disabled:opacity-60"
            >
              {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
              Finish Interview
            </button>
          ) : (
            <button
              onClick={startInterview}
              disabled={starting}
              className="px-6 py-3 rounded-2xl bg-primary text-white font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-all inline-flex items-center gap-2 disabled:opacity-60 disabled:hover:scale-100"
            >
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
              Start Voice Interview
            </button>
          )}
        </div>
      </div>

      {!voiceSupported && (
        <div className="bg-yellow-50 border border-yellow-100 text-yellow-700 rounded-2xl p-4">
          Voice recognition is not supported in this browser. You can still type your answers manually.
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-600 rounded-2xl p-4">{error}</div>
      )}

      {summary && !sessionId && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8"
        >
          <div className="flex items-center gap-3 text-primary mb-4">
            <Award className="w-6 h-6" />
            <h2 className="text-xl font-black">Interview Summary</h2>
          </div>
          <p className="text-slate-700">Turns completed: <span className="font-black">{summary.turns}</span></p>
          <p className="text-slate-700 mt-1">Average overall score: <span className="font-black">{summary.averageOverallScore}%</span></p>
        </motion.div>
      )}

      {sessionId && (
        <div className="grid lg:grid-cols-5 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-3 space-y-4"
          >
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-widest font-black text-slate-400 mb-2">Current Question</p>
                  <p className="text-xl font-black text-slate-900 leading-relaxed">{currentQuestion}</p>
                </div>
                <button
                  onClick={() => speak(currentQuestion)}
                  className="p-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
                  title="Speak question"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <textarea
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Speak or type your interview answer here..."
                className="w-full mt-6 min-h-36 bg-slate-50 border border-slate-100 rounded-2xl p-4 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  onClick={listening ? stopListening : startListening}
                  disabled={!voiceSupported}
                  className={`px-4 py-2 rounded-xl font-bold border transition-all inline-flex items-center gap-2 ${
                    listening
                      ? 'bg-red-50 text-red-600 border-red-100'
                      : 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100'
                  } disabled:opacity-50`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {listening ? 'Stop Recording' : 'Record Answer'}
                </button>

                <button
                  onClick={submitAnswer}
                  disabled={!answer.trim() || submitting}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-all inline-flex items-center gap-2 disabled:opacity-50 disabled:hover:scale-100"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Submit Answer
                </button>
              </div>
            </div>
          </motion.div>

          <div className="lg:col-span-2 space-y-4">
            {turns.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-5 text-slate-500 text-sm">
                Submit your first answer to see scoring and feedback.
              </div>
            ) : (
              turns.map((turn, index) => (
                <motion.div
                  key={`${turn.question}-${index}`}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm"
                >
                  <p className="text-xs uppercase tracking-widest font-black text-slate-400 mb-2">Latest Feedback</p>
                  <p className="text-slate-700 text-sm leading-relaxed mb-4">{turn.feedback}</p>
                  <div className="grid grid-cols-2 gap-2 text-sm font-bold">
                    <p className={scoreColor(turn.scores.confidence)}>Confidence: {turn.scores.confidence}%</p>
                    <p className={scoreColor(turn.scores.content)}>Content: {turn.scores.content}%</p>
                    <p className={scoreColor(turn.scores.communication)}>Clarity: {turn.scores.communication}%</p>
                    <p className={scoreColor(turn.scores.overall)}>Overall: {turn.scores.overall}%</p>
                  </div>
                  {turn.strengths.length > 0 && (
                    <p className="text-xs text-emerald-600 mt-3 font-semibold">
                      + {turn.strengths.join(' | ')}
                    </p>
                  )}
                  {turn.improvements.length > 0 && (
                    <p className="text-xs text-orange-600 mt-2 font-semibold">
                      Improve: {turn.improvements.join(' | ')}
                    </p>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MockInterviewBot;
