import React, { useState } from 'react';
import { Notebook, UserPlus, LogIn } from 'lucide-react';

interface AuthScreenProps {
  onLogin: (username: string) => void;
  onRegister: (username: string) => void;
  error?: string;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin, onRegister, error }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    
    if (isRegistering) {
      onRegister(username.trim());
    } else {
      onLogin(username.trim());
    }
  };

  return (
    <div className="flex h-screen w-screen bg-gray-50 dark:bg-gray-900 items-center justify-center p-4 font-app transition-colors duration-300">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in duration-300">
        
        {/* Header */}
        <div className="bg-t-primary p-8 text-center">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-sm shadow-inner">
            <Notebook size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">EdgeNote</h1>
          <p className="text-t-primary-light/80">Your personal knowledge base.</p>
        </div>

        {/* Form */}
        <div className="p-8">
          <div className="mb-6 flex justify-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => { setIsRegistering(false); setUsername(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${!isRegistering ? 'bg-white dark:bg-gray-600 shadow text-t-primary' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
            >
              Log In
            </button>
            <button
              onClick={() => { setIsRegistering(true); setUsername(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${isRegistering ? 'bg-white dark:bg-gray-600 shadow text-t-primary' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-t-primary/20 focus:border-t-primary transition-all"
                autoFocus
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg text-center font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!username.trim()}
              className="w-full bg-t-primary hover:bg-t-primary-hover text-white font-bold py-3.5 rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isRegistering ? <UserPlus size={20} /> : <LogIn size={20} />}
              {isRegistering ? 'Create Account' : 'Access Notes'}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">
            Data is stored locally on this browser.
          </p>
        </div>
      </div>
    </div>
  );
};