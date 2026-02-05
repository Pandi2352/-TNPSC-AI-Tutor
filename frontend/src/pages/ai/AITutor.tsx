import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, ChevronLeft, Sparkles, User, Bot, Loader2, RefreshCcw } from 'lucide-react';
import api from '../../services/api';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

const AITutor = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [topicName, setTopicName] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchTopic = async () => {
      try {
        const res = await api.get(`/syllabus/topics/${topicId}`);
        setTopicName(res.data.name);
        setMessages([
          { role: 'bot', text: `Hello! I'm your TNPSC AI Tutor. I'm ready to help you revise **${res.data.name}**. What would you like to focus on? You can ask me to explain concepts, quiz you, or clarify your previous mistakes.` }
        ]);
      } catch (err) {
        console.error('Error fetching topic', err);
      }
    };
    fetchTopic();
  }, [topicId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { topicId, message: userMsg });
      setMessages(prev => [...prev, { role: 'bot', text: res.data.response }]);
    } catch (err) {
      console.error('AI Error', err);
      setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I'm having trouble connecting to my AI brain. Please try again in a moment." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pt-20">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-100 px-4 py-4">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate(-1)}
              className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-500"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-black text-slate-900 leading-none">AI Revision Tutor</h1>
                <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">{topicName}</p>
              </div>
            </div>
          </div>
          <button 
            onClick={() => setMessages(messages.slice(0, 1))}
            className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-400"
            title="Reset Chat"
          >
            <RefreshCcw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-4 py-8">
        <div className="w-full space-y-6">
          <AnimatePresence>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex gap-4 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-10 h-10 rounded-2xl flex-shrink-0 flex items-center justify-center ${
                    m.role === 'user' ? 'bg-primary text-white' : 'bg-white border border-slate-100 text-primary shadow-sm'
                  }`}>
                    {m.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                  </div>
                  <div className={`p-5 rounded-3xl shadow-sm text-sm font-medium leading-relaxed ${
                    m.role === 'user' 
                      ? 'bg-primary text-white rounded-tr-none' 
                      : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none'
                  }`}>
                    {m.text.split('\n').map((line, idx) => (
                      <p key={idx} className={idx > 0 ? 'mt-3' : ''}>{line}</p>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {loading && (
            <div className="flex justify-start">
              <div className="flex gap-4 items-center bg-white border border-slate-100 p-5 rounded-3xl rounded-tl-none shadow-sm">
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
                <span className="text-sm font-bold text-slate-400 animate-pulse">AI is thinking...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-slate-100 p-4 pb-8 md:pb-4 position-sticky bottom-0">
        <div className="w-full flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask anything about this topic..."
            className="flex-1 bg-slate-50 border-none focus:ring-2 focus:ring-primary/20 rounded-2xl px-6 py-4 font-bold text-slate-700 placeholder:text-slate-400 transition-all"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="bg-primary text-white p-4 rounded-2xl shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all"
          >
            <Send className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AITutor;
