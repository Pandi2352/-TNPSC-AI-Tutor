import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, BookOpen, AlertCircle, RefreshCw, ChevronDown, ChevronUp, Loader2, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

interface Mistake {
  _id: string;
  questionId: {
    _id: string;
    topicId?: string;
    questionText: string;
    options: string[];
    correctOption: number;
    explanation: string;
  };
  selectedOption: number;
  createdAt: string;
}

interface ReplayResult {
  isCorrect: boolean;
  correctOption: number;
  explanation: string;
}

const MistakeNotebook = () => {
  const navigate = useNavigate();
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [replayLoadingId, setReplayLoadingId] = useState<string | null>(null);
  const [replayResultById, setReplayResultById] = useState<Record<string, ReplayResult>>({});

  useEffect(() => {
    const fetchMistakes = async () => {
      try {
        const res = await api.get('/analytics/mistakes');
        setMistakes(res.data);
      } catch (err) {
        console.error('Error fetching mistakes', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMistakes();
  }, []);

  const replayMistake = async (mistakeId: string, questionId: string, selectedOption: number) => {
    setReplayLoadingId(`${mistakeId}-${selectedOption}`);
    try {
      const res = await api.post('/practice/mistake-replay/attempt', {
        questionId,
        selectedOption,
        timeSpentSeconds: 15,
      });
      setReplayResultById(prev => ({
        ...prev,
        [mistakeId]: {
          isCorrect: res.data.isCorrect,
          correctOption: res.data.correctOption,
          explanation: res.data.explanation,
        },
      }));
    } catch (err) {
      console.error('Replay attempt failed', err);
    } finally {
      setReplayLoadingId(null);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
    </div>
  );

  return (
    <div className="w-full min-h-screen p-4 md:p-8 space-y-8">
      <div className="flex items-center justify-between bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-500"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-slate-900">Mistake Notebook</h1>
            <p className="text-slate-500 mt-1">Review your incorrect answers to improve</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-red-50 text-red-600 px-4 py-2 rounded-xl border border-red-100 font-bold">
          <AlertCircle className="w-4 h-4" />
          <span>{mistakes.length} Mistakes</span>
        </div>
      </div>

      {mistakes.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
          <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-10 h-10 text-green-300" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">No Mistakes Yet!</h3>
          <p className="text-slate-500">Keep practicing to build your mistake notebook.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {mistakes.map((m, idx) => (
            <motion.div
              key={m._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all"
            >
              <div 
                onClick={() => setExpandedId(expandedId === m._id ? null : m._id)}
                className="p-6 cursor-pointer flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center font-black">
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 line-clamp-1">{m.questionId?.questionText || 'Question text unavailable'}</h3>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {expandedId === m._id ? <ChevronUp className="w-5 h-5 text-slate-300" /> : <ChevronDown className="w-5 h-5 text-slate-300" />}
              </div>

              <AnimatePresence>
                {expandedId === m._id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-slate-50"
                  >
                    <div className="p-6 md:p-8 bg-slate-50/50">
                      <div className="space-y-4 mb-8">
                        {m.questionId?.options.map((opt, i) => (
                          <div 
                            key={i}
                            className={`p-4 rounded-xl border-2 font-medium flex items-center justify-between ${
                              i === m.questionId.correctOption ? 'border-green-500 bg-green-50 text-green-900' :
                              i === m.selectedOption ? 'border-red-500 bg-red-50 text-red-900' :
                              'border-white bg-white text-slate-500'
                            }`}
                          >
                            <span>{opt}</span>
                            {i === m.questionId.correctOption && <span className="text-[10px] font-black uppercase bg-green-500 text-white px-2 py-0.5 rounded-md">Correct</span>}
                            {i === m.selectedOption && <span className="text-[10px] font-black uppercase bg-red-500 text-white px-2 py-0.5 rounded-md">Your Choice</span>}
                          </div>
                        ))}
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-100">
                        <h4 className="font-black text-slate-900 mb-2 flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 text-primary" />
                          Explanation
                        </h4>
                        <p className="text-slate-600 leading-relaxed">
                          {m.questionId?.explanation}
                        </p>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-100 mt-4">
                        <h4 className="font-black text-slate-900 mb-3 flex items-center gap-2">
                          <RotateCcw className="w-4 h-4 text-primary" />
                          Replay This Question
                        </h4>
                        <div className="grid gap-3">
                          {m.questionId?.options.map((opt, i) => (
                            <button
                              key={i}
                              onClick={() => replayMistake(m._id, m.questionId._id, i)}
                              disabled={replayLoadingId !== null}
                              className="text-left p-3 rounded-xl border border-slate-100 hover:border-primary/30 hover:bg-primary/5 transition-all font-medium text-slate-700 disabled:opacity-60"
                            >
                              <span className="font-black mr-2">{String.fromCharCode(65 + i)}.</span>
                              {opt}
                              {replayLoadingId === `${m._id}-${i}` && <Loader2 className="inline-block ml-3 w-4 h-4 animate-spin" />}
                            </button>
                          ))}
                        </div>

                        {replayResultById[m._id] && (
                          <div className={`mt-4 rounded-xl border p-4 ${
                            replayResultById[m._id].isCorrect
                              ? 'bg-green-50 border-green-100 text-green-800'
                              : 'bg-orange-50 border-orange-100 text-orange-800'
                          }`}>
                            <p className="font-black text-sm uppercase tracking-wider mb-1">
                              {replayResultById[m._id].isCorrect ? 'Great! Correct on replay' : 'Not yet, one more revision needed'}
                            </p>
                            <p className="text-sm">
                              Correct option: {String.fromCharCode(65 + replayResultById[m._id].correctOption)}
                            </p>
                            <p className="text-sm mt-2">{replayResultById[m._id].explanation}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MistakeNotebook;
