import React from 'react';
import { User } from '../types';

interface HeaderProps {
  user?: User | null;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-morocco-red flex items-center justify-center text-white font-bold text-sm shadow-sm">
            DG
          </div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">
            Darija<span className="text-morocco-red">Genie</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500 font-medium hidden sm:block">
            English to Moroccan Darija
          </div>
          
          {user && (
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
               <span className="text-sm font-semibold text-gray-700 hidden sm:block">
                 {user.username}
               </span>
               {onLogout && (
                <button 
                  onClick={onLogout}
                  className="p-2 text-gray-400 hover:text-morocco-red hover:bg-red-50 rounded-full transition-colors group"
                  title="Logout"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 group-hover:scale-105 transition-transform">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
