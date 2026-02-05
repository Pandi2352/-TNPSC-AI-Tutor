import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, CheckCircle2, XCircle, ChevronRight, HelpCircle, Trophy, Home } from 'lucide-react';
import api from '../../services/api';

interface Question {
  questionText: string;
  options: string[];
  correctOption: number;
  explanation: string;
  difficulty: string;
}

const QuizSessionPage = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [result, setResult] = useState<{ isCorrect: boolean; correctOption: number; explanation: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const res = await api.get(`/quiz/${quizId}`);
        if (res.data) {
          setQuestions(res.data.questions || []);
          setQuizTitle(res.data.title || 'Custom Quiz');
        }
      } catch (err) {
        console.error('Failed to load quiz', err);
        alert('Failed to load quiz');
        navigate('/quiz');
      } finally {
        setLoading(false);
      }
    };
    if (quizId) fetchQuiz();
  }, [quizId, navigate]);

  const handleSubmit = (optionIndex: number) => {
    if (result) return;
    const currentQ = questions[currentIndex];
    const isCorrect = optionIndex === currentQ.correctOption;
    
    setSelectedOption(optionIndex);
    setResult({
      isCorrect,
      correctOption: currentQ.correctOption,
      explanation: currentQ.explanation
    });

    if (isCorrect) setScore(score + 1);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedOption(null);
      setResult(null);
    } else {
      setShowSummary(true);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-purple-600"></div>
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
        <h2 className="text-3xl font-black text-slate-900 mb-2">Quiz Complete!</h2>
        <p className="text-slate-500 mb-8 font-bold text-lg">{quizTitle}</p>
        
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 mb-8">
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Your Score</p>
            <p className="text-5xl font-black text-purple-600">{score} <span className="text-xl text-slate-400">/ {questions.length}</span></p>
        </div>

        <div className="flex flex-col gap-3">
          <button 
            onClick={() => navigate('/quiz')}
            className="w-full py-4 bg-purple-600 text-white font-bold rounded-2xl shadow-lg shadow-purple-600/25 hover:scale-105 transition-all flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" />
            Back to Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) return null;

  return (
    <div className="min-h-screen bg-slate-50 pt-10 pb-10 px-4 md:pt-20">
      <div className="max-w-3xl mx-auto w-full">
        {/* Header/Progress */}
        <div className="flex items-center justify-between mb-8 px-4">
          <button onClick={() => navigate('/quiz')} className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors">
             <Home className="w-5 h-5 text-slate-400" />
          </button>
          <div className="flex items-center gap-4 flex-1 justify-center">
            <div className="h-2 w-32 md:w-64 bg-slate-200 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-purple-600"
                initial={{ width: 0 }}
                animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
            <span className="text-sm font-black text-slate-400 uppercase">
              {currentIndex + 1} / {questions.length}
            </span>
          </div>
          <div className="w-8" /> {/* Spacer for centering */}
        </div>

        {/* Question Card */}
        <motion.div 
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-[2rem] p-8 md:p-12 shadow-sm border border-slate-100 mb-6"
        >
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
                    state === 'default' ? 'border-slate-100 hover:border-purple-500/30 hover:bg-purple-50' :
                    state === 'selected' ? 'border-purple-600 bg-purple-50' :
                    state === 'correct' ? 'border-green-500 bg-green-50' :
                    state === 'wrong' ? 'border-red-500 bg-red-50' : 'opacity-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-colors ${
                      state === 'correct' ? 'bg-green-500 text-white' :
                      state === 'wrong' ? 'bg-red-500 text-white' :
                      state === 'selected' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-500'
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
                  {currentIndex < questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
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

export default QuizSessionPage;
