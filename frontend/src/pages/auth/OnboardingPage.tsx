import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Languages, Rocket, ChevronRight, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

import { TNPSC_EXAMS } from '../../data/tnpscExams';

const LANGUAGES = [
  { id: 'en', name: 'English', label: 'Recommended for English Medium' },
  { id: 'ta', name: 'Tamil', label: 'Recommended for Tamil Medium' },
  { id: 'mix', name: 'Mixed (Tanglish)', label: 'Perfect for Bilingual Understanding' },
];

const OnboardingPage = () => {
  const [step, setStep] = useState(1);
  const [selectedExam, setSelectedExam] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [examId, setExamId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const filteredExams = TNPSC_EXAMS.filter(exam => 
    exam.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    exam.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleComplete = async () => {
    setLoading(true);
    setStatus('Contacting AI Guru...');
    try {
      const res = await api.post('/ai/onboard', {
        examName: TNPSC_EXAMS.find(e => e.id === selectedExam)?.name,
        language: selectedLang
      });
      setExamId(res.data.examId);
      setStatus(res.data.status);
    } catch (err) {
      console.error('Onboarding failed', err);
      setStatus('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  useEffect(() => {
    let interval: any;
    if (examId && loading) {
      interval = setInterval(async () => {
        try {
          const res = await api.get(`/ai/onboard/status/${examId}`);
          setStatus(res.data.status);
          
          if (res.data.status === 'Ready') {
            clearInterval(interval);
            await api.patch('/ai/onboard/complete');
            await refreshUser();
            setStatus('Syllabus Ready! Taking you to your dashboard...');
            setTimeout(() => navigate('/'), 2000);
          } else if (res.data.status.includes('Error')) {
            clearInterval(interval);
            setLoading(false);
          }
        } catch (err) {
          console.error('Polling failed', err);
        }
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [examId, loading, navigate, refreshUser]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Progress Bar */}
        <div className="flex gap-2 mb-12">
          {[1, 2, 3].map((s) => (
            <div 
              key={s} 
              className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                step >= s ? 'bg-primary' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Rocket className="w-8 h-8" />
                </div>
                <h1 className="text-4xl font-black text-slate-900 mb-4">Choose Your Target</h1>
                <p className="text-slate-500 font-medium">Which exam are you preparing for today?</p>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Search exams (e.g., Group 1, Engineer, VAO)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full p-4 rounded-2xl border-2 border-slate-200 focus:border-primary focus:outline-none font-bold text-slate-700 placeholder:font-medium placeholder:text-slate-400"
                />
                
                <div className="grid gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredExams.map((exam) => (
                    <button
                      key={exam.id}
                      onClick={() => setSelectedExam(exam.id)}
                      className={`p-5 rounded-2xl border-2 text-left transition-all ${
                        selectedExam === exam.id 
                          ? 'border-primary bg-primary/5 shadow-lg shadow-primary/10' 
                          : 'border-white bg-white hover:border-slate-200'
                      }`}
                    >
                      <h3 className="text-lg font-bold text-slate-900">{exam.name}</h3>
                      <p className="text-slate-500 text-sm mt-1 font-medium">{exam.description}</p>
                    </button>
                  ))}
                  
                  {filteredExams.length === 0 && (
                    <div className="text-center py-8 text-slate-400 font-medium">
                      No exams found matching "{searchQuery}"
                    </div>
                  )}
                </div>
              </div>

              <button
                disabled={!selectedExam}
                onClick={() => setStep(2)}
                className="w-full py-5 bg-primary text-white font-black rounded-3xl shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
              >
                Next Step <ChevronRight className="w-6 h-6" />
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Languages className="w-8 h-8" />
                </div>
                <h1 className="text-4xl font-black text-slate-900 mb-4">Preferred Language</h1>
                <p className="text-slate-500 font-medium">We'll tailor your notes and AI responses</p>
              </div>

              <div className="grid gap-4">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => setSelectedLang(lang.id)}
                    className={`p-6 rounded-3xl border-2 text-left transition-all ${
                      selectedLang === lang.id 
                        ? 'border-primary bg-primary/5 shadow-xl shadow-primary/10' 
                        : 'border-white bg-white hover:border-slate-200'
                    }`}
                  >
                    <h3 className="text-xl font-bold text-slate-900">{lang.name}</h3>
                    <p className="text-slate-500 text-sm mt-1">{lang.label}</p>
                  </button>
                ))}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-5 bg-slate-100 text-slate-600 font-black rounded-3xl hover:bg-slate-200 transition-all"
                >
                  Back
                </button>
                <button
                  disabled={!selectedLang}
                  onClick={() => setStep(3)}
                  className="flex-[2] py-5 bg-primary text-white font-black rounded-3xl shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  Confirm <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-8 py-12"
            >
              <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 transition-colors duration-500 ${
                status.includes('Ready') ? 'bg-green-100 text-green-500' : 'bg-primary/10 text-primary'
              }`}>
                {status.includes('Ready') ? <CheckCircle2 className="w-12 h-12" /> : <Sparkles className="w-12 h-12 animate-pulse" />}
              </div>
              <h2 className="text-3xl font-black text-slate-900">Setting up your experience</h2>
              <div className="space-y-4">
                <p className="text-slate-500 font-bold uppercase tracking-widest text-sm">{status || 'Ready for liftoff?'}</p>
                {loading && <Loader2 className="w-6 h-6 text-primary animate-spin mx-auto" />}
              </div>

              {!loading && !status.includes('Ready') && (
                <button
                  onClick={handleComplete}
                  className="w-full py-5 bg-primary text-white font-black rounded-3xl shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Generate My Syllabus
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default OnboardingPage;
