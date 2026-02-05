import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, ChevronRight, LogOut, Mic, Radar, Search, Star, Sparkles, Loader2, BrainCircuit } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Subject {
  _id: string;
  name: string;
}

interface Topic {
  _id: string;
  name: string;
  status?: string;
}



const SyllabusBrowser = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [exam, setExam] = useState<any>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [masteryData, setMasteryData] = useState<any[]>([]);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [topicSearch, setTopicSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'weak' | 'mastered'>('all');

  useEffect(() => {
    const fetchSyllabus = async () => {
      try {
        setError(null);

        const [meRes, masteryRes, examsRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/analytics/mastery'),
          api.get('/syllabus/exams'),
        ]);

        const user = meRes.data;
        const targetExam = examsRes.data.find((entry: any) => entry.name === user.targetExamName) || examsRes.data[0];
        setMasteryData(masteryRes.data);
        setExam(targetExam || null);

        if (targetExam) {
          const subjectRes = await api.get(`/syllabus/subjects?examId=${targetExam._id}`);
          const loadedSubjects = subjectRes.data || [];
          setSubjects(loadedSubjects);

          if (loadedSubjects.length > 0) {
            const defaultSubject = loadedSubjects[0];
            setSelectedSubject(defaultSubject);
            const topicRes = await api.get(`/syllabus/topics?subjectId=${defaultSubject._id}`);
            setTopics(topicRes.data || []);
          }
        }
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Unable to load syllabus');
      } finally {
        setLoading(false);
      }
    };

    fetchSyllabus();
  }, []);

  const handleSubjectClick = async (subject: Subject) => {
    setSelectedSubject(subject);
    try {
      const topicsRes = await api.get(`/syllabus/topics?subjectId=${subject._id}`);
      setTopics(topicsRes.data || []);
    } catch {
      setTopics([]);
    }
  };

  const filteredSubjects = useMemo(() => {
    if (!subjectSearch.trim()) return subjects;
    return subjects.filter((subject) => subject.name.toLowerCase().includes(subjectSearch.toLowerCase()));
  }, [subjects, subjectSearch]);

  const filteredTopics = useMemo(() => {
    if (!topicSearch.trim()) return topics;
    return topics.filter((topic) => topic.name.toLowerCase().includes(topicSearch.toLowerCase()));
  }, [topics, topicSearch]);
  
  const subjectProgress = useMemo(() => {
     if (!selectedSubject || topics.length === 0) return 0;
     const totalMastery = topics.reduce((acc, topic) => {
        const m = masteryData.find(d => d.topicId === topic._id);
        return acc + (m?.masteryScore || 0);
     }, 0);
     return Math.round(totalMastery / topics.length);
  }, [selectedSubject, topics, masteryData]);


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-100 p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-500 mx-auto mb-5 flex items-center justify-center">
            <AlertCircle className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Could not load dashboard</h2>
          <p className="text-slate-500 mt-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-6 py-3 rounded-xl bg-primary text-white font-bold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* LEFT SIDEBAR - SUBJECTS */}
      <aside className="w-80 flex-shrink-0 bg-white border-r border-slate-200 flex flex-col z-20">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/30">
              AI
            </div>
            <span className="text-sm font-black text-slate-900 tracking-wider">TNPSC TUTOR</span>
          </div>
          <p className="text-xs text-slate-500 font-medium pl-10">Select a subject to study</p>
        </div>

        <div className="p-4 pb-2">
           {selectedSubject && (
             <div className="mb-4 px-1">
               <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                 <span>Progress</span>
                 <span className={subjectProgress === 100 ? 'text-emerald-500' : 'text-blue-600'}>{subjectProgress}%</span>
               </div>
               <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                 <div 
                   className={`h-full rounded-full transition-all duration-500 ${subjectProgress === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`} 
                   style={{ width: `${subjectProgress}%` }} 
                 />
               </div>
             </div>
           )}
          <div className="relative group">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-blue-500 transition-colors" />
            <input
              value={subjectSearch}
              onChange={(event) => setSubjectSearch(event.target.value)}
              placeholder="Filter subjects..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4 custom-scrollbar space-y-1">
          {filteredSubjects.map((subject) => (
            <button
              key={subject._id}
              onClick={() => handleSubjectClick(subject)}
              className={`w-full text-left px-4 py-3 rounded-xl border transition-all duration-200 group relative overflow-hidden ${
                selectedSubject?._id === subject._id
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25'
                  : 'bg-transparent text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-3 relative z-10">
                <span className={`font-bold text-sm ${selectedSubject?._id === subject._id ? 'text-white' : ''}`}>
                  {subject.name}
                </span>
                {selectedSubject?._id === subject._id && (
                  <ChevronRight className="w-4 h-4 text-white opacity-100" />
                )}
              </div>
            </button>
          ))}
          {filteredSubjects.length === 0 && (
            <div className="text-sm text-slate-400 p-6 text-center">
              No subjects found
            </div>
          )}
        </div>

        {/* User Profile Snippet at Bottom of Sidebar */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm" />
             <div className="flex-1 min-w-0">
               <p className="text-sm font-bold text-slate-900 truncate">Student Account</p>
               <p className="text-xs text-slate-500 truncate">{exam?.name || 'TNPSC User'}</p>
             </div>
             <button onClick={logout} className="p-2 hover:bg-white hover:text-red-500 rounded-lg transition-colors text-slate-400">
               <LogOut className="w-4 h-4" />
             </button>
           </div>
        </div>
      </aside>

      {/* RIGHT MAIN CONTENT - TOPICS */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-slate-50/50">
        {/* Top Header */}
        <header className="h-16 flex-shrink-0 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between z-10 sticky top-0">
           <div className="flex items-center gap-4">
              <h1 className="text-lg font-bold text-slate-800 hidden md:block">
                {selectedSubject ? selectedSubject.name : 'Dashboard'}
              </h1>
           </div>

           <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/mistakes')}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-sm font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
              >
                Mistakes
              </button>
              <button
                onClick={() => navigate('/blueprint')}
                className="px-3.5 py-2 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-bold hover:bg-indigo-100 transition-all inline-flex items-center gap-2"
              >
                <Radar className="w-3.5 h-3.5" />
                Blueprint
              </button>
              <button
                onClick={() => navigate('/mock-interview')}
                className="px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-bold hover:bg-emerald-100 transition-all inline-flex items-center gap-2"
              >
                <Mic className="w-3.5 h-3.5" />
                Interview
              </button>
              <button 
                onClick={() => navigate('/quiz')}
                className="px-3.5 py-2 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-bold hover:bg-indigo-100 transition-all inline-flex items-center gap-2"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                Trends & Quiz
              </button>
           </div>
        </header>

        {/* Scrollable Topics Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          {!selectedSubject ? (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
                <BookOpen className="w-16 h-16 text-slate-300 mb-4" />
                <h3 className="text-xl font-bold text-slate-800">No Subject Selected</h3>
                <p className="text-slate-500 mt-2">Choose a subject from the sidebar to view topics.</p>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto w-full">
               {/* 1. SMART RECOMMENDATION CARD */}
               {(() => {
                 const recommendation = topics.find(t => {
                   const m = masteryData.find(m => m.topicId === t._id);
                   return !m || m.status !== 'Strong';
                 }) || topics[0];

                 if (!recommendation) return null;

                 return (
                   <div className="mb-8 p-6 rounded-3xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden group hover:scale-[1.01] transition-transform cursor-pointer" onClick={() => navigate(`/topic/${recommendation._id}`, { state: { topicName: recommendation.name } })}>
                      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
                      <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-6">
                        <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
                          <Star className="w-6 h-6 text-amber-300 fill-amber-300" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/20 uppercase tracking-wider">Recommended for you</span>
                          </div>
                          <h3 className="text-2xl font-black mb-1">{recommendation.name}</h3>
                          <p className="text-indigo-100/80 text-sm line-clamp-1">Based on your learning history, this is the best next step.</p>
                        </div>
                        <button className="px-5 py-2.5 rounded-xl bg-white text-indigo-600 font-bold text-sm hover:bg-indigo-50 transition-colors shadow-lg">
                          Continue Learning
                        </button>
                      </div>
                   </div>
                 );
               })()}

               <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Learning Modules</h2>
                    <p className="text-slate-500 text-sm mt-1">Explore topics in this subject</p>
                  </div>
                  
                  {/* 2. FILTER TABS */}
                  <div className="flex bg-slate-200/50 p-1 rounded-xl">
                    {(['all', 'weak', 'mastered'] as const).map(mode => (
                      <button
                        key={mode}
                        onClick={() => setFilterMode(mode)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                           filterMode === mode 
                           ? 'bg-white text-slate-800 shadow-sm' 
                           : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
               </div>

               {/* Filtered List Logic */}
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                 {filteredTopics.filter(t => {
                    const m = masteryData.find(d => d.topicId === t._id);
                    if (filterMode === 'weak') return !m || m.status === 'Weak' || m.status === 'Medium';
                    if (filterMode === 'mastered') return m?.status === 'Strong';
                    return true;
                 }).map((topic, index) => {
                    const topicMastery = masteryData.find((entry) => entry.topicId === topic._id);
                    const isGenerating = topic.status === 'pending' || topic.status === 'generating';

                    return (
                      <button
                        key={topic._id}
                        onClick={() => navigate(`/topic/${topic._id}`, { state: { topicName: topic.name } })}
                        className="flex flex-col text-left p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300 group relative"
                      >
                        <div className="flex items-start justify-between gap-4 mb-4">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest bg-slate-50 px-2 py-1 rounded-md">
                              Topic {index + 1}
                            </span>
                            <h4 className="font-bold text-slate-800 text-lg mt-2 group-hover:text-blue-700 transition-colors line-clamp-2">
                              {topic.name}
                            </h4>
                          </div>
                          <div className={`flex-shrink-0 w-2 h-2 rounded-full ${topicMastery ? 'bg-amber-400' : 'bg-slate-200'}`} />
                        </div>

                        <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                           <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                             <Star className={`w-3.5 h-3.5 ${topicMastery ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                             <span>{topicMastery?.masteryScore || 0}% Mastery</span>
                           </div>
                           
                           {isGenerating ? (
                             <div className="text-xs font-bold text-orange-600 bg-orange-50 px-3 py-1.5 rounded-lg flex items-center gap-2 animate-pulse">
                               <Loader2 className="w-3.5 h-3.5 animate-spin" />
                               GENERATING...
                             </div>
                           ) : (
                             <div className="text-xs font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-10px] group-hover:translate-x-0 flex items-center gap-1">
                               OPEN <ChevronRight className="w-3 h-3" />
                             </div>
                           )}
                        </div>
                      </button>
                    );
                 })}
               </div>

               {filteredTopics.length === 0 && (
                 <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                    <p className="text-slate-400 font-medium">No topics matched your search.</p>
                 </div>
               )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SyllabusBrowser;
