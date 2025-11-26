import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Sparkles, User, Bot, Loader2 } from 'lucide-react';
import { Note, SearchMessage } from '../types';
import { askGeminiAboutNotes } from '../services/geminiService';

interface AISearchViewProps {
  notes: Note[];
}

export const AISearchView: React.FC<AISearchViewProps> = ({ notes }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<SearchMessage[]>([
    {
      role: 'assistant',
      content: `Hello! I'm your AI assistant. I have read your **${notes.length} notes**. Ask me anything about them!`
    }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    const userQuery = query.trim();
    setQuery('');
    setLoading(true);

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userQuery }]);

    // Get AI response
    const aiResponse = await askGeminiAboutNotes(userQuery, notes);

    setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
    setLoading(false);
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors duration-200 font-app">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
          <Sparkles className="text-t-primary" />
          AI Note Search
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Ask natural language questions about your knowledge base.</p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6" ref={scrollRef}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} max-w-4xl mx-auto`}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === 'user' ? 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300' : 'bg-t-primary-light text-t-primary dark:bg-gray-700'
            }`}>
              {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
            </div>

            <div className={`p-4 rounded-2xl max-w-[80%] shadow-sm ${
              msg.role === 'user' 
                ? 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tr-none border border-transparent dark:border-gray-700' 
                : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-none border border-t-primary-light dark:border-gray-700'
            }`}>
              {msg.role === 'assistant' ? (
                 <div className="prose prose-purple dark:prose-invert prose-sm max-w-none">
                   <ReactMarkdown>{msg.content}</ReactMarkdown>
                 </div>
              ) : (
                <p>{msg.content}</p>
              )}
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex gap-4 flex-row max-w-4xl mx-auto">
             <div className="w-10 h-10 rounded-full bg-t-primary-light text-t-primary dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
               <Bot size={20} />
             </div>
             <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl rounded-tl-none border border-t-primary-light dark:border-gray-700 shadow-sm flex items-center gap-2 text-gray-500 dark:text-gray-400">
               <Loader2 className="animate-spin" size={16} />
               <span className="text-sm">Analyzing your notes...</span>
             </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <form onSubmit={handleSearch} className="max-w-4xl mx-auto relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={notes.length > 0 ? "E.g., 'Summarize my meeting notes' or 'What ideas did I have?'" : "Create some notes first to ask questions!"}
            disabled={loading || notes.length === 0}
            className="w-full pl-6 pr-14 py-4 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-t-primary/20 focus:border-t-primary transition-all shadow-sm placeholder-gray-400 dark:placeholder-gray-500"
          />
          <button
            type="submit"
            disabled={loading || !query.trim() || notes.length === 0}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-t-primary text-white rounded-lg hover:bg-t-primary-hover disabled:opacity-50 disabled:hover:bg-t-primary transition-colors"
          >
            <Send size={20} />
          </button>
        </form>
        <div className="text-center mt-2">
            <p className="text-xs text-gray-400 dark:text-gray-500">Powered by Google Gemini 2.5 Flash</p>
        </div>
      </div>
    </div>
  );
};