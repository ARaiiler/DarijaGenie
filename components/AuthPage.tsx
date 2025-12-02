import React, { useState } from 'react';
import { User } from '../types';
import { loginUser, signupUser } from '../services/authService';

interface AuthPageProps {
  onLogin: (user: User) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;

    setError(null);
    setIsLoading(true);

    try {
      if (isLoginMode) {
        // Attempt Login
        try {
          const user = await loginUser(username, password);
          onLogin(user);
        } catch (err: any) {
          if (err.message === "USER_NOT_FOUND") {
            // Switch to Signup logic
            setIsLoginMode(false);
            setError("Account not found. Please create one.");
          } else {
            setError(err.message || "Invalid credentials");
          }
        }
      } else {
        // Attempt Signup
        try {
          const user = await signupUser(username, password);
          setShowSuccess(true); // "The DarijaGenie acknowledges your presence"
          setTimeout(() => {
             onLogin(user);
          }, 2000);
        } catch (err: any) {
           setError(err.message || "Could not create account");
        }
      }
    } catch (e) {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden relative">
        
        {/* Success Overlay */}
        {showSuccess && (
            <div className="absolute inset-0 z-20 bg-morocco-green/95 flex flex-col items-center justify-center text-white p-6 text-center animate-in fade-in duration-300">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-morocco-green mb-4 shadow-lg">
                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                     <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                   </svg>
                </div>
                <h3 className="text-2xl font-bold mb-2">Welcome!</h3>
                <p className="text-lg font-medium">The DarijaGenie acknowledges your presence.</p>
            </div>
        )}

        <div className="bg-gradient-to-r from-morocco-red to-red-700 p-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 backdrop-blur-sm">
            DG
          </div>
          <h2 className="text-2xl font-bold text-white">
            {isLoginMode ? 'Welcome Back' : 'Join the Lamp'}
          </h2>
          <p className="text-red-100 text-sm mt-2">
             Sign in to access your Darija translations
          </p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
               <input 
                 type="text" 
                 value={username}
                 onChange={(e) => setUsername(e.target.value)}
                 className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-morocco-red focus:border-transparent outline-none transition-all"
                 placeholder="Enter your username"
                 required
               />
             </div>
             
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
               <input 
                 type="password" 
                 value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-morocco-red focus:border-transparent outline-none transition-all"
                 placeholder="••••••••"
                 required
               />
             </div>

             {error && (
               <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                 </svg>
                 {error}
               </div>
             )}

             <button
               type="submit"
               disabled={isLoading}
               className="w-full py-3.5 rounded-xl font-bold text-white shadow-lg shadow-red-200 bg-morocco-red hover:bg-red-700 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait"
             >
               {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
               ) : (
                  isLoginMode ? 'Login' : 'Create Account'
               )}
             </button>
          </form>

          <div className="mt-6 text-center">
             <button 
                type="button"
                onClick={() => { setIsLoginMode(!isLoginMode); setError(null); }}
                className="text-sm text-gray-500 hover:text-morocco-red underline decoration-dotted underline-offset-4"
             >
               {isLoginMode ? "Don't have an account? Sign up" : "Already have an account? Login"}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};
