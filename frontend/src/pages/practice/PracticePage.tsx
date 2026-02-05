import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, CheckCircle2, XCircle, ChevronRight, HelpCircle, Trophy, Home, Loader2 } from 'lucide-react';
import api from '../../services/api';

interface Question {
  _id: string;
  questionText: string;
  options: string[];
  difficulty: string;
}

interface AttemptResult {
  isCorrect: boolean;
  correctOption: number;
  explanation: string;
}

const PracticePage = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSetup, setIsSetup] = useState(true);
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLeft, setTimeLeft] = useState(60); 
  const [score, setScore] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  const startSession = async () => {
    setLoading(true);
    setIsSetup(false);
    try {
      const res = await api.post('/practice/session', { topicId, count: questionCount });
      setSessionId(res.data.sessionId);
      setQuestions(res.data.questions);
    } catch (err) {
      console.error('Error starting session', err);
      setIsSetup(true);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = useCallback(async () => {
    // Poll for more questions CONSTANTLY if we are generating background questions
    if (questions.length < questionCount) {
      try {
        const res = await api.post('/practice/session/more-questions', {
          topicId,
          currentQuestionIds: questions.map(q => q._id)
        });
        if (res.data.length > 0) {
          setQuestions(prev => [...prev, ...res.data]);
        }
      } catch (err) {
        console.error('Polling for more questions failed', err);
      }
    }

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedOption(null);
      setResult(null);
      setTimeLeft(60);
    } else if (questions.length >= questionCount) {
      // Only finish if we've reached the user's requested count
      api.post(`/practice/session/${sessionId}/finish`);
      setShowSummary(true);
    } else {
      // We are waiting for background questions...
      // Maybe show a small "Loading more questions..." indicator instead of finishing
      setLoading(true);
      // The poll above will eventually populate 'questions' and then the next handleNext will work
    }
  }, [currentIndex, questions, questionCount, sessionId, topicId]);

  useEffect(() => {
    if (loading && questions.length > currentIndex + 1) {
      setLoading(false);
    }
  }, [questions, loading, currentIndex]);

  useEffect(() => {
    if (loading || showSummary || result) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleNext();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, showSummary, result, handleNext]);

  const handleSubmit = async (optionIndex: number) => {
    if (result) return;
    setSelectedOption(optionIndex);
    
    try {
      const res = await api.post('/practice/attempt', {
        sessionId,
        questionId: questions[currentIndex]._id,
        selectedOption: optionIndex,
        timeSpentSeconds: 60 - timeLeft
      });
      setResult(res.data);
      if (res.data.isCorrect) setScore(score + 1);
    } catch (err) {
      console.error('Error submitting attempt', err);
    }
  };

  if (isSetup) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-[2rem] p-10 shadow-xl max-w-md w-full border border-slate-100"
      >
        <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-8 mx-auto">
          <HelpCircle className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-2 text-center">Practice Setup</h2>
        <p className="text-slate-500 mb-8 font-bold text-center">How many questions would you like to practice today?</p>
        
        <div className="grid grid-cols-2 gap-4 mb-8">
          {[10, 25, 50, 100].map(count => (
            <button
              key={count}
              onClick={() => setQuestionCount(count)}
              className={`py-4 rounded-2xl border-2 font-black transition-all ${
                questionCount === count 
                ? 'border-primary bg-primary/5 text-primary shadow-lg shadow-primary/10' 
                : 'border-slate-100 text-slate-400 hover:border-slate-200'
              }`}
            >
              {count} Qs
            </button>
          ))}
          <div className="col-span-2">
            <input 
              type="number"
              placeholder="Custom Count (e.g. 500)"
              value={questionCount > 100 || ![10, 25, 50, 100].includes(questionCount) ? questionCount : ''}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full py-4 px-6 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:outline-none focus:border-primary font-bold text-slate-700"
            />
          </div>
        </div>

        <button 
          onClick={startSession}
          disabled={loading || !questionCount || questionCount <= 0}
          className="w-full py-5 bg-primary text-white font-black rounded-3xl shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Start Practice'}
        </button>
      </motion.div>
    </div>
  );

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
    </div>
  );

  if (showSummary) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-[2rem] p-10 shadow-xl max-w-md w-full text-center border border-slate-100"
      >
        <div className="w-24 h-24 bg-yellow-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-yellow-200">
          <Trophy className="w-12 h-12 text-white" />
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-2">Practice Complete!</h2>
        <p className="text-slate-500 mb-8 font-bold text-lg">You scored <span className="text-primary">{score}</span> out of {questions.length}</p>
        
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Accuracy</p>
            <p className="text-2xl font-black text-slate-900">{Math.round((score / questions.length) * 100)}%</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Avg Time</p>
            <p className="text-2xl font-black text-slate-900">12s</p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button 
            onClick={() => navigate(-1)}
            className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/25 hover:scale-105 transition-all flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" />
            Back to Topics
          </button>
          <button 
            onClick={() => window.location.reload()}
            className="w-full py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all font-bold"
          >
            Try Again
          </button>
        </div>
      </motion.div>
    </div>
  );

  const currentQuestion = questions[currentIndex];

  if (!currentQuestion) return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
        <p className="text-slate-500 font-bold animate-pulse">Fetching question...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pt-20 pb-10 px-4">
      <div className="w-full">
        {/* Header/Progress */}
        <div className="flex items-center justify-between mb-8 px-4">
          <div className="flex items-center gap-4">
            <div className="h-2 w-48 md:w-64 bg-slate-200 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
            <span className="text-sm font-black text-slate-400 uppercase">
              {currentIndex + 1} / {questions.length}
            </span>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-black ${
            timeLeft < 10 ? 'bg-red-50 border-red-100 text-red-500 animate-pulse' : 'bg-white border-slate-100 text-slate-600'
          }`}>
            <Timer className="w-4 h-4" />
            <span>00:{timeLeft.toString().padStart(2, '0')}</span>
          </div>
        </div>

        {/* Question Card */}
        <motion.div 
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-[2rem] p-8 md:p-12 shadow-sm border border-slate-100 mb-6"
        >
          <div className="flex items-center gap-2 mb-6">
            <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
              currentQuestion.difficulty === 'Easy' ? 'bg-green-100 text-green-600' : 
              currentQuestion.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-600' : 'bg-red-100 text-red-600'
            }`}>
              {currentQuestion.difficulty}
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 leading-tight mb-10">
            {currentQuestion.questionText}
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {currentQuestion.options.map((option, idx) => {
              let state = 'default';
              if (result) {
                if (idx === result.correctOption) state = 'correct';
                else if (idx === selectedOption) state = 'wrong';
                else state = 'disabled';
              } else if (selectedOption === idx) state = 'selected';

              return (
                <button
                  key={idx}
                  onClick={() => handleSubmit(idx)}
                  disabled={!!result}
                  className={`group flex items-center justify-between p-6 rounded-2xl border-2 transition-all text-left ${
                    state === 'default' ? 'border-slate-100 hover:border-primary/30 hover:bg-primary/5' :
                    state === 'selected' ? 'border-primary bg-primary/5' :
                    state === 'correct' ? 'border-green-500 bg-green-50' :
                    state === 'wrong' ? 'border-red-500 bg-red-50' : 'opacity-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-colors ${
                      state === 'correct' ? 'bg-green-500 text-white' :
                      state === 'wrong' ? 'bg-red-500 text-white' :
                      state === 'selected' ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <span className={`font-bold text-lg ${
                      state === 'correct' ? 'text-green-900' :
                      state === 'wrong' ? 'text-red-900' : 'text-slate-700'
                    }`}>
                      {option}
                    </span>
                  </div>
                  {state === 'correct' && <CheckCircle2 className="w-6 h-6 text-green-500" />}
                  {state === 'wrong' && <XCircle className="w-6 h-6 text-red-500" />}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Explanation Card */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-8 rounded-[2rem] border mb-6 ${
                result.isCorrect ? 'bg-green-50 border-green-100' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl ${result.isCorrect ? 'bg-green-500/10 text-green-600' : 'bg-slate-200 text-slate-500'}`}>
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className={`font-black text-lg mb-2 ${result.isCorrect ? 'text-green-900' : 'text-slate-900'}`}>
                    {result.isCorrect ? 'Well done!' : 'Keep learning!'}
                  </h4>
                  <p className="text-slate-600 leading-relaxed font-medium">
                    {result.explanation}
                  </p>
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <button 
                  onClick={handleNext}
                  className="px-8 py-3 bg-slate-900 text-white font-black rounded-xl hover:bg-slate-800 transition-all flex items-center gap-2"
                >
                  {currentIndex < questions.length - 1 ? 'Next Question' : 'Finish Practice'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default PracticePage;
