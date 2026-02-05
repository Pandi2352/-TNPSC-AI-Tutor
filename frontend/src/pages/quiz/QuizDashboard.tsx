import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, BrainCircuit, Globe, ArrowRight, Loader2, Zap } from 'lucide-react';
import api from '../../services/api';

const SUBJECTS = [
  "General Science", "History", "Geography", "Indian Polity", 
  "Indian Economy", "Indian National Movement", "History, Culture & Heritage (Unit-8)", 
  "Development Admin (Unit-9)", "Aptitude & Mental Ability"
];

const QuizDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [trendingNews, setTrendingNews] = useState<{ headline: string; summary: string }[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);

  // Form State
  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [questionCount, setQuestionCount] = useState(10);

  useEffect(() => {
    fetchTrendingNews();
  }, []);

  const fetchTrendingNews = async () => {
    try {
      const res = await api.get('/quiz/trending');
      setTrendingNews(res.data || []);
    } catch (err) {
      console.error('Failed to fetch trending news', err);
    } finally {
      setNewsLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    setLoading(true);
    try {
      const res = await api.post('/quiz/generate', {
        subject: selectedSubject,
        language: selectedLanguage,
        count: questionCount
      });
      const quizId = res.data._id;
      navigate(`/quiz/${quizId}`);
    } catch (err) {
      console.error('Quiz generation failed', err);
      alert('Failed to generate quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <header className="mb-12">
          <h1 className="text-4xl font-black text-slate-900 mb-2 flex items-center gap-3">
            <BrainCircuit className="w-10 h-10 text-primary" />
            AI Quiz & Trends
          </h1>
          <p className="text-slate-500 font-medium text-lg">Generate custom quizzes or explore trending topics.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Custom Quiz Section */}
          <div className="lg:col-span-7">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[2rem] p-8 shadow-xl shadow-blue-900/5 border border-slate-100"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Custom Quiz Generator</h2>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Topic / Subject</label>
                  <select 
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                  >
                    {SUBJECTS.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Language</label>
                    <div className="flex gap-2">
                       {['en', 'ta', 'mix'].map(lang => (
                         <button
                           key={lang}
                           onClick={() => setSelectedLanguage(lang)}
                           className={`flex-1 py-3 rounded-xl font-bold text-sm border-2 transition-all ${
                             selectedLanguage === lang 
                             ? 'border-purple-500 bg-purple-50 text-purple-700' 
                             : 'border-slate-100 text-slate-400 hover:border-slate-200'
                           }`}
                         >
                           {lang === 'en' ? 'English' : lang === 'ta' ? 'தமிழ்' : 'Tanglish'}
                         </button>
                       ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Questions: {questionCount}</label>
                    <input 
                      type="range" 
                      min="5" 
                      max="50" 
                      step="5"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                    />
                    <div className="flex justify-between text-xs font-bold text-slate-400 mt-2">
                      <span>5</span>
                      <span>50</span>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleGenerateQuiz}
                  disabled={loading}
                  className="w-full py-5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-purple-600/25 hover:shadow-purple-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Generating Custom Quiz...
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5 fill-current" />
                      Generate Quiz
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>

          {/* Trending Section */}
          <div className="lg:col-span-5">
             <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-red-50 text-red-600 rounded-xl">
                  <Globe className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800">Trending Now</h2>
              </div>
              
              <div className="space-y-4">
                {newsLoading ? (
                  [1,2,3].map(i => (
                    <div key={i} className="h-32 bg-slate-100 rounded-2xl animate-pulse" />
                  ))
                ) : trendingNews.map((news, idx) => (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0, transition: { delay: idx * 0.1 } }}
                    className="group bg-white p-6 rounded-2xl border border-slate-100 hover:border-red-100 hover:shadow-lg hover:shadow-red-500/5 transition-all cursor-pointer"
                    onClick={() => {
                        setSelectedSubject(`Current Affairs: ${news.headline}`);
                        setQuestionCount(5);
                        setTimeout(() => handleGenerateQuiz(), 100); // Hacky auto-trigger logic, ideally just set state and highlight button
                        // Or direct trigger
                    }}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className="text-[10px] font-black text-red-500 bg-red-50 px-2 py-1 rounded mb-2 inline-block">LIVE UPDATE</span>
                        <h4 className="font-bold text-slate-800 text-lg mb-2 group-hover:text-red-600 transition-colors">
                          {news.headline}
                        </h4>
                        <p className="text-sm text-slate-500 font-medium line-clamp-2">{news.summary}</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-red-500 transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizDashboard;
